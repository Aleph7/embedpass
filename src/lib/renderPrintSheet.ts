import { encodeCode39 } from './code39.ts';
import { getContiguousBarRuns, type BarRun } from './renderWallpaper.ts';

/** Exact 300 DPI A4 dimensions (210 mm × 297 mm). */
export const A4_WIDTH = 2480;
export const A4_HEIGHT = 3508;

/** Exact 300 DPI ISO/IEC 7810 ID-1 credit-card dimensions (85.6 mm × 54 mm). */
export const CARD_WIDTH = 1011;
export const CARD_HEIGHT = 638;

/** 2 columns × 5 rows = 10 cards per A4 sheet. */
export const MAX_PRINT_CARDS = 10;

const COL_GAP = 120;
const ROW_GAP = 70;
const TOP_MARGIN = 140;
const LEFT_MARGIN = Math.floor((A4_WIDTH - (2 * CARD_WIDTH + COL_GAP)) / 2);

const BAR_HEIGHT = 220;
const GAP = 36;
const FONT_SIZE = 46;
const LETTER_SPACING = FONT_SIZE * 0.08;

const MONO_FONT_FAMILY =
  'ui-monospace, "SF Mono", Menlo, "DejaVu Sans Mono", Consolas, monospace';

export interface PrintCardLayout {
  cardX: number;
  cardY: number;
  cardWidth: number;
  cardHeight: number;
  moduleWidth: number;
  barcodeWidth: number;
  startX: number;
  barTopY: number;
  barHeight: number;
  gap: number;
  fontSize: number;
  letterSpacing: number;
  textHeight: number;
}

export interface PrintCardItem {
  studentId: string;
  cardX: number;
  cardY: number;
  cardWidth: number;
  cardHeight: number;
  modules: string;
  runs: BarRun[];
  layout: PrintCardLayout;
}

/**
 * Computes integer pixel geometry for a Code 39 barcode centered inside a credit-card cut box.
 */
export function computePrintCardLayout(
  moduleCount: number,
  cardX: number,
  cardY: number,
  measuredTextHeight?: number,
): PrintCardLayout {
  let moduleWidth = Math.max(1, Math.floor((CARD_WIDTH * 0.8) / moduleCount));

  // Ensure at least 10 modules of quiet zone inside the card cut border on both sides.
  while (moduleWidth > 1 && (moduleCount + 20) * moduleWidth > CARD_WIDTH - 40) {
    moduleWidth -= 1;
  }

  const barcodeWidth = moduleCount * moduleWidth;
  const startX = cardX + Math.floor((CARD_WIDTH - barcodeWidth) / 2);
  const textHeight =
    measuredTextHeight !== undefined
      ? Math.round(measuredTextHeight)
      : Math.round(FONT_SIZE * 0.75);

  const totalUnitHeight = BAR_HEIGHT + GAP + textHeight;
  const barTopY = cardY + Math.round((CARD_HEIGHT - totalUnitHeight) / 2);

  return {
    cardX,
    cardY,
    cardWidth: CARD_WIDTH,
    cardHeight: CARD_HEIGHT,
    moduleWidth,
    barcodeWidth,
    startX,
    barTopY,
    barHeight: BAR_HEIGHT,
    gap: GAP,
    fontSize: FONT_SIZE,
    letterSpacing: LETTER_SPACING,
    textHeight,
  };
}

/**
 * Computes card positions and bar-run geometry for 1..10 student IDs on an A4 sheet.
 */
export function computePrintSheetCards(
  studentIds: readonly string[],
  measuredTextHeights?: Readonly<Record<string, number>>,
): PrintCardItem[] {
  if (studentIds.length === 0) {
    throw new Error('Enter at least one student ID.');
  }
  if (studentIds.length > MAX_PRINT_CARDS) {
    throw new Error(`Maximum ${MAX_PRINT_CARDS} IDs per A4 sheet.`);
  }

  return studentIds.map((studentId, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const cardX = LEFT_MARGIN + col * (CARD_WIDTH + COL_GAP);
    const cardY = TOP_MARGIN + row * (CARD_HEIGHT + ROW_GAP);

    const encoded = encodeCode39(studentId);
    const runs = getContiguousBarRuns(encoded.modules);
    const layout = computePrintCardLayout(
      encoded.modules.length,
      cardX,
      cardY,
      measuredTextHeights?.[studentId],
    );

    return {
      studentId,
      cardX,
      cardY,
      cardWidth: CARD_WIDTH,
      cardHeight: CARD_HEIGHT,
      modules: encoded.modules,
      runs,
      layout,
    };
  });
}

/**
 * Renders 1..10 pixel-exact Code 39 ID cards merged onto a 300 DPI A4 PNG sheet.
 */
export async function renderPrintSheetPng(
  studentIds: readonly string[],
): Promise<{ blob: Blob; cardCount: number }> {
  if (studentIds.length === 0 || studentIds.length > MAX_PRINT_CARDS) {
    throw new Error(`Provide between 1 and ${MAX_PRINT_CARDS} student IDs.`);
  }

  const canvas = document.createElement('canvas');
  canvas.width = A4_WIDTH;
  canvas.height = A4_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  ctx.font = `${FONT_SIZE}px ${MONO_FONT_FAMILY}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  const measuredHeights: Record<string, number> = {};
  const ascents: Record<string, number> = {};

  for (const id of studentIds) {
    const metrics = ctx.measureText(id);
    const ascent =
      metrics.actualBoundingBoxAscent > 0
        ? metrics.actualBoundingBoxAscent
        : FONT_SIZE * 0.75;
    const descent =
      metrics.actualBoundingBoxDescent >= 0 ? metrics.actualBoundingBoxDescent : 0;
    ascents[id] = ascent;
    measuredHeights[id] = ascent + descent;
  }

  const cards = computePrintSheetCards(studentIds, measuredHeights);

  // Pure white A4 background, zero smoothing.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, A4_WIDTH, A4_HEIGHT);
  ctx.imageSmoothingEnabled = false;

  for (const card of cards) {
    const { layout, studentId, runs } = card;

    // Subtle dashed cut border (85.6 mm × 54 mm credit-card outline).
    ctx.save();
    ctx.strokeStyle = '#CCCCCC';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(
      layout.cardX + 1,
      layout.cardY + 1,
      layout.cardWidth - 2,
      layout.cardHeight - 2,
    );
    ctx.restore();

    // Pure black contiguous Code 39 bars at exact integer coordinates.
    ctx.fillStyle = '#000000';
    for (const run of runs) {
      ctx.fillRect(
        layout.startX + run.startModule * layout.moduleWidth,
        layout.barTopY,
        run.moduleCount * layout.moduleWidth,
        layout.barHeight,
      );
    }

    // Human-readable digits only (no '*') centered optically below the barcode.
    const chars = Array.from(studentId);
    const charWidths = chars.map((ch) => ctx.measureText(ch).width);
    const totalTextWidth =
      charWidths.reduce((sum, w) => sum + w, 0) +
      Math.max(0, chars.length - 1) * layout.letterSpacing;

    const barcodeCenterX = layout.startX + layout.barcodeWidth / 2;
    let cursorX = barcodeCenterX - totalTextWidth / 2;
    const baselineY =
      layout.barTopY + layout.barHeight + layout.gap + ascents[studentId];

    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cursorX, baselineY);
      cursorX += charWidths[i] + layout.letterSpacing;
    }
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) {
        resolve(result);
      } else {
        reject(new Error('Failed to export A4 print sheet PNG.'));
      }
    }, 'image/png');
  });

  return { blob, cardCount: cards.length };
}

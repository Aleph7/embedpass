import { encodeCode128, type Code128Subset } from './code128.ts';

export interface ScreenPreset {
  id: 'iphone' | 'promax' | 'android';
  label: string;
  width: number;
  height: number;
}

export const SCREEN_PRESETS: readonly ScreenPreset[] = [
  { id: 'iphone', label: 'iPhone (1170×2532)', width: 1170, height: 2532 },
  { id: 'promax', label: 'Pro Max (1290×2796)', width: 1290, height: 2796 },
  { id: 'android', label: 'Android (1080×2400)', width: 1080, height: 2400 },
];

export interface BarRun {
  startModule: number;
  moduleCount: number;
}

export interface WallpaperLayout {
  width: number;
  height: number;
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

/**
 * Groups contiguous '1' modules into bar runs so each run can be rendered
 * with a single integer fillRect call without sub-pixel seams.
 */
export function getContiguousBarRuns(modules: string): BarRun[] {
  const runs: BarRun[] = [];
  let i = 0;
  while (i < modules.length) {
    if (modules[i] === '1') {
      const startModule = i;
      while (i < modules.length && modules[i] === '1') {
        i++;
      }
      runs.push({ startModule, moduleCount: i - startModule });
    } else {
      i++;
    }
  }
  return runs;
}

/**
 * Computes integer pixel geometry for the barcode and label centered on the canvas.
 */
export function computeWallpaperLayout(
  moduleCount: number,
  canvasWidth: number,
  canvasHeight: number,
  measuredTextHeight?: number,
): WallpaperLayout {
  let moduleWidth = Math.max(1, Math.floor((canvasWidth * 0.6) / moduleCount));

  // Ensure at least 10 modules of quiet zone on both left and right sides.
  while (moduleWidth > 1 && (moduleCount + 20) * moduleWidth > canvasWidth) {
    moduleWidth -= 1;
  }

  const barcodeWidth = moduleCount * moduleWidth;
  const startX = Math.floor((canvasWidth - barcodeWidth) / 2);
  const barHeight = Math.round(canvasHeight * 0.103);
  const gap = Math.round(canvasHeight * 0.011);
  const fontSize = Math.round(canvasWidth * 0.041);
  const letterSpacing = fontSize * 0.08;
  const textHeight =
    measuredTextHeight !== undefined
      ? Math.round(measuredTextHeight)
      : Math.round(fontSize * 0.75);

  const totalUnitHeight = barHeight + gap + textHeight;
  const barTopY = Math.round(canvasHeight / 2) - Math.round(totalUnitHeight / 2);

  return {
    width: canvasWidth,
    height: canvasHeight,
    moduleWidth,
    barcodeWidth,
    startX,
    barTopY,
    barHeight,
    gap,
    fontSize,
    letterSpacing,
    textHeight,
  };
}

const MONO_FONT_FAMILY =
  'ui-monospace, "SF Mono", Menlo, "DejaVu Sans Mono", Consolas, monospace';

/**
 * Renders a lossless, pixel-exact Code 128 barcode wallpaper PNG onto an offscreen canvas.
 */
export async function renderWallpaperPng(
  studentId: string,
  preset: ScreenPreset,
): Promise<{ blob: Blob; layout: WallpaperLayout; subset: Code128Subset }> {
  const encoded = encodeCode128(studentId);

  const canvas = document.createElement('canvas');
  canvas.width = preset.width;
  canvas.height = preset.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  const fontSize = Math.round(preset.width * 0.041);
  ctx.font = `${fontSize}px ${MONO_FONT_FAMILY}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  const sampleMetrics = ctx.measureText(studentId);
  const ascent =
    sampleMetrics.actualBoundingBoxAscent > 0
      ? sampleMetrics.actualBoundingBoxAscent
      : fontSize * 0.75;
  const descent =
    sampleMetrics.actualBoundingBoxDescent >= 0
      ? sampleMetrics.actualBoundingBoxDescent
      : 0;

  const layout = computeWallpaperLayout(
    encoded.modules.length,
    preset.width,
    preset.height,
    ascent + descent,
  );

  // Pure white background, zero smoothing.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, preset.width, preset.height);
  ctx.imageSmoothingEnabled = false;

  // Draw contiguous black bar runs using exact integer coordinates.
  ctx.fillStyle = '#000000';
  const runs = getContiguousBarRuns(encoded.modules);
  for (const run of runs) {
    ctx.fillRect(
      layout.startX + run.startModule * layout.moduleWidth,
      layout.barTopY,
      run.moduleCount * layout.moduleWidth,
      layout.barHeight,
    );
  }

  // Draw human-readable digits manually with consistent letter spacing across browsers.
  const chars = Array.from(studentId);
  const charWidths = chars.map((ch) => ctx.measureText(ch).width);
  const totalTextWidth =
    charWidths.reduce((sum, w) => sum + w, 0) +
    Math.max(0, chars.length - 1) * layout.letterSpacing;

  const barcodeCenterX = layout.startX + layout.barcodeWidth / 2;
  let cursorX = barcodeCenterX - totalTextWidth / 2;
  const baselineY = layout.barTopY + layout.barHeight + layout.gap + ascent;

  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, baselineY);
    cursorX += charWidths[i] + layout.letterSpacing;
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) {
        resolve(result);
      } else {
        reject(new Error('Failed to export wallpaper PNG.'));
      }
    }, 'image/png');
  });

  return { blob, layout, subset: encoded.subset };
}

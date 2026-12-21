import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  renderWallpaperPng,
  SCREEN_PRESETS,
  type ScreenPreset,
} from './lib/renderWallpaper';
import { MAX_PRINT_CARDS, renderPrintSheetPng } from './lib/renderPrintSheet';

type AppMode = 'wallpaper' | 'print';

function validateStudentId(raw: string): { value: string; error: string | null } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { value: '', error: 'Enter your student ID.' };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { value: '', error: 'Use digits only (0–9).' };
  }
  return { value: trimmed, error: null };
}

function validatePrintIds(raw: string): { values: string[]; error: string | null } {
  const parts = raw
    .split(/[\s,]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  if (parts.length === 0) {
    return { values: [], error: 'Enter at least one student ID.' };
  }

  if (parts.length > MAX_PRINT_CARDS) {
    return {
      values: [],
      error: `Enter up to ${MAX_PRINT_CARDS} student IDs per A4 sheet.`,
    };
  }

  for (const part of parts) {
    if (!/^\d+$/.test(part)) {
      return { values: [], error: `Use digits only (invalid: "${part}").` };
    }
  }

  return { values: parts, error: null };
}

export function App() {
  const [mode, setMode] = useState<AppMode>('wallpaper');

  // Wallpaper mode state
  const [inputValue, setInputValue] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<ScreenPreset>(SCREEN_PRESETS[0]);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [generatedId, setGeneratedId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Print Card mode state
  const [printInput, setPrintInput] = useState('');
  const [printError, setPrintError] = useState<string | null>(null);
  const [printPreviewUrl, setPrintPreviewUrl] = useState<string | null>(null);
  const [printedIds, setPrintedIds] = useState<string[]>([]);
  const [isGeneratingPrint, setIsGeneratingPrint] = useState(false);

  const wallpaperUrlRef = useRef<string | null>(null);
  const printUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (wallpaperUrlRef.current) {
        URL.revokeObjectURL(wallpaperUrlRef.current);
        wallpaperUrlRef.current = null;
      }
      if (printUrlRef.current) {
        URL.revokeObjectURL(printUrlRef.current);
        printUrlRef.current = null;
      }
    };
  }, []);

  function handleModeChange(nextMode: AppMode) {
    if (nextMode === mode) {
      return;
    }

    if (nextMode === 'print') {
      const trimmed = inputValue.trim();
      if (trimmed && /^\d+$/.test(trimmed) && printInput.trim().length === 0) {
        setPrintInput(trimmed);
      }
    } else {
      const firstId = printInput
        .split(/[\s,]+/)
        .map((part) => part.trim())
        .find((part) => /^\d+$/.test(part));
      if (firstId && inputValue.trim().length === 0) {
        setInputValue(firstId);
      }
    }

    setMode(nextMode);
  }

  async function generateWallpaper(studentId: string, preset: ScreenPreset) {
    setIsGenerating(true);
    try {
      const { blob } = await renderWallpaperPng(studentId, preset);
      const nextUrl = URL.createObjectURL(blob);
      const prevUrl = wallpaperUrlRef.current;

      wallpaperUrlRef.current = nextUrl;
      setPreviewUrl(nextUrl);
      setGeneratedId(studentId);
      setError(null);

      if (prevUrl) {
        URL.revokeObjectURL(prevUrl);
      }
    } catch {
      setError('Could not generate wallpaper.');
    } finally {
      setIsGenerating(false);
    }
  }

  async function generatePrintSheet(studentIds: string[]) {
    setIsGeneratingPrint(true);
    try {
      const { blob } = await renderPrintSheetPng(studentIds);
      const nextUrl = URL.createObjectURL(blob);
      const prevUrl = printUrlRef.current;

      printUrlRef.current = nextUrl;
      setPrintPreviewUrl(nextUrl);
      setPrintedIds(studentIds);
      setPrintError(null);

      if (prevUrl) {
        URL.revokeObjectURL(prevUrl);
      }
    } catch {
      setPrintError('Could not generate print sheet.');
    } finally {
      setIsGeneratingPrint(false);
    }
  }

  function handleWallpaperSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { value, error: validationError } = validateStudentId(inputValue);
    if (validationError) {
      setError(validationError);
      return;
    }
    setInputValue(value);
    void generateWallpaper(value, selectedPreset);
  }

  function handlePrintSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { values, error: validationError } = validatePrintIds(printInput);
    if (validationError) {
      setPrintError(validationError);
      return;
    }
    setPrintInput(values.join('\n'));
    void generatePrintSheet(values);
  }

  function handlePresetChange(preset: ScreenPreset) {
    setSelectedPreset(preset);
    if (previewUrl) {
      const { value, error: validationError } = validateStudentId(inputValue);
      if (!validationError) {
        setInputValue(value);
        void generateWallpaper(value, preset);
      }
    }
  }

  const printDownloadName =
    printedIds.length > 0
      ? `embedpass_print_${printedIds.join('_')}.png`
      : 'embedpass_print.png';

  return (
    <>
      <main className="no-print mx-auto flex min-h-screen w-full max-w-[420px] flex-col px-5 py-10">
        <header className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight text-[#111111]">
            EmbedPass
          </h1>
          <p className="mt-1 text-xs text-[#666666]">
            AIT Embedded Systems · Student ID
          </p>
        </header>

        <div
          role="tablist"
          aria-label="Output mode"
          className="mb-5 grid grid-cols-2 gap-1 rounded-lg border border-[#E5E5E5] bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'wallpaper'}
            onClick={() => handleModeChange('wallpaper')}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
              mode === 'wallpaper'
                ? 'bg-[#111111] text-white'
                : 'text-[#666666] hover:text-[#111111]'
            }`}
          >
            Wallpaper
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'print'}
            onClick={() => handleModeChange('print')}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
              mode === 'print'
                ? 'bg-[#111111] text-white'
                : 'text-[#666666] hover:text-[#111111]'
            }`}
          >
            Print Card
          </button>
        </div>

        {mode === 'wallpaper' ? (
          <>
            <form onSubmit={handleWallpaperSubmit} noValidate className="space-y-3">
              <div>
                <label htmlFor="student-id-input" className="sr-only">
                  Student ID
                </label>
                <input
                  id="student-id-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="69070330"
                  value={inputValue}
                  onChange={(event) => {
                    setInputValue(event.target.value);
                    if (error) {
                      setError(null);
                    }
                  }}
                  aria-invalid={error ? 'true' : 'false'}
                  className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-base text-[#111111] placeholder:text-[#999999] focus:border-[#111111] focus:outline-none"
                />
                {error && (
                  <p role="alert" className="mt-1.5 text-xs text-[#111111]">
                    {error}
                  </p>
                )}
              </div>

              <div
                role="radiogroup"
                aria-label="Screen size"
                className="grid grid-cols-3 gap-1.5"
              >
                {SCREEN_PRESETS.map((preset) => {
                  const isSelected = preset.id === selectedPreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => handlePresetChange(preset)}
                      className={`cursor-pointer rounded-md border px-1.5 py-1.5 text-center text-[11px] leading-tight ${
                        isSelected
                          ? 'border-[#111111] bg-[#111111] font-medium text-white'
                          : 'border-[#E5E5E5] bg-white text-[#666666] hover:border-[#CCCCCC] hover:text-[#111111]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="w-full cursor-pointer rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#222222] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Generate
              </button>
            </form>

            {previewUrl && generatedId && (
              <section
                aria-label="Generated wallpaper preview"
                className="mt-8 space-y-3"
              >
                <div className="mx-auto w-full max-w-[260px] overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
                  <img
                    src={previewUrl}
                    alt="Generated barcode wallpaper"
                    className="block h-auto w-full"
                  />
                </div>

                <a
                  href={previewUrl}
                  download={`embedpass_${generatedId}.png`}
                  className="block w-full rounded-lg border border-[#E5E5E5] bg-white px-4 py-2.5 text-center text-sm font-medium text-[#111111] hover:border-[#111111]"
                >
                  Download PNG
                </a>

                <p className="text-center text-xs text-[#666666]">
                  On iPhone: long-press the image above to save to Photos.
                </p>
              </section>
            )}
          </>
        ) : (
          <>
            <form onSubmit={handlePrintSubmit} noValidate className="space-y-3">
              <div>
                <label htmlFor="print-ids-input" className="sr-only">
                  Student IDs to print
                </label>
                <textarea
                  id="print-ids-input"
                  rows={3}
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={'69070330\n69070231'}
                  value={printInput}
                  onChange={(event) => {
                    setPrintInput(event.target.value);
                    if (printError) {
                      setPrintError(null);
                    }
                  }}
                  aria-invalid={printError ? 'true' : 'false'}
                  className="w-full resize-y rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-base leading-snug text-[#111111] placeholder:text-[#999999] focus:border-[#111111] focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-[#666666]">
                  One student ID per line (up to {MAX_PRINT_CARDS} per A4 sheet).
                </p>
                {printError && (
                  <p role="alert" className="mt-1.5 text-xs text-[#111111]">
                    {printError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isGeneratingPrint}
                className="w-full cursor-pointer rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#222222] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Generate Print Sheet
              </button>
            </form>

            {printPreviewUrl && (
              <section aria-label="Generated A4 print sheet" className="mt-8 space-y-3">
                <div className="mx-auto w-full overflow-hidden rounded-xl border border-[#E5E5E5] bg-white">
                  <img
                    src={printPreviewUrl}
                    alt="Printable A4 barcode sheet"
                    className="block h-auto w-full"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full cursor-pointer rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#222222]"
                >
                  Print
                </button>

                <a
                  href={printPreviewUrl}
                  download={printDownloadName}
                  className="block w-full rounded-lg border border-[#E5E5E5] bg-white px-4 py-2.5 text-center text-sm font-medium text-[#111111] hover:border-[#111111]"
                >
                  Download A4 PNG
                </a>

                <p className="text-center text-xs text-[#666666]">
                  Set print scale to 100% (Actual Size) on A4 paper for credit-card size (85.6 × 54 mm).
                </p>
              </section>
            )}
          </>
        )}

        <footer className="mt-auto pt-10 text-center text-xs text-[#666666]">
          Generated locally in your browser.
        </footer>
      </main>

      {printPreviewUrl && (
        <div className="hidden print:block">
          <img id="print-sheet-image" src={printPreviewUrl} alt="" />
        </div>
      )}
    </>
  );
}

export default App;

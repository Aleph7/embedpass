import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  renderWallpaperPng,
  SCREEN_PRESETS,
  type ScreenPreset,
} from './lib/renderWallpaper';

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

export function App() {
  const [inputValue, setInputValue] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<ScreenPreset>(SCREEN_PRESETS[0]);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [generatedId, setGeneratedId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const activeUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
        activeUrlRef.current = null;
      }
    };
  }, []);

  async function generateWallpaper(studentId: string, preset: ScreenPreset) {
    setIsGenerating(true);
    try {
      const { blob } = await renderWallpaperPng(studentId, preset);
      const nextUrl = URL.createObjectURL(blob);
      const prevUrl = activeUrlRef.current;

      activeUrlRef.current = nextUrl;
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { value, error: validationError } = validateStudentId(inputValue);
    if (validationError) {
      setError(validationError);
      return;
    }
    setInputValue(value);
    void generateWallpaper(value, selectedPreset);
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

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col px-5 py-10">
      <header className="mb-7">
        <h1 className="text-xl font-semibold tracking-tight text-[#111111]">
          EmbedPass
        </h1>
        <p className="mt-1 text-xs text-[#666666]">AIT Embedded Systems · Student ID</p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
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
                className={`rounded-md border px-1.5 py-1.5 text-center text-[11px] leading-tight ${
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
        <section aria-label="Generated wallpaper preview" className="mt-8 space-y-3">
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

      <footer className="mt-auto pt-10 text-center text-xs text-[#666666]">
        Generated locally in your browser.
      </footer>
    </main>
  );
}

export default App;

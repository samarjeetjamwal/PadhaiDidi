import { useCallback, useRef, useState } from 'react';
import { LanguageSelector } from './components/LanguageSelector';
import { PhotoInputPanel } from './components/PhotoInputPanel';
import { SolutionSheet } from './components/SolutionSheet';
import { useSpeechReader } from './hooks/useSpeechReader';
import type {
  AppPhase,
  HomeworkSolution,
  LanguageCode,
  SelectedImage,
} from './types';
import { NO_PROBLEM_MESSAGE, validateSolutionPayload } from './utils/homework';
import { resizeImageFile } from './utils/imageResize';

const API_ENDPOINT = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || '/api/solve';

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>('hi');
  const [selectedImage, setSelectedImage] = useState<SelectedImage | null>(null);
  const [phase, setPhase] = useState<AppPhase>('idle');
  const [solution, setSolution] = useState<HomeworkSolution | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const solutionRef = useRef<HTMLDivElement | null>(null);
  const solutionCacheRef = useRef<Map<LanguageCode, HomeworkSolution>>(new Map());
  const activeAbortRef = useRef<AbortController | null>(null);

  const {
    speechState,
    isSupported: speechSupported,
    fallbackNotice,
    speakStep,
    speakAll,
    stop: stopSpeech,
  } = useSpeechReader();

  const clearInMemoryPhotoState = useCallback(() => {
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    solutionCacheRef.current.clear();
  }, []);

  const solveForLanguage = useCallback(
    async (image: SelectedImage, targetLang: LanguageCode, skipCache = false) => {
      stopSpeech();
      setErrorMessage(null);

      if (!skipCache) {
        const cached = solutionCacheRef.current.get(targetLang);
        if (cached) {
          setSolution(cached);
          setPhase('results');
          return;
        }
      }

      activeAbortRef.current?.abort();
      const controller = new AbortController();
      activeAbortRef.current = controller;
      const timeoutId = window.setTimeout(() => controller.abort(), 35000);

      setPhase('loading');

      // On mobile viewports, smoothly reveal the thinking/results sheet.
      if (window.innerWidth < 1024 && solutionRef.current) {
        solutionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      try {
        const response = await fetch(API_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            imageBase64: image.base64,
            mimeType: image.mimeType,
            language: targetLang,
          }),
        });

        const payload = await response.json().catch(() => null);
        if (activeAbortRef.current !== controller) return;

        if (!response.ok) {
          const msg =
            payload && typeof payload.error === 'string' && payload.error.trim()
              ? payload.error
              : response.status === 422
                ? NO_PROBLEM_MESSAGE
                : 'Could not solve this photo right now. Please try again.';
          setErrorMessage(msg);
          setSolution(null);
          setPhase('error');
          return;
        }

        const validated = validateSolutionPayload(payload);
        solutionCacheRef.current.set(targetLang, validated);
        setSolution(validated);
        setPhase('results');
      } catch (err) {
        if (activeAbortRef.current !== controller) return;
        const isTimeout = err instanceof DOMException && err.name === 'AbortError';
        setErrorMessage(
          isTimeout
            ? 'This is taking longer than usual. Please check your connection and try again.'
            : err instanceof Error && err.message === NO_PROBLEM_MESSAGE
              ? NO_PROBLEM_MESSAGE
              : 'Could not reach the solver service. Check your connection and try again.'
        );
        setSolution(null);
        setPhase('error');
      } finally {
        window.clearTimeout(timeoutId);
        if (activeAbortRef.current === controller) {
          activeAbortRef.current = null;
        }
      }
    },
    [stopSpeech]
  );

  const handleLanguageChange = useCallback(
    (nextLang: LanguageCode) => {
      if (nextLang === language) return;
      stopSpeech();
      setLanguage(nextLang);
      // If a solution is already shown for the current photo, immediately switch/re-solve in the chosen language.
      if (selectedImage && phase === 'results') {
        void solveForLanguage(selectedImage, nextLang);
      }
    },
    [language, phase, selectedImage, solveForLanguage, stopSpeech]
  );

  const handleFileSelected = useCallback(
    async (file: File) => {
      stopSpeech();
      clearInMemoryPhotoState();
      setErrorMessage(null);
      setSolution(null);
      try {
        const resized = await resizeImageFile(file);
        setSelectedImage(resized);
        setPhase('preview');
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Could not prepare this image. Please try another photo.'
        );
        setPhase('error');
      }
    },
    [clearInMemoryPhotoState, stopSpeech]
  );

  const handleSampleSelected = useCallback(
    (sample: SelectedImage) => {
      stopSpeech();
      clearInMemoryPhotoState();
      setErrorMessage(null);
      setSolution(null);
      setSelectedImage(sample);
      setPhase('preview');
    },
    [clearInMemoryPhotoState, stopSpeech]
  );

  const handleReset = useCallback(() => {
    stopSpeech();
    clearInMemoryPhotoState();
    setSelectedImage(null);
    setSolution(null);
    setErrorMessage(null);
    setPhase('idle');
  }, [clearInMemoryPhotoState, stopSpeech]);

  const handleSolve = useCallback(async () => {
    if (!selectedImage) return;
    await solveForLanguage(selectedImage, language, true);
  }, [language, selectedImage, solveForLanguage]);

  const hasSolutionForCurrentLanguage =
    phase === 'results' && solution !== null && solution.language_used === language;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7F9] text-[#14213D]">
      {/* Compact sticky top bar (56px = 6.6% of mobile viewport) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-b border-[#DCE2E8]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleReset();
            }}
            className="font-display text-lg font-bold tracking-tight text-[#14213D] whitespace-nowrap shrink-0"
          >
            PadhaiDidi
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#52607A]"
          >
            <a
              href="#language-bar"
              className="hover:text-[#14213D] transition-colors whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <a
              href="#workspace"
              className="hover:text-[#14213D] transition-colors whitespace-nowrap shrink-0"
            >
              Homework Solver
            </a>
            <a
              href="#privacy-note"
              className="hover:text-[#14213D] transition-colors whitespace-nowrap shrink-0"
            >
              Privacy
            </a>
          </nav>

          <button
            type="button"
            onClick={handleReset}
            className="min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-semibold bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] transition-colors whitespace-nowrap shrink-0"
          >
            New photo
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">
        <div id="language-bar">
          <LanguageSelector
            value={language}
            onChange={handleLanguageChange}
            disabled={phase === 'loading'}
          />
        </div>

        <div
          id="workspace"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
        >
          <div className="lg:col-span-5">
            <PhotoInputPanel
              selectedImage={selectedImage}
              language={language}
              isLoading={phase === 'loading'}
              hasSolutionForCurrentLanguage={hasSolutionForCurrentLanguage}
              onFileSelected={handleFileSelected}
              onSampleSelected={handleSampleSelected}
              onRemoveImage={handleReset}
              onSolve={handleSolve}
            />
          </div>

          <div ref={solutionRef} className="lg:col-span-7 scroll-mt-20">
            <SolutionSheet
              phase={phase}
              language={language}
              solution={solution}
              errorMessage={errorMessage}
              speechState={speechState}
              speechSupported={speechSupported}
              fallbackNotice={fallbackNotice}
              onSpeakStep={speakStep}
              onSpeakAll={speakAll}
              onStopSpeech={stopSpeech}
              onRetry={handleSolve}
              onReset={handleReset}
            />
          </div>
        </div>
      </main>

      <footer
        id="privacy-note"
        className="border-t border-[#E2E8F0] bg-white/70 mt-8"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64748B]">
          <p className="font-medium text-[#475569]">
            PadhaiDidi · Indian Language Homework Helper
          </p>
          <p>
            Photos are resized on your device, processed once, and never stored on any server.
          </p>
        </div>
      </footer>
    </div>
  );
}

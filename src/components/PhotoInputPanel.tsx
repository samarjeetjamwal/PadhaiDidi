import { useRef, useState } from 'react';
import { BookOpenCheck, Camera, ImagePlus, RotateCcw, Trash2 } from 'lucide-react';
import type { LanguageCode, SelectedImage } from '../types';
import { formatBytes } from '../utils/homework';
import { getLanguageOption } from '../utils/languages';
import {
  generateSampleProblemImage,
  SAMPLE_PROBLEMS,
  type SampleProblemPreset,
} from '../utils/sampleProblems';

const HERO_NOTEBOOK_IMAGE = '/src/assets/images/hero_notebook_desk_1798187443568.jpg';

interface PhotoInputPanelProps {
  selectedImage: SelectedImage | null;
  language: LanguageCode;
  isLoading: boolean;
  hasSolutionForCurrentLanguage: boolean;
  onFileSelected: (file: File) => void;
  onSampleSelected: (image: SelectedImage) => void;
  onRemoveImage: () => void;
  onSolve: () => void;
}

export function PhotoInputPanel({
  selectedImage,
  language,
  isLoading,
  hasSolutionForCurrentLanguage,
  onFileSelected,
  onSampleSelected,
  onRemoveImage,
  onSolve,
}: PhotoInputPanelProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [heroFailed, setHeroFailed] = useState(false);

  const langOption = getLanguageOption(language);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  const handleSampleClick = (preset: SampleProblemPreset) => {
    const sample = generateSampleProblemImage(preset);
    onSampleSelected(sample);
  };

  return (
    <section
      aria-label="Homework photo input"
      className="h-full bg-white border border-[#DCE2E8] rounded-2xl p-5 sm:p-6 flex flex-col gap-5"
    >
      {/* Hidden native inputs for camera capture and gallery upload */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="Camera photo input"
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="Upload image file input"
      />

      {!selectedImage ? (
        <>
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#14213D] leading-tight text-balance">
              Understand any homework problem in your language
            </h1>
            <p className="text-[15px] leading-relaxed text-[#475569]">
              Snap a clear question from your notebook or textbook. PadhaiDidi breaks it down step by step and reads it aloud.
            </p>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] aspect-[4/3] bg-[#EEF2F6]">
            {!heroFailed ? (
              <img
                src={HERO_NOTEBOOK_IMAGE}
                alt="Open student notebook with handwritten math equations, a teal pen, pencil, and ruler"
                referrerPolicy="no-referrer"
                onError={() => setHeroFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#475569]">
                <Camera className="w-10 h-10 text-[#0F766E] mb-2" strokeWidth={1.6} />
                <p className="text-sm font-medium text-[#14213D]">Ready for your homework photo</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] active:scale-[0.99] text-white text-[15px] font-semibold flex items-center justify-center gap-2.5 transition-all whitespace-nowrap"
            >
              <Camera className="w-5 h-5 shrink-0" strokeWidth={2} />
              <span>Take a photo of your homework</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] active:scale-[0.99] text-[#14213D] border border-[#CBD5E1] text-[15px] font-semibold flex items-center justify-center gap-2.5 transition-all whitespace-nowrap"
            >
              <ImagePlus className="w-5 h-5 shrink-0 text-[#0F766E]" strokeWidth={2} />
              <span>Upload image</span>
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[#52607A]">
            Works best with clear photos of printed or handwritten problems. Photos are processed once and never stored.
          </p>

          <div className="pt-4 border-t border-[#E6EBF0] space-y-2.5">
            <p className="text-xs font-medium text-[#52607A]">
              No photo handy? Try a sample problem:
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PROBLEMS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSampleClick(preset)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#1E293B] text-xs font-medium transition-colors whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14213D]">
                Your homework photo
              </h2>
              <p className="text-xs text-[#64748B] font-mono tabular-nums mt-0.5">
                {selectedImage.width} × {selectedImage.height} px · {formatBytes(selectedImage.sizeBytes)}
              </p>
            </div>
            <button
              type="button"
              onClick={onRemoveImage}
              disabled={isLoading}
              aria-label="Remove photo"
              className="min-h-[44px] min-w-[44px] px-3 rounded-lg text-sm font-medium text-[#64748B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Remove</span>
            </button>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-[#DCE2E8] bg-[#F8FAFC] flex items-center justify-center max-h-[360px]">
            <img
              src={selectedImage.dataUrl}
              alt="Preview of the selected homework problem"
              className="w-full max-h-[360px] object-contain"
            />
          </div>

          <button
            type="button"
            onClick={onSolve}
            disabled={isLoading}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] active:scale-[0.99] text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-65 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <BookOpenCheck className="w-4 h-4 shrink-0" />
            <span>
              {isLoading
                ? 'PadhaiDidi is thinking...'
                : hasSolutionForCurrentLanguage
                  ? 'Solve again'
                  : `Solve in ${langOption.englishName}`}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              disabled={isLoading}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#334155] text-sm font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Retake</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#334155] text-sm font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <ImagePlus className="w-4 h-4 shrink-0" />
              <span>Change image</span>
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[#52607A]">
            Works best with clear photos of printed or handwritten problems.
          </p>
        </div>
      )}
    </section>
  );
}

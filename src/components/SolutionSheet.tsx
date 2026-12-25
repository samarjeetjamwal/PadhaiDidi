import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AppPhase,
  HomeworkSolution,
  LanguageCode,
  SolutionStep,
  SpeechState,
} from '../types';
import { getLanguageOption, LOCALIZED_STRINGS } from '../utils/languages';

const EMPTY_SHEET_IMAGE = '/src/assets/images/empty_sheet_guide_1798187440989.jpg';

interface SolutionSheetProps {
  phase: AppPhase;
  language: LanguageCode;
  solution: HomeworkSolution | null;
  errorMessage: string | null;
  speechState: SpeechState;
  speechSupported: boolean;
  fallbackNotice: string | null;
  onSpeakStep: (step: SolutionStep, language: LanguageCode) => void;
  onSpeakAll: (solution: HomeworkSolution) => void;
  onStopSpeech: () => void;
  onRetry: () => void;
  onReset: () => void;
}

export function SolutionSheet({
  phase,
  language,
  solution,
  errorMessage,
  speechState,
  speechSupported,
  fallbackNotice,
  onSpeakStep,
  onSpeakAll,
  onStopSpeech,
  onRetry,
  onReset,
}: SolutionSheetProps) {
  const [guideImgFailed, setGuideImgFailed] = useState(false);

  const activeLang = solution?.language_used ?? language;
  const strings = LOCALIZED_STRINGS[activeLang] ?? LOCALIZED_STRINGS.en;
  const langOption = getLanguageOption(activeLang);
  const isSpeakingAll = speechState.mode === 'all';

  return (
    <section
      aria-label="Homework solution"
      aria-live="polite"
      className="h-full bg-white border border-[#DCE2E8] rounded-2xl p-5 sm:p-6 min-h-[360px] flex flex-col justify-between"
    >
      {phase === 'idle' && (
        <div className="my-auto py-4 sm:py-8 flex flex-col items-start gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 w-full">
            <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F1F5F9]">
              {!guideImgFailed ? (
                <img
                  src={EMPTY_SHEET_IMAGE}
                  alt="Folded notebook sheet with brass paperclip, magnifying lens, and teal bookmark ribbon"
                  referrerPolicy="no-referrer"
                  onError={() => setGuideImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#0F766E]">
                  <BookOpen className="w-8 h-8" strokeWidth={1.6} />
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#14213D]">
                Your step-by-step sheet appears here
              </h2>
              <p className="text-sm leading-relaxed text-[#52607A] max-w-md">
                Built for Class 6–10 math, science, and English problems with simple explanations and voice reading.
              </p>
            </div>
          </div>

          <ol className="w-full divide-y divide-[#EDF1F5] border-t border-b border-[#EDF1F5]">
            {[
              {
                num: '01',
                title: 'Choose your language',
                detail: 'Pick Hindi, Tamil, Telugu, or English above.',
              },
              {
                num: '02',
                title: 'Take or upload a clear photo',
                detail: 'Printed textbooks and neat handwritten notebook pages both work.',
              },
              {
                num: '03',
                title: 'Read or listen step by step',
                detail: 'Tap the speaker icon on any step, or play the full solution aloud.',
              },
            ].map((item) => (
              <li key={item.num} className="py-3.5 flex items-baseline gap-4">
                <span className="font-mono text-xs font-medium text-[#0F766E] tabular-nums shrink-0">
                  {item.num}
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#14213D]">{item.title}</p>
                  <p className="text-sm text-[#52607A]">{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {phase === 'preview' && (
        <div className="my-auto py-10 text-center max-w-sm mx-auto space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center text-[#0F766E]">
            <BookOpen className="w-6 h-6" strokeWidth={1.8} />
          </div>
          <h2 className="font-display text-xl font-bold text-[#14213D]">
            Ready to solve
          </h2>
          <p className="text-sm leading-relaxed text-[#52607A]">
            Check that the question is sharp and readable in the preview, then tap{' '}
            <span className="font-semibold text-[#14213D]">
              Solve in {getLanguageOption(language).englishName}
            </span>
            .
          </p>
        </div>
      )}

      {phase === 'loading' && (
        <div className="my-auto py-12 max-w-md mx-auto w-full text-center space-y-5">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-[#14213D]">
              PadhaiDidi is thinking...
            </h2>
            <p className="text-sm text-[#52607A]">
              {LOCALIZED_STRINGS[language].thinkingSubtitle}
            </p>
          </div>
          <div className="w-full h-1.5 bg-[#E6ECEF] rounded-full overflow-hidden">
            <div className="thinking-bar h-full w-1/3 bg-[#0F766E] rounded-full" />
          </div>
        </div>
      )}

      {phase === 'error' && (
        <div className="my-auto py-10 max-w-md mx-auto text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center text-[#B91C1C]">
            <AlertCircle className="w-6 h-6" strokeWidth={1.8} />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-[#14213D]">
              Let’s try that again
            </h2>
            <p className="text-sm leading-relaxed text-[#475569]">
              {errorMessage || 'Could not find a homework problem. Try a clearer photo.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D5E58] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={onReset}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#334155] text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Choose another photo
            </button>
          </div>
        </div>
      )}

      {phase === 'results' && solution && (
        <div className="flex flex-col gap-6">
          {/* Quiet unboxed metadata header */}
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E6EBF0]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#52607A] flex-wrap">
              <span className="text-[#0F766E] font-semibold">
                {strings.subjectNames[solution.detected_subject]}
              </span>
              <span aria-hidden="true">·</span>
              <span>{langOption.englishName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {solution.steps.length} {solution.steps.length === 1 ? 'step' : 'steps'}
              </span>
            </div>
            {speechState.mode !== 'idle' && (
              <button
                type="button"
                onClick={onStopSpeech}
                className="text-xs font-semibold text-[#B45309] hover:text-[#92400E] whitespace-nowrap shrink-0"
              >
                Stop audio
              </button>
            )}
          </div>

          {/* Extracted problem */}
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-1.5">
            <p className="text-xs font-medium text-[#64748B]">{strings.problemLabel}</p>
            <p className="text-[15px] sm:text-base font-medium text-[#14213D] leading-relaxed whitespace-pre-wrap">
              {solution.problem_text}
            </p>
          </div>

          {/* Numbered steps */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#14213D]">
              {strings.stepsLabel}
            </h2>

            <ol className="space-y-3">
              {solution.steps.map((step) => {
                const isThisStepActive =
                  (speechState.mode === 'step' && speechState.stepNumber === step.step_number) ||
                  (speechState.mode === 'all' && speechState.currentStepNumber === step.step_number);

                return (
                  <li
                    key={step.step_number}
                    className={`rounded-xl border p-4 transition-colors ${
                      isThisStepActive
                        ? 'bg-[#F0FDFA] border-[#0F766E]'
                        : 'bg-white border-[#E2E8F0]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 w-7 h-7 rounded-lg font-mono text-xs font-semibold tabular-nums flex items-center justify-center shrink-0 ${
                            isThisStepActive
                              ? 'bg-[#0F766E] text-white'
                              : 'bg-[#F1F5F9] text-[#334155]'
                          }`}
                        >
                          {step.step_number}
                        </span>
                        <div className="space-y-1 min-w-0">
                          {isThisStepActive && (
                            <p className="text-xs font-semibold text-[#0F766E]">
                              Reading aloud...
                            </p>
                          )}
                          <p className="text-[15px] sm:text-base leading-relaxed text-[#14213D]">
                            {step.explanation}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSpeakStep(step, solution.language_used)}
                        disabled={!speechSupported}
                        aria-label={
                          isThisStepActive
                            ? `Stop reading step ${step.step_number}`
                            : `Read aloud step ${step.step_number}`
                        }
                        className={`min-h-[44px] min-w-[44px] px-2.5 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold shrink-0 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap ${
                          isThisStepActive
                            ? 'bg-[#0F766E] border-[#0F766E] text-white'
                            : 'bg-white border-[#DCE2E8] text-[#334155] hover:border-[#0F766E] hover:text-[#0F766E]'
                        }`}
                      >
                        {isThisStepActive ? (
                          <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                        ) : (
                          <Volume2 className="w-4 h-4 shrink-0" />
                        )}
                        <span className="hidden sm:inline">
                          {isThisStepActive ? strings.stopReading : strings.readAloud}
                        </span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Highlighted Final Answer */}
          {solution.final_answer && (
            <div
              className={`rounded-xl border p-4 sm:p-5 space-y-1.5 transition-colors ${
                speechState.mode === 'all' && speechState.speakingAnswer
                  ? 'bg-[#FEF3C7] border-[#D97706]'
                  : 'bg-[#FFFBEB] border-[#FDE68A]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#92400E]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{strings.finalAnswerLabel}</span>
              </div>
              <p className="font-display text-xl sm:text-2xl font-bold text-[#14213D] leading-snug break-words">
                {solution.final_answer}
              </p>
            </div>
          )}

          {/* Voice availability fallback notice */}
          {(!speechSupported || fallbackNotice) && (
            <div className="flex items-start gap-2 text-xs text-[#64748B] leading-relaxed">
              <VolumeX className="w-4 h-4 shrink-0 mt-0.5 text-[#94A3B8]" />
              <p>
                {!speechSupported
                  ? 'Your browser does not support built-in voice playback. You can still read all steps above.'
                  : fallbackNotice}
              </p>
            </div>
          )}

          {/* Bottom sequential voice action */}
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onSpeakAll(solution)}
              disabled={!speechSupported}
              className={`flex-1 min-h-[48px] px-5 py-3 rounded-xl text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
                isSpeakingAll
                  ? 'bg-[#B45309] hover:bg-[#92400E] text-white'
                  : 'bg-[#0F766E] hover:bg-[#0D5E58] text-white'
              }`}
            >
              {isSpeakingAll ? (
                <>
                  <Square className="w-4 h-4 fill-current shrink-0" />
                  <span>{strings.stopAll}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-5 h-5 shrink-0" />
                  <span>{strings.readAllSteps}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

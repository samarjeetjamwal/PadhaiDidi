export type LanguageCode = 'hi' | 'ta' | 'te' | 'en';

export type SubjectType = 'math' | 'science' | 'english';

export interface SolutionStep {
  step_number: number;
  explanation: string;
}

export interface HomeworkSolution {
  detected_subject: SubjectType;
  problem_text: string;
  steps: SolutionStep[];
  final_answer: string;
  language_used: LanguageCode;
}

export interface SelectedImage {
  dataUrl: string;
  base64: string;
  mimeType: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  sizeBytes: number;
  name: string;
}

export type AppPhase = 'idle' | 'preview' | 'loading' | 'results' | 'error';

export type SpeechState =
  | { mode: 'idle' }
  | { mode: 'step'; stepNumber: number }
  | { mode: 'all'; currentStepNumber: number | null; speakingAnswer: boolean };

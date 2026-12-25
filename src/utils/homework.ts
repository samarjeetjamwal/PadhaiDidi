import type { HomeworkSolution, LanguageCode, SubjectType } from '../types';
import { getLanguageOption, LOCALIZED_STRINGS } from './languages';

export const MAX_IMAGE_LONG_EDGE = 1024;
export const NO_PROBLEM_MESSAGE = 'Could not find a homework problem. Try a clearer photo.';

export interface ImageDimensions {
  width: number;
  height: number;
}

/**
 * Computes resized dimensions keeping aspect ratio and clamping the long edge
 * to maxLongEdge without upscaling smaller images.
 */
export function computeResizedDimensions(
  originalWidth: number,
  originalHeight: number,
  maxLongEdge: number = MAX_IMAGE_LONG_EDGE
): ImageDimensions {
  if (originalWidth <= 0 || originalHeight <= 0 || maxLongEdge <= 0) {
    throw new Error('Image dimensions and maxLongEdge must be positive numbers.');
  }

  const longEdge = Math.max(originalWidth, originalHeight);
  if (longEdge <= maxLongEdge) {
    return {
      width: Math.round(originalWidth),
      height: Math.round(originalHeight),
    };
  }

  const scale = maxLongEdge / longEdge;
  return {
    width: Math.max(1, Math.round(originalWidth * scale)),
    height: Math.max(1, Math.round(originalHeight * scale)),
  };
}

/**
 * Extracts MIME type and raw base64 payload from a Data URL.
 */
export function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = /^data:([^;,]+);base64,(.+)$/s.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Invalid image data URL.');
  }
  return {
    mimeType: match[1].toLowerCase(),
    base64: match[2],
  };
}

/**
 * Formats byte size into a compact human-readable string (e.g. "142 KB").
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 KB';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

/**
 * Estimates decoded binary byte size from a base64 string.
 */
export function estimateBase64Bytes(base64: string): number {
  const clean = base64.replace(/\s+/g, '');
  if (!clean) return 0;
  let padding = 0;
  if (clean.endsWith('==')) padding = 2;
  else if (clean.endsWith('=')) padding = 1;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

/**
 * Validates and normalizes the JSON payload returned by /api/solve or worker.js.
 */
export function validateSolutionPayload(payload: unknown): HomeworkSolution {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Unexpected response format.');
  }
  const obj = payload as Record<string, unknown>;

  const problemText = typeof obj.problem_text === 'string' ? obj.problem_text.trim() : '';
  const finalAnswer = typeof obj.final_answer === 'string' ? obj.final_answer.trim() : '';
  const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];

  const steps = rawSteps
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const stepObj = item as Record<string, unknown>;
      const explanation = typeof stepObj.explanation === 'string' ? stepObj.explanation.trim() : '';
      if (!explanation) return null;
      const rawNum = stepObj.step_number;
      const stepNumber =
        typeof rawNum === 'number' && Number.isInteger(rawNum) && rawNum > 0
          ? rawNum
          : idx + 1;
      return { step_number: stepNumber, explanation };
    })
    .filter((s): s is { step_number: number; explanation: string } => s !== null);

  if (!problemText || steps.length === 0) {
    throw new Error(NO_PROBLEM_MESSAGE);
  }

  const subjectRaw = typeof obj.detected_subject === 'string' ? obj.detected_subject.toLowerCase() : 'math';
  const detectedSubject: SubjectType =
    subjectRaw === 'science' || subjectRaw === 'english' ? subjectRaw : 'math';

  const langRaw = typeof obj.language_used === 'string' ? obj.language_used.toLowerCase() : 'hi';
  const languageUsed: LanguageCode =
    langRaw === 'hi' || langRaw === 'ta' || langRaw === 'te' || langRaw === 'en' ? langRaw : 'hi';

  return {
    detected_subject: detectedSubject,
    problem_text: problemText,
    steps,
    final_answer: finalAnswer,
    language_used: languageUsed,
  };
}

export interface MinimalVoice {
  lang: string;
  name: string;
  localService?: boolean;
}

export interface SelectedVoiceResult<T extends MinimalVoice = MinimalVoice> {
  voice: T | null;
  speechLang: string;
  isFallback: boolean;
}

/**
 * Picks the best matching browser SpeechSynthesis voice for the selected Indian
 * language, falling back gracefully to an English voice if unavailable.
 */
export function selectBestVoice<T extends MinimalVoice>(
  voices: T[],
  desiredLanguage: LanguageCode
): SelectedVoiceResult<T> {
  const option = getLanguageOption(desiredLanguage);
  const targetLang = option.speechLang; // e.g. hi-IN
  const targetLower = targetLang.toLowerCase();
  const basePrefix = targetLower.split('-')[0]; // e.g. hi

  const exactMatch = voices.find((v) => v.lang.toLowerCase() === targetLower);
  if (exactMatch) {
    return { voice: exactMatch, speechLang: exactMatch.lang, isFallback: false };
  }

  const prefixMatch = voices.find((v) => {
    const lang = v.lang.toLowerCase();
    return lang === basePrefix || lang.startsWith(`${basePrefix}-`) || lang.startsWith(`${basePrefix}_`);
  });
  if (prefixMatch) {
    return { voice: prefixMatch, speechLang: prefixMatch.lang, isFallback: false };
  }

  if (desiredLanguage === 'en') {
    const enMatch = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    return {
      voice: enMatch ?? null,
      speechLang: enMatch ? enMatch.lang : 'en-IN',
      isFallback: false,
    };
  }

  // Fallback to English voice (preferring en-IN if installed).
  const enIndia = voices.find((v) => v.lang.toLowerCase() === 'en-in');
  const enAny = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  const fallbackVoice = enIndia ?? enAny ?? null;

  return {
    voice: fallbackVoice,
    speechLang: fallbackVoice ? fallbackVoice.lang : 'en-US',
    isFallback: true,
  };
}

export interface SpeechQueueItem {
  text: string;
  stepNumber: number | null;
  isFinalAnswer: boolean;
}

/**
 * Builds the sequential reading queue for "Read all steps" so UI can highlight
 * the exact step currently being spoken.
 */
export function buildSpeechQueue(solution: HomeworkSolution): SpeechQueueItem[] {
  const strings = LOCALIZED_STRINGS[solution.language_used] ?? LOCALIZED_STRINGS.en;
  const items: SpeechQueueItem[] = solution.steps.map((step) => ({
    text: `${strings.stepPrefix} ${step.step_number}. ${stripMarkdownForSpeech(step.explanation)}`,
    stepNumber: step.step_number,
    isFinalAnswer: false,
  }));

  if (solution.final_answer.trim()) {
    items.push({
      text: `${strings.finalAnswerSpeechPrefix} ${stripMarkdownForSpeech(solution.final_answer)}`,
      stepNumber: null,
      isFinalAnswer: true,
    });
  }

  return items;
}

/**
 * Strips stray markdown characters so browser TTS reads cleanly.
 */
export function stripMarkdownForSpeech(input: string): string {
  return input
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

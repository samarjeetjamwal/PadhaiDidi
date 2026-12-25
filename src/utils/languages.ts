import type { LanguageCode, SubjectType } from '../types';

export interface LanguageOption {
  code: LanguageCode;
  englishName: string;
  nativeName: string;
  speechLang: string;
  shortLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'hi',
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    speechLang: 'hi-IN',
    shortLabel: 'HI',
  },
  {
    code: 'ta',
    englishName: 'Tamil',
    nativeName: 'தமிழ்',
    speechLang: 'ta-IN',
    shortLabel: 'TA',
  },
  {
    code: 'te',
    englishName: 'Telugu',
    nativeName: 'తెలుగు',
    speechLang: 'te-IN',
    shortLabel: 'TE',
  },
  {
    code: 'en',
    englishName: 'English',
    nativeName: 'English',
    speechLang: 'en-IN',
    shortLabel: 'EN',
  },
];

export const LANGUAGE_MAP: Record<LanguageCode, LanguageOption> = {
  hi: LANGUAGE_OPTIONS[0],
  ta: LANGUAGE_OPTIONS[1],
  te: LANGUAGE_OPTIONS[2],
  en: LANGUAGE_OPTIONS[3],
};

export interface LocalizedStrings {
  subjectNames: Record<SubjectType, string>;
  problemLabel: string;
  stepsLabel: string;
  stepPrefix: string;
  finalAnswerLabel: string;
  readAloud: string;
  stopReading: string;
  readAllSteps: string;
  stopAll: string;
  finalAnswerSpeechPrefix: string;
  thinkingTitle: string;
  thinkingSubtitle: string;
}

export const LOCALIZED_STRINGS: Record<LanguageCode, LocalizedStrings> = {
  hi: {
    subjectNames: {
      math: 'Math · गणित',
      science: 'Science · विज्ञान',
      english: 'English · अंग्रेज़ी',
    },
    problemLabel: 'Extracted problem',
    stepsLabel: 'Step-by-step explanation',
    stepPrefix: 'चरण',
    finalAnswerLabel: 'Final answer',
    readAloud: 'Read aloud',
    stopReading: 'Stop',
    readAllSteps: 'Read all steps',
    stopAll: 'Stop reading',
    finalAnswerSpeechPrefix: 'अंतिम उत्तर:',
    thinkingTitle: 'PadhaiDidi is thinking...',
    thinkingSubtitle: 'Reading your photo and preparing a simple Hindi explanation.',
  },
  ta: {
    subjectNames: {
      math: 'Math · கணிதம்',
      science: 'Science · அறிவியல்',
      english: 'English · ஆங்கிலம்',
    },
    problemLabel: 'Extracted problem',
    stepsLabel: 'Step-by-step explanation',
    stepPrefix: 'படி',
    finalAnswerLabel: 'Final answer',
    readAloud: 'Read aloud',
    stopReading: 'Stop',
    readAllSteps: 'Read all steps',
    stopAll: 'Stop reading',
    finalAnswerSpeechPrefix: 'இறுதி விடை:',
    thinkingTitle: 'PadhaiDidi is thinking...',
    thinkingSubtitle: 'Reading your photo and preparing a simple Tamil explanation.',
  },
  te: {
    subjectNames: {
      math: 'Math · గణితం',
      science: 'Science · విజ్ఞాన శాస్త్రం',
      english: 'English · ఆంగ్లం',
    },
    problemLabel: 'Extracted problem',
    stepsLabel: 'Step-by-step explanation',
    stepPrefix: 'దశ',
    finalAnswerLabel: 'Final answer',
    readAloud: 'Read aloud',
    stopReading: 'Stop',
    readAllSteps: 'Read all steps',
    stopAll: 'Stop reading',
    finalAnswerSpeechPrefix: 'తుది సమాధానం:',
    thinkingTitle: 'PadhaiDidi is thinking...',
    thinkingSubtitle: 'Reading your photo and preparing a simple Telugu explanation.',
  },
  en: {
    subjectNames: {
      math: 'Math',
      science: 'Science',
      english: 'English',
    },
    problemLabel: 'Extracted problem',
    stepsLabel: 'Step-by-step explanation',
    stepPrefix: 'Step',
    finalAnswerLabel: 'Final answer',
    readAloud: 'Read aloud',
    stopReading: 'Stop',
    readAllSteps: 'Read all steps',
    stopAll: 'Stop reading',
    finalAnswerSpeechPrefix: 'Final answer:',
    thinkingTitle: 'PadhaiDidi is thinking...',
    thinkingSubtitle: 'Reading your photo and preparing a simple step-by-step explanation.',
  },
};

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGE_MAP[code] ?? LANGUAGE_MAP.hi;
}

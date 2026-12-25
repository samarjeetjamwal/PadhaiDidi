import { useCallback, useEffect, useRef, useState } from 'react';
import type { HomeworkSolution, LanguageCode, SolutionStep, SpeechState } from '../types';
import {
  buildSpeechQueue,
  selectBestVoice,
  stripMarkdownForSpeech,
} from '../utils/homework';
import { getLanguageOption } from '../utils/languages';

interface UseSpeechReaderResult {
  speechState: SpeechState;
  isSupported: boolean;
  fallbackNotice: string | null;
  speakStep: (step: SolutionStep, language: LanguageCode) => void;
  speakAll: (solution: HomeworkSolution) => void;
  stop: () => void;
}

export function useSpeechReader(): UseSpeechReaderResult {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function';

  const [speechState, setSpeechState] = useState<SpeechState>({ mode: 'idle' });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  // Tracks cancelled/stale playback chains so onend callbacks never collide.
  const playbackTokenRef = useRef(0);

  useEffect(() => {
    if (!isSupported) return;
    const synth = window.speechSynthesis;

    const loadVoices = () => {
      const list = synth.getVoices();
      if (list && list.length > 0) {
        setVoices(list);
      }
    };

    loadVoices();
    synth.addEventListener('voiceschanged', loadVoices);
    return () => {
      synth.removeEventListener('voiceschanged', loadVoices);
      playbackTokenRef.current += 1;
      synth.cancel();
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    playbackTokenRef.current += 1;
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeechState({ mode: 'idle' });
  }, [isSupported]);

  const resolveVoice = useCallback(
    (language: LanguageCode) => {
      const availableVoices =
        voices.length > 0
          ? voices
          : isSupported
            ? window.speechSynthesis.getVoices()
            : [];
      const selected = selectBestVoice(availableVoices, language);
      const langOption = getLanguageOption(language);

      if (selected.isFallback) {
        setFallbackNotice(
          `${langOption.englishName} voice is not installed on this device, so reading uses an English voice.`
        );
      } else {
        setFallbackNotice(null);
      }
      return selected;
    },
    [isSupported, voices]
  );

  const speakStep = useCallback(
    (step: SolutionStep, language: LanguageCode) => {
      if (!isSupported) {
        setFallbackNotice('Voice playback is not supported in this browser.');
        return;
      }

      const synth = window.speechSynthesis;
      if (speechState.mode === 'step' && speechState.stepNumber === step.step_number) {
        stop();
        return;
      }

      const token = ++playbackTokenRef.current;
      synth.cancel();

      const { voice, speechLang } = resolveVoice(language);
      const utterance = new SpeechSynthesisUtterance(stripMarkdownForSpeech(step.explanation));
      utterance.lang = speechLang;
      if (voice) utterance.voice = voice;
      utterance.rate = 0.94;

      utterance.onend = () => {
        if (playbackTokenRef.current === token) {
          setSpeechState({ mode: 'idle' });
        }
      };
      utterance.onerror = () => {
        if (playbackTokenRef.current === token) {
          setSpeechState({ mode: 'idle' });
        }
      };

      setSpeechState({ mode: 'step', stepNumber: step.step_number });
      synth.speak(utterance);
    },
    [isSupported, resolveVoice, speechState, stop]
  );

  const speakAll = useCallback(
    (solution: HomeworkSolution) => {
      if (!isSupported) {
        setFallbackNotice('Voice playback is not supported in this browser.');
        return;
      }

      if (speechState.mode === 'all') {
        stop();
        return;
      }

      const synth = window.speechSynthesis;
      const token = ++playbackTokenRef.current;
      synth.cancel();

      const { voice, speechLang } = resolveVoice(solution.language_used);
      const queue = buildSpeechQueue(solution);
      if (queue.length === 0) return;

      const speakIndex = (index: number) => {
        if (playbackTokenRef.current !== token) return;
        if (index >= queue.length) {
          setSpeechState({ mode: 'idle' });
          return;
        }

        const item = queue[index];
        const utterance = new SpeechSynthesisUtterance(item.text);
        utterance.lang = speechLang;
        if (voice) utterance.voice = voice;
        utterance.rate = 0.94;

        utterance.onend = () => {
          if (playbackTokenRef.current === token) {
            speakIndex(index + 1);
          }
        };
        utterance.onerror = () => {
          if (playbackTokenRef.current === token) {
            setSpeechState({ mode: 'idle' });
          }
        };

        setSpeechState({
          mode: 'all',
          currentStepNumber: item.stepNumber,
          speakingAnswer: item.isFinalAnswer,
        });
        synth.speak(utterance);
      };

      speakIndex(0);
    },
    [isSupported, resolveVoice, speechState.mode, stop]
  );

  return {
    speechState,
    isSupported,
    fallbackNotice,
    speakStep,
    speakAll,
    stop,
  };
}

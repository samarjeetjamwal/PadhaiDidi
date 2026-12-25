import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSpeechQueue,
  computeResizedDimensions,
  estimateBase64Bytes,
  formatBytes,
  NO_PROBLEM_MESSAGE,
  parseDataUrl,
  selectBestVoice,
  stripMarkdownForSpeech,
  validateSolutionPayload,
} from './homework';

test('computeResizedDimensions scales landscape image to max 1024px long edge', () => {
  assert.deepEqual(computeResizedDimensions(4032, 3024, 1024), {
    width: 1024,
    height: 768,
  });
});

test('computeResizedDimensions scales portrait image to max 1024px long edge', () => {
  assert.deepEqual(computeResizedDimensions(1500, 3000, 1024), {
    width: 512,
    height: 1024,
  });
});

test('computeResizedDimensions does not upscale images smaller than 1024px', () => {
  assert.deepEqual(computeResizedDimensions(800, 600, 1024), {
    width: 800,
    height: 600,
  });
});

test('computeResizedDimensions rejects non-positive dimensions', () => {
  assert.throws(() => computeResizedDimensions(0, 500));
});

test('parseDataUrl extracts mime type and base64 payload', () => {
  const parsed = parseDataUrl('data:image/JPEG;base64,aGVsbG8=');
  assert.equal(parsed.mimeType, 'image/jpeg');
  assert.equal(parsed.base64, 'aGVsbG8=');
  assert.equal(estimateBase64Bytes(parsed.base64), 5);
  assert.equal(formatBytes(2048), '2 KB');
});

test('validateSolutionPayload normalizes valid Gemini JSON response', () => {
  const result = validateSolutionPayload({
    detected_subject: 'science',
    problem_text: 'Find V if I = 2A and R = 5Ω',
    steps: [
      { step_number: 1, explanation: 'Use Ohm law: V = I × R.' },
      { step_number: 2, explanation: 'Multiply 2 by 5 to get 10.' },
    ],
    final_answer: '10 V',
    language_used: 'hi',
  });
  assert.equal(result.detected_subject, 'science');
  assert.equal(result.language_used, 'hi');
  assert.equal(result.steps.length, 2);
  assert.equal(result.final_answer, '10 V');
});

test('validateSolutionPayload throws user-friendly message when no problem found', () => {
  assert.throws(
    () =>
      validateSolutionPayload({
        detected_subject: 'math',
        problem_text: '',
        steps: [],
        final_answer: '',
        language_used: 'en',
      }),
    new RegExp(NO_PROBLEM_MESSAGE)
  );
});

test('selectBestVoice picks exact Indian language voice when installed', () => {
  const voices = [
    { name: 'Google US English', lang: 'en-US' },
    { name: 'Lekha', lang: 'hi-IN' },
    { name: 'Vani', lang: 'ta-IN' },
  ];
  const res = selectBestVoice(voices, 'ta');
  assert.equal(res.voice?.name, 'Vani');
  assert.equal(res.speechLang, 'ta-IN');
  assert.equal(res.isFallback, false);
});

test('selectBestVoice falls back to English when requested language is unavailable', () => {
  const voices = [
    { name: 'Samantha', lang: 'en-US' },
    { name: 'Rishi', lang: 'en-IN' },
  ];
  const res = selectBestVoice(voices, 'te');
  assert.equal(res.voice?.name, 'Rishi');
  assert.equal(res.speechLang, 'en-IN');
  assert.equal(res.isFallback, true);
});

test('buildSpeechQueue includes numbered steps followed by final answer', () => {
  const queue = buildSpeechQueue({
    detected_subject: 'math',
    problem_text: '2x = 10',
    steps: [
      { step_number: 1, explanation: '**Divide** both sides by 2.' },
      { step_number: 2, explanation: 'So x = 5.' },
    ],
    final_answer: 'x = 5',
    language_used: 'en',
  });
  assert.equal(queue.length, 3);
  assert.equal(queue[0].stepNumber, 1);
  assert.equal(queue[0].text, 'Step 1. Divide both sides by 2.');
  assert.equal(queue[2].isFinalAnswer, true);
  assert.equal(queue[2].text, 'Final answer: x = 5');
});

test('stripMarkdownForSpeech cleans formatting characters', () => {
  assert.equal(stripMarkdownForSpeech('### **Area** = `l × w`'), 'Area = l × w');
});

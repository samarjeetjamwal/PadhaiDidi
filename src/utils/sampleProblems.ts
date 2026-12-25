import type { SelectedImage, SubjectType } from '../types';
import { estimateBase64Bytes, parseDataUrl } from './homework';

export interface SampleProblemPreset {
  id: string;
  label: string;
  subject: SubjectType;
  heading: string;
  lines: string[];
  footer: string;
}

export const SAMPLE_PROBLEMS: SampleProblemPreset[] = [
  {
    id: 'linear-eq',
    label: 'Class 8 Math',
    subject: 'math',
    heading: 'Q1. Solve for x:',
    lines: ['3x - 7 = 14', '', 'Find the value of x and', 'check your answer.'],
    footer: 'Algebra · Linear Equations',
  },
  {
    id: 'ohms-law',
    label: 'Class 10 Science',
    subject: 'science',
    heading: 'Q2. Electricity:',
    lines: [
      'A bulb connected to a 12 V battery',
      'draws a current of 2 A.',
      'Calculate the resistance (R)',
      'of the bulb using Ohm’s law.',
    ],
    footer: 'Physics · V = I × R',
  },
  {
    id: 'passive-voice',
    label: 'Class 7 English',
    subject: 'english',
    heading: 'Q3. Change to passive voice:',
    lines: [
      '"Riya painted a beautiful',
      'poster for the school fair."',
      '',
      'Write the sentence in passive voice.',
    ],
    footer: 'Grammar · Active & Passive',
  },
];

/**
 * Renders a crisp ruled-notebook photo of a sample homework problem on a
 * canvas so it flows through the real resize -> Gemini Vision pipeline.
 */
export function generateSampleProblemImage(preset: SampleProblemPreset): SelectedImage {
  const width = 960;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not generate sample problem image.');
  }

  // Soft notebook paper background
  ctx.fillStyle = '#FDFDFB';
  ctx.fillRect(0, 0, width, height);

  // Horizontal ruled lines
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  for (let y = 110; y < height - 40; y += 54) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(width - 40, y);
    ctx.stroke();
  }

  // Classic red notebook margin line
  ctx.strokeStyle = '#F2B8B5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(118, 0);
  ctx.lineTo(118, height);
  ctx.stroke();

  // Header metadata
  ctx.fillStyle = '#64748B';
  ctx.font = '500 22px "IBM Plex Mono", monospace';
  ctx.fillText(preset.footer, 148, 76);

  // Question heading
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(preset.heading, 148, 168);

  // Problem body lines
  ctx.fillStyle = '#1E3A8A';
  ctx.font = '500 40px "Plus Jakarta Sans", system-ui, sans-serif';
  let lineY = 258;
  for (const line of preset.lines) {
    if (line.trim()) {
      ctx.fillText(line, 148, lineY);
    }
    lineY += 66;
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  const { mimeType, base64 } = parseDataUrl(dataUrl);

  return {
    dataUrl,
    base64,
    mimeType,
    width,
    height,
    originalWidth: width,
    originalHeight: height,
    sizeBytes: estimateBase64Bytes(base64),
    name: `${preset.id}.jpg`,
  };
}

import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const LANGUAGE_NAMES = {
  hi: 'Hindi (हिन्दी, written in Devanagari script)',
  ta: 'Tamil (தமிழ், written in Tamil script)',
  te: 'Telugu (తెలుగు, written in Telugu script)',
  en: 'simple Indian English (Latin script)',
};

const LANGUAGE_SCRIPT_RULES = {
  hi: 'Write EVERY step explanation and final_answer prose in Hindi using Devanagari script (हिन्दी). Never reply in Tamil, Telugu, or Hinglish.',
  ta: 'Write EVERY step explanation and final_answer prose in Tamil using Tamil script (தமிழ்). Never reply in Hindi or English prose.',
  te: 'Write EVERY step explanation and final_answer prose in Telugu using Telugu script (తెలుగు). Never reply in Hindi or English prose.',
  en: 'Write EVERY step explanation and final_answer prose in simple Indian English using Latin script. Even if the question image is in Hindi, Tamil, Telugu, or another language, explain strictly in English.',
};

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6 MB binary safety cap

const SOLUTION_SCHEMA = {
  type: 'object',
  properties: {
    has_problem: {
      type: 'boolean',
      description:
        'True if a readable homework, math, science, or English question is visible in the image. False otherwise (blurry, blank, unrelated photo).',
    },
    detected_subject: {
      type: 'string',
      enum: ['math', 'science', 'english'],
      description: 'The school subject of the detected problem.',
    },
    problem_text: {
      type: 'string',
      description:
        'Exact extracted problem text from the image (keep numbers, symbols, and formulas accurate). Empty string if has_problem is false.',
    },
    steps: {
      type: 'array',
      description: 'Ordered plain-language step-by-step explanation translated into the target language.',
      items: {
        type: 'object',
        properties: {
          step_number: { type: 'integer' },
          explanation: { type: 'string' },
        },
        required: ['step_number', 'explanation'],
      },
    },
    final_answer: {
      type: 'string',
      description: 'Clear final answer in the target language, keeping math units and symbols exact.',
    },
    language_used: {
      type: 'string',
      enum: ['hi', 'ta', 'te', 'en'],
    },
  },
  required: [
    'has_problem',
    'detected_subject',
    'problem_text',
    'steps',
    'final_answer',
    'language_used',
  ],
};

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const app = express();

// Images are resized client-side to <=1024px JPEG, so 10mb body limit is generous yet bounded.
app.use(express.json({ limit: '10mb' }));

app.post('/api/solve', async (req, res) => {
  try {
    const body = req.body ?? {};
    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : 'image/jpeg';
    const rawLang = typeof body.language === 'string' ? body.language.trim().toLowerCase() : 'hi';
    const language = (
      rawLang === 'hi' || rawLang === 'ta' || rawLang === 'te' || rawLang === 'en'
        ? rawLang
        : 'hi'
    ) as keyof typeof LANGUAGE_NAMES;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Please provide a homework image.' });
    }
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return res.status(400).json({ error: 'Unsupported image format. Please use JPEG, PNG, or WebP.' });
    }
    if (imageBase64.length > MAX_BASE64_LENGTH) {
      return res.status(413).json({ error: 'Image is too large. Please try a smaller photo.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const selectedLanguageLabel = LANGUAGE_NAMES[language];
    const scriptRule = LANGUAGE_SCRIPT_RULES[language];

    const prompt = [
      'The homework problem in the image may be written in ANY language (such as English, Hindi, Tamil, Telugu, Marathi, Kannada, Malayalam, Bengali, Gujarati, Punjabi, Urdu, or mixed scripts).',
      `Read and understand the problem regardless of its input language. Solve this homework problem step by step. Explain each step in simple language suitable for a Class 6-10 student. Write the ENTIRE explanation strictly in ${selectedLanguageLabel}.`,
      '',
      'Rules:',
      `1. STRICT OUTPUT LANGUAGE: ${scriptRule} Do NOT copy the input image language into explanations unless it matches ${selectedLanguageLabel}.`,
      '2. Carefully inspect the image. If there is NO readable homework, math, science, or language question (e.g., blank page, blurry mess, landscape photo, random object), set has_problem to false, steps to [], problem_text to "", and final_answer to "".',
      '3. Keep math equations, numbers, units, and chemical formulas clear and accurate so they read naturally aloud with text-to-speech.',
      '4. Write each step in "steps" as a single friendly, plain-language sentence or two—avoid markdown symbols like ** or ## so voice reading sounds clean.',
      `5. Always set language_used to "${language}".`,
      '6. Keep problem_text faithful to the original text printed or written in the image (do not force-translate problem_text).',
      '7. Never store or refer to external URLs.',
    ].join('\n');

    const requestConfig = {
      system_instruction: `You are PadhaiDidi, a patient, encouraging older sister tutor for Indian Class 6-10 students. Understand questions written in ANY language, and ALWAYS write your step-by-step explanation and final answer strictly in ${selectedLanguageLabel}. Never default to Hindi when another language is requested. No markdown formatting.`,
      input: [
        {
          type: 'image' as const,
          mime_type: mimeType,
          data: imageBase64,
        },
        {
          type: 'text' as const,
          text: prompt,
        },
      ],
      response_format: {
        type: 'text' as const,
        mime_type: 'application/json' as const,
        schema: SOLUTION_SCHEMA,
      },
      // Do NOT retain student homework images server-side: process and discard.
      store: false,
    };

    let interaction;
    try {
      interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        ...requestConfig,
      });
    } catch (primaryErr: unknown) {
      const pStatus =
        typeof primaryErr === 'object' &&
        primaryErr !== null &&
        'status' in primaryErr &&
        typeof primaryErr.status === 'number'
          ? primaryErr.status
          : 500;
      if (pStatus === 503 || pStatus === 504 || pStatus === 500) {
        interaction = await ai.interactions.create({
          model: 'gemini-helium',
          generation_config: { thinking_level: 'low' },
          ...requestConfig,
        });
      } else {
        throw primaryErr;
      }
    }

    const rawText = interaction.output_text?.trim() ?? '';
    if (!rawText) {
      return res.status(502).json({
        error: 'Could not read a response from the solver. Please try again.',
      });
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return res.status(502).json({
        error: 'Solver returned an unreadable format. Please try again.',
      });
    }

    if (!parsed.has_problem || !String(parsed.problem_text ?? '').trim() || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
      return res.status(422).json({
        code: 'NO_PROBLEM_DETECTED',
        error: 'Could not find a homework problem. Try a clearer photo.',
      });
    }

    const detectedSubject = ['math', 'science', 'english'].includes(parsed.detected_subject)
      ? parsed.detected_subject
      : 'math';

    const steps = (parsed.steps as Array<{ step_number?: unknown; explanation?: unknown }>)
      .map((step, index) => ({
        step_number:
          typeof step?.step_number === 'number' && Number.isInteger(step.step_number) && step.step_number > 0
            ? step.step_number
            : index + 1,
        explanation: String(step?.explanation ?? '').trim(),
      }))
      .filter((step) => step.explanation.length > 0);

    if (steps.length === 0) {
      return res.status(422).json({
        code: 'NO_PROBLEM_DETECTED',
        error: 'Could not find a homework problem. Try a clearer photo.',
      });
    }

    return res.json({
      detected_subject: detectedSubject,
      problem_text: String(parsed.problem_text).trim(),
      steps,
      final_answer: String(parsed.final_answer ?? '').trim(),
      language_used: language,
    });
  } catch (err: unknown) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error.';

    if (status === 403 || status === 400 && /api[_ ]?key/i.test(message)) {
      return res.status(503).json({
        error: 'Please check your GEMINI_API_KEY in Settings > Secrets and try again.',
      });
    }
    if (status === 429) {
      return res.status(429).json({
        error: 'Too many requests right now. Please wait a moment and try again.',
      });
    }
    if (status === 503 || status === 504) {
      return res.status(503).json({
        error: 'PadhaiDidi is busy right now. Please try again in a few seconds.',
      });
    }

    console.error('[PadhaiDidi /api/solve error]:', message);
    return res.status(500).json({
      error: 'Something went wrong while solving this photo. Please try again.',
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PadhaiDidi server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PadhaiDidi server:', err);
  process.exit(1);
});

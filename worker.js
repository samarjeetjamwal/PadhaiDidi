/**
 * PadhaiDidi — Cloudflare Worker (and Pages Function backend) proxy for Gemini Vision API.
 *
 * Processes homework images purely in memory (store: false) and discards them.
 * Environment secret required: GEMINI_API_KEY
 * Optional env var: ALLOWED_ORIGIN (defaults to "*")
 */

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

const MAX_BASE64_LENGTH = 8 * 1024 * 1024;
const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-helium';

const SOLUTION_SCHEMA = {
  type: 'object',
  properties: {
    has_problem: { type: 'boolean' },
    detected_subject: {
      type: 'string',
      enum: ['math', 'science', 'english'],
    },
    problem_text: { type: 'string' },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          step_number: { type: 'integer' },
          explanation: { type: 'string' },
        },
        required: ['step_number', 'explanation'],
      },
    },
    final_answer: { type: 'string' },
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

function corsHeaders(env) {
  return {
    'Access-Control-Allow-Origin': env?.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function jsonResponse(payload, status, env) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(env),
    },
  });
}

async function callGemini(model, payload, apiKey, extraConfig) {
  const body = extraConfig ? { model, ...payload, ...extraConfig } : { model, ...payload };
  return fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(body),
  });
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    // Allow static assets fallback if deployed as a Worker with Static Assets ([assets]).
    if (pathname !== '/api/solve' && pathname !== '/') {
      if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
        return env.ASSETS.fetch(request);
      }
      return jsonResponse({ error: 'Not found.' }, 404, env);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    // Safe diagnostic endpoint so you can verify deployment in a browser tab.
    if (request.method === 'GET') {
      if (pathname === '/' && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
        return env.ASSETS.fetch(request);
      }
      return jsonResponse(
        {
          ok: true,
          service: 'padhaididi-solver',
          api_key_configured: Boolean(env.GEMINI_API_KEY),
          model: PRIMARY_MODEL,
        },
        200,
        env
      );
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405, env);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse(
        { error: 'GEMINI_API_KEY is not configured in Cloudflare Environment Variables / Secrets.' },
        503,
        env
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400, env);
    }

    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : 'image/jpeg';
    const rawLang = typeof body.language === 'string' ? body.language.trim().toLowerCase() : 'hi';
    const language = Object.prototype.hasOwnProperty.call(LANGUAGE_NAMES, rawLang) ? rawLang : 'hi';

    if (!imageBase64) {
      return jsonResponse({ error: 'Please provide a homework image.' }, 400, env);
    }
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return jsonResponse({ error: 'Unsupported image format. Please use JPEG, PNG, or WebP.' }, 400, env);
    }
    if (imageBase64.length > MAX_BASE64_LENGTH) {
      return jsonResponse({ error: 'Image is too large. Please try a smaller photo.' }, 413, env);
    }

    const selectedLanguage = LANGUAGE_NAMES[language];
    const scriptRule = LANGUAGE_SCRIPT_RULES[language];
    const prompt = [
      'The homework problem in the image may be written in ANY language (such as English, Hindi, Tamil, Telugu, Marathi, Kannada, Malayalam, Bengali, Gujarati, Punjabi, Urdu, or mixed scripts).',
      `Read and understand the problem regardless of its input language. Solve this homework problem step by step. Explain each step in simple language suitable for a Class 6-10 student. Write the ENTIRE explanation strictly in ${selectedLanguage}.`,
      '',
      'Rules:',
      `1. STRICT OUTPUT LANGUAGE: ${scriptRule} Do NOT copy the input image language into explanations unless it matches ${selectedLanguage}.`,
      '2. If there is NO readable homework, math, science, or language question in the image, set has_problem to false, steps to [], problem_text to "", and final_answer to "".',
      '3. Keep math equations, numbers, units, and chemical formulas clear and accurate for text-to-speech playback.',
      '4. Write each step in plain language with no markdown symbols like ** or ##.',
      `5. Always set language_used to "${language}".`,
      '6. Keep problem_text faithful to the original text printed or written in the image (do not force-translate problem_text).',
    ].join('\n');

    const basePayload = {
      system_instruction: `You are PadhaiDidi, a patient, encouraging older sister tutor for Indian Class 6-10 students. Understand questions written in ANY language, and ALWAYS write your step-by-step explanation and final answer strictly in ${selectedLanguage}. Never default to Hindi when another language is requested. No markdown formatting.`,
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: imageBase64,
        },
        {
          type: 'text',
          text: prompt,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SOLUTION_SCHEMA,
      },
      store: false,
    };

    try {
      let apiRes = await callGemini(PRIMARY_MODEL, basePayload, env.GEMINI_API_KEY);

      if (apiRes.status === 503 || apiRes.status === 504 || apiRes.status === 500) {
        apiRes = await callGemini(FALLBACK_MODEL, basePayload, env.GEMINI_API_KEY, {
          generation_config: { thinking_level: 'low' },
        });
      }

      if (!apiRes.ok) {
        const errPayload = await apiRes.json().catch(() => null);
        const upstreamMsg =
          errPayload &&
          typeof errPayload?.error?.message === 'string' &&
          errPayload.error.message.trim()
            ? errPayload.error.message.trim()
            : `HTTP ${apiRes.status}`;

        if (apiRes.status === 429) {
          return jsonResponse(
            { error: 'Too many requests right now. Please wait a moment and try again.' },
            429,
            env
          );
        }
        if (apiRes.status === 400 || apiRes.status === 403) {
          return jsonResponse(
            {
              error: `Gemini API key or request issue (${upstreamMsg}). Double-check GEMINI_API_KEY in Cloudflare.`,
            },
            502,
            env
          );
        }
        return jsonResponse(
          { error: `Failed to analyze image with Gemini (${upstreamMsg}).` },
          502,
          env
        );
      }

      const data = await apiRes.json();
      const rawText = extractOutputText(data);
      if (!rawText) {
        return jsonResponse({ error: 'Empty response from solver. Please try again.' }, 502, env);
      }

      const parsed = JSON.parse(rawText);
      if (
        !parsed.has_problem ||
        !String(parsed.problem_text || '').trim() ||
        !Array.isArray(parsed.steps) ||
        parsed.steps.length === 0
      ) {
        return jsonResponse(
          {
            code: 'NO_PROBLEM_DETECTED',
            error: 'Could not find a homework problem. Try a clearer photo.',
          },
          422,
          env
        );
      }

      const detectedSubject = ['math', 'science', 'english'].includes(parsed.detected_subject)
        ? parsed.detected_subject
        : 'math';

      const steps = parsed.steps
        .map((step, index) => ({
          step_number:
            Number.isInteger(step?.step_number) && step.step_number > 0
              ? step.step_number
              : index + 1,
          explanation: String(step?.explanation || '').trim(),
        }))
        .filter((step) => step.explanation.length > 0);

      if (steps.length === 0) {
        return jsonResponse(
          {
            code: 'NO_PROBLEM_DETECTED',
            error: 'Could not find a homework problem. Try a clearer photo.',
          },
          422,
          env
        );
      }

      return jsonResponse(
        {
          detected_subject: detectedSubject,
          problem_text: String(parsed.problem_text).trim(),
          steps,
          final_answer: String(parsed.final_answer || '').trim(),
          language_used: language,
        },
        200,
        env
      );
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Network error';
      return jsonResponse(
        { error: `Unexpected error while solving the photo (${detail}). Please try again.` },
        500,
        env
      );
    }
  },
};

function extractOutputText(interaction) {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      const text = step.content
        .filter((part) => part?.type === 'text' && typeof part.text === 'string')
        .map((part) => part.text)
        .join('')
        .trim();
      if (text) return text;
    }
  }
  return '';
}

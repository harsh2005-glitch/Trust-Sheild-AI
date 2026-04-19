const { GoogleGenerativeAI } = require('@google/generative-ai');
const Groq = require('groq-sdk');

// ── Clients ──────────────────────────────────────────────────────────
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const groqClient = process.env.GROQ_API_KEY
  ? new Groq({ apiKey: process.env.GROQ_API_KEY })
  : null;

// ── System Prompt (shared across all models) ──────────────────────────
const SYSTEM_PROMPT = `You are an elite banking cybersecurity AI. Analyze the following transcript snippet from a live customer phone call. Determine if the caller's intent is legitimate or a social engineering scam.

Look for red flags:
- Manufactured urgency ("account will be blocked in 1 hour")
- Requests for OTPs, PINs, passwords, CVV, Aadhaar
- Asking victim to click links or install apps
- Impersonating RBI, SBI, police, income tax, TRAI
- Offering fake prizes, loans, or investments

Output ONLY a strict JSON object with exactly three keys:
"is_scam" (boolean true or false)
"confidence_score" (integer 0-100)
"reason" (5-10 word summary of the main threat or why it is legitimate)

Do NOT include any explanation, markdown, or text outside the JSON object.`;

// ── Available Models Registry ─────────────────────────────────────────
/**
 * All supported AI models with their display name, provider, and free limits.
 * The frontend can fetch this list via GET /api/calls/models
 */
const MODEL_REGISTRY = {
  // ── Google Gemma (via Gemini API) ──────────────────────────────────
  'gemma-3-27b': {
    id: 'gemma-3-27b',
    displayName: 'Gemma 3 27B',
    provider: 'google',
    apiModel: 'gemma-3-27b-it',
    badge: '🟢 FREE',
    rpdLimit: 14400,
    description: 'Google\'s largest Gemma model. Best accuracy for Indian scam patterns.',
    recommended: true,
  },
  'gemma-3-12b': {
    id: 'gemma-3-12b',
    displayName: 'Gemma 3 12B',
    provider: 'google',
    apiModel: 'gemma-3-12b-it',
    badge: '🟢 FREE',
    rpdLimit: 14400,
    description: 'Lighter Gemma model. Faster, still very accurate.',
  },
  'gemma-3-4b': {
    id: 'gemma-3-4b',
    displayName: 'Gemma 3 4B',
    provider: 'google',
    apiModel: 'gemma-3-4b-it',
    badge: '🟢 FREE',
    rpdLimit: 14400,
    description: 'Smallest Gemma model. Fastest, lowest accuracy.',
  },
  // ── Groq (Ultra-fast Llama inference) ─────────────────────────────
  'groq-llama-70b': {
    id: 'groq-llama-70b',
    displayName: 'Llama 3.3 70B (Groq)',
    provider: 'groq',
    apiModel: 'llama-3.3-70b-versatile',
    badge: '⚡ FAST FREE',
    rpdLimit: 14400,
    description: 'Meta\'s Llama 3.3 70B running on Groq\'s superfast LPU chip. Sub-1s responses.',
    needsKey: true,
    keyName: 'GROQ_API_KEY',
  },
  'groq-llama-8b': {
    id: 'groq-llama-8b',
    displayName: 'Llama 3.1 8B (Groq)',
    provider: 'groq',
    apiModel: 'llama-3.1-8b-instant',
    badge: '⚡ FASTEST FREE',
    rpdLimit: 14400,
    description: 'Groq Llama 8B — extremely fast, great for high-volume analysis.',
    needsKey: true,
    keyName: 'GROQ_API_KEY',
  },
  'groq-mixtral': {
    id: 'groq-mixtral',
    displayName: 'Mixtral 8x7B (Groq)',
    provider: 'groq',
    apiModel: 'mixtral-8x7b-32768',
    badge: '⚡ FREE',
    rpdLimit: 14400,
    description: 'Mixtral Mixture-of-Experts model on Groq. Excellent reasoning.',
    needsKey: true,
    keyName: 'GROQ_API_KEY',
  },
};

// ── Default cascade when no model is specified ─────────────────────────
const DEFAULT_CASCADE = ['gemma-3-27b', 'gemma-3-12b', 'gemma-3-4b'];

// ── Helpers ────────────────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const parseRetryDelay = (msg) => {
  const m = msg?.match(/retry in ([\d.]+)/i);
  return m ? Math.min(Math.ceil(parseFloat(m[1]) * 1000) + 500, 20000) : 6000;
};

const isRateLimit = (e) => {
  const m = e?.message || '';
  return m.includes('429') || m.includes('Too Many Requests') ||
         m.includes('RESOURCE_EXHAUSTED') || m.includes('rate_limit') || e?.status === 429;
};

const isUnavailable = (e) => {
  const m = e?.message || '';
  return m.includes('503') || m.includes('overloaded') || m.includes('high demand') || e?.status === 503;
};

const isNotFound = (e) => {
  const m = e?.message || '';
  return m.includes('404') || m.includes('not found') || m.includes('MODEL_NOT_FOUND') || e?.status === 404;
};

const parseJSON = (rawText, modelId) => {
  const cleaned = rawText
    .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  let parsed;
  try { parsed = JSON.parse(cleaned); }
  catch { throw new Error(`Non-JSON from ${modelId}: ${cleaned.substring(0, 80)}`); }

  if (typeof parsed.is_scam !== 'boolean' ||
      typeof parsed.confidence_score !== 'number' ||
      typeof parsed.reason !== 'string') {
    throw new Error(`Missing fields from ${modelId}: ${JSON.stringify(parsed)}`);
  }
  parsed.confidence_score = Math.max(0, Math.min(100, Math.round(parsed.confidence_score)));
  return parsed;
};

// ── Provider: Google Gemma / Gemini ───────────────────────────────────
/**
 * For Gemma 3 models, systemInstruction causes 400 Bad Request.
 * Solution: inject the system prompt directly into the user content.
 * Gemini models (gemini-*) support systemInstruction, but we keep it
 * consistent by always using the prompt-injection approach.
 */
const callGoogle = async (apiModel, transcript) => {
  // Combine system prompt + transcript into a single user message
  const combinedPrompt = `${SYSTEM_PROMPT}\n\n---\nCall Transcript:\n${transcript}`;

  const model = genAI.getGenerativeModel({
    model: apiModel,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 512,
    },
    // NOTE: systemInstruction intentionally omitted — Gemma 3 returns 400 with it
  });

  const result = await model.generateContent(combinedPrompt);
  return parseJSON(result.response.text().trim(), apiModel);
};


// ── Provider: Groq ────────────────────────────────────────────────────
const callGroq = async (apiModel, transcript) => {
  if (!groqClient) throw new Error('GROQ_API_KEY not configured in .env');
  const completion = await groqClient.chat.completions.create({
    model: apiModel,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: transcript },
    ],
    temperature: 0.1,
    max_tokens: 512,
    response_format: { type: 'json_object' }, // Groq supports native JSON mode
  });
  const rawText = completion.choices[0]?.message?.content || '';
  return parseJSON(rawText, apiModel);
};

// ── Try a single model with 503/429 retry ─────────────────────────────
const tryModel = async (modelKey, transcript) => {
  const meta = MODEL_REGISTRY[modelKey];
  if (!meta) throw new Error(`Unknown model key: ${modelKey}`);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      let result;
      if (meta.provider === 'google') result = await callGoogle(meta.apiModel, transcript);
      else if (meta.provider === 'groq')  result = await callGroq(meta.apiModel, transcript);
      else throw new Error(`Unknown provider: ${meta.provider}`);

      result.modelUsed = modelKey;
      result.modelName = meta.displayName;
      result.provider  = meta.provider;
      return result;

    } catch (error) {
      if (isNotFound(error))    { console.warn(`⚠️  ${modelKey} not found — skipping`); break; }
      if (isUnavailable(error)  && attempt === 0) { await sleep(4000); continue; }
      if (isRateLimit(error)    && attempt === 0) { await sleep(parseRetryDelay(error.message)); continue; }
      console.warn(`⚠️  ${modelKey} failed (attempt ${attempt + 1}): ${error.message?.substring(0, 80)}`);
      break;
    }
  }
  throw new Error(`${modelKey} exhausted all attempts`);
};

// ── Main export: analyze with optional model selection ─────────────────
/**
 * @param {string} transcript  - The call transcript to analyze
 * @param {string|null} preferredModel - Model key from MODEL_REGISTRY (optional)
 *
 * If preferredModel is set, try it first then fall back to DEFAULT_CASCADE.
 * Otherwise, run DEFAULT_CASCADE in order.
 */
const analyzeWithGemini = async (transcript, preferredModel = null) => {
  // Build the sequence to try
  const cascade = preferredModel
    ? [preferredModel, ...DEFAULT_CASCADE.filter((m) => m !== preferredModel)]
    : DEFAULT_CASCADE;

  let lastError = null;

  for (const modelKey of cascade) {
    try {
      const result = await tryModel(modelKey, transcript);
      console.log(`✅ Analysis by: ${result.modelName} (${result.provider})`);
      return result;
    } catch (err) {
      lastError = err;
      console.warn(`🔄 Cascading from ${modelKey}...`);
    }
  }

  // All failed
  if (isRateLimit(lastError)) {
    const e = new Error('All AI models are currently rate-limited. Wait 30 seconds and try again. (14,400 free analyses/day with Gemma 3)');
    e.code = 'RATE_LIMIT';
    throw e;
  }
  if (isUnavailable(lastError)) {
    const e = new Error('AI services temporarily overloaded. Please retry in a few seconds.');
    e.code = 'SERVICE_UNAVAILABLE';
    throw e;
  }
  throw new Error(`Analysis failed across all models: ${lastError?.message}`);
};

/**
 * Returns the model registry for the frontend model-selector UI.
 */
const getModelRegistry = () => {
  return Object.values(MODEL_REGISTRY).map((m) => ({
    id:          m.id,
    displayName: m.displayName,
    provider:    m.provider,
    badge:       m.badge,
    description: m.description,
    recommended: m.recommended || false,
    available:   m.provider === 'groq' ? !!groqClient : true,
    needsKey:    m.needsKey || false,
    keyName:     m.keyName || null,
  }));
};

module.exports = { analyzeWithGemini, getModelRegistry };

const { GoogleGenerativeAI } = require('@google/generative-ai');
const http  = require('http');
const https = require('https');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ── Local KYC ML server (Python FastAPI on RTX 3050, port 8002) ───────────────
const LOCAL_KYC_URL = process.env.KYC_ML_URL || 'http://localhost:8002';

// ── Build Gemini fallback prompt (vision-based text analysis) ─────────────────
const buildGeminiPrompt = (mimeType, imageBase64) => `
You are a KYC fraud analyst specialising in AI-generated face detection.

Analyze this face image for signs of AI generation (GAN, Stable Diffusion, Midjourney, etc.):
1. Skin texture — too smooth/uniform or has realistic pores/variation?
2. Eyes — symmetric pixels, pupil catchlights, eyelash consistency
3. Hair — individual strand detail or blurry/molten-looking?
4. Background — does it have AI artifacts, weird geometry?
5. Ears and teeth — GAN models often generate these incorrectly
6. Lighting — consistent and physically plausible shadows?

If analysis is inconclusive from the description alone, lean safe (human) but mention uncertainty.

Return ONLY strict JSON:
{
  "is_deepfake": boolean,
  "confidence_score": integer 0-100,
  "risk_level": "critical|high|medium|low|safe",
  "verdict": "AI-Generated Face|Likely Deepfake|Uncertain|Likely Real|Authentic Human Face",
  "indicators": ["array", "of", "specific", "observed", "signals"],
  "reason": "20-30 word explanation",
  "recommendation": "action the KYC team should take (max 20 words)"
}`;

// ── HTTP helpers ──────────────────────────────────────────────────────────────
const httpPost = (url, body, timeoutMs = 30000) =>
  new Promise((resolve, reject) => {
    const u       = new URL(url);
    const lib     = u.protocol === 'https:' ? https : http;
    const payload = JSON.stringify(body);
    const req     = lib.request({
      hostname: u.hostname, port: u.port, path: u.pathname, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
    }, (res) => {
      let data = '';
      res.on('data', c => (data += c));
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { reject(new Error(`Bad JSON: ${data.substring(0, 80)}`)); }
      });
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => { req.destroy(); reject(new Error('timeout')); });
    req.write(payload);
    req.end();
  });

const httpGet = (url, timeoutMs = 3000) =>
  new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, (res) => {
      let data = '';
      res.on('data', c => (data += c));
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { reject(new Error('parse error')); }
      });
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => { req.destroy(); reject(new Error('timeout')); });
  });

// ── Call local Python KYC ML server ──────────────────────────────────────────
const callLocalKYC = async (imageBase64, mimeType, source) => {
  await httpGet(`${LOCAL_KYC_URL}/health`, 3000); // quick health check
  const { status, body } = await httpPost(`${LOCAL_KYC_URL}/analyze`, {
    imageBase64, mimeType, source,
  });
  if (status !== 200 || !body.ok)
    throw new Error(body?.detail || `KYC ML server returned ${status}`);
  return { ...body, analysis_mode: 'local_ml_gpu' };
};

// ── Gemini vision fallback ────────────────────────────────────────────────────
const callGeminiFallback = async (imageBase64, mimeType) => {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: { temperature: 0.1, maxOutputTokens: 600 },
  });

  const result = await model.generateContent([
    buildGeminiPrompt(mimeType, imageBase64),
    {
      inlineData: {
        mimeType: mimeType || 'image/jpeg',
        data: imageBase64,
      },
    },
  ]);

  const raw = result.response.text().trim()
    .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

  const parsed = JSON.parse(raw);
  parsed.analysis_mode = 'gemini_vision_analysis';
  return parsed;
};

// ── Main handler  POST /api/kyc/analyze ──────────────────────────────────────
const analyzeKYC = async (req, res) => {
  try {
    const {
      imageBase64,
      mimeType = 'image/jpeg',
      source   = 'upload',
    } = req.body;

    if (!imageBase64 || imageBase64.length < 100)
      return res.status(400).json({ message: 'Image data required (send as base64)' });

    if (imageBase64.length > 10 * 1024 * 1024) // ~7.5MB image
      return res.status(400).json({ message: 'Image too large. Please use an image under 5MB.' });

    let result  = null;
    let usedMode = 'unknown';

    // ── Priority 1: Local ViT ML server (RTX 3050) ────────────────────────────
    try {
      console.log('🔍 Trying local KYC ML server (RTX 3050):', LOCAL_KYC_URL);
      result   = await callLocalKYC(imageBase64, mimeType, source);
      usedMode = 'local_ml_gpu';
      console.log(`✅ KYC ML: ${result.verdict} (${result.confidence_score}%) on ${result.device}`);
    } catch (mlErr) {
      console.warn(`⚠️  KYC ML server unavailable: ${mlErr.message?.substring(0, 80)} — using Gemini Vision`);

      // ── Priority 2: Gemini Vision analysis ───────────────────────────────────
      try {
        result   = await callGeminiFallback(imageBase64, mimeType);
        usedMode = 'gemini_vision_analysis';
        console.log(`✅ Gemini Vision: ${result.verdict} (${result.confidence_score}%)`);
      } catch (geminiErr) {
        console.error('❌ Gemini Vision failed:', geminiErr.message);
        return res.status(503).json({ message: 'Analysis temporarily unavailable. Please try again.' });
      }
    }

    res.status(200).json({
      ...result,
      analysisMode: usedMode,
      analyzedAt:   new Date().toISOString(),
      imageMeta: {
        source,
        mimeType,
        sizeKB: Math.round((imageBase64.length * 3) / 4 / 1024),
      },
      mlServerStatus: usedMode === 'local_ml_gpu' ? 'active' : 'offline',
    });

  } catch (error) {
    console.error('❌ analyzeKYC error:', error.message);
    res.status(500).json({ message: `Analysis failed: ${error.message}` });
  }
};

module.exports = { analyzeKYC };

const { GoogleGenerativeAI } = require('@google/generative-ai');
const http  = require('http');
const https = require('https');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ── Local ML server (Python FastAPI on RTX 3050) ──────────────────────────────
const LOCAL_ML_URL  = process.env.DEEPFAKE_ML_URL || 'http://localhost:8001';
const LOCAL_TIMEOUT = 30000; // 30s — model inference can be slow on first call

// ── Gemini fallback prompt ─────────────────────────────────────────────────────
const buildGeminiPrompt = (transcript, durationSec, fileSizeKB) => `
You are an AI deepfake audio analyst for TrustShield AI.

Audio metadata:
- Duration: ${durationSec || '?'} seconds
- File size: ${fileSizeKB || '?'} KB
- Bitrate: ${durationSec && fileSizeKB ? Math.round((fileSizeKB * 8) / durationSec) + ' kbps' : 'unknown'}

Speech transcript:
"${transcript || '[No transcript — microphone permission may have been denied]'}"

Analyze the above for AI-generated speech indicators:
1. Unnaturally perfect sentence structure, zero hesitations (um, uh, er, stutters)
2. Scripted / overly formal language for the context
3. Zero false starts or self-corrections
4. Very low file-size-to-duration ratio (common in TTS output)
5. Lack of natural prosodic variation

Return ONLY strict JSON:
{
  "is_deepfake": boolean,
  "confidence_score": integer 0-100,
  "risk_level": "critical|high|medium|low|safe",
  "verdict": "AI-Generated Voice|Likely AI-Generated|Uncertain|Likely Human|Human Voice",
  "indicators": ["array", "of", "specific", "observed", "signals"],
  "reason": "20-30 word explanation of your finding",
  "recommendation": "what the listener should do (max 20 words)"
}`;

// ── HTTP helper ───────────────────────────────────────────────────────────────
const httpPost = (url, body, timeoutMs = LOCAL_TIMEOUT) =>
  new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const lib       = parsedUrl.protocol === 'https:' ? https : http;
    const payload   = JSON.stringify(body);

    const req = lib.request({
      hostname: parsedUrl.hostname,
      port:     parsedUrl.port,
      path:     parsedUrl.pathname,
      method:   'POST',
      headers:  { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
    }, (res) => {
      let data = '';
      res.on('data', c => (data += c));
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { reject(new Error(`JSON parse error: ${data.substring(0, 80)}`)); }
      });
    });

    req.on('error', reject);
    req.setTimeout(timeoutMs, () => { req.destroy(); reject(new Error('timeout')); });
    req.write(payload);
    req.end();
  });

const httpGet = (url, timeoutMs = 3000) =>
  new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const lib = parsedUrl.protocol === 'https:' ? https : http;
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

// ── Call local Python ML server ───────────────────────────────────────────────
const callLocalML = async (audioBase64, mimeType, durationSec, fileSizeKB) => {
  // Quick health check first (3s timeout)
  await httpGet(`${LOCAL_ML_URL}/health`, 3000);

  const { status, body } = await httpPost(`${LOCAL_ML_URL}/analyze`, {
    audioBase64, mimeType, durationSec, fileSizeKB,
  });

  if (status !== 200 || !body.ok)
    throw new Error(body?.detail || `ML server returned ${status}`);

  return {
    ...body,
    analysis_mode: 'local_ml_gpu',
  };
};

// ── Gemini multimodal fallback ────────────────────────────────────────────────
// Gemini 2.0 Flash natively understands audio — sends the real audio bytes
// so it can HEAR the TTS artifacts, not just read transcript text.
const callGeminiFallback = async (audioBase64, mimeType, transcript, durationSec, fileSizeKB) => {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: { temperature: 0.1, maxOutputTokens: 600 },
  });

  const textPrompt = `You are a professional audio forensics expert and AI deepfake detector.

Listen carefully to the audio and analyze it for AI/TTS/voice-cloning artifacts:

DETECTION TARGETS (in priority order):
1. TTS SYNTHESIS (ElevenLabs, Murf, Play.ht, Google TTS, Amazon Polly)
   — Unnaturally perfect cadence, no breathing, robotic formant transitions
2. VOICE CLONING (RVC, so-vits, Tortoise TTS, VALL-E)
   — Slightly off resonance, metallic overtones, inconsistent speaker identity
3. GAN VOCODERS (WaveNet, HiFi-GAN)
   — Neural artifacts in high frequencies, unnatural harmonics
4. REAL HUMAN VOICE
   — Natural micro-pauses, breathing, vocal fry, imperfect rhythm

Audio metadata:
- Duration: ${durationSec}s | Size: ${fileSizeKB}KB | Type: ${mimeType}
${transcript ? `- Transcript: "${transcript}"` : '- Transcript: unavailable'}

Return ONLY strict JSON (no markdown):
{
  "is_deepfake": boolean,
  "confidence_score": integer 0-100,
  "risk_level": "critical|high|medium|low|safe",
  "verdict": "AI-Generated Voice|Likely AI-Generated|Possible AI Voice|Likely Human|Human Voice",
  "tts_type": "ElevenLabs|Google TTS|Voice Clone|GAN Vocoder|Unknown AI|Human",
  "indicators": ["specific", "audio", "artifacts", "you", "heard"],
  "reason": "25-35 word explanation of what you heard that led to this conclusion",
  "recommendation": "Action recommendation max 20 words"
}`;

  // Build parts: try to include actual audio for multimodal analysis
  const audioParts = [];
  const audioBytes = audioBase64.length; // base64 length in chars ≈ 75% of actual bytes

  // Gemini inline limit is ~20MB of base64. Above that, skip audio bytes.
  if (audioBytes < 20 * 1024 * 1024) {
    audioParts.push({
      inlineData: {
        mimeType: mimeType || 'audio/wav',
        data: audioBase64,
      },
    });
    console.log(`🎧 Gemini: sending ${Math.round(audioBytes/1024)}KB audio for multimodal analysis`);
  } else {
    console.warn('⚠️  Audio too large for inline Gemini — text-only analysis');
  }

  const raw = (await model.generateContent([...audioParts, { text: textPrompt }]))
    .response.text().trim()
    .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

  const parsed = JSON.parse(raw);
  parsed.analysis_mode = audioParts.length > 0 ? 'gemini_audio_multimodal' : 'gemini_text_analysis';
  return parsed;
};

// ── Main handler  POST /api/deepfake/analyze ──────────────────────────────────
const analyzeDeepfake = async (req, res) => {
  try {
    const {
      audioBase64,
      transcript  = '',
      durationSec = 0,
      fileSizeKB  = 0,
      mimeType    = 'audio/webm',
    } = req.body;

    if (!audioBase64 || audioBase64.length < 100)
      return res.status(400).json({ message: 'Audio data is required (send as base64)' });

    if (audioBase64.length > 15 * 1024 * 1024)
      return res.status(400).json({ message: 'Audio too large. Please keep recordings under 30 seconds.' });

    let result = null;
    let usedMode = 'unknown';

    // ── Priority 1: Local Python ML server (RTX 3050) ─────────────────────────
    try {
      console.log('🔥 Trying local ML server (RTX 3050):', LOCAL_ML_URL);
      result   = await callLocalML(audioBase64, mimeType, durationSec, fileSizeKB);
      usedMode = 'local_ml_gpu';
      console.log(`✅ Local ML: ${result.verdict} (${result.confidence_score}%) on ${result.device || 'GPU'}`);

      // ── Hybrid: if ML confidence is in uncertain zone (30–65%), also ask Gemini ─
      // wav2vec2 was trained on voice cloning (RVC/so-vits), not modern TTS.
      // TTS voices (ElevenLabs, Murf) often score 20-50% fake on this model.
      // Gemini multimodal can actually HEAR the TTS artifacts.
      const mlScore = result.confidence_score || 0;
      const mlFakePct = result.hf_scores?.fake_pct || mlScore;
      const needsGemini = mlFakePct >= 25 && mlFakePct < 65 && !result.is_deepfake;

      if (needsGemini) {
        console.log(`🔀 ML uncertain (${mlFakePct}% fake) — running Gemini audio cross-check...`);
        try {
          const geminiResult = await callGeminiFallback(audioBase64, mimeType, transcript, durationSec, fileSizeKB);
          // Take the more suspicious result
          if (geminiResult.is_deepfake && geminiResult.confidence_score > mlFakePct) {
            result = {
              ...geminiResult,
              hf_scores:     result.hf_scores,
              device:        result.device,
              ml_fake_pct:   mlFakePct,
            };
            usedMode = 'hybrid_ml_gemini';
            console.log(`🔀 Gemini override: ${result.verdict} (${result.confidence_score}%)`);
          } else {
            result.gemini_verdict = geminiResult.verdict;
            result.gemini_score   = geminiResult.confidence_score;
            usedMode = 'hybrid_ml_gemini';
          }
        } catch (hybridErr) {
          console.warn('⚠️  Gemini cross-check failed (non-critical):', hybridErr.message?.substring(0, 60));
        }
      }

    } catch (mlErr) {
      console.warn(`⚠️  Local ML unavailable: ${mlErr.message?.substring(0, 80)} — falling back to Gemini`);

      // ── Priority 2: Gemini multimodal audio analysis ─────────────────────
      try {
        result   = await callGeminiFallback(audioBase64, mimeType, transcript, durationSec, fileSizeKB);
        usedMode = result.analysis_mode || 'gemini_audio_multimodal';
        console.log(`✅ Gemini fallback: ${result.verdict} (${result.confidence_score}%) [${usedMode}]`);
      } catch (geminiErr) {
        console.error('❌ Gemini also failed:', geminiErr.message);
        return res.status(503).json({ message: 'Analysis temporarily unavailable. Please try again.' });
      }
    }

    res.status(200).json({
      ...result,
      analysisMode: usedMode,
      analyzedAt:   new Date().toISOString(),
      audioMeta: {
        durationSec: parseFloat(durationSec) || 0,
        fileSizeKB:  parseFloat(fileSizeKB)  || 0,
        mimeType,
        hasTranscript: !!transcript,
      },
      // Helpful message for demo
      mlServerStatus: usedMode === 'local_ml_gpu' ? 'active' : 'offline',
    });

  } catch (error) {
    console.error('❌ analyzeDeepfake error:', error.message);
    res.status(500).json({ message: `Analysis failed: ${error.message}` });
  }
};

module.exports = { analyzeDeepfake };

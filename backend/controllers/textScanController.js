const { GoogleGenerativeAI } = require('@google/generative-ai');
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const TEXT_SYSTEM_PROMPT = `You are an elite cybersecurity AI specializing in detecting phishing, SMS fraud, and digital scams in India.

Analyze the provided text message (SMS, WhatsApp, email, or social media message) and determine if it is fraudulent.

Look for these red flags:
- Fake bank alerts (SBI, HDFC, ICICI, Axis, Kotak, RBI)  
- Suspicious URLs (misspelled domains, URL shorteners like bit.ly sent unsolicited)
- Requests for OTP, PIN, password, Aadhaar, PAN, CVV
- Fake prize/lottery/job offers  
- Urgency phrases: "account blocked", "KYC expired", "click immediately"
- Income tax / IT department threats
- Fake loan/insurance offers
- Package delivery fraud (FedEx, Amazon, India Post)
- Fake government schemes (PM KISAN, Aadhaar update)

Return ONLY a strict JSON object with exactly these fields:
{
  "is_fraud": boolean,
  "fraud_type": "one of: phishing|otp_harvesting|fake_prize|fake_loan|impersonation|url_fraud|legitimate|other",
  "confidence_score": integer 0-100,
  "risk_level": "one of: critical|high|medium|low|safe",
  "reason": "10-20 word clear explanation",
  "red_flags": ["array", "of", "specific", "red", "flags", "found"],
  "safe_action": "what the user should do (max 15 words)"
}

Do NOT output markdown or any text outside the JSON.`;

const analyzeText = async (req, res) => {
  try {
    const { text, preferredModel = null } = req.body;

    if (!text || text.trim().length === 0)
      return res.status(400).json({ message: 'Text message is required' });
    if (text.trim().length < 5)
      return res.status(400).json({ message: 'Message too short to analyze' });
    if (text.trim().length > 5000)
      return res.status(400).json({ message: 'Message too long (max 5000 characters)' });

    // Try models in cascade: preferredModel first, then Gemma fallbacks
    const modelCascade = preferredModel
      ? [preferredModel, 'gemma-3-27b-it', 'gemma-3-12b-it']
      : ['gemma-3-27b-it', 'gemma-3-12b-it', 'gemma-3-4b-it'];

    // Filter out Groq models (text scan uses direct Google models)
    const googleCascade = modelCascade.filter(m => m.includes('gemma') || m.includes('gemini'));

    let result = null;
    let modelUsed = null;

    const combinedPrompt = `${TEXT_SYSTEM_PROMPT}\n\n---\nMessage to analyze:\n${text.trim()}`;

    for (const modelName of googleCascade) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: { temperature: 0.1, maxOutputTokens: 512 },
        });
        const response = await model.generateContent(combinedPrompt);
        const raw = response.response.text().trim()
          .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

        const parsed = JSON.parse(raw);
        // Validate fields
        if (typeof parsed.is_fraud !== 'boolean') throw new Error('Missing is_fraud field');

        parsed.confidence_score = Math.max(0, Math.min(100, Math.round(parsed.confidence_score || 0)));
        result   = parsed;
        modelUsed = modelName;
        break;
      } catch (err) {
        console.warn(`⚠️  TextScan ${modelName} failed: ${err.message?.substring(0, 80)}`);
      }
    }

    if (!result) {
      return res.status(503).json({ message: 'AI analysis failed. Please try again in a moment.' });
    }

    res.status(200).json({ ...result, modelUsed, analyzedAt: new Date().toISOString() });

  } catch (error) {
    console.error('❌ analyzeText error:', error.message);
    res.status(500).json({ message: `Analysis failed: ${error.message}` });
  }
};

module.exports = { analyzeText };

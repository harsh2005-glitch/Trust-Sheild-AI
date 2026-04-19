const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ── Gemini analyst prompt ─────────────────────────────────────────────────────
const buildPrompt = ({ profileUrl, profileText, platform }) => `
You are a social media fraud analyst for TrustShield AI, specialising in India-specific scams.

${profileUrl ? `Profile/Page URL: ${profileUrl}` : ''}
${platform ? `Platform: ${platform}` : ''}
${profileText ? `\nProfile content / bio / posts:\n"""\n${profileText}\n"""` : ''}

Analyze the above for these fraud patterns (India-specific):
1. FAKE BANK PAGE — impersonating SBI, HDFC, ICICI, BoB, PNB, Axis, Kotak, RBI, SEBI, NPCI
2. SEBI-UNAUTHORIZED INVESTMENT ADVISOR — promising guaranteed returns, "double your money", stock tips without SEBI registration
3. GOVERNMENT IMPERSONATION — fake PM Modi, minister, UIDAI, IT department, police accounts
4. CELEBRITY IMPERSONATION — Mukesh Ambani, Ratan Tata, Virat Kohli fake giveaways
5. CRYPTO / PONZI SCHEME — guaranteed crypto returns, referral chain, "limited time" investment
6. LOAN APP FRAUD — instant loans, no documents, charging upfront fee
7. FAKE CUSTOMER CARE — "Official support" accounts with slightly altered handles
8. JOB FRAUD — work from home, typing jobs, data entry with upfront fee

Red flags to look for:
- Guaranteed/fixed returns (e.g. "earn ₹5000/day", "200% return")
- Urgency + limited slots language
- Requests for UPI/bank details via DM
- Spelling errors in brand names (e.g. "HDFC Bank Official" vs real handle)
- Very low follower count + blue badge claims
- Unverified personal WhatsApp/Telegram links

Return ONLY strict JSON:
{
  "is_fraudulent": boolean,
  "risk_score": integer 0-100,
  "risk_level": "critical|high|medium|low|safe",
  "verdict": "string (e.g. 'Fake Investment Scam Page')",
  "fraud_type": "string (e.g. 'SEBI-Unauthorized Investment Advisor')",  
  "red_flags": ["specific", "observed", "red", "flags"],
  "safe_signals": ["any", "safe", "signals", "if", "present"],
  "reason": "2-3 sentence explanation",
  "recommendation": "what the user should do (max 25 words)",
  "report_to": "which authority to report to (e.g. 'SEBI SCORES, cybercrime.gov.in')"
}`;

// ── Retry with exponential backoff ────────────────────────────────────────────
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const callGeminiWithRetry = async (prompt, maxRetries = 3) => {
  // Try newer/lighter models in cascade to avoid quota
  const modelsToTry = ['gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash-8b'];

  for (const modelName of modelsToTry) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: { temperature: 0.1, maxOutputTokens: 700 },
        });
        const raw = (await model.generateContent(prompt))
          .response.text().trim()
          .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
        return JSON.parse(raw);
      } catch (err) {
        const is429 = err.message?.includes('429') || err.message?.includes('quota') || err.message?.includes('Too Many');
        const isLast = attempt === maxRetries && modelName === modelsToTry[modelsToTry.length - 1];

        if (is429 && !isLast) {
          const waitMs = attempt * 8000; // 8s, 16s, 24s
          console.warn(`⚠️  ${modelName} rate limited (429). Waiting ${waitMs/1000}s before retry ${attempt}/${maxRetries}...`);
          await sleep(waitMs);
          continue;
        }
        if (is429) {
          // Move to next model
          console.warn(`⚠️  ${modelName} exhausted quota, trying next model...`);
          break;
        }
        throw err; // Non-quota error — rethrow immediately
      }
    }
  }
  throw new Error('All Gemini models are currently rate-limited. Please wait 1 minute and try again.');
};

// ── Main handler  POST /api/socialguard/analyze ───────────────────────────────
const analyzeSocialProfile = async (req, res) => {
  try {
    const {
      profileUrl  = '',
      profileText = '',
      platform    = 'unknown',
    } = req.body;

    if (!profileUrl && !profileText) {
      return res.status(400).json({ message: 'Profile URL or text content is required' });
    }

    if (profileText.length > 5000) {
      return res.status(400).json({ message: 'Profile text too long. Max 5000 characters.' });
    }

    console.log(`🌐 SocialGuard: ${platform} | ${profileUrl || 'text input'}`);

    const prompt = buildPrompt({ profileUrl, profileText, platform });

    let result;
    try {
      result = await callGeminiWithRetry(prompt);
    } catch (geminiErr) {
      // User-friendly rate limit messaging
      const isQuota = geminiErr.message?.includes('rate-limited') || geminiErr.message?.includes('quota');
      return res.status(429).json({
        message: isQuota
          ? '⏳ AI analysis quota temporarily exceeded. Please wait 30–60 seconds and try again.'
          : `Analysis failed: ${geminiErr.message}`,
        retryAfterSeconds: 60,
      });
    }

    result.analysis_mode = 'gemini_social_analysis';
    console.log(`✅ SocialGuard: ${result.verdict} | risk=${result.risk_score}`);

    res.status(200).json({
      ...result,
      analyzedAt: new Date().toISOString(),
      inputMeta: {
        platform,
        hasUrl:     !!profileUrl,
        hasText:    !!profileText,
        textLength: profileText.length,
      },
    });

  } catch (error) {
    console.error('❌ analyzeSocialProfile error:', error.message);
    res.status(500).json({ message: `Analysis failed: ${error.message}` });
  }
};

module.exports = { analyzeSocialProfile };

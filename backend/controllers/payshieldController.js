const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ── Gemini risk-scoring prompt ────────────────────────────────────────────────
const buildPrompt = ({ upiId, amount, merchantName, transactionType, note }) => `
You are a UPI payment fraud risk analyst for TrustShield AI.

Transaction details:
- UPI ID: ${upiId || 'not provided'}
- Amount: ₹${amount || '?'}
- Merchant/Recipient: ${merchantName || 'not provided'}
- Transaction Type: ${transactionType || 'SEND'}
- Note/Remarks: "${note || 'none'}"

Analyze the above for these UPI fraud patterns (India-specific):
1. COLLECT REQUEST FRAUD — someone sent a collect/receive request instead of paying you
2. FAKE QR CODE — merchant UPI ID looks suspicious (random alphanumeric, random user IDs)
3. SCREEN-SHARE / REMOTE ACCESS — customer support asking you to pay them
4. HIGH AMOUNT to UNKNOWN RECIPIENT — large amount to a personal UPI ID with no note
5. LOTTERY / PRIZE FRAUD — note mentions prize, lottery, reward, refund, excess amount
6. OTP / VERIFICATION TRICK — note mentions OTP, verification, or testing
7. URGENCY + GOVERNMENT IMPERSONATION — mentions police, court, IT department, fine
8. SMALL TEST AMOUNT TRICK — very small amount (₹1-₹10) to "verify" before large fraud

Risk scoring rules:
- COLLECT REQUEST: +40 risk (you never initiated this)
- Note contains: lottery/prize/refund: +35 risk
- Note contains: OTP/verify/test: +30 risk
- Note contains: urgent/immediately/deadline: +25 risk  
- Note contains: police/court/fine/government: +40 risk
- Amount > ₹50,000 to personal UPI ID: +20 risk
- Amount ₹1-₹10 with suspicious note: +25 risk
- Unknown merchant with suspicious UPI pattern: +15 risk

Return ONLY strict JSON:
{
  "risk_score": integer 0-100,
  "risk_level": "critical|high|medium|low|safe",
  "verdict": "string (e.g. 'Collect Request Fraud Detected')", 
  "fraud_type": "string (e.g. 'Collect Request Scam')",
  "red_flags": ["array", "of", "specific", "red", "flags", "found"],
  "safe_signals": ["array", "of", "safe", "signals"],
  "reason": "2-3 sentence explanation of the risk assessment",
  "recommendation": "what the user should do (max 25 words)",
  "should_block": boolean
}`;

// ── Quick rule-based pre-filter (catches obvious patterns without Gemini) ──────
const quickRules = ({ upiId, amount, merchantName, transactionType, note }) => {
  const flags = [];
  let score = 0;

  const noteLower = (note || '').toLowerCase();
  const nameLower = (merchantName || '').toLowerCase();
  const amtNum    = parseFloat(amount) || 0;

  // Collect request
  if ((transactionType || '').toUpperCase() === 'COLLECT') {
    flags.push('COLLECT REQUEST — someone is asking you to pay them, not the other way around');
    score += 40;
  }
  // Suspicious keywords in note
  if (/lottery|prize|winner|reward|won|lucky/i.test(noteLower)) { flags.push('Note mentions lottery/prize — classic scam trigger'); score += 35; }
  if (/otp|verify|verification|test\s*pay|trial/i.test(noteLower)) { flags.push('Note mentions OTP/verification — red flag'); score += 30; }
  if (/police|court|arrest|fir|income.?tax|ib|cbi|enforcement/i.test(noteLower)) { flags.push('Note mentions government/police — impersonation scam signal'); score += 40; }
  if (/urgently|immediately|deadline|expire|block|suspend/i.test(noteLower)) { flags.push('Urgency language detected — pressure tactic'); score += 25; }
  if (/refund|excess|extra|overpaid|cashback/i.test(noteLower)) { flags.push('Refund/excess payment claim — common trick to send money'); score += 25; }

  // Large amount to personal UPI
  if (amtNum > 50000 && (/\d/.test(upiId || '') && !/(paytm|gpay|phonepe|amazon|flipkart|swiggy|zomato|uber|ola|rapido|irctc|bhim|kotak|hdfc|sbi|icici|axis|yesbank)/.test((upiId || '').toLowerCase()))) {
    flags.push(`Large amount ₹${amtNum.toLocaleString()} to personal UPI ID`);
    score += 20;
  }

  // Tiny test amounts
  if (amtNum > 0 && amtNum <= 10 && flags.length > 0) {
    flags.push(`Suspiciously small amount ₹${amtNum} — likely a "test payment" before larger fraud`);
    score += 25;
  }

  return { score: Math.min(score, 100), flags };
};

// ── Map score → risk metadata ─────────────────────────────────────────────────
const scoreToRisk = (score) => {
  if (score >= 75) return { risk_level: 'critical', should_block: true };
  if (score >= 55) return { risk_level: 'high',     should_block: true };
  if (score >= 35) return { risk_level: 'medium',   should_block: false };
  if (score >= 15) return { risk_level: 'low',      should_block: false };
  return                  { risk_level: 'safe',     should_block: false };
};

// ── Main handler  POST /api/payshield/analyze ─────────────────────────────────
const analyzePayment = async (req, res) => {
  try {
    const {
      upiId          = '',
      amount         = 0,
      merchantName   = '',
      transactionType = 'SEND',
      note           = '',
    } = req.body;

    if (!upiId && !merchantName) {
      return res.status(400).json({ message: 'UPI ID or recipient name is required' });
    }

    if (parseFloat(amount) > 10_00_000) {
      return res.status(400).json({ message: 'Amount exceeds analysis limit. Max ₹10,00,000.' });
    }

    const txData = { upiId, amount, merchantName, transactionType, note };

    // ── Step 1: Quick rule-engine (always runs, instant) ─────────────────────
    const quick = quickRules(txData);
    console.log(`💳 PayShield: ₹${amount} → ${upiId || merchantName} | quick score: ${quick.score}`);

    // ── Step 2: Gemini deep analysis ──────────────────────────────────────────
    let result;
    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.0-flash',
        generationConfig: { temperature: 0.1, maxOutputTokens: 600 },
      });

      const raw = (await model.generateContent(buildPrompt(txData)))
        .response.text().trim()
        .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

      result = JSON.parse(raw);

      // Merge quick-rule flags in (Gemini might miss some literal patterns)
      if (quick.score > result.risk_score) {
        result.risk_score = Math.round((result.risk_score + quick.score) / 2);
      }
      if (quick.flags.length > 0) {
        result.red_flags = [...new Set([...(result.red_flags || []), ...quick.flags])];
      }

      // Re-apply risk level after merging
      const merged   = scoreToRisk(result.risk_score);
      result.risk_level   = merged.risk_level;
      result.should_block = merged.should_block;
      result.analysis_mode = 'gemini_rule_engine';

      console.log(`✅ PayShield: ${result.verdict} | risk=${result.risk_score} (${result.risk_level})`);

    } catch (geminiErr) {
      console.warn('⚠️  Gemini failed, using rule engine only:', geminiErr.message?.substring(0, 80));

      // Rule-engine only fallback
      const riskMeta = scoreToRisk(quick.score);
      result = {
        risk_score:    quick.score,
        risk_level:    riskMeta.risk_level,
        should_block:  riskMeta.should_block,
        verdict:       quick.score >= 55 ? 'High-Risk Transaction Detected'
                     : quick.score >= 35 ? 'Suspicious Transaction'
                     : 'Transaction Appears Safe',
        fraud_type:    quick.flags.length > 0 ? 'Rule-Based Detection' : 'None',
        red_flags:     quick.flags,
        safe_signals:  quick.flags.length === 0 ? ['No suspicious patterns detected'] : [],
        reason:        quick.flags.length > 0
                     ? `${quick.flags.length} suspicious pattern(s) detected. Score: ${quick.score}/100.`
                     : 'Transaction appears normal based on available signals.',
        recommendation: riskMeta.should_block
                     ? 'Do not complete this payment. Contact your bank immediately.'
                     : 'Proceed with caution. Verify recipient identity.',
        analysis_mode: 'rule_engine_only',
      };
    }

    res.status(200).json({
      ...result,
      analyzedAt: new Date().toISOString(),
      transactionMeta: {
        upiId:           upiId || 'not provided',
        amount:          parseFloat(amount) || 0,
        merchantName:    merchantName || 'not provided',
        transactionType: transactionType || 'SEND',
        hasNote:         !!note,
      },
    });

  } catch (error) {
    console.error('❌ analyzePayment error:', error.message);
    res.status(500).json({ message: `Analysis failed: ${error.message}` });
  }
};

module.exports = { analyzePayment };

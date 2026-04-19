const CallLog = require('../models/CallLog');
const { analyzeWithGemini, getModelRegistry } = require('./geminiController');

// ─── ANALYZE TRANSCRIPT CHUNK ──────────────────────────────────────────────
// @route  POST /api/calls/analyze
// @access Private (agent / admin)
// @body   { transcript, sessionId, inputSource, fullTranscript? }
const analyzeTranscript = async (req, res) => {
  try {
    const {
      transcript,
      sessionId,
      inputSource = 'microphone',
      fullTranscript = '',
      preferredModel = null,   // 👈 model selected by user in UI
    } = req.body;

    if (!transcript || transcript.trim().length === 0)
      return res.status(400).json({ message: 'Transcript text is required' });
    if (!sessionId)
      return res.status(400).json({ message: 'sessionId is required' });
    if (transcript.trim().length < 10)
      return res.status(400).json({ message: 'Transcript too short to analyze (min 10 characters)' });

    // Call AI — preferredModel is optional (comes from UI model selector)
    const geminiResult = await analyzeWithGemini(transcript.trim(), preferredModel || null);


    // Persist to MongoDB
    const callLog = await CallLog.create({
      agentId: req.user._id,
      agentName: req.user.name,
      sessionId,
      analyzedChunk: transcript.trim(),
      fullTranscript: fullTranscript || transcript.trim(),
      inputSource,
      isScam: geminiResult.is_scam,
      confidenceScore: geminiResult.confidence_score,
      reason: geminiResult.reason,
      modelUsed: geminiResult.modelUsed || 'gemma-3-27b',
    });

    // Build response payload
    const responsePayload = {
      _id: callLog._id,
      sessionId,
      isScam: geminiResult.is_scam,
      confidenceScore: geminiResult.confidence_score,
      reason: geminiResult.reason,
      analyzedAt: callLog.analyzedAt,
      inputSource,
      modelUsed: geminiResult.modelUsed || 'gemma-3-27b',
      modelName: geminiResult.modelName || 'Gemma 3 27B',
      provider:  geminiResult.provider  || 'google',
    };

    // Real-time Socket.IO events
    const io = req.app.get('io');
    if (io) {
      // Always notify the agent's own room with the result
      io.emitAnalysisResult(req.user._id.toString(), responsePayload);

      // If it's a SCAM — alert all supervisors immediately
      if (geminiResult.is_scam) {
        io.emitScamAlert({
          ...responsePayload,
          agentId: req.user._id,
          agentName: req.user.name,
        });
      }
    }

    res.status(200).json(responsePayload);
  } catch (error) {
    console.error('❌ analyzeTranscript error:', error.message);

    // Gemini model not available in this project
    if (error.code === 'MODEL_UNAVAILABLE') {
      return res.status(503).json({
        message: 'Gemini model not available for this API key.',
        code: 'MODEL_UNAVAILABLE',
      });
    }

    // Gemini temporarily overloaded (503)
    if (error.code === 'SERVICE_UNAVAILABLE') {
      return res.status(503).json({
        message: '⏳ AI is temporarily busy. Please wait a few seconds and try again.',
        retryAfter: 5,
        code: 'SERVICE_UNAVAILABLE',
      });
    }

    // Gemini rate limit (429)
    if (error.code === 'RATE_LIMIT' || error.message?.includes('quota exceeded')) {
      return res.status(429).json({
        message: '⏳ Gemini API rate limit reached. Please wait ~30 seconds and try again.',
        retryAfter: 30,
        code: 'RATE_LIMIT',
      });
    }

    // Invalid API key
    if (error.message?.includes('API_KEY') || error.message?.includes('API key')) {
      return res.status(503).json({ message: 'Gemini API key is invalid or missing. Check your .env file.' });
    }

    res.status(500).json({ message: `Analysis failed: ${error.message}` });
  }
};

// ─── UPDATE SESSION FULL TRANSCRIPT ────────────────────────────────────────
// @route  PATCH /api/calls/session/:sessionId
// @access Private
// @body   { fullTranscript, isFinalVerdict? }
// Called when a call session ends to save the complete accumulated transcript
const updateSessionTranscript = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { fullTranscript, isFinalVerdict = false } = req.body;

    const updateResult = await CallLog.updateMany(
      { sessionId, agentId: req.user._id },
      { $set: { fullTranscript, isFinalVerdict } }
    );

    res.json({
      message: 'Session transcript updated',
      modifiedCount: updateResult.modifiedCount,
    });
  } catch (error) {
    console.error('❌ updateSessionTranscript error:', error.message);
    res.status(500).json({ message: 'Failed to update session transcript' });
  }
};

// ─── GET CALL HISTORY ───────────────────────────────────────────────────────
// @route  GET /api/calls/history
// @access Private
// @query  page, limit, filter (all | scam | legitimate), search
const getCallHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const filter = req.query.filter || 'all';
    const search = req.query.search || '';
    const skip = (page - 1) * limit;

    // Build query — agents see only their calls, admins see all
    const query = {};
    if (req.user.role === 'agent') {
      query.agentId = req.user._id;
    }
    if (filter === 'scam') query.isScam = true;
    if (filter === 'legitimate') query.isScam = false;
    if (search) {
      query.$or = [
        { analyzedChunk: { $regex: search, $options: 'i' } },
        { reason: { $regex: search, $options: 'i' } },
        { agentName: { $regex: search, $options: 'i' } },
      ];
    }

    const [calls, total] = await Promise.all([
      CallLog.find(query)
        .sort({ analyzedAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('agentId', 'name email role')
        .lean(),
      CallLog.countDocuments(query),
    ]);

    res.json({
      calls,
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    });
  } catch (error) {
    console.error('❌ getCallHistory error:', error.message);
    res.status(500).json({ message: 'Failed to fetch call history' });
  }
};

// ─── GET STATS ──────────────────────────────────────────────────────────────
// @route  GET /api/calls/stats
// @access Private
// Returns aggregate stats for dashboard charts
const getStats = async (req, res) => {
  try {
    const matchStage = req.user.role === 'agent' ? { agentId: req.user._id } : {};

    const [overview, trendData, topAgents, recentAlerts] = await Promise.all([
      // Overall counts + avg confidence
      CallLog.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalCalls: { $sum: 1 },
            scamCount: { $sum: { $cond: ['$isScam', 1, 0] } },
            legitimateCount: { $sum: { $cond: ['$isScam', 0, 1] } },
            avgConfidence: { $avg: '$confidenceScore' },
            avgScamConfidence: {
              $avg: { $cond: ['$isScam', '$confidenceScore', null] },
            },
          },
        },
      ]),

      // Scam trend: last 7 days grouped by date
      CallLog.aggregate([
        {
          $match: {
            ...matchStage,
            analyzedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$analyzedAt' } },
              isScam: '$isScam',
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.date': 1 } },
      ]),

      // Top 5 agents by scam detections (admin only)
      req.user.role === 'admin'
        ? CallLog.aggregate([
            { $match: { isScam: true } },
            { $group: { _id: '$agentName', scamDetected: { $sum: 1 } } },
            { $sort: { scamDetected: -1 } },
            { $limit: 5 },
          ])
        : [],

      // Last 5 scam alerts for live feed
      CallLog.find({ isScam: true, ...(req.user.role === 'agent' ? { agentId: req.user._id } : {}) })
        .sort({ analyzedAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const stats = overview[0] || {
      totalCalls: 0,
      scamCount: 0,
      legitimateCount: 0,
      avgConfidence: 0,
      avgScamConfidence: 0,
    };

    // Transform trend data into a chart-friendly format
    const trendMap = {};
    trendData.forEach(({ _id, count }) => {
      if (!trendMap[_id.date]) trendMap[_id.date] = { date: _id.date, scam: 0, legitimate: 0 };
      if (_id.isScam) trendMap[_id.date].scam = count;
      else trendMap[_id.date].legitimate = count;
    });
    const trend = Object.values(trendMap).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      overview: {
        ...stats,
        avgConfidence: Math.round(stats.avgConfidence || 0),
        avgScamConfidence: Math.round(stats.avgScamConfidence || 0),
        scamRate:
          stats.totalCalls > 0
            ? Math.round((stats.scamCount / stats.totalCalls) * 100)
            : 0,
      },
      trend,
      topAgents,
      recentAlerts,
    });
  } catch (error) {
    console.error('❌ getStats error:', error.message);
    res.status(500).json({ message: 'Failed to fetch stats' });
  }
};

module.exports = {
  analyzeTranscript,
  updateSessionTranscript,
  getCallHistory,
  getStats,
};

const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const {
  analyzeTranscript,
  getCallHistory,
  getStats,
  updateSessionTranscript,
} = require('../controllers/callController');
const { getModelRegistry } = require('../controllers/geminiController');

// GET /api/calls/models — returns all available AI models for the UI selector
router.get('/models', protect, (req, res) => {
  res.json({ models: getModelRegistry() });
});

// POST /api/calls/analyze — submit transcript chunk to AI (with optional model selection)
router.post('/analyze', protect, analyzeTranscript);

// PATCH /api/calls/session/:sessionId — update full transcript
router.patch('/session/:sessionId', protect, updateSessionTranscript);

// GET /api/calls/history — agent sees own, admin sees all
router.get('/history', protect, getCallHistory);

// GET /api/calls/stats — scam stats for dashboard charts
router.get('/stats', protect, getStats);

module.exports = router;


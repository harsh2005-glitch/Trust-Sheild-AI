const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { analyzeDeepfake } = require('../controllers/deepfakeController');

// POST /api/deepfake/analyze
// Body: { audioBase64, transcript, durationSec, fileSizeKB, mimeType }
router.post('/analyze', protect, analyzeDeepfake);

module.exports = router;

const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { analyzeText } = require('../controllers/textScanController');

// POST /api/text/scan — analyze SMS/WhatsApp/email for fraud
router.post('/scan', protect, analyzeText);

module.exports = router;

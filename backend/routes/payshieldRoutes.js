const express = require('express');
const router  = express.Router();
const { analyzePayment } = require('../controllers/payshieldController');
const { protect } = require('../middleware/authMiddleware');

// POST /api/payshield/analyze
router.post('/analyze', protect, analyzePayment);

module.exports = router;


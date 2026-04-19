const express = require('express');
const router  = express.Router();
const { analyzeKYC } = require('../controllers/kycController');
const { protect } = require('../middleware/authMiddleware');

// POST /api/kyc/analyze
router.post('/analyze', protect, analyzeKYC);

module.exports = router;


const express = require('express');
const router  = express.Router();
const { analyzeSocialProfile } = require('../controllers/socialGuardController');
const { protect } = require('../middleware/authMiddleware');

// POST /api/socialguard/analyze
router.post('/analyze', protect, analyzeSocialProfile);

module.exports = router;


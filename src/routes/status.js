const express = require('express');
const OpenAIService = require('../services/OpenAIService');
const GeminiService = require('../services/GeminiService');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Get backend status and API key availability
// @route   GET /api/status
// @access  Public
router.get('/', async (req, res) => {
  try {
    logger.info('Checking backend status');

    // Check API key availability
    const hasOpenAIKey = !!process.env.OPENAI_API_KEY;
    const hasGeminiKey = !!process.env.GEMINI_API_KEY;

    // Test connections if keys are available
    let openaiStatus = 'not_configured';
    let geminiStatus = 'not_configured';

    if (hasOpenAIKey) {
      try {
        const openaiService = new OpenAIService();
        const isConnected = await openaiService.testConnection();
        openaiStatus = isConnected ? 'connected' : 'error';
      } catch (error) {
        logger.warn('OpenAI connection test failed:', error.message);
        openaiStatus = 'error';
      }
    }

    if (hasGeminiKey) {
      try {
        const geminiService = new GeminiService();
        const isConnected = await geminiService.testConnection();
        geminiStatus = isConnected ? 'connected' : 'error';
      } catch (error) {
        logger.warn('Gemini connection test failed:', error.message);
        geminiStatus = 'error';
      }
    }

    res.json({
      success: true,
      data: {
        backend: 'running',
        timestamp: new Date().toISOString(),
        services: {
          openai: {
            configured: hasOpenAIKey,
            status: openaiStatus
          },
          gemini: {
            configured: hasGeminiKey,
            status: geminiStatus
          }
        }
      }
    });

  } catch (error) {
    logger.error('Status check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check status'
    });
  }
});

module.exports = router;

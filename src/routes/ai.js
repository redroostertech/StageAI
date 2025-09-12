const express = require('express');
const { body, validationResult } = require('express-validator');
const { Space, Property, GeneratedImage } = require('../models');
const OpenAIService = require('../services/OpenAIService');
const GeminiService = require('../services/GeminiService');
const logger = require('../utils/logger');

const router = express.Router();

// Initialize AI services
const openaiService = new OpenAIService();
const geminiService = new GeminiService();

// @desc    Generate AI images
// @route   POST /api/ai/generate-images
// @access  Private
router.post('/generate-images', [
  body('prompt').trim().notEmpty().withMessage('Prompt is required'),
  body('provider').isIn(['openai', 'gemini']).withMessage('Provider must be openai or gemini'),
  body('variations').optional().isInt({ min: 1, max: 4 }).withMessage('Variations must be between 1 and 4'),
  body('roomType').optional().isString().withMessage('Room type must be a string'),
  body('base64Image').optional().isString().withMessage('Base64 image must be a string')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { prompt, provider, variations = 3, roomType = 'living room', base64Image } = req.body;

    logger.info('Generating AI images', { 
      provider, 
      variations, 
      roomType,
      hasImage: !!base64Image 
    });

    let images;
    const roomAnalysis = 'Empty room with good lighting and clean walls';

    try {
      if (provider === 'openai') {
        images = await openaiService.generateImages(prompt, variations, roomAnalysis);
      } else if (provider === 'gemini') {
        if (!base64Image) {
          return res.status(400).json({
            success: false,
            error: 'Base64 image is required for Gemini image generation'
          });
        }
        images = await geminiService.generateImages(prompt, variations, roomAnalysis, base64Image);
      } else {
        return res.status(400).json({
          success: false,
          error: 'Invalid provider specified'
        });
      }

      logger.info('AI images generated successfully', { 
        provider, 
        imageCount: images.length 
      });

      res.json({
        success: true,
        data: {
          images,
          prompt,
          provider,
          roomType,
          variations: images.length
        }
      });

    } catch (aiError) {
      logger.error('AI service error:', aiError);
      res.status(500).json({
        success: false,
        error: `AI generation failed: ${aiError.message}`
      });
    }

  } catch (error) {
    logger.error('Image generation request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate images'
    });
  }
});

// @desc    Generate chat response
// @route   POST /api/ai/chat
// @access  Private
router.post('/chat', [
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('provider').isIn(['openai', 'gemini']).withMessage('Provider must be openai or gemini'),
  body('mode').optional().isIn(['inspo', 'edit']).withMessage('Mode must be inspo or edit'),
  body('context').optional().isObject().withMessage('Context must be an object')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { message, provider, mode = 'inspo', context = {} } = req.body;

    logger.info('Generating chat response', { 
      provider, 
      mode,
      messageLength: message.length 
    });

    try {
      let response;
      const messages = [{ role: 'user', content: message }];

      if (provider === 'openai') {
        response = await openaiService.generateChatResponse(messages, { mode, ...context });
      } else if (provider === 'gemini') {
        response = await geminiService.generateChatResponse(messages, { mode, ...context });
      } else {
        return res.status(400).json({
          success: false,
          error: 'Invalid provider specified'
        });
      }

      logger.info('Chat response generated successfully', { 
        provider, 
        responseLength: response.length 
      });

      res.json({
        success: true,
        data: {
          response,
          provider,
          mode
        }
      });

    } catch (aiError) {
      logger.error('AI chat service error:', aiError);
      res.status(500).json({
        success: false,
        error: `Chat generation failed: ${aiError.message}`
      });
    }

  } catch (error) {
    logger.error('Chat request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate chat response'
    });
  }
});

// @desc    Analyze image
// @route   POST /api/ai/analyze-image
// @access  Private
router.post('/analyze-image', [
  body('imageUrl').isURL().withMessage('Valid image URL is required'),
  body('prompt').optional().isString().withMessage('Prompt must be a string'),
  body('provider').isIn(['openai', 'gemini']).withMessage('Provider must be openai or gemini')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { imageUrl, prompt, provider } = req.body;

    logger.info('Analyzing image', { 
      provider, 
      imageUrl: imageUrl.substring(0, 50) + '...' 
    });

    try {
      let analysis;

      if (provider === 'openai') {
        analysis = await openaiService.analyzeImage(imageUrl, prompt);
      } else if (provider === 'gemini') {
        analysis = await geminiService.analyzeImage(imageUrl, prompt);
      } else {
        return res.status(400).json({
          success: false,
          error: 'Invalid provider specified'
        });
      }

      logger.info('Image analysis completed successfully', { 
        provider, 
        analysisLength: analysis.length 
      });

      res.json({
        success: true,
        data: {
          analysis,
          provider
        }
      });

    } catch (aiError) {
      logger.error('AI image analysis error:', aiError);
      res.status(500).json({
        success: false,
        error: `Image analysis failed: ${aiError.message}`
      });
    }

  } catch (error) {
    logger.error('Image analysis request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze image'
    });
  }
});

// @desc    Refine prompt
// @route   POST /api/ai/refine-prompt
// @access  Private
router.post('/refine-prompt', [
  body('prompt').trim().notEmpty().withMessage('Prompt is required'),
  body('provider').isIn(['openai', 'gemini']).withMessage('Provider must be openai or gemini'),
  body('context').optional().isObject().withMessage('Context must be an object')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { prompt, provider, context = {} } = req.body;

    logger.info('Refining prompt', { 
      provider, 
      promptLength: prompt.length 
    });

    try {
      let refinedPrompt;

      if (provider === 'openai') {
        refinedPrompt = await openaiService.refinePrompt(prompt, context);
      } else if (provider === 'gemini') {
        refinedPrompt = await geminiService.refinePrompt(prompt, context);
      } else {
        return res.status(400).json({
          success: false,
          error: 'Invalid provider specified'
        });
      }

      logger.info('Prompt refinement completed successfully', { 
        provider, 
        originalLength: prompt.length,
        refinedLength: refinedPrompt.length 
      });

      res.json({
        success: true,
        data: {
          originalPrompt: prompt,
          refinedPrompt,
          provider
        }
      });

    } catch (aiError) {
      logger.error('AI prompt refinement error:', aiError);
      res.status(500).json({
        success: false,
        error: `Prompt refinement failed: ${aiError.message}`
      });
    }

  } catch (error) {
    logger.error('Prompt refinement request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to refine prompt'
    });
  }
});

// @desc    Test AI service connection
// @route   POST /api/ai/test-connection
// @access  Private
router.post('/test-connection', [
  body('provider').isIn(['openai', 'gemini']).withMessage('Provider must be openai or gemini')
], async (req, res) => {
  try {
    const { provider } = req.body;

    logger.info('Testing AI service connection', { provider });

    try {
      let isConnected;

      if (provider === 'openai') {
        isConnected = await openaiService.testConnection();
      } else if (provider === 'gemini') {
        isConnected = await geminiService.testConnection();
      } else {
        return res.status(400).json({
          success: false,
          error: 'Invalid provider specified'
        });
      }

      res.json({
        success: true,
        data: {
          provider,
          connected: isConnected
        }
      });

    } catch (aiError) {
      logger.error('AI service connection test error:', aiError);
      res.status(500).json({
        success: false,
        error: `Connection test failed: ${aiError.message}`
      });
    }

  } catch (error) {
    logger.error('Connection test request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to test connection'
    });
  }
});

module.exports = router;
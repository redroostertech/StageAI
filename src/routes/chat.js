const express = require('express');
const { body, validationResult } = require('express-validator');
const { getChatProcessingQueue } = require('../config/queues');
const { query } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Create chat session
// @route   POST /api/chat/sessions
// @access  Private
router.post('/sessions', [
  body('space_id').optional().isUUID().withMessage('Valid space ID required if provided'),
  body('mode').isIn(['inspo', 'edit']).withMessage('Mode must be inspo or edit'),
  body('title').optional().trim()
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

    const { space_id, mode, title } = req.body;

    // Verify space belongs to user if provided
    if (space_id) {
      const spaceResult = await query(
        `SELECT s.*, p.user_id 
         FROM spaces s 
         JOIN properties p ON s.property_id = p.id 
         WHERE s.id = $1 AND p.user_id = $2`,
        [space_id, req.user.id]
      );

      if (spaceResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Space not found or not authorized'
        });
      }
    }

    const sessionResult = await query(
      `INSERT INTO chat_sessions (user_id, space_id, mode, title)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, space_id, mode, title]
    );

    logger.info('Chat session created successfully', { 
      sessionId: sessionResult.rows[0].id,
      userId: req.user.id 
    });

    res.status(201).json({
      success: true,
      data: sessionResult.rows[0]
    });
  } catch (error) {
    logger.error('Create chat session error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Get chat sessions for user
// @route   GET /api/chat/sessions
// @access  Private
router.get('/sessions', async (req, res) => {
  try {
    const sessions = await query(
      `SELECT cs.*, s.name as space_name, p.name as property_name
       FROM chat_sessions cs
       LEFT JOIN spaces s ON cs.space_id = s.id
       LEFT JOIN properties p ON s.property_id = p.id
       WHERE cs.user_id = $1
       ORDER BY cs.updated_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      count: sessions.rows.length,
      data: sessions.rows
    });
  } catch (error) {
    logger.error('Get chat sessions error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Get single chat session
// @route   GET /api/chat/sessions/:id
// @access  Private
router.get('/sessions/:id', async (req, res) => {
  try {
    const sessionResult = await query(
      `SELECT cs.*, s.name as space_name, p.name as property_name
       FROM chat_sessions cs
       LEFT JOIN spaces s ON cs.space_id = s.id
       LEFT JOIN properties p ON s.property_id = p.id
       WHERE cs.id = $1 AND cs.user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Chat session not found or not authorized'
      });
    }

    res.json({
      success: true,
      data: sessionResult.rows[0]
    });
  } catch (error) {
    logger.error('Get chat session error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Get messages for a chat session
// @route   GET /api/chat/sessions/:id/messages
// @access  Private
router.get('/sessions/:id/messages', async (req, res) => {
  try {
    // Verify session belongs to user
    const sessionResult = await query(
      'SELECT * FROM chat_sessions WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Chat session not found or not authorized'
      });
    }

    const messages = await query(
      'SELECT * FROM chat_messages WHERE session_id = $1 ORDER BY created_at ASC',
      [req.params.id]
    );

    res.json({
      success: true,
      count: messages.rows.length,
      data: messages.rows
    });
  } catch (error) {
    logger.error('Get chat messages error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Send message
// @route   POST /api/chat/sessions/:id/messages
// @access  Private
router.post('/sessions/:id/messages', [
  body('content').trim().notEmpty().withMessage('Message content is required'),
  body('sender').isIn(['user', 'assistant']).withMessage('Sender must be user or assistant'),
  body('message_type').optional().isIn(['text', 'image', 'command']).withMessage('Invalid message type'),
  body('metadata').optional().isObject().withMessage('Metadata must be an object')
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

    // Verify session belongs to user
    const sessionResult = await query(
      'SELECT * FROM chat_sessions WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Chat session not found or not authorized'
      });
    }

    const { content, sender, message_type = 'text', metadata = {} } = req.body;

    // Add message to database
    const messageResult = await query(
      `INSERT INTO chat_messages (session_id, sender, content, message_type, metadata)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.params.id, sender, content, message_type, JSON.stringify(metadata)]
    );

    // If it's a user message, process it with AI
    if (sender === 'user') {
      const chatProcessingQueue = getChatProcessingQueue();
      await chatProcessingQueue.add('process-message', {
        session_id: req.params.id,
        message_id: messageResult.rows[0].id,
        content,
        metadata
      });
    }

    logger.info('Message sent successfully', { 
      messageId: messageResult.rows[0].id,
      sessionId: req.params.id,
      userId: req.user.id 
    });

    res.status(201).json({
      success: true,
      data: messageResult.rows[0]
    });
  } catch (error) {
    logger.error('Send message error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Update chat session
// @route   PUT /api/chat/sessions/:id
// @access  Private
router.put('/sessions/:id', [
  body('mode').optional().isIn(['inspo', 'edit']).withMessage('Mode must be inspo or edit'),
  body('title').optional().trim()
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

    // Verify session belongs to user
    const sessionResult = await query(
      'SELECT * FROM chat_sessions WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Chat session not found or not authorized'
      });
    }

    const { mode, title } = req.body;
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (mode !== undefined) {
      updateFields.push(`mode = $${paramCount++}`);
      values.push(mode);
    }
    if (title !== undefined) {
      updateFields.push(`title = $${paramCount++}`);
      values.push(title);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No fields to update'
      });
    }

    values.push(req.params.id);
    const result = await query(
      `UPDATE chat_sessions SET ${updateFields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    logger.info('Chat session updated successfully', { 
      sessionId: req.params.id,
      userId: req.user.id 
    });

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Update chat session error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Delete chat session
// @route   DELETE /api/chat/sessions/:id
// @access  Private
router.delete('/sessions/:id', async (req, res) => {
  try {
    // Verify session belongs to user
    const sessionResult = await query(
      'SELECT * FROM chat_sessions WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Chat session not found or not authorized'
      });
    }

    await query('DELETE FROM chat_sessions WHERE id = $1', [req.params.id]);

    logger.info('Chat session deleted successfully', { 
      sessionId: req.params.id,
      userId: req.user.id 
    });

    res.json({
      success: true,
      message: 'Chat session deleted successfully'
    });
  } catch (error) {
    logger.error('Delete chat session error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

module.exports = router;

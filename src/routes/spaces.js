const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Get all spaces for a property
// @route   GET /api/spaces/property/:propertyId
// @access  Private
router.get('/property/:propertyId', async (req, res) => {
  try {
    // Verify property belongs to user
    const propertyResult = await query(
      'SELECT * FROM properties WHERE id = $1 AND user_id = $2',
      [req.params.propertyId, req.user.id]
    );

    if (propertyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Property not found or not authorized'
      });
    }

    const spaces = await query(
      'SELECT * FROM spaces WHERE property_id = $1 ORDER BY created_at DESC',
      [req.params.propertyId]
    );

    res.json({
      success: true,
      count: spaces.rows.length,
      data: spaces.rows
    });
  } catch (error) {
    logger.error('Get spaces error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Get single space
// @route   GET /api/spaces/:id
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const spaceResult = await query(
      `SELECT s.*, p.user_id 
       FROM spaces s 
       JOIN properties p ON s.property_id = p.id 
       WHERE s.id = $1 AND p.user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (spaceResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Space not found or not authorized'
      });
    }

    res.json({
      success: true,
      data: spaceResult.rows[0]
    });
  } catch (error) {
    logger.error('Get space error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Create new space
// @route   POST /api/spaces
// @access  Private
router.post('/', [
  body('property_id').isUUID().withMessage('Valid property ID is required'),
  body('name').trim().notEmpty().withMessage('Space name is required'),
  body('room_type').trim().notEmpty().withMessage('Room type is required'),
  body('original_image_url').optional().isURL(),
  body('original_image_path').optional().trim(),
  body('prompt').optional().trim(),
  body('style').optional().trim()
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

    const { property_id, name, room_type, original_image_url, original_image_path, prompt, style } = req.body;

    // Verify property belongs to user
    const propertyResult = await query(
      'SELECT * FROM properties WHERE id = $1 AND user_id = $2',
      [property_id, req.user.id]
    );

    if (propertyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Property not found or not authorized'
      });
    }

    const spaceResult = await query(
      `INSERT INTO spaces (property_id, name, room_type, original_image_url, original_image_path, prompt, style)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [property_id, name, room_type, original_image_url, original_image_path, prompt, style]
    );

    logger.info('Space created successfully', { 
      spaceId: spaceResult.rows[0].id, 
      userId: req.user.id 
    });

    res.status(201).json({
      success: true,
      data: spaceResult.rows[0]
    });
  } catch (error) {
    logger.error('Create space error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Update space
// @route   PUT /api/spaces/:id
// @access  Private
router.put('/:id', [
  body('name').optional().trim().notEmpty(),
  body('room_type').optional().trim().notEmpty(),
  body('original_image_url').optional().isURL(),
  body('original_image_path').optional().trim(),
  body('selected_image_url').optional().isURL(),
  body('selected_image_path').optional().trim(),
  body('prompt').optional().trim(),
  body('style').optional().trim(),
  body('status').optional().isIn(['active', 'inactive', 'archived'])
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

    // Verify space belongs to user
    const spaceResult = await query(
      `SELECT s.*, p.user_id 
       FROM spaces s 
       JOIN properties p ON s.property_id = p.id 
       WHERE s.id = $1 AND p.user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (spaceResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Space not found or not authorized'
      });
    }

    const { name, room_type, original_image_url, original_image_path, selected_image_url, selected_image_path, prompt, style, status } = req.body;

    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (name !== undefined) {
      updateFields.push(`name = $${paramCount++}`);
      values.push(name);
    }
    if (room_type !== undefined) {
      updateFields.push(`room_type = $${paramCount++}`);
      values.push(room_type);
    }
    if (original_image_url !== undefined) {
      updateFields.push(`original_image_url = $${paramCount++}`);
      values.push(original_image_url);
    }
    if (original_image_path !== undefined) {
      updateFields.push(`original_image_path = $${paramCount++}`);
      values.push(original_image_path);
    }
    if (selected_image_url !== undefined) {
      updateFields.push(`selected_image_url = $${paramCount++}`);
      values.push(selected_image_url);
    }
    if (selected_image_path !== undefined) {
      updateFields.push(`selected_image_path = $${paramCount++}`);
      values.push(selected_image_path);
    }
    if (prompt !== undefined) {
      updateFields.push(`prompt = $${paramCount++}`);
      values.push(prompt);
    }
    if (style !== undefined) {
      updateFields.push(`style = $${paramCount++}`);
      values.push(style);
    }
    if (status !== undefined) {
      updateFields.push(`status = $${paramCount++}`);
      values.push(status);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No fields to update'
      });
    }

    values.push(req.params.id);
    const result = await query(
      `UPDATE spaces SET ${updateFields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    logger.info('Space updated successfully', { 
      spaceId: result.rows[0].id, 
      userId: req.user.id 
    });

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    logger.error('Update space error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Delete space
// @route   DELETE /api/spaces/:id
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    // Verify space belongs to user
    const spaceResult = await query(
      `SELECT s.*, p.user_id 
       FROM spaces s 
       JOIN properties p ON s.property_id = p.id 
       WHERE s.id = $1 AND p.user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (spaceResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Space not found or not authorized'
      });
    }

    await query('DELETE FROM spaces WHERE id = $1', [req.params.id]);

    logger.info('Space deleted successfully', { 
      spaceId: req.params.id, 
      userId: req.user.id 
    });

    res.json({
      success: true,
      message: 'Space deleted successfully'
    });
  } catch (error) {
    logger.error('Delete space error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

module.exports = router;

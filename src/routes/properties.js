const express = require('express');
const { body, validationResult } = require('express-validator');
const { Property } = require('../models');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Get all properties for user
// @route   GET /api/properties
// @access  Private
router.get('/', async (req, res) => {
  try {
    const properties = await Property.findAll({ 
      where: { user_id: req.user.id },
      order: [['createdAt', 'DESC']]
    });
    
    res.json({
      success: true,
      count: properties.length,
      data: properties
    });
  } catch (error) {
    logger.error('Get properties error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Get single property
// @route   GET /api/properties/:id
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const property = await Property.findByPk(req.params.id);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        error: 'Property not found'
      });
    }

    // Check if property belongs to user
    if (property.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this property'
      });
    }

    res.json({
      success: true,
      data: property
    });
  } catch (error) {
    logger.error('Get property error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Create new property
// @route   POST /api/properties
// @access  Private
router.post('/', [
  body('name').trim().notEmpty().withMessage('Property name is required'),
  body('location').optional().trim(),
  body('property_type').optional().trim(),
  body('description').optional().trim()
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

    const { name, location, property_type, description } = req.body;

    const property = await Property.create({
      user_id: req.user.id,
      name,
      location,
      property_type,
      description
    });

    logger.info('Property created successfully', { 
      propertyId: property.id, 
      userId: req.user.id 
    });

    res.status(201).json({
      success: true,
      data: property
    });
  } catch (error) {
    logger.error('Create property error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Update property
// @route   PUT /api/properties/:id
// @access  Private
router.put('/:id', [
  body('name').optional().trim().notEmpty(),
  body('location').optional().trim(),
  body('property_type').optional().trim(),
  body('description').optional().trim()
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

    let property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        error: 'Property not found'
      });
    }

    // Check if property belongs to user
    if (property.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this property'
      });
    }

    const { name, location, property_type, description } = req.body;

    property = await property.update({
      name,
      location,
      property_type,
      description
    });

    logger.info('Property updated successfully', { 
      propertyId: property.id, 
      userId: req.user.id 
    });

    res.json({
      success: true,
      data: property
    });
  } catch (error) {
    logger.error('Update property error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// @desc    Delete property
// @route   DELETE /api/properties/:id
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    const property = await Property.findByPk(req.params.id);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        error: 'Property not found'
      });
    }

    // Check if property belongs to user
    if (property.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this property'
      });
    }

    await property.delete();

    logger.info('Property deleted successfully', { 
      propertyId: property.id, 
      userId: req.user.id 
    });

    res.json({
      success: true,
      message: 'Property deleted successfully'
    });
  } catch (error) {
    logger.error('Delete property error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

module.exports = router;

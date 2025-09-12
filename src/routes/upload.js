const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

const router = express.Router();

// Ensure upload directory exists
const uploadDir = process.env.UPLOAD_DIR || 'uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = (process.env.ALLOWED_IMAGE_TYPES || 'image/jpeg,image/png,image/webp,image/gif').split(',');
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 25 * 1024 * 1024 // 25MB limit
  }
});

// @desc    Upload single image
// @route   POST /api/upload/image
// @access  Private
router.post('/image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No image file provided'
      });
    }

    const originalPath = req.file.path;
    const filename = req.file.filename;
    const originalName = req.file.originalname;

    // Process image with Sharp (resize, optimize)
    const processedFilename = `processed-${filename}`;
    const processedPath = path.join(uploadDir, processedFilename);

    await sharp(originalPath)
      .resize(1920, 1080, { 
        fit: 'inside',
        withoutEnlargement: true 
      })
      .jpeg({ quality: 85 })
      .toFile(processedPath);

    // Clean up original file
    fs.unlinkSync(originalPath);

    const imageUrl = `/uploads/${processedFilename}`;
    const imagePath = processedPath;

    logger.info('Image uploaded successfully', { 
      filename: processedFilename,
      userId: req.user.id 
    });

    res.json({
      success: true,
      data: {
        filename: processedFilename,
        originalName: originalName,
        url: imageUrl,
        path: imagePath,
        size: req.file.size,
        mimetype: req.file.mimetype
      }
    });
  } catch (error) {
    logger.error('Image upload error:', error);
    
    // Clean up file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      error: 'Image upload failed'
    });
  }
});

// @desc    Upload multiple images
// @route   POST /api/upload/images
// @access  Private
router.post('/images', upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No image files provided'
      });
    }

    const uploadedImages = [];

    for (const file of req.files) {
      try {
        const originalPath = file.path;
        const filename = file.filename;
        const originalName = file.originalname;

        // Process image with Sharp
        const processedFilename = `processed-${filename}`;
        const processedPath = path.join(uploadDir, processedFilename);

        await sharp(originalPath)
          .resize(1920, 1080, { 
            fit: 'inside',
            withoutEnlargement: true 
          })
          .jpeg({ quality: 85 })
          .toFile(processedPath);

        // Clean up original file
        fs.unlinkSync(originalPath);

        const imageUrl = `/uploads/${processedFilename}`;
        const imagePath = processedPath;

        uploadedImages.push({
          filename: processedFilename,
          originalName: originalName,
          url: imageUrl,
          path: imagePath,
          size: file.size,
          mimetype: file.mimetype
        });
      } catch (fileError) {
        logger.error('Error processing file:', fileError);
        // Clean up file if it exists
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      }
    }

    logger.info('Multiple images uploaded successfully', { 
      count: uploadedImages.length,
      userId: req.user.id 
    });

    res.json({
      success: true,
      count: uploadedImages.length,
      data: uploadedImages
    });
  } catch (error) {
    logger.error('Multiple image upload error:', error);
    
    // Clean up all files
    if (req.files) {
      req.files.forEach(file => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
    }

    res.status(500).json({
      success: false,
      error: 'Image upload failed'
    });
  }
});

// @desc    Delete image
// @route   DELETE /api/upload/image/:filename
// @access  Private
router.delete('/image/:filename', async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(uploadDir, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: 'Image not found'
      });
    }

    fs.unlinkSync(filePath);

    logger.info('Image deleted successfully', { 
      filename: filename,
      userId: req.user.id 
    });

    res.json({
      success: true,
      message: 'Image deleted successfully'
    });
  } catch (error) {
    logger.error('Image deletion error:', error);
    res.status(500).json({
      success: false,
      error: 'Image deletion failed'
    });
  }
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File too large. Maximum size is 25MB.'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Too many files. Maximum is 10 files.'
      });
    }
  }
  
  if (error.message.includes('Invalid file type')) {
    return res.status(400).json({
      success: false,
      error: error.message
    });
  }

  next(error);
});

module.exports = router;

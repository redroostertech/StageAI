const { setupQueues, getImageGenerationQueue, getChatProcessingQueue } = require('../config/queues');
const { connectDB } = require('../config/database');
const { connectRedis } = require('../config/redis');
const logger = require('../utils/logger');

// AI Service imports
const OpenAIService = require('../services/OpenAIService');
const GeminiService = require('../services/GeminiService');

class QueueWorker {
  constructor() {
    this.imageGenerationQueue = null;
    this.chatProcessingQueue = null;
    this.openaiService = null;
    this.geminiService = null;
  }

  async initialize() {
    try {
      // Connect to database
      await connectDB();
      logger.info('Database connected for queue worker');

      // Connect to Redis
      const redisClient = connectRedis();
      await redisClient.connect();
      logger.info('Redis connected for queue worker');

      // Setup queues
      const queues = await setupQueues();
      this.imageGenerationQueue = queues.imageGenerationQueue;
      this.chatProcessingQueue = queues.chatProcessingQueue;

      // Initialize AI services
      this.openaiService = new OpenAIService();
      this.geminiService = new GeminiService();

      // Setup queue processors
      this.setupImageGenerationProcessor();
      this.setupChatProcessingProcessor();

      logger.info('Queue worker initialized successfully');
    } catch (error) {
      logger.error('Queue worker initialization error:', error);
      throw error;
    }
  }

  setupImageGenerationProcessor() {
    this.imageGenerationQueue.process('generate-images', async (job) => {
      const { space_id, prompt, provider, variations, user_id } = job.data;
      
      try {
        logger.info('Processing image generation job', { 
          jobId: job.id, 
          spaceId: space_id, 
          provider 
        });

        let images = [];
        
        if (provider === 'openai') {
          images = await this.openaiService.generateImages(prompt, variations);
        } else if (provider === 'gemini') {
          images = await this.geminiService.generateImages(prompt, variations);
        } else {
          throw new Error(`Unsupported provider: ${provider}`);
        }

        // Save generated images to database
        const { query } = require('../config/database');
        const savedImages = [];

        for (let i = 0; i < images.length; i++) {
          const image = images[i];
          const result = await query(
            `INSERT INTO generated_images (space_id, image_url, image_path, prompt, provider, variation_index)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [space_id, image.url, image.path, prompt, provider, i + 1]
          );
          savedImages.push(result.rows[0]);
        }

        logger.info('Image generation completed successfully', { 
          jobId: job.id, 
          spaceId: space_id, 
          imageCount: savedImages.length 
        });

        return {
          success: true,
          images: savedImages,
          space_id,
          prompt,
          provider
        };
      } catch (error) {
        logger.error('Image generation job failed', { 
          jobId: job.id, 
          spaceId: space_id, 
          error: error.message 
        });
        throw error;
      }
    });
  }

  setupChatProcessingProcessor() {
    this.chatProcessingQueue.process('process-message', async (job) => {
      const { session_id, message_id, content, metadata } = job.data;
      
      try {
        logger.info('Processing chat message', { 
          jobId: job.id, 
          sessionId: session_id, 
          messageId: message_id 
        });

        // Get session details
        const { query } = require('../config/database');
        const sessionResult = await query(
          'SELECT * FROM chat_sessions WHERE id = $1',
          [session_id]
        );

        if (sessionResult.rows.length === 0) {
          throw new Error('Chat session not found');
        }

        const session = sessionResult.rows[0];
        let aiResponse = '';

        // Process based on mode
        if (session.mode === 'inspo') {
          // Inspiration mode - general conversation about design
          aiResponse = await this.processInspoMessage(content, session);
        } else if (session.mode === 'edit') {
          // Edit mode - specific image editing instructions
          aiResponse = await this.processEditMessage(content, session);
        }

        // Save AI response to database
        await query(
          `INSERT INTO chat_messages (session_id, sender, content, message_type, metadata)
           VALUES ($1, $2, $3, $4, $5)`,
          [session_id, 'assistant', aiResponse, 'text', JSON.stringify({ processed: true })]
        );

        logger.info('Chat message processed successfully', { 
          jobId: job.id, 
          sessionId: session_id 
        });

        return {
          success: true,
          session_id,
          response: aiResponse
        };
      } catch (error) {
        logger.error('Chat processing job failed', { 
          jobId: job.id, 
          sessionId: session_id, 
          error: error.message 
        });
        throw error;
      }
    });
  }

  async processInspoMessage(content, session) {
    // Use AI to generate inspirational design advice
    const prompt = `You are an interior design expert. The user is asking for design inspiration: "${content}". 
    Provide helpful, creative, and inspiring design advice. Keep it conversational and encouraging.`;
    
    // For now, return a simple response. In production, integrate with OpenAI or Gemini
    return `I'd love to help you with design inspiration! "${content}" sounds like a great starting point. 
    Let me think about some creative ideas that could work well for your space...`;
  }

  async processEditMessage(content, session) {
    // Use AI to process image editing instructions
    const prompt = `The user wants to edit an image with these instructions: "${content}". 
    Analyze the request and provide specific, actionable editing guidance.`;
    
    // For now, return a simple response. In production, integrate with AI services
    return `I understand you want to make changes: "${content}". Let me help you refine this image 
    with those specific modifications in mind...`;
  }

  async start() {
    try {
      await this.initialize();
      logger.info('Queue worker started successfully');
    } catch (error) {
      logger.error('Failed to start queue worker:', error);
      process.exit(1);
    }
  }

  async stop() {
    try {
      if (this.imageGenerationQueue) {
        await this.imageGenerationQueue.close();
      }
      if (this.chatProcessingQueue) {
        await this.chatProcessingQueue.close();
      }
      logger.info('Queue worker stopped successfully');
    } catch (error) {
      logger.error('Error stopping queue worker:', error);
    }
  }
}

// Start worker if this file is run directly
if (require.main === module) {
  const worker = new QueueWorker();
  worker.start();

  // Graceful shutdown
  process.on('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down queue worker');
    worker.stop().then(() => process.exit(0));
  });

  process.on('SIGINT', () => {
    logger.info('SIGINT received, shutting down queue worker');
    worker.stop().then(() => process.exit(0));
  });
}

module.exports = QueueWorker;

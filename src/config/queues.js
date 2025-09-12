const Queue = require('bull');
const { getRedisClient } = require('./redis');
const logger = require('../utils/logger');

let imageGenerationQueue;
let chatProcessingQueue;

const setupQueues = async () => {
  try {
    const redisClient = getRedisClient();
    
    // Image generation queue
    imageGenerationQueue = new Queue('image generation', {
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
      },
      defaultJobOptions: {
        removeOnComplete: 10,
        removeOnFail: 5,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    });

    // Chat processing queue
    chatProcessingQueue = new Queue('chat processing', {
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
      },
      defaultJobOptions: {
        removeOnComplete: 20,
        removeOnFail: 10,
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
      },
    });

    // Queue event handlers
    imageGenerationQueue.on('completed', (job, result) => {
      logger.info(`Image generation job ${job.id} completed`, { result });
    });

    imageGenerationQueue.on('failed', (job, err) => {
      logger.error(`Image generation job ${job.id} failed:`, err);
    });

    chatProcessingQueue.on('completed', (job, result) => {
      logger.info(`Chat processing job ${job.id} completed`, { result });
    });

    chatProcessingQueue.on('failed', (job, err) => {
      logger.error(`Chat processing job ${job.id} failed:`, err);
    });

    logger.info('Queues setup successfully');
    return { imageGenerationQueue, chatProcessingQueue };
  } catch (error) {
    logger.error('Queue setup error:', error);
    throw error;
  }
};

const getImageGenerationQueue = () => {
  if (!imageGenerationQueue) {
    throw new Error('Image generation queue not initialized. Call setupQueues() first.');
  }
  return imageGenerationQueue;
};

const getChatProcessingQueue = () => {
  if (!chatProcessingQueue) {
    throw new Error('Chat processing queue not initialized. Call setupQueues() first.');
  }
  return chatProcessingQueue;
};

const closeQueues = async () => {
  if (imageGenerationQueue) {
    await imageGenerationQueue.close();
  }
  if (chatProcessingQueue) {
    await chatProcessingQueue.close();
  }
  logger.info('Queues closed');
};

module.exports = {
  setupQueues,
  getImageGenerationQueue,
  getChatProcessingQueue,
  closeQueues
};

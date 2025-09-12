const { Sequelize } = require('sequelize');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

let sequelize;

const connectDB = async () => {
  try {
    // Ensure database directory exists
    const dbDir = path.join(__dirname, '../../data');
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    const dbPath = path.join(dbDir, 'realestate_ai.db');
    
    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: dbPath,
      logging: (msg) => logger.debug('Sequelize:', msg),
      define: {
        timestamps: true,
        underscored: false,
        freezeTableName: true
      }
    });

    // Test the connection
    await sequelize.authenticate();
    logger.info('SQLite connected successfully via Sequelize');
    
    return sequelize;
  } catch (error) {
    logger.error('SQLite connection error:', error);
    throw error;
  }
};

const getSequelize = () => {
  if (!sequelize) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return sequelize;
};

const closeDB = async () => {
  if (sequelize) {
    await sequelize.close();
    logger.info('SQLite connection closed');
  }
};

module.exports = {
  connectDB,
  getSequelize,
  closeDB
};

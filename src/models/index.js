const { Sequelize } = require('sequelize');
const path = require('path');
const fs = require('fs');

// Import model definitions
const defineUser = require('./User');
const defineProperty = require('./Property');
const defineSpace = require('./Space');
const defineGeneratedImage = require('./GeneratedImage');
const defineChatSession = require('./ChatSession');
const defineChatMessage = require('./ChatMessage');
const defineEditHistory = require('./EditHistory');
const defineApiKey = require('./ApiKey');

// Create Sequelize instance
const dbDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'realestate_ai.db');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: dbPath,
  logging: false, // Disable logging for now
  define: {
    timestamps: true,
    underscored: false,
    freezeTableName: true
  }
});

// Define all models
const User = defineUser(sequelize);
const Property = defineProperty(sequelize);
const Space = defineSpace(sequelize);
const GeneratedImage = defineGeneratedImage(sequelize);
const ChatSession = defineChatSession(sequelize);
const ChatMessage = defineChatMessage(sequelize);
const EditHistory = defineEditHistory(sequelize);
const ApiKey = defineApiKey(sequelize);

// Define associations
User.hasMany(Property, { foreignKey: 'user_id', as: 'properties' });
Property.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Property.hasMany(Space, { foreignKey: 'property_id', as: 'spaces' });
Space.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });

Space.hasMany(GeneratedImage, { foreignKey: 'space_id', as: 'generatedImages' });
GeneratedImage.belongsTo(Space, { foreignKey: 'space_id', as: 'space' });

User.hasMany(ChatSession, { foreignKey: 'user_id', as: 'chatSessions' });
ChatSession.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Space.hasMany(ChatSession, { foreignKey: 'space_id', as: 'chatSessions' });
ChatSession.belongsTo(Space, { foreignKey: 'space_id', as: 'space' });

ChatSession.hasMany(ChatMessage, { foreignKey: 'session_id', as: 'messages' });
ChatMessage.belongsTo(ChatSession, { foreignKey: 'session_id', as: 'session' });

Space.hasMany(EditHistory, { foreignKey: 'space_id', as: 'editHistory' });
EditHistory.belongsTo(Space, { foreignKey: 'space_id', as: 'space' });

ChatSession.hasMany(EditHistory, { foreignKey: 'session_id', as: 'editHistory' });
EditHistory.belongsTo(ChatSession, { foreignKey: 'session_id', as: 'session' });

User.hasMany(ApiKey, { foreignKey: 'user_id', as: 'apiKeys' });
ApiKey.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

module.exports = {
  sequelize,
  User,
  Property,
  Space,
  GeneratedImage,
  ChatSession,
  ChatMessage,
  EditHistory,
  ApiKey
};
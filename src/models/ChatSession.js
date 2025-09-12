const { DataTypes } = require('sequelize');

const defineChatSession = (sequelize) => {
  const ChatSession = sequelize.define('ChatSession', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    mode: {
      type: DataTypes.ENUM('inspo', 'edit'),
      defaultValue: 'inspo'
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  });

  return ChatSession;
};

module.exports = defineChatSession;

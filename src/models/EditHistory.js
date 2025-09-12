const { DataTypes } = require('sequelize');

const defineEditHistory = (sequelize) => {
  const EditHistory = sequelize.define('EditHistory', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    original_image_url: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    edited_image_url: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    prompt: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'failed'),
      defaultValue: 'pending'
    }
  });

  return EditHistory;
};

module.exports = defineEditHistory;

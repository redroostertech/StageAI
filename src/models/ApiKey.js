const { DataTypes } = require('sequelize');

const defineApiKey = (sequelize) => {
  const ApiKey = sequelize.define('ApiKey', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    provider: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    encrypted_key: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  });

  return ApiKey;
};

module.exports = defineApiKey;

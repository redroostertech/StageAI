const { DataTypes } = require('sequelize');

const defineGeneratedImage = (sequelize) => {
  const GeneratedImage = sequelize.define('GeneratedImage', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    image_url: {
      type: DataTypes.STRING(500),
      allowNull: false
    },
    image_path: {
      type: DataTypes.STRING(500),
      allowNull: false
    },
    prompt: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    provider: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    variation_index: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    is_selected: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true
    },
    space_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Space',
        key: 'id'
      }
    }
  });

  return GeneratedImage;
};

module.exports = defineGeneratedImage;

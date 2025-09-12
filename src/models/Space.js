const { DataTypes } = require('sequelize');

const defineSpace = (sequelize) => {
  const Space = sequelize.define('Space', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [1, 255]
      }
    },
    room_type: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    original_image_url: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    original_image_path: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    selected_image_url: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    selected_image_path: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    prompt: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    style: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'archived', 'generated'),
      defaultValue: 'active'
    },
    type: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    thumbnail: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true
    },
    property_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Property',
        key: 'id'
      }
    }
  });

  return Space;
};

module.exports = defineSpace;

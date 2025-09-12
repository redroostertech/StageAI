const { DataTypes } = require('sequelize');

const defineProperty = (sequelize) => {
  const Property = sequelize.define('Property', {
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
    location: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    property_type: {
      type: DataTypes.ENUM('apartment', 'house', 'condo', 'townhouse', 'studio', 'loft', 'office', 'commercial', 'other'),
      allowNull: true
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  });

  return Property;
};

module.exports = defineProperty;

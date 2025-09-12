const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

const defineUser = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    password_hash: {
      type: DataTypes.STRING,
      allowNull: false
    },
    first_name: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    last_name: {
      type: DataTypes.STRING(100),
      allowNull: true
    }
  }, {
    hooks: {
      beforeCreate: async (user) => {
        if (user.password_hash) {
          const saltRounds = 12;
          user.password_hash = await bcrypt.hash(user.password_hash, saltRounds);
        }
      }
    }
  });

  // Add instance methods
  User.prototype.verifyPassword = async function(password) {
    return await bcrypt.compare(password, this.password_hash);
  };

  User.prototype.toJSON = function() {
    const values = { ...this.dataValues };
    delete values.password_hash;
    return values;
  };

  return User;
};

module.exports = defineUser;

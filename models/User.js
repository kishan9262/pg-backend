const { DataTypes, Op } = require('sequelize');
const { sequelize, modelOptions } = require('./sequelize');
const { preserveWrites, wasUpdated } = require('./preserveWrites');

/**
 * User Model - admin accounts
 */
const User = sequelize.define(
    'User',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true,
        },
        password_hash: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        reset_token: {
            type: DataTypes.STRING(255),
            allowNull: true,
            defaultValue: null,
        },
        reset_token_expiry: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
        },
    },
    modelOptions('users', {
        indexes: [
            { name: 'idx_email', fields: ['email'] },
            { name: 'idx_reset_token', fields: ['reset_token'] },
        ],
    })
);

preserveWrites(User);

/**
 * Find user by email
 * @param {string} email
 * @returns {Promise<Object|null>}
 */
User.findByEmail = async function (email) {
    const user = await User.findOne({ where: { email } });
    return user ? user.get({ plain: true }) : null;
};

/**
 * Find user by ID
 * @param {number} id
 * @returns {Promise<Object|null>}
 */
User.findById = async function (id) {
    const user = await User.findOne({
        where: { id },
        attributes: ['id', 'email', 'created_at'],
    });
    return user ? user.get({ plain: true }) : null;
};

/**
 * Create new user
 * @param {Object} userData - { email, password_hash }
 * @returns {Promise<Object>}
 */
User.create = async function (userData) {
    const user = await User.rawCreate({
        email: userData.email,
        password_hash: userData.password_hash,
    });
    return { id: user.id, email: user.email };
};

/**
 * Update reset token and expiry
 * @param {string} email
 * @param {string} token
 * @param {Date} expiry
 * @returns {Promise<boolean>}
 */
User.setResetToken = async function (email, token, expiry) {
    const result = await User.rawUpdate({ reset_token: token, reset_token_expiry: expiry }, { where: { email } });
    return wasUpdated(result);
};

/**
 * Find user by reset token
 * @param {string} token
 * @returns {Promise<Object|null>}
 */
User.findByResetToken = async function (token) {
    const user = await User.findOne({
        where: {
            reset_token: token,
            reset_token_expiry: { [Op.gt]: sequelize.literal('NOW()') },
        },
    });
    return user ? user.get({ plain: true }) : null;
};

/**
 * Update password and clear reset token
 * @param {number} userId
 * @param {string} newPasswordHash
 * @returns {Promise<boolean>}
 */
User.updatePassword = async function (userId, newPasswordHash) {
    const result = await User.rawUpdate(
        { password_hash: newPasswordHash, reset_token: null, reset_token_expiry: null },
        { where: { id: userId } }
    );
    return wasUpdated(result);
};

module.exports = User;

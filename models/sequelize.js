const { Sequelize } = require('sequelize');
const config = require('../config/config');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);

/**
 * Shared define() options so every model uses the schema.sql column names.
 * @param {string} tableName
 * @param {object} [extra]
 */
function modelOptions(tableName, extra = {}) {
    return {
        tableName,
        freezeTableName: true,
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        charset: 'utf8mb4',
        collate: 'utf8mb4_unicode_ci',
        ...extra,
    };
}

module.exports = { sequelize, Sequelize, modelOptions };

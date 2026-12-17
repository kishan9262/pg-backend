const { sequelize } = require('../models');

/**
 * Verify the Sequelize connection used by the API.
 */
const testConnection = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ TiDB Cloud Database connected successfully');
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        process.exit(1);
    }
};

module.exports = { sequelize, testConnection };

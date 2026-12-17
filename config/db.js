const mysql = require('mysql2/promise');
require('dotenv').config();

// Create secure TiDB Cloud connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 4000,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    // Enable SSL/TLS for TiDB Cloud
    ssl: {
        minVersion: 'TLSv1.2',
    },

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
});

// Test database connection
const testConnection = async () => {
    try {
        const connection = await pool.getConnection();

        console.log('✅ TiDB Cloud Database connected successfully');

        connection.release();
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        process.exit(1);
    }
};

module.exports = { pool, testConnection };

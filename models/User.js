const { pool } = require('../config/db');

/**
 * User Model - Database operations for users table
 */
class User {
    /**
     * Find user by email
     * @param {string} email
     * @returns {Promise<Object|null>}
     */
    static async findByEmail(email) {
        try {
            const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Find user by ID
     * @param {number} id
     * @returns {Promise<Object|null>}
     */
    static async findById(id) {
        try {
            const [rows] = await pool.query('SELECT id, email, created_at FROM users WHERE id = ?', [id]);
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Create new user
     * @param {Object} userData - { email, password_hash }
     * @returns {Promise<Object>}
     */
    static async create(userData) {
        try {
            const [result] = await pool.query('INSERT INTO users (email, password_hash) VALUES (?, ?)', [
                userData.email,
                userData.password_hash,
            ]);
            return { id: result.insertId, email: userData.email };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Update reset token and expiry
     * @param {string} email
     * @param {string} token
     * @param {Date} expiry
     * @returns {Promise<boolean>}
     */
    static async setResetToken(email, token, expiry) {
        try {
            const [result] = await pool.query('UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE email = ?', [
                token,
                expiry,
                email,
            ]);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Find user by reset token
     * @param {string} token
     * @returns {Promise<Object|null>}
     */
    static async findByResetToken(token) {
        try {
            const [rows] = await pool.query('SELECT * FROM users WHERE reset_token = ? AND reset_token_expiry > NOW()', [token]);
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Update password and clear reset token
     * @param {number} userId
     * @param {string} newPasswordHash
     * @returns {Promise<boolean>}
     */
    static async updatePassword(userId, newPasswordHash) {
        try {
            const [result] = await pool.query(
                'UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expiry = NULL WHERE id = ?',
                [newPasswordHash, userId]
            );
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }
}

module.exports = User;

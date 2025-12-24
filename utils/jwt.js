const jwt = require('jsonwebtoken');
require('dotenv').config();

/**
 * Generate JWT token
 * @param {Object} payload - Data to encode in token (e.g., user id)
 * @returns {string} - JWT token
 */
const generateToken = (payload) => {
    return jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '7d',
    });
};

/**
 * Verify JWT token
 * @param {string} token - JWT token to verify
 * @returns {Object|null} - Decoded payload or null if invalid
 */
const verifyToken = (token) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return null;
    }
};

/**
 * Send JWT token in HTTP-only cookie
 * @param {Object} res - Express response object
 * @param {string} token - JWT token
 */
const sendTokenCookie = (res, token) => {
    const isProduction = process.env.NODE_ENV === 'production';
    const options = {
        expires: new Date(Date.now() + (process.env.JWT_COOKIE_EXPIRE || 7) * 24 * 60 * 60 * 1000),
        httpOnly: true,
        secure: isProduction, // Secure is required for SameSite=None
        sameSite: isProduction ? 'none' : 'lax', // Allow cross-site in production
    };

    res.cookie('token', token, options);
};

/**
 * Clear JWT cookie
 * @param {Object} res - Express response object
 */
const clearTokenCookie = (res) => {
    res.cookie('token', '', {
        expires: new Date(0),
        httpOnly: true,
    });
};

module.exports = {
    generateToken,
    verifyToken,
    sendTokenCookie,
    clearTokenCookie,
};

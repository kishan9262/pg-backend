const { verifyToken } = require('../utils/jwt');
const { pool } = require('../config/db');

/**
 * Protect routes - verify JWT token from cookie
 */
const protect = async (req, res, next) => {
    try {
        let token;

        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                error: 'Not authorized. Please login.',
            });
        }

        // Verify token
        const decoded = verifyToken(token);

        if (!decoded) {
            return res.status(401).json({
                success: false,
                error: 'Invalid token. Please login again.',
            });
        }

        // Get user from database
        const [users] = await pool.query('SELECT id, email, created_at FROM users WHERE id = ?', [decoded.id]);

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                error: 'User not found. Please login again.',
            });
        }

        // Attach user to request
        req.user = users[0];
        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        res.status(401).json({
            success: false,
            error: 'Authentication failed',
        });
    }
};

module.exports = { protect };

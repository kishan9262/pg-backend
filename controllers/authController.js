const User = require('../models/User');
const { hashPassword, comparePassword } = require('../utils/bcrypt');
const { generateToken, sendTokenCookie, clearTokenCookie } = require('../utils/jwt');
const crypto = require('crypto');

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Please provide email and password',
            });
        }

        // Find user
        const user = await User.findByEmail(email);

        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials',
            });
        }

        // Check password
        const storedPassword = user.password_hash || user.password;

        if (!storedPassword) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials',
            });
        }

        let isMatch = false;

        // If password looks like bcrypt hash
        if (storedPassword.startsWith('$2')) {
            isMatch = await comparePassword(password, storedPassword);
        } else {
            // Fallback for plain text passwords (legacy/dev data)
            isMatch = password === storedPassword;
        }

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials',
            });
        }

        // Generate token and send cookie
        const token = generateToken({ id: user.id });
        sendTokenCookie(res, token);

        res.status(200).json({
            success: true,
            data: {
                id: user.id,
                email: user.email,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Logout user
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = async (req, res, next) => {
    try {
        clearTokenCookie(res);

        res.status(200).json({
            success: true,
            message: 'Logged out successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found',
            });
        }

        res.status(200).json({
            success: true,
            data: user,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Forgot password - generate reset token
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                error: 'Please provide email',
            });
        }

        const user = await User.findByEmail(email);

        if (!user) {
            // Don't reveal if user exists
            return res.status(200).json({
                success: true,
                message: 'If the email exists, a reset token has been generated',
            });
        }

        // Generate reset token
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

        await User.setResetToken(email, resetToken, resetTokenExpiry);

        // In production, send email with reset link
        // For now, return token in response (REMOVE IN PRODUCTION)
        res.status(200).json({
            success: true,
            message: 'Password reset token generated',
            resetToken, // REMOVE THIS IN PRODUCTION - send via email instead
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Reset password using token
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res, next) => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({
                success: false,
                error: 'Please provide token and new password',
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                error: 'Password must be at least 6 characters',
            });
        }

        // Find user by reset token
        const user = await User.findByResetToken(token);

        if (!user) {
            return res.status(400).json({
                success: false,
                error: 'Invalid or expired reset token',
            });
        }

        // Hash new password
        const hashedPassword = await hashPassword(newPassword);

        // Update password and clear reset token
        await User.updatePassword(user.id, hashedPassword);

        res.status(200).json({
            success: true,
            message: 'Password reset successfully',
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    login,
    logout,
    getMe,
    forgotPassword,
    resetPassword,
};

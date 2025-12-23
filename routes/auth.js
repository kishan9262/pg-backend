const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { login, logout, getMe, forgotPassword, resetPassword } = require('../controllers/authController');

// Public routes
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Protected routes
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);

module.exports = router;

const jwt = require('jsonwebtoken');
require('dotenv').config();

const generateToken = (payload) => {
    return jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '7d',
    });
};

const verifyToken = (token) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return null;
    }
};

const sendTokenCookie = (res, token) => {
    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie('token', token, {
        httpOnly: true,
        secure: isProduction, // must be true in production
        sameSite: isProduction ? 'none' : 'lax',
        path: '/',
        domain: isProduction ? '.up.railway.app' : undefined, // ✅ ADD THIS LINE
        expires: new Date(Date.now() + (process.env.JWT_COOKIE_EXPIRE || 7) * 24 * 60 * 60 * 1000),
    });
};

const clearTokenCookie = (res) => {
    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie('token', '', {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax',
        path: '/',
        domain: isProduction ? '.up.railway.app' : undefined, // ✅ SAME HERE
        expires: new Date(0),
    });
};

module.exports = {
    generateToken,
    verifyToken,
    sendTokenCookie,
    clearTokenCookie,
};

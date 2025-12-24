const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { testConnection } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Load env
dotenv.config();

const authRoutes = require('./routes/auth');
const pgRoutes = require('./routes/pg');
const roomBedRoutes = require('./routes/roomBed');
const tenantRoutes = require('./routes/tenant');
const expenseRoutes = require('./routes/expense');
const depositRoutes = require('./routes/deposit');

const app = express();

/**
 * 🚨 REQUIRED FOR RAILWAY / HTTPS PROXY
 */
app.set('trust proxy', 1);

/**
 * ✅ PRODUCTION SAFE CORS CONFIG
 */
const allowedOrigins = ['https://pg-frontend-sooty.vercel.app', 'http://localhost:3000'];

app.use(
    cors({
        origin: function (origin, callback) {
            if (!origin) return callback(null, true); // allow Postman / server calls
            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error('CORS not allowed'));
        },
        credentials: false, // No cookies needed
    })
);

/**
 * Middleware
 */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// app.use(cookieParser()); // Removed

/**
 * DB Test
 */
testConnection();

/**
 * Health Check
 */
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'API running',
    });
});

/**
 * Routes
 */
app.use('/api/auth', authRoutes);
app.use('/api/pg', pgRoutes);
app.use('/api', roomBedRoutes);
app.use('/api/tenant', tenantRoutes);
app.use('/api/expense', expenseRoutes);
app.use('/api/deposit', depositRoutes);

/**
 * 404
 */
app.use((req, res) => {
    res.status(404).json({ success: false, error: 'Route not found' });
});

/**
 * Error Handler
 */
app.use(errorHandler);

/**
 * Server
 */
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

module.exports = app;

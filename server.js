const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const { testConnection } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const pgRoutes = require('./routes/pg');
const roomBedRoutes = require('./routes/roomBed');
const tenantRoutes = require('./routes/tenant');
const expenseRoutes = require('./routes/expense');

// Initialize express app
const app = express();

// Trust the first proxy (load balancer)
app.set('trust proxy', 1);

// CORS configuration
const corsOptions = {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true, // Allow cookies
    optionsSuccessStatus: 200,
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Test database connection
testConnection();

// Health check route
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'PG Management API is running',
        timestamp: new Date().toISOString(),
    });
});

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/pg', pgRoutes);
app.use('/api', roomBedRoutes); // Mounts /api/room and /api/bed
app.use('/api/tenant', tenantRoutes);
app.use('/api/expense', expenseRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Route not found',
    });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log('');
    console.log('===========================================');
    console.log('   PG Management System - Backend API');
    console.log('===========================================');
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode`);
    console.log(`Port: ${PORT}`);
    console.log(`Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
    console.log('===========================================');
    console.log('');
});

module.exports = app;

/**
 * Centralized error handling middleware
 */
const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    // Default error
    let error = {
        statusCode: err.statusCode || 500,
        message: err.message || 'Internal Server Error',
    };

    const dbError = err.original || err.parent || err;
    const dbCode = err.code || dbError.code;

    // MySQL / Sequelize duplicate key error
    if (dbCode === 'ER_DUP_ENTRY' || err.name === 'SequelizeUniqueConstraintError') {
        error.statusCode = 400;
        error.message = 'Duplicate entry. This record already exists.';
    }

    // MySQL / Sequelize foreign key constraint error
    if (
        dbCode === 'ER_NO_REFERENCED_ROW_2' ||
        dbCode === 'ER_NO_REFERENCED_ROW' ||
        err.name === 'SequelizeForeignKeyConstraintError'
    ) {
        error.statusCode = 400;
        error.message = 'Invalid reference. Related record does not exist.';
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        error.statusCode = 401;
        error.message = 'Invalid token. Please login again.';
    }

    if (err.name === 'TokenExpiredError') {
        error.statusCode = 401;
        error.message = 'Token expired. Please login again.';
    }

    // Validation errors
    if (err.name === 'ValidationError') {
        error.statusCode = 400;
        error.message = err.message;
    }

    res.status(error.statusCode).json({
        success: false,
        error: error.message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};

module.exports = errorHandler;

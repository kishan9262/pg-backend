const Expense = require('../models/Expense');

/**
 * @desc    Get all expenses
 * @route   GET /api/expense
 * @access  Private
 */
const getAllExpenses = async (req, res, next) => {
    try {
        const { pg_id, start_date, end_date, type } = req.query;

        const filters = {};
        if (pg_id) filters.pg_id = pg_id;
        if (start_date) filters.start_date = start_date;
        if (end_date) filters.end_date = end_date;
        if (type) filters.type = type;

        const expenses = await Expense.getAll(filters);

        res.status(200).json({
            success: true,
            count: expenses.length,
            data: expenses,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get single expense
 * @route   GET /api/expense/:id
 * @access  Private
 */
const getExpense = async (req, res, next) => {
    try {
        const expense = await Expense.getById(req.params.id);

        if (!expense) {
            return res.status(404).json({
                success: false,
                error: 'Expense not found',
            });
        }

        res.status(200).json({
            success: true,
            data: expense,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Create new expense
 * @route   POST /api/expense
 * @access  Private
 */
const createExpense = async (req, res, next) => {
    try {
        const { pg_id, type, amount, date, description } = req.body;

        // Validate input
        if (!type || !amount || !date) {
            return res.status(400).json({
                success: false,
                error: 'Please provide type, amount, and date',
            });
        }

        if (amount <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Amount must be greater than 0',
            });
        }

        const expense = await Expense.create({
            pg_id: pg_id || null,
            type,
            amount,
            date,
            description: description || null,
        });

        res.status(201).json({
            success: true,
            data: expense,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Update expense
 * @route   PUT /api/expense/:id
 * @access  Private
 */
const updateExpense = async (req, res, next) => {
    try {
        const { type, amount, date, description } = req.body;

        if (amount !== undefined && amount <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Amount must be greater than 0',
            });
        }

        const updateData = {};
        if (type) updateData.type = type;
        if (amount !== undefined) updateData.amount = amount;
        if (date) updateData.date = date;
        if (description !== undefined) updateData.description = description;

        const updated = await Expense.update(req.params.id, updateData);

        if (!updated) {
            return res.status(404).json({
                success: false,
                error: 'Expense not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Expense updated successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete expense
 * @route   DELETE /api/expense/:id
 * @access  Private
 */
const deleteExpense = async (req, res, next) => {
    try {
        const deleted = await Expense.delete(req.params.id);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: 'Expense not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Expense deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get expense statistics
 * @route   GET /api/expense/stats
 * @access  Private
 */
const getExpenseStats = async (req, res, next) => {
    try {
        const { pg_id, year, month } = req.query;

        const filters = {};
        if (pg_id) filters.pg_id = pg_id;
        if (year) filters.year = parseInt(year);
        if (month) filters.month = parseInt(month);

        const stats = await Expense.getStats(filters);

        res.status(200).json({
            success: true,
            data: stats,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get monthly expense breakdown
 * @route   GET /api/expense/monthly/:year
 * @access  Private
 */
const getMonthlyBreakdown = async (req, res, next) => {
    try {
        const { year } = req.params;
        const { pg_id } = req.query;

        const breakdown = await Expense.getMonthlyBreakdown(parseInt(year), pg_id ? parseInt(pg_id) : null);

        res.status(200).json({
            success: true,
            data: breakdown,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllExpenses,
    getExpense,
    createExpense,
    updateExpense,
    deleteExpense,
    getExpenseStats,
    getMonthlyBreakdown,
};

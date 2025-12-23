const PG = require('../models/PG');
const Bed = require('../models/Bed');
const Expense = require('../models/Expense');

/**
 * @desc    Get all PGs
 * @route   GET /api/pg
 * @access  Private
 */
const getAllPGs = async (req, res, next) => {
    try {
        const pgs = await PG.getAll();

        res.status(200).json({
            success: true,
            count: pgs.length,
            data: pgs,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get single PG
 * @route   GET /api/pg/:id
 * @access  Private
 */
const getPG = async (req, res, next) => {
    try {
        const pg = await PG.getById(req.params.id);

        if (!pg) {
            return res.status(404).json({
                success: false,
                error: 'PG not found',
            });
        }

        res.status(200).json({
            success: true,
            data: pg,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Create new PG
 * @route   POST /api/pg
 * @access  Private
 */
const createPG = async (req, res, next) => {
    try {
        const { name, location } = req.body;

        // Validate input
        if (!name || !location) {
            return res.status(400).json({
                success: false,
                error: 'Please provide name and location',
            });
        }

        const pg = await PG.create({ name, location });

        res.status(201).json({
            success: true,
            data: pg,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Update PG
 * @route   PUT /api/pg/:id
 * @access  Private
 */
const updatePG = async (req, res, next) => {
    try {
        const { name, location } = req.body;

        if (!name || !location) {
            return res.status(400).json({
                success: false,
                error: 'Please provide name and location',
            });
        }

        const updated = await PG.update(req.params.id, { name, location });

        if (!updated) {
            return res.status(404).json({
                success: false,
                error: 'PG not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'PG updated successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete PG
 * @route   DELETE /api/pg/:id
 * @access  Private
 */
const deletePG = async (req, res, next) => {
    try {
        const deleted = await PG.delete(req.params.id);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: 'PG not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'PG deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get PG statistics
 * @route   GET /api/pg/:id/stats
 * @access  Private
 */
const getPGStats = async (req, res, next) => {
    try {
        const stats = await PG.getStats(req.params.id);

        res.status(200).json({
            success: true,
            data: stats,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get PG with full hierarchy (rooms and beds)
 * @route   GET /api/pg/:id/hierarchy
 * @access  Private
 */
const getPGHierarchy = async (req, res, next) => {
    try {
        const hierarchy = await PG.getWithHierarchy(req.params.id);

        if (!hierarchy) {
            return res.status(404).json({
                success: false,
                error: 'PG not found',
            });
        }

        res.status(200).json({
            success: true,
            data: hierarchy,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/pg/dashboard/stats
 * @access  Private
 */
const getDashboardStats = async (req, res, next) => {
    try {
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth() + 1;

        // Get all PGs
        const pgs = await PG.getAll();

        // Get bed statistics
        const bedStats = await Bed.getStats();

        // Get monthly expenses
        const monthlyExpense = await Expense.getStats({
            year: currentYear,
            month: currentMonth,
        });

        // Get yearly expenses
        const yearlyExpense = await Expense.getStats({
            year: currentYear,
        });

        // Calculate monthly revenue from occupied beds
        const monthlyRevenue = bedStats.monthly_revenue || 0;

        // Calculate yearly revenue (monthly * 12 - simplified)
        const yearlyRevenue = monthlyRevenue * 12;

        // Calculate net profit
        const monthlyProfit = monthlyRevenue - (monthlyExpense.total || 0);
        const yearlyProfit = yearlyRevenue - (yearlyExpense.total || 0);

        res.status(200).json({
            success: true,
            data: {
                totalPGs: pgs.length,
                totalBeds: bedStats.total_beds || 0,
                occupiedBeds: bedStats.occupied_beds || 0,
                vacantBeds: bedStats.vacant_beds || 0,
                monthlyRevenue,
                yearlyRevenue,
                monthlyExpenses: monthlyExpense.total || 0,
                yearlyExpenses: yearlyExpense.total || 0,
                monthlyProfit,
                yearlyProfit,
            },
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllPGs,
    getPG,
    createPG,
    updatePG,
    deletePG,
    getPGStats,
    getPGHierarchy,
    getDashboardStats,
};

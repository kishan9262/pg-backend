const Deposit = require('../models/Deposit');

/**
 * @desc    Get all deposits
 * @route   GET /api/deposit
 * @access  Private
 */
const getAllDeposits = async (req, res, next) => {
    try {
        const { tenant_id, pg_id } = req.query;

        const filters = {};
        if (tenant_id) filters.tenant_id = tenant_id;
        if (pg_id) filters.pg_id = pg_id;

        const deposits = await Deposit.getAll(filters);

        res.status(200).json({
            success: true,
            count: deposits.length,
            data: deposits,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get deposit by tenant ID
 * @route   GET /api/deposit/tenant/:tenantId
 * @access  Private
 */
const getDepositByTenant = async (req, res, next) => {
    try {
        const deposit = await Deposit.getByTenantId(req.params.tenantId);

        if (!deposit) {
            return res.status(404).json({
                success: false,
                error: 'Deposit configuration not found for this tenant',
            });
        }

        res.status(200).json({
            success: true,
            data: deposit,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get tenant deposit summary (config + payments)
 * @route   GET /api/deposit/summary/:tenantId
 * @access  Private
 */
const getTenantSummary = async (req, res, next) => {
    try {
        const summary = await Deposit.getTenantDepositSummary(req.params.tenantId);

        if (!summary) {
            return res.status(404).json({
                success: false,
                error: 'Deposit configuration not found for this tenant',
            });
        }

        res.status(200).json({
            success: true,
            data: summary,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Create deposit configuration
 * @route   POST /api/deposit
 * @access  Private
 */
const createDeposit = async (req, res, next) => {
    try {
        const { tenant_id, security_deposit } = req.body;

        // Validate input
        if (!tenant_id) {
            return res.status(400).json({
                success: false,
                error: 'Please provide tenant_id',
            });
        }

        if (security_deposit === undefined) {
            return res.status(400).json({
                success: false,
                error: 'Please provide security deposit amount',
            });
        }

        const deposit = await Deposit.create({
            tenant_id,
            security_deposit: security_deposit || 0,
        });

        res.status(201).json({
            success: true,
            data: deposit,
        });
    } catch (error) {
        if (error.message === 'Deposit configuration already exists for this tenant') {
            return res.status(400).json({
                success: false,
                error: error.message,
            });
        }
        next(error);
    }
};

/**
 * @desc    Update deposit configuration
 * @route   PUT /api/deposit/tenant/:tenantId
 * @access  Private
 */
const updateDeposit = async (req, res, next) => {
    try {
        const { security_deposit } = req.body;

        const updateData = {};
        if (security_deposit !== undefined) updateData.security_deposit = security_deposit;

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Please provide at least one field to update',
            });
        }

        const updated = await Deposit.update(req.params.tenantId, updateData);

        if (!updated) {
            return res.status(404).json({
                success: false,
                error: 'Deposit configuration not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Deposit configuration updated successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete deposit configuration
 * @route   DELETE /api/deposit/tenant/:tenantId
 * @access  Private
 */
const deleteDeposit = async (req, res, next) => {
    try {
        const deleted = await Deposit.delete(req.params.tenantId);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: 'Deposit configuration not found',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Deposit configuration deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get deposit statistics
 * @route   GET /api/deposit/stats
 * @access  Private
 */
const getDepositStats = async (req, res, next) => {
    try {
        const { pg_id } = req.query;

        const filters = {};
        if (pg_id) filters.pg_id = pg_id;

        const stats = await Deposit.getDepositStats(filters);

        res.status(200).json({
            success: true,
            data: stats,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Add deposit payment
 * @route   POST /api/deposit/payment
 * @access  Private
 */
const addDepositPayment = async (req, res, next) => {
    try {
        const { tenant_id, amount, payment_date, payment_type, payment_mode, transaction_id, status, remarks } = req.body;

        // Validate input
        if (!tenant_id || !amount || !payment_date) {
            return res.status(400).json({
                success: false,
                error: 'Please provide tenant_id, amount, and payment_date',
            });
        }

        const payment = await Deposit.addPayment({
            tenant_id,
            amount,
            payment_date,
            payment_type: 'security_deposit',
            payment_mode: payment_mode || 'cash',
            transaction_id,
            status: status || 'completed',
            remarks,
        });

        res.status(201).json({
            success: true,
            data: payment,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get payment history for tenant
 * @route   GET /api/deposit/payment/:tenantId
 * @access  Private
 */
const getPaymentHistory = async (req, res, next) => {
    try {
        const payments = await Deposit.getPaymentsByTenant(req.params.tenantId);

        res.status(200).json({
            success: true,
            count: payments.length,
            data: payments,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllDeposits,
    getDepositByTenant,
    getTenantSummary,
    createDeposit,
    updateDeposit,
    deleteDeposit,
    getDepositStats,
    addDepositPayment,
    getPaymentHistory,
};

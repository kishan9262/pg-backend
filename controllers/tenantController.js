const Tenant = require('../models/Tenant');
const Bed = require('../models/Bed');

/**
 * @desc    Get all tenants
 * @route   GET /api/tenant
 * @access  Private
 */
const getAllTenants = async (req, res, next) => {
    try {
        const { bed_id, room_id, pg_id, active } = req.query;

        const filters = {};
        if (bed_id) filters.bed_id = bed_id;
        if (room_id) filters.room_id = room_id;
        if (pg_id) filters.pg_id = pg_id;
        if (active !== undefined) filters.active = active === 'true';

        const tenants = await Tenant.getAll(filters);

        res.status(200).json({
            success: true,
            count: tenants.length,
            data: tenants,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get single tenant
 * @route   GET /api/tenant/:id
 * @access  Private
 */
const getTenant = async (req, res, next) => {
    try {
        const tenant = await Tenant.getById(req.params.id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                error: 'Tenant not found',
            });
        }

        res.status(200).json({
            success: true,
            data: tenant,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Create new tenant
 * @route   POST /api/tenant
 * @access  Private
 */
const createTenant = async (req, res, next) => {
    try {
        const { name, mobile, bed_id, join_date } = req.body;

        // Validate input
        if (!name || !mobile || !bed_id || !join_date) {
            return res.status(400).json({
                success: false,
                error: 'Please provide name, mobile, bed_id, and join_date',
            });
        }

        // Validate mobile number (basic validation)
        if (!/^\d{10}$/.test(mobile)) {
            return res.status(400).json({
                success: false,
                error: 'Please provide a valid 10-digit mobile number',
            });
        }

        const tenant = await Tenant.create({ name, mobile, bed_id, join_date });

        // Explicitly update bed status to occupied
        await Bed.update(bed_id, { status: 'occupied' });

        res.status(201).json({
            success: true,
            data: tenant,
        });
    } catch (error) {
        // Handle bed already occupied error
        if (error.message === 'Bed is already occupied') {
            return res.status(400).json({
                success: false,
                error: error.message,
            });
        }
        next(error);
    }
};

/**
 * @desc    Update tenant
 * @route   PUT /api/tenant/:id
 * @access  Private
 */
const updateTenant = async (req, res, next) => {
    try {
        const { name, mobile, leave_date } = req.body;

        // Get current tenant data first to know the bed_id
        const currentTenant = await Tenant.getById(req.params.id);
        if (!currentTenant) {
            return res.status(404).json({
                success: false,
                error: 'Tenant not found',
            });
        }

        const updateData = {};
        if (name) updateData.name = name;
        if (mobile) {
            // Validate mobile number
            if (!/^\d{10}$/.test(mobile)) {
                return res.status(400).json({
                    success: false,
                    error: 'Please provide a valid 10-digit mobile number',
                });
            }
            updateData.mobile = mobile;
        }
        if (leave_date !== undefined) updateData.leave_date = leave_date;

        const updated = await Tenant.update(req.params.id, updateData);

        // If leave_date is set, vacate the bed
        if (leave_date) {
            await Bed.update(currentTenant.bed_id, { status: 'vacant' });
        }

        res.status(200).json({
            success: true,
            message: 'Tenant updated successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete tenant
 * @route   DELETE /api/tenant/:id
 * @access  Private
 */
const deleteTenant = async (req, res, next) => {
    try {
        const tenant = await Tenant.getById(req.params.id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                error: 'Tenant not found',
            });
        }

        const deleted = await Tenant.delete(req.params.id);

        if (deleted) {
            // Explicitly vacate the bed
            await Bed.update(tenant.bed_id, { status: 'vacant' });
        }

        res.status(200).json({
            success: true,
            message: 'Tenant deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get tenant statistics
 * @route   GET /api/tenant/stats
 * @access  Private
 */
const getTenantStats = async (req, res, next) => {
    try {
        const stats = await Tenant.getStats();

        res.status(200).json({
            success: true,
            data: stats,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllTenants,
    getTenant,
    createTenant,
    updateTenant,
    deleteTenant,
    getTenantStats,
};

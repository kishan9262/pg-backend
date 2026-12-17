const { DataTypes } = require('sequelize');
const { sequelize, modelOptions } = require('./sequelize');
const { preserveWrites, wasUpdated } = require('./preserveWrites');
const { select } = require('./sql');
const DepositPayment = require('./DepositPayment');

/**
 * Deposit Model - deposit configuration per tenant
 */
const Deposit = sequelize.define(
    'Deposit',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        tenant_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true,
        },
        security_deposit: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            defaultValue: 0,
        },
        monthly_deposit: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            defaultValue: 0,
        },
    },
    modelOptions('deposits', {
        indexes: [{ name: 'idx_tenant_id', fields: ['tenant_id'] }],
    }),
);

preserveWrites(Deposit);

/**
 * Get all deposits with tenant information
 * @param {Object} filters - { tenant_id, pg_id, status }
 * @returns {Promise<Array>}
 */
Deposit.getAll = async function (filters = {}) {
    let query = `
        SELECT 
            d.*,
            t.name as tenant_name,
            t.mobile as tenant_mobile,
            t.join_date,
            t.leave_date,
            b.bed_number,
            b.rent,
            r.room_number,
            r.pg_id,
            p.name as pg_name,
            p.location as pg_location,
            COALESCE(SUM(CASE WHEN dp.payment_type = 'security_deposit' AND dp.status = 'completed' THEN dp.amount ELSE 0 END), 0) as security_paid
        FROM deposits d
        JOIN tenants t ON d.tenant_id = t.id
        JOIN beds b ON t.bed_id = b.id
        JOIN rooms r ON b.room_id = r.id
        JOIN pgs p ON r.pg_id = p.id
        LEFT JOIN deposit_payments dp ON d.tenant_id = dp.tenant_id
        WHERE 1=1
    `;

    const params = [];

    if (filters.tenant_id) {
        query += ' AND d.tenant_id = ?';
        params.push(filters.tenant_id);
    }

    if (filters.pg_id) {
        query += ' AND r.pg_id = ?';
        params.push(filters.pg_id);
    }

    query += ' GROUP BY d.id ORDER BY t.name ASC';

    return select(sequelize, query, params);
};

/**
 * Get deposit configuration by tenant ID
 * @param {number} tenantId
 * @returns {Promise<Object|null>}
 */
Deposit.getByTenantId = async function (tenantId) {
    const rows = await select(
        sequelize,
        `SELECT 
            d.*,
            t.name as tenant_name,
            t.mobile as tenant_mobile,
            COALESCE(SUM(CASE WHEN dp.payment_type = 'security_deposit' AND dp.status = 'completed' THEN dp.amount ELSE 0 END), 0) as security_paid
        FROM deposits d
        JOIN tenants t ON d.tenant_id = t.id
        LEFT JOIN deposit_payments dp ON d.tenant_id = dp.tenant_id
        WHERE d.tenant_id = ?
        GROUP BY d.id`,
        [tenantId],
    );
    return rows[0] || null;
};

/**
 * Create new deposit configuration
 * @param {Object} depositData - { tenant_id, security_deposit, monthly_deposit }
 * @returns {Promise<Object>}
 */
Deposit.create = async function (depositData) {
    const { tenant_id, security_deposit = 0 } = depositData;

    const existing = await Deposit.getByTenantId(tenant_id);
    if (existing) {
        throw new Error('Deposit configuration already exists for this tenant');
    }

    const deposit = await Deposit.rawCreate({
        tenant_id,
        security_deposit,
        monthly_deposit: 0,
    });

    return {
        id: deposit.id,
        ...depositData,
    };
};

/**
 * Update deposit configuration
 * @param {number} tenantId
 * @param {Object} data - { security_deposit, monthly_deposit }
 * @returns {Promise<boolean>}
 */
Deposit.update = async function (tenantId, data) {
    const payload = {};

    if (data.security_deposit !== undefined) {
        payload.security_deposit = data.security_deposit;
    }

    if (Object.keys(payload).length === 0) {
        return false;
    }

    const result = await Deposit.rawUpdate(payload, { where: { tenant_id: tenantId } });
    return wasUpdated(result);
};

/**
 * Delete deposit configuration
 * @param {number} tenantId
 * @returns {Promise<boolean>}
 */
Deposit.delete = async function (tenantId) {
    const count = await Deposit.rawDestroy({ where: { tenant_id: tenantId } });
    return count > 0;
};

/**
 * Get deposit statistics
 * @param {Object} filters - { pg_id }
 * @returns {Promise<Object>}
 */
Deposit.getDepositStats = async function (filters = {}) {
    const params = [];
    let pgFilterJoin = '';
    let pgFilterCondition = '';

    if (filters.pg_id) {
        pgFilterJoin = `
            JOIN tenants t ON d.tenant_id = t.id
            JOIN beds b ON t.bed_id = b.id
            JOIN rooms r ON b.room_id = r.id
        `;
        pgFilterCondition = 'WHERE r.pg_id = ?';
        params.push(filters.pg_id);
    }

    const expectedQuery = `
        SELECT 
            COALESCE(SUM(d.security_deposit), 0) as total_security_expected,
            COUNT(DISTINCT d.tenant_id) as total_tenants
        FROM deposits d
        ${pgFilterJoin}
        ${pgFilterCondition}
    `;

    let paymentJoin = '';
    let paymentCondition = "WHERE dp.payment_type = 'security_deposit' AND dp.status = 'completed'";
    const paymentParams = [];

    if (filters.pg_id) {
        paymentJoin = `
            JOIN tenants t ON dp.tenant_id = t.id
            JOIN beds b ON t.bed_id = b.id
            JOIN rooms r ON b.room_id = r.id
        `;
        paymentCondition += ' AND r.pg_id = ?';
        paymentParams.push(filters.pg_id);
    }

    const collectedQuery = `
        SELECT 
            COALESCE(SUM(dp.amount), 0) as total_security_collected
        FROM deposit_payments dp
        ${paymentJoin}
        ${paymentCondition}
    `;

    const expectedRows = await select(sequelize, expectedQuery, params);
    const collectedRows = await select(sequelize, collectedQuery, paymentParams);

    const stats = { ...expectedRows[0], ...collectedRows[0] };

    return {
        total_security_expected: parseFloat(stats.total_security_expected) || 0,
        total_security_collected: parseFloat(stats.total_security_collected) || 0,
        pending_security: parseFloat(stats.total_security_expected - stats.total_security_collected) || 0,
        total_tenants: parseInt(stats.total_tenants) || 0,
    };
};

/**
 * Add a deposit payment
 * @param {Object} paymentData
 * @returns {Promise<Object>}
 */
Deposit.addPayment = async function (paymentData) {
    const {
        tenant_id,
        amount,
        payment_date,
        payment_type = 'security_deposit',
        payment_mode = 'cash',
        transaction_id = null,
        status = 'completed',
        remarks = null,
    } = paymentData;

    const summary = await Deposit.getTenantDepositSummary(tenant_id);
    if (!summary) {
        throw new Error('Deposit configuration not found for this tenant');
    }

    const pendingAmount = summary.security_pending;
    if (parseFloat(amount) > parseFloat(pendingAmount)) {
        throw new Error(`Payment amount (₹${amount}) exceeds pending security deposit (₹${pendingAmount})`);
    }

    const payment = await DepositPayment.create({
        tenant_id,
        amount,
        payment_date,
        payment_type,
        payment_mode,
        transaction_id,
        status,
        remarks,
    });

    return {
        id: payment.id,
        ...paymentData,
    };
};

/**
 * Get payment history for a tenant
 * @param {number} tenantId
 * @returns {Promise<Array>}
 */
Deposit.getPaymentsByTenant = async function (tenantId) {
    return DepositPayment.findAll({
        where: { tenant_id: tenantId },
        order: [
            ['payment_date', 'DESC'],
            ['created_at', 'DESC'],
        ],
        raw: true,
    });
};

/**
 * Get complete deposit summary for a tenant
 * @param {number} tenantId
 * @returns {Promise<Object|null>}
 */
Deposit.getTenantDepositSummary = async function (tenantId) {
    const deposit = await Deposit.getByTenantId(tenantId);
    if (!deposit) {
        return null;
    }

    const payments = await Deposit.getPaymentsByTenant(tenantId);

    return {
        ...deposit,
        security_pending: deposit.security_deposit - deposit.security_paid,
        payments,
    };
};

module.exports = Deposit;

const { pool } = require('../config/db');

/**
 * Deposit Model - Database operations for deposits and deposit_payments tables
 */
class Deposit {
    /**
     * Get all deposits with tenant information
     * @param {Object} filters - { tenant_id, pg_id, status }
     * @returns {Promise<Array>}
     */
    static async getAll(filters = {}) {
        try {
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

            const [rows] = await pool.query(query, params);
            return rows;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get deposit configuration by tenant ID
     * @param {number} tenantId
     * @returns {Promise<Object|null>}
     */
    static async getByTenantId(tenantId) {
        try {
            const [rows] = await pool.query(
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
                [tenantId]
            );
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Create new deposit configuration
     * @param {Object} depositData - { tenant_id, security_deposit, monthly_deposit }
     * @returns {Promise<Object>}
     */
    static async create(depositData) {
        try {
            const { tenant_id, security_deposit = 0 } = depositData;

            // Check if deposit already exists for this tenant
            const existing = await this.getByTenantId(tenant_id);
            if (existing) {
                throw new Error('Deposit configuration already exists for this tenant');
            }

            const [result] = await pool.query('INSERT INTO deposits (tenant_id, security_deposit, monthly_deposit) VALUES (?, ?, 0)', [
                tenant_id,
                security_deposit,
            ]);

            return {
                id: result.insertId,
                ...depositData,
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Update deposit configuration
     * @param {number} tenantId
     * @param {Object} data - { security_deposit, monthly_deposit }
     * @returns {Promise<boolean>}
     */
    static async update(tenantId, data) {
        try {
            const fields = [];
            const params = [];

            if (data.security_deposit !== undefined) {
                fields.push('security_deposit = ?');
                params.push(data.security_deposit);
            }

            if (fields.length === 0) {
                return false;
            }

            params.push(tenantId);

            const [result] = await pool.query(`UPDATE deposits SET ${fields.join(', ')} WHERE tenant_id = ?`, params);

            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Delete deposit configuration
     * @param {number} tenantId
     * @returns {Promise<boolean>}
     */
    static async delete(tenantId) {
        try {
            const [result] = await pool.query('DELETE FROM deposits WHERE tenant_id = ?', [tenantId]);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get deposit statistics
     * @param {Object} filters - { pg_id }
     * @returns {Promise<Object>}
     */
    static async getDepositStats(filters = {}) {
        try {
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

            // Query 1: Expected Security & Total Tenants (From deposits)
            const expectedQuery = `
                SELECT 
                    COALESCE(SUM(d.security_deposit), 0) as total_security_expected,
                    COUNT(DISTINCT d.tenant_id) as total_tenants
                FROM deposits d
                ${pgFilterJoin}
                ${pgFilterCondition}
            `;

            // Query 2: Collected Security (From payments)
            // We need similar joins for payments to filter by PG if needed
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

            // Execute both
            const [expectedRows] = await pool.query(expectedQuery, params);
            const [collectedRows] = await pool.query(collectedQuery, paymentParams);

            const stats = { ...expectedRows[0], ...collectedRows[0] };

            return {
                total_security_expected: parseFloat(stats.total_security_expected) || 0,
                total_security_collected: parseFloat(stats.total_security_collected) || 0,
                pending_security: parseFloat(stats.total_security_expected - stats.total_security_collected) || 0,
                total_tenants: parseInt(stats.total_tenants) || 0,
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Add a deposit payment
     * @param {Object} paymentData - { tenant_id, amount, payment_date, payment_type, payment_mode, transaction_id, status, remarks }
     * @returns {Promise<Object>}
     */
    static async addPayment(paymentData) {
        try {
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

            // Strict Validation: Get current deposit summary to check pending amount
            const summary = await this.getTenantDepositSummary(tenant_id);
            if (!summary) {
                throw new Error('Deposit configuration not found for this tenant');
            }

            const pendingAmount = summary.security_pending;
            if (parseFloat(amount) > parseFloat(pendingAmount)) {
                throw new Error(`Payment amount (₹${amount}) exceeds pending security deposit (₹${pendingAmount})`);
            }

            const [result] = await pool.query(
                `INSERT INTO deposit_payments 
                (tenant_id, amount, payment_date, payment_type, payment_mode, transaction_id, status, remarks) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [tenant_id, amount, payment_date, payment_type, payment_mode, transaction_id, status, remarks]
            );

            return {
                id: result.insertId,
                ...paymentData,
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get payment history for a tenant
     * @param {number} tenantId
     * @returns {Promise<Array>}
     */
    static async getPaymentsByTenant(tenantId) {
        try {
            const [rows] = await pool.query(
                `SELECT * FROM deposit_payments 
                WHERE tenant_id = ? 
                ORDER BY payment_date DESC, created_at DESC`,
                [tenantId]
            );
            return rows;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get complete deposit summary for a tenant
     * @param {number} tenantId
     * @returns {Promise<Object|null>}
     */
    static async getTenantDepositSummary(tenantId) {
        try {
            const deposit = await this.getByTenantId(tenantId);
            if (!deposit) {
                return null;
            }

            const payments = await this.getPaymentsByTenant(tenantId);

            return {
                ...deposit,
                security_pending: deposit.security_deposit - deposit.security_paid,
                payments,
            };
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Deposit;

const { pool } = require('../config/db');

/**
 * Tenant Model - Database operations for tenants table
 */
class Tenant {
    /**
     * Get all tenants (optionally filter by bed, room, or PG)
     * @param {Object} filters - { bed_id, room_id, pg_id, active }
     * @returns {Promise<Array>}
     */
    static async getAll(filters = {}) {
        try {
            let query = `
                SELECT 
                    t.*,
                    b.bed_number,
                    b.rent,
                    r.room_number,
                    r.pg_id,
                    p.name as pg_name,
                    p.location as pg_location
                FROM tenants t
                JOIN beds b ON t.bed_id = b.id
                JOIN rooms r ON b.room_id = r.id
                JOIN pgs p ON r.pg_id = p.id
                WHERE 1=1
            `;

            const params = [];

            if (filters.bed_id) {
                query += ' AND t.bed_id = ?';
                params.push(filters.bed_id);
            }

            if (filters.room_id) {
                query += ' AND b.room_id = ?';
                params.push(filters.room_id);
            }

            if (filters.pg_id) {
                query += ' AND r.pg_id = ?';
                params.push(filters.pg_id);
            }

            // Filter active tenants (no leave_date)
            if (filters.active === true) {
                query += ' AND t.leave_date IS NULL';
            } else if (filters.active === false) {
                query += ' AND t.leave_date IS NOT NULL';
            }

            query += ' ORDER BY t.created_at DESC';

            const [rows] = await pool.query(query, params);
            return rows;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get tenant by ID
     * @param {number} id
     * @returns {Promise<Object|null>}
     */
    static async getById(id) {
        try {
            const [rows] = await pool.query(
                `SELECT 
                    t.*,
                    b.bed_number,
                    b.rent,
                    r.room_number,
                    r.pg_id,
                    p.name as pg_name
                 FROM tenants t
                 JOIN beds b ON t.bed_id = b.id
                 JOIN rooms r ON b.room_id = r.id
                 JOIN pgs p ON r.pg_id = p.id
                 WHERE t.id = ?`,
                [id]
            );
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Create new tenant
     * @param {Object} tenantData - { name, mobile, bed_id, join_date }
     * @returns {Promise<Object>}
     */
    static async create(tenantData) {
        try {
            // Check if bed is already occupied
            const [beds] = await pool.query('SELECT status FROM beds WHERE id = ?', [tenantData.bed_id]);

            if (beds.length === 0) {
                throw new Error('Bed not found');
            }

            if (beds[0].status === 'occupied') {
                throw new Error('Bed is already occupied');
            }

            const [result] = await pool.query('INSERT INTO tenants (name, mobile, bed_id, join_date) VALUES (?, ?, ?, ?)', [
                tenantData.name,
                tenantData.mobile,
                tenantData.bed_id,
                tenantData.join_date,
            ]);

            return {
                id: result.insertId,
                ...tenantData,
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Update tenant (e.g., set leave_date)
     * @param {number} id
     * @param {Object} tenantData - { name, mobile, leave_date }
     * @returns {Promise<boolean>}
     */
    static async update(id, tenantData) {
        try {
            const fields = [];
            const params = [];

            if (tenantData.name !== undefined) {
                fields.push('name = ?');
                params.push(tenantData.name);
            }

            if (tenantData.mobile !== undefined) {
                fields.push('mobile = ?');
                params.push(tenantData.mobile);
            }

            if (tenantData.leave_date !== undefined) {
                fields.push('leave_date = ?');
                params.push(tenantData.leave_date);
            }

            if (fields.length === 0) {
                return false;
            }

            params.push(id);

            const [result] = await pool.query(`UPDATE tenants SET ${fields.join(', ')} WHERE id = ?`, params);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Delete tenant (hard delete)
     * @param {number} id
     * @returns {Promise<boolean>}
     */
    static async delete(id) {
        try {
            const [result] = await pool.query('DELETE FROM tenants WHERE id = ?', [id]);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get tenant statistics
     * @returns {Promise<Object>}
     */
    static async getStats() {
        try {
            const [stats] = await pool.query(
                `SELECT 
                    COUNT(*) as total_tenants,
                    SUM(CASE WHEN leave_date IS NULL THEN 1 ELSE 0 END) as active_tenants,
                    SUM(CASE WHEN leave_date IS NOT NULL THEN 1 ELSE 0 END) as inactive_tenants
                FROM tenants`
            );
            return stats[0];
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Tenant;

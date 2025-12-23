const { pool } = require('../config/db');

/**
 * Bed Model - Database operations for beds table
 */
class Bed {
    /**
     * Get all beds (optionally filter by room or PG)
     * @param {Object} filters - { room_id, pg_id, status }
     * @returns {Promise<Array>}
     */
    static async getAll(filters = {}) {
        try {
            let query = `
                SELECT b.*, r.room_number, r.pg_id, p.name as pg_name, p.location as pg_location
                FROM beds b
                JOIN rooms r ON b.room_id = r.id
                JOIN pgs p ON r.pg_id = p.id
                WHERE 1=1
            `;

            const params = [];

            if (filters.room_id) {
                query += ' AND b.room_id = ?';
                params.push(filters.room_id);
            }

            if (filters.pg_id) {
                query += ' AND r.pg_id = ?';
                params.push(filters.pg_id);
            }

            if (filters.status) {
                query += ' AND b.status = ?';
                params.push(filters.status);
            }

            query += ' ORDER BY b.created_at DESC';

            const [rows] = await pool.query(query, params);
            return rows;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get bed by ID
     * @param {number} id
     * @returns {Promise<Object|null>}
     */
    static async getById(id) {
        try {
            const [rows] = await pool.query(
                `SELECT b.*, r.room_number, r.pg_id, p.name as pg_name
                 FROM beds b
                 JOIN rooms r ON b.room_id = r.id
                 JOIN pgs p ON r.pg_id = p.id
                 WHERE b.id = ?`,
                [id]
            );
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Create new bed
     * @param {Object} bedData - { room_id, bed_number, rent, status }
     * @returns {Promise<Object>}
     */
    static async create(bedData) {
        try {
            const [result] = await pool.query('INSERT INTO beds (room_id, bed_number, rent, status) VALUES (?, ?, ?, ?)', [
                bedData.room_id,
                bedData.bed_number,
                bedData.rent,
                bedData.status || 'vacant',
            ]);
            return {
                id: result.insertId,
                ...bedData,
                status: bedData.status || 'vacant',
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Update bed
     * @param {number} id
     * @param {Object} bedData - { bed_number, rent, status }
     * @returns {Promise<boolean>}
     */
    static async update(id, bedData) {
        try {
            const fields = [];
            const params = [];

            if (bedData.bed_number !== undefined) {
                fields.push('bed_number = ?');
                params.push(bedData.bed_number);
            }

            if (bedData.rent !== undefined) {
                fields.push('rent = ?');
                params.push(bedData.rent);
            }

            if (bedData.status !== undefined) {
                fields.push('status = ?');
                params.push(bedData.status);
            }

            if (fields.length === 0) {
                return false;
            }

            params.push(id);

            const [result] = await pool.query(`UPDATE beds SET ${fields.join(', ')} WHERE id = ?`, params);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Delete bed
     * @param {number} id
     * @returns {Promise<boolean>}
     */
    static async delete(id) {
        try {
            const [result] = await pool.query('DELETE FROM beds WHERE id = ?', [id]);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get bed statistics
     * @returns {Promise<Object>}
     */
    static async getStats() {
        try {
            const [stats] = await pool.query(
                `SELECT 
                    COUNT(*) as total_beds,
                    SUM(CASE WHEN status = 'occupied' THEN 1 ELSE 0 END) as occupied_beds,
                    SUM(CASE WHEN status = 'vacant' THEN 1 ELSE 0 END) as vacant_beds,
                    SUM(CASE WHEN status = 'occupied' THEN rent ELSE 0 END) as monthly_revenue
                FROM beds`
            );
            return stats[0];
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Bed;

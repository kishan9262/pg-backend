const { pool } = require('../config/db');

/**
 * PG Model - Database operations for pgs table
 */
class PG {
    /**
     * Get all PGs
     * @returns {Promise<Array>}
     */
    static async getAll() {
        try {
            const [rows] = await pool.query(
                `SELECT 
                    p.*,
                    COUNT(DISTINCT r.id) as total_rooms,
                    COUNT(b.id) as total_beds,
                    SUM(CASE WHEN b.status = 'occupied' THEN 1 ELSE 0 END) as occupied_beds,
                    SUM(CASE WHEN b.status = 'vacant' THEN 1 ELSE 0 END) as vacant_beds
                FROM pgs p
                LEFT JOIN rooms r ON p.id = r.pg_id
                LEFT JOIN beds b ON r.id = b.room_id
                GROUP BY p.id
                ORDER BY p.created_at DESC`
            );
            return rows;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get PG by ID
     * @param {number} id
     * @returns {Promise<Object|null>}
     */
    static async getById(id) {
        try {
            const [rows] = await pool.query('SELECT * FROM pgs WHERE id = ?', [id]);
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Create new PG
     * @param {Object} pgData - { name, location }
     * @returns {Promise<Object>}
     */
    static async create(pgData) {
        try {
            const [result] = await pool.query('INSERT INTO pgs (name, location) VALUES (?, ?)', [pgData.name, pgData.location]);
            return {
                id: result.insertId,
                name: pgData.name,
                location: pgData.location,
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Update PG
     * @param {number} id
     * @param {Object} pgData - { name, location }
     * @returns {Promise<boolean>}
     */
    static async update(id, pgData) {
        try {
            const [result] = await pool.query('UPDATE pgs SET name = ?, location = ? WHERE id = ?', [pgData.name, pgData.location, id]);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Delete PG (cascades to rooms, beds, tenants)
     * @param {number} id
     * @returns {Promise<boolean>}
     */
    static async delete(id) {
        try {
            const [result] = await pool.query('DELETE FROM pgs WHERE id = ?', [id]);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get PG statistics
     * @param {number} pgId
     * @returns {Promise<Object>}
     */
    static async getStats(pgId) {
        try {
            const [stats] = await pool.query(
                `SELECT 
                    COUNT(DISTINCT r.id) as total_rooms,
                    COUNT(b.id) as total_beds,
                    SUM(CASE WHEN b.status = 'occupied' THEN 1 ELSE 0 END) as occupied_beds,
                    SUM(CASE WHEN b.status = 'vacant' THEN 1 ELSE 0 END) as vacant_beds,
                    SUM(CASE WHEN b.status = 'occupied' THEN b.rent ELSE 0 END) as monthly_revenue
                FROM pgs p
                LEFT JOIN rooms r ON p.id = r.pg_id
                LEFT JOIN beds b ON r.id = b.room_id
                WHERE p.id = ?
                GROUP BY p.id`,
                [pgId]
            );
            return (
                stats[0] || {
                    total_rooms: 0,
                    total_beds: 0,
                    occupied_beds: 0,
                    vacant_beds: 0,
                    monthly_revenue: 0,
                }
            );
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get PG with full hierarchy (rooms and beds)
     * @param {number} pgId
     * @returns {Promise<Object>}
     */
    static async getWithHierarchy(pgId) {
        try {
            // Get PG details
            const pg = await this.getById(pgId);
            if (!pg) {
                return null;
            }

            // Get all rooms for this PG
            const [rooms] = await pool.query(
                `SELECT 
                    r.id,
                    r.room_number,
                    r.created_at,
                    COUNT(b.id) as total_beds,
                    SUM(CASE WHEN b.status = 'occupied' THEN 1 ELSE 0 END) as occupied_beds,
                    SUM(CASE WHEN b.status = 'vacant' THEN 1 ELSE 0 END) as vacant_beds
                FROM rooms r
                LEFT JOIN beds b ON r.id = b.room_id
                WHERE r.pg_id = ?
                GROUP BY r.id
                ORDER BY r.room_number`,
                [pgId]
            );

            // Get all beds for each room
            for (let room of rooms) {
                const [beds] = await pool.query(
                    `SELECT 
                        b.id,
                        b.bed_number,
                        b.rent,
                        b.status,
                        b.created_at,
                        t.name as tenant_name
                    FROM beds b
                    LEFT JOIN tenants t ON b.id = t.bed_id AND t.leave_date IS NULL
                    WHERE b.room_id = ?
                    ORDER BY b.bed_number`,
                    [room.id]
                );
                room.beds = beds;
            }

            // Get statistics
            const stats = await this.getStats(pgId);

            return {
                ...pg,
                rooms,
                stats,
            };
        } catch (error) {
            throw error;
        }
    }
}

module.exports = PG;

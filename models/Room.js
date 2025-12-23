const { pool } = require('../config/db');

/**
 * Room Model - Database operations for rooms table
 */
class Room {
    /**
     * Get all rooms (optionally filter by PG)
     * @param {number} pgId - Optional PG ID to filter
     * @returns {Promise<Array>}
     */
    static async getAll(pgId = null) {
        try {
            let query = `
                SELECT 
                    r.*, 
                    p.name as pg_name, 
                    p.location as pg_location,
                    COUNT(b.id) as total_beds,
                    SUM(CASE WHEN b.status = 'occupied' THEN 1 ELSE 0 END) as occupied_beds,
                    SUM(CASE WHEN b.status = 'vacant' THEN 1 ELSE 0 END) as vacant_beds
                FROM rooms r
                JOIN pgs p ON r.pg_id = p.id
                LEFT JOIN beds b ON r.id = b.room_id
            `;

            const params = [];
            if (pgId) {
                query += ' WHERE r.pg_id = ?';
                params.push(pgId);
            }

            query += ' GROUP BY r.id ORDER BY r.created_at DESC';

            const [rows] = await pool.query(query, params);
            return rows;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get room by ID
     * @param {number} id
     * @returns {Promise<Object|null>}
     */
    static async getById(id) {
        try {
            const [rows] = await pool.query(
                `SELECT r.*, p.name as pg_name, p.location as pg_location
                 FROM rooms r
                 JOIN pgs p ON r.pg_id = p.id
                 WHERE r.id = ?`,
                [id]
            );
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Create new room
     * @param {Object} roomData - { pg_id, room_number }
     * @returns {Promise<Object>}
     */
    static async create(roomData) {
        try {
            const [result] = await pool.query('INSERT INTO rooms (pg_id, room_number) VALUES (?, ?)', [
                roomData.pg_id,
                roomData.room_number,
            ]);
            return {
                id: result.insertId,
                pg_id: roomData.pg_id,
                room_number: roomData.room_number,
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Update room
     * @param {number} id
     * @param {Object} roomData - { room_number }
     * @returns {Promise<boolean>}
     */
    static async update(id, roomData) {
        try {
            const [result] = await pool.query('UPDATE rooms SET room_number = ? WHERE id = ?', [roomData.room_number, id]);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Delete room (cascades to beds and tenants)
     * @param {number} id
     * @returns {Promise<boolean>}
     */
    static async delete(id) {
        try {
            const [result] = await pool.query('DELETE FROM rooms WHERE id = ?', [id]);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Room;

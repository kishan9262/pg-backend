const { pool } = require('../config/db');

/**
 * Expense Model - Database operations for expenses table
 */
class Expense {
    /**
     * Get all expenses (optionally filter by PG or date range)
     * @param {Object} filters - { pg_id, start_date, end_date, type }
     * @returns {Promise<Array>}
     */
    static async getAll(filters = {}) {
        try {
            let query = `
                SELECT 
                    e.*,
                    p.name as pg_name,
                    p.location as pg_location
                FROM expenses e
                LEFT JOIN pgs p ON e.pg_id = p.id
                WHERE 1=1
            `;

            const params = [];

            if (filters.pg_id) {
                query += ' AND e.pg_id = ?';
                params.push(filters.pg_id);
            }

            if (filters.start_date) {
                query += ' AND e.date >= ?';
                params.push(filters.start_date);
            }

            if (filters.end_date) {
                query += ' AND e.date <= ?';
                params.push(filters.end_date);
            }

            if (filters.type) {
                query += ' AND e.type = ?';
                params.push(filters.type);
            }

            query += ' ORDER BY e.date DESC, e.created_at DESC';

            const [rows] = await pool.query(query, params);
            return rows;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get expense by ID
     * @param {number} id
     * @returns {Promise<Object|null>}
     */
    static async getById(id) {
        try {
            const [rows] = await pool.query(
                `SELECT 
                    e.*,
                    p.name as pg_name
                 FROM expenses e
                 LEFT JOIN pgs p ON e.pg_id = p.id
                 WHERE e.id = ?`,
                [id]
            );
            return rows[0] || null;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Create new expense
     * @param {Object} expenseData - { pg_id, type, amount, date, description }
     * @returns {Promise<Object>}
     */
    static async create(expenseData) {
        try {
            const [result] = await pool.query('INSERT INTO expenses (pg_id, type, amount, date, description) VALUES (?, ?, ?, ?, ?)', [
                expenseData.pg_id || null,
                expenseData.type,
                expenseData.amount,
                expenseData.date,
                expenseData.description || null,
            ]);
            return {
                id: result.insertId,
                ...expenseData,
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Update expense
     * @param {number} id
     * @param {Object} expenseData - { type, amount, date, description }
     * @returns {Promise<boolean>}
     */
    static async update(id, expenseData) {
        try {
            const fields = [];
            const params = [];

            if (expenseData.type !== undefined) {
                fields.push('type = ?');
                params.push(expenseData.type);
            }

            if (expenseData.amount !== undefined) {
                fields.push('amount = ?');
                params.push(expenseData.amount);
            }

            if (expenseData.date !== undefined) {
                fields.push('date = ?');
                params.push(expenseData.date);
            }

            if (expenseData.description !== undefined) {
                fields.push('description = ?');
                params.push(expenseData.description);
            }

            if (fields.length === 0) {
                return false;
            }

            params.push(id);

            const [result] = await pool.query(`UPDATE expenses SET ${fields.join(', ')} WHERE id = ?`, params);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Delete expense
     * @param {number} id
     * @returns {Promise<boolean>}
     */
    static async delete(id) {
        try {
            const [result] = await pool.query('DELETE FROM expenses WHERE id = ?', [id]);
            return result.affectedRows > 0;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get expense statistics (monthly/yearly totals)
     * @param {Object} filters - { pg_id, year, month }
     * @returns {Promise<Object>}
     */
    static async getStats(filters = {}) {
        try {
            let query = 'SELECT SUM(amount) as total FROM expenses WHERE 1=1';
            const params = [];

            if (filters.pg_id) {
                query += ' AND pg_id = ?';
                params.push(filters.pg_id);
            }

            if (filters.year) {
                query += ' AND YEAR(date) = ?';
                params.push(filters.year);
            }

            if (filters.month) {
                query += ' AND MONTH(date) = ?';
                params.push(filters.month);
            }

            const [stats] = await pool.query(query, params);
            return {
                total: stats[0].total || 0,
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get monthly expense breakdown
     * @param {number} year
     * @param {number} pgId - Optional
     * @returns {Promise<Array>}
     */
    static async getMonthlyBreakdown(year, pgId = null) {
        try {
            let query = `
                SELECT 
                    MONTH(date) as month,
                    SUM(amount) as total
                FROM expenses
                WHERE YEAR(date) = ?
            `;

            const params = [year];

            if (pgId) {
                query += ' AND pg_id = ?';
                params.push(pgId);
            }

            query += ' GROUP BY MONTH(date) ORDER BY MONTH(date)';

            const [rows] = await pool.query(query, params);
            return rows;
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Expense;

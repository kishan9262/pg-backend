const { DataTypes } = require('sequelize');
const { sequelize, modelOptions } = require('./sequelize');
const { preserveWrites, wasUpdated } = require('./preserveWrites');
const { select } = require('./sql');

/**
 * Expense Model - expense tracking
 */
const Expense = sequelize.define(
    'Expense',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        pg_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: null,
        },
        type: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        amount: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },
        date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
            defaultValue: null,
        },
    },
    modelOptions('expenses', {
        indexes: [
            { name: 'idx_pg_id', fields: ['pg_id'] },
            { name: 'idx_date', fields: ['date'] },
            { name: 'idx_type', fields: ['type'] },
        ],
    })
);

preserveWrites(Expense);

/**
 * Get all expenses (optionally filter by PG or date range)
 * @param {Object} filters - { pg_id, start_date, end_date, type }
 * @returns {Promise<Array>}
 */
Expense.getAll = async function (filters = {}) {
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

    return select(sequelize, query, params);
};

/**
 * Get expense by ID
 * @param {number} id
 * @returns {Promise<Object|null>}
 */
Expense.getById = async function (id) {
    const rows = await select(
        sequelize,
        `SELECT 
            e.*,
            p.name as pg_name
         FROM expenses e
         LEFT JOIN pgs p ON e.pg_id = p.id
         WHERE e.id = ?`,
        [id]
    );
    return rows[0] || null;
};

/**
 * Create new expense
 * @param {Object} expenseData - { pg_id, type, amount, date, description }
 * @returns {Promise<Object>}
 */
Expense.create = async function (expenseData) {
    const expense = await Expense.rawCreate({
        pg_id: expenseData.pg_id || null,
        type: expenseData.type,
        amount: expenseData.amount,
        date: expenseData.date,
        description: expenseData.description || null,
    });
    return {
        id: expense.id,
        ...expenseData,
    };
};

/**
 * Update expense
 * @param {number} id
 * @param {Object} expenseData - { type, amount, date, description }
 * @returns {Promise<boolean>}
 */
Expense.update = async function (id, expenseData) {
    const payload = {};

    if (expenseData.type !== undefined) {
        payload.type = expenseData.type;
    }

    if (expenseData.amount !== undefined) {
        payload.amount = expenseData.amount;
    }

    if (expenseData.date !== undefined) {
        payload.date = expenseData.date;
    }

    if (expenseData.description !== undefined) {
        payload.description = expenseData.description;
    }

    if (Object.keys(payload).length === 0) {
        return false;
    }

    const result = await Expense.rawUpdate(payload, { where: { id } });
    return wasUpdated(result);
};

/**
 * Delete expense
 * @param {number} id
 * @returns {Promise<boolean>}
 */
Expense.delete = async function (id) {
    const count = await Expense.rawDestroy({ where: { id } });
    return count > 0;
};

/**
 * Get expense statistics (monthly/yearly totals)
 * @param {Object} filters - { pg_id, year, month }
 * @returns {Promise<Object>}
 */
Expense.getStats = async function (filters = {}) {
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

    const stats = await select(sequelize, query, params);
    return {
        total: stats[0].total || 0,
    };
};

/**
 * Get monthly expense breakdown
 * @param {number} year
 * @param {number} pgId - Optional
 * @returns {Promise<Array>}
 */
Expense.getMonthlyBreakdown = async function (year, pgId = null) {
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

    return select(sequelize, query, params);
};

module.exports = Expense;

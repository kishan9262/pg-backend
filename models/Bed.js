const { DataTypes } = require('sequelize');
const { sequelize, modelOptions } = require('./sequelize');
const { preserveWrites, wasUpdated } = require('./preserveWrites');
const { select } = require('./sql');

/**
 * Bed Model - beds within rooms
 */
const Bed = sequelize.define(
    'Bed',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        room_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        bed_number: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        rent: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM('vacant', 'occupied'),
            allowNull: false,
            defaultValue: 'vacant',
        },
    },
    modelOptions('beds', {
        indexes: [
            { name: 'idx_room_id', fields: ['room_id'] },
            { name: 'idx_status', fields: ['status'] },
            { name: 'unique_bed_per_room', unique: true, fields: ['room_id', 'bed_number'] },
        ],
    })
);

preserveWrites(Bed);

/**
 * Get all beds (optionally filter by room or PG)
 * @param {Object} filters - { room_id, pg_id, status }
 * @returns {Promise<Array>}
 */
Bed.getAll = async function (filters = {}) {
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

    return select(sequelize, query, params);
};

/**
 * Get bed by ID
 * @param {number} id
 * @returns {Promise<Object|null>}
 */
Bed.getById = async function (id) {
    const rows = await select(
        sequelize,
        `SELECT b.*, r.room_number, r.pg_id, p.name as pg_name
         FROM beds b
         JOIN rooms r ON b.room_id = r.id
         JOIN pgs p ON r.pg_id = p.id
         WHERE b.id = ?`,
        [id]
    );
    return rows[0] || null;
};

/**
 * Create new bed
 * @param {Object} bedData - { room_id, bed_number, rent, status }
 * @returns {Promise<Object>}
 */
Bed.create = async function (bedData) {
    const status = bedData.status || 'vacant';
    const bed = await Bed.rawCreate({
        room_id: bedData.room_id,
        bed_number: bedData.bed_number,
        rent: bedData.rent,
        status,
    });
    return {
        id: bed.id,
        ...bedData,
        status,
    };
};

/**
 * Update bed
 * @param {number} id
 * @param {Object} bedData - { bed_number, rent, status }
 * @returns {Promise<boolean>}
 */
Bed.update = async function (id, bedData) {
    const payload = {};

    if (bedData.bed_number !== undefined) {
        payload.bed_number = bedData.bed_number;
    }

    if (bedData.rent !== undefined) {
        payload.rent = bedData.rent;
    }

    if (bedData.status !== undefined) {
        payload.status = bedData.status;
    }

    if (Object.keys(payload).length === 0) {
        return false;
    }

    const result = await Bed.rawUpdate(payload, { where: { id } });
    return wasUpdated(result);
};

/**
 * Delete bed
 * @param {number} id
 * @returns {Promise<boolean>}
 */
Bed.delete = async function (id) {
    const count = await Bed.rawDestroy({ where: { id } });
    return count > 0;
};

/**
 * Get bed statistics
 * @returns {Promise<Object>}
 */
Bed.getStats = async function () {
    const stats = await select(
        sequelize,
        `SELECT 
            COUNT(*) as total_beds,
            SUM(CASE WHEN status = 'occupied' THEN 1 ELSE 0 END) as occupied_beds,
            SUM(CASE WHEN status = 'vacant' THEN 1 ELSE 0 END) as vacant_beds,
            SUM(CASE WHEN status = 'occupied' THEN rent ELSE 0 END) as monthly_revenue
        FROM beds`
    );
    return stats[0];
};

module.exports = Bed;

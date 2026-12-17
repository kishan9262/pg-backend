const { DataTypes } = require('sequelize');
const { sequelize, modelOptions } = require('./sequelize');
const { preserveWrites, wasUpdated } = require('./preserveWrites');
const { select } = require('./sql');
const Bed = require('./Bed');

/**
 * Tenant Model - tenant information and bed assignments
 */
const Tenant = sequelize.define(
    'Tenant',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        mobile: {
            type: DataTypes.STRING(20),
            allowNull: false,
        },
        bed_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        join_date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
        leave_date: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            defaultValue: null,
        },
    },
    modelOptions('tenants', {
        indexes: [
            { name: 'idx_bed_id', fields: ['bed_id'] },
            { name: 'idx_mobile', fields: ['mobile'] },
            { name: 'idx_leave_date', fields: ['leave_date'] },
        ],
    })
);

preserveWrites(Tenant);

/**
 * Get all tenants (optionally filter by bed, room, or PG)
 * @param {Object} filters - { bed_id, room_id, pg_id, active }
 * @returns {Promise<Array>}
 */
Tenant.getAll = async function (filters = {}) {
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

    if (filters.active === true) {
        query += ' AND t.leave_date IS NULL';
    } else if (filters.active === false) {
        query += ' AND t.leave_date IS NOT NULL';
    }

    query += ' ORDER BY t.created_at DESC';

    return select(sequelize, query, params);
};

/**
 * Get tenant by ID
 * @param {number} id
 * @returns {Promise<Object|null>}
 */
Tenant.getById = async function (id) {
    const rows = await select(
        sequelize,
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
};

/**
 * Create new tenant
 * @param {Object} tenantData - { name, mobile, bed_id, join_date }
 * @returns {Promise<Object>}
 */
Tenant.create = async function (tenantData) {
    const bed = await Bed.findByPk(tenantData.bed_id);

    if (!bed) {
        throw new Error('Bed not found');
    }

    if (bed.status === 'occupied') {
        throw new Error('Bed is already occupied');
    }

    const tenant = await Tenant.rawCreate({
        name: tenantData.name,
        mobile: tenantData.mobile,
        bed_id: tenantData.bed_id,
        join_date: tenantData.join_date,
    });

    return {
        id: tenant.id,
        ...tenantData,
    };
};

/**
 * Update tenant (e.g., set leave_date)
 * @param {number} id
 * @param {Object} tenantData - { name, mobile, leave_date }
 * @returns {Promise<boolean>}
 */
Tenant.update = async function (id, tenantData) {
    const payload = {};

    if (tenantData.name !== undefined) {
        payload.name = tenantData.name;
    }

    if (tenantData.mobile !== undefined) {
        payload.mobile = tenantData.mobile;
    }

    if (tenantData.leave_date !== undefined) {
        payload.leave_date = tenantData.leave_date;
    }

    if (Object.keys(payload).length === 0) {
        return false;
    }

    const result = await Tenant.rawUpdate(payload, { where: { id }, individualHooks: true });
    return wasUpdated(result);
};

/**
 * Delete tenant (hard delete)
 * @param {number} id
 * @returns {Promise<boolean>}
 */
Tenant.delete = async function (id) {
    const count = await Tenant.rawDestroy({ where: { id }, individualHooks: true });
    return count > 0;
};

/**
 * Get tenant statistics
 * @returns {Promise<Object>}
 */
Tenant.getStats = async function () {
    const stats = await select(
        sequelize,
        `SELECT 
            COUNT(*) as total_tenants,
            SUM(CASE WHEN leave_date IS NULL THEN 1 ELSE 0 END) as active_tenants,
            SUM(CASE WHEN leave_date IS NOT NULL THEN 1 ELSE 0 END) as inactive_tenants
        FROM tenants`
    );
    return stats[0];
};

module.exports = Tenant;

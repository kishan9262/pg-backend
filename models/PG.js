const { DataTypes } = require('sequelize');
const { sequelize, modelOptions } = require('./sequelize');
const { preserveWrites, wasUpdated } = require('./preserveWrites');
const { select } = require('./sql');

/**
 * PG Model - Paying Guest properties
 */
const PG = sequelize.define(
    'PG',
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
        location: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
    },
    modelOptions('pgs', {
        indexes: [{ name: 'idx_name', fields: ['name'] }],
    })
);

preserveWrites(PG);

/**
 * Get all PGs
 * @returns {Promise<Array>}
 */
PG.getAll = async function () {
    return select(
        sequelize,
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
};

/**
 * Get PG by ID
 * @param {number} id
 * @returns {Promise<Object|null>}
 */
PG.getById = async function (id) {
    const pg = await PG.findByPk(id);
    return pg ? pg.get({ plain: true }) : null;
};

/**
 * Create new PG
 * @param {Object} pgData - { name, location }
 * @returns {Promise<Object>}
 */
PG.create = async function (pgData) {
    const pg = await PG.rawCreate({
        name: pgData.name,
        location: pgData.location,
    });
    return {
        id: pg.id,
        name: pg.name,
        location: pg.location,
    };
};

/**
 * Update PG
 * @param {number} id
 * @param {Object} pgData - { name, location }
 * @returns {Promise<boolean>}
 */
PG.update = async function (id, pgData) {
    const result = await PG.rawUpdate({ name: pgData.name, location: pgData.location }, { where: { id } });
    return wasUpdated(result);
};

/**
 * Delete PG (cascades to rooms, beds, tenants)
 * @param {number} id
 * @returns {Promise<boolean>}
 */
PG.delete = async function (id) {
    const count = await PG.rawDestroy({ where: { id } });
    return count > 0;
};

/**
 * Get PG statistics
 * @param {number} pgId
 * @returns {Promise<Object>}
 */
PG.getStats = async function (pgId) {
    const stats = await select(
        sequelize,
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
};

/**
 * Get PG with full hierarchy (rooms and beds)
 * @param {number} pgId
 * @returns {Promise<Object>}
 */
PG.getWithHierarchy = async function (pgId) {
    const pg = await this.getById(pgId);
    if (!pg) {
        return null;
    }

    const rooms = await select(
        sequelize,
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

    for (const room of rooms) {
        room.beds = await select(
            sequelize,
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
    }

    const stats = await this.getStats(pgId);

    return {
        ...pg,
        rooms,
        stats,
    };
};

module.exports = PG;

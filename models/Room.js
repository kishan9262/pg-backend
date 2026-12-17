const { DataTypes } = require('sequelize');
const { sequelize, modelOptions } = require('./sequelize');
const { preserveWrites, wasUpdated } = require('./preserveWrites');
const { select } = require('./sql');

/**
 * Room Model - rooms within a PG
 */
const Room = sequelize.define(
    'Room',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        pg_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        room_number: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
    },
    modelOptions('rooms', {
        indexes: [
            { name: 'idx_pg_id', fields: ['pg_id'] },
            { name: 'unique_room_per_pg', unique: true, fields: ['pg_id', 'room_number'] },
        ],
    })
);

preserveWrites(Room);

/**
 * Get all rooms (optionally filter by PG)
 * @param {number} pgId - Optional PG ID to filter
 * @returns {Promise<Array>}
 */
Room.getAll = async function (pgId = null) {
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

    return select(sequelize, query, params);
};

/**
 * Get room by ID
 * @param {number} id
 * @returns {Promise<Object|null>}
 */
Room.getById = async function (id) {
    const rows = await select(
        sequelize,
        `SELECT r.*, p.name as pg_name, p.location as pg_location
         FROM rooms r
         JOIN pgs p ON r.pg_id = p.id
         WHERE r.id = ?`,
        [id]
    );
    return rows[0] || null;
};

/**
 * Create new room
 * @param {Object} roomData - { pg_id, room_number }
 * @returns {Promise<Object>}
 */
Room.create = async function (roomData) {
    const room = await Room.rawCreate({
        pg_id: roomData.pg_id,
        room_number: roomData.room_number,
    });
    return {
        id: room.id,
        pg_id: room.pg_id,
        room_number: room.room_number,
    };
};

/**
 * Update room
 * @param {number} id
 * @param {Object} roomData - { room_number }
 * @returns {Promise<boolean>}
 */
Room.update = async function (id, roomData) {
    const result = await Room.rawUpdate({ room_number: roomData.room_number }, { where: { id } });
    return wasUpdated(result);
};

/**
 * Delete room (cascades to beds and tenants)
 * @param {number} id
 * @returns {Promise<boolean>}
 */
Room.delete = async function (id) {
    const count = await Room.rawDestroy({ where: { id } });
    return count > 0;
};

module.exports = Room;

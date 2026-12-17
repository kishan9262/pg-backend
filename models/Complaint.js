const { DataTypes } = require('sequelize');
const { sequelize, modelOptions } = require('./sequelize');

/**
 * Complaint Model - issues reported by tenants
 */
const Complaint = sequelize.define(
    'Complaint',
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        tenant_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        category: {
            type: DataTypes.ENUM('plumbing', 'electrical', 'furniture', 'cleaning', 'internet', 'food', 'other'),
            allowNull: false,
            defaultValue: 'other',
        },
        priority: {
            type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
            allowNull: false,
            defaultValue: 'medium',
        },
        status: {
            type: DataTypes.ENUM('open', 'in_progress', 'resolved', 'closed'),
            allowNull: false,
            defaultValue: 'open',
        },
        resolution_notes: {
            type: DataTypes.TEXT,
            allowNull: true,
            defaultValue: null,
        },
        resolved_at: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
        },
    },
    modelOptions('complaints', {
        indexes: [
            { name: 'idx_tenant_id', fields: ['tenant_id'] },
            { name: 'idx_status', fields: ['status'] },
            { name: 'idx_created_at', fields: ['created_at'] },
        ],
    })
);

module.exports = Complaint;

const { DataTypes } = require('sequelize');
const { sequelize, modelOptions } = require('./sequelize');

/**
 * Payment Model - rent and other tenant payments
 */
const Payment = sequelize.define(
    'Payment',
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
        amount: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },
        payment_date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
        payment_type: {
            type: DataTypes.ENUM('rent', 'security_deposit', 'maintenance', 'other'),
            allowNull: false,
            defaultValue: 'rent',
        },
        payment_mode: {
            type: DataTypes.ENUM('cash', 'upi', 'bank_transfer', 'cheque'),
            allowNull: false,
            defaultValue: 'cash',
        },
        transaction_id: {
            type: DataTypes.STRING(100),
            allowNull: true,
            defaultValue: null,
        },
        status: {
            type: DataTypes.ENUM('pending', 'completed', 'failed'),
            allowNull: false,
            defaultValue: 'completed',
        },
        remarks: {
            type: DataTypes.TEXT,
            allowNull: true,
            defaultValue: null,
        },
    },
    modelOptions('payments', {
        indexes: [
            { name: 'idx_tenant_id', fields: ['tenant_id'] },
            { name: 'idx_payment_date', fields: ['payment_date'] },
            { name: 'idx_status', fields: ['status'] },
        ],
    })
);

module.exports = Payment;

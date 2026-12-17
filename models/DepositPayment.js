const { DataTypes } = require('sequelize');
const { sequelize, modelOptions } = require('./sequelize');

/**
 * DepositPayment Model - individual security and monthly deposit payments
 */
const DepositPayment = sequelize.define(
    'DepositPayment',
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
            type: DataTypes.ENUM('security_deposit', 'monthly_deposit'),
            allowNull: false,
            defaultValue: 'monthly_deposit',
        },
        payment_mode: {
            type: DataTypes.ENUM('cash', 'upi', 'bank_transfer', 'cheque', 'other'),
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
    modelOptions('deposit_payments', {
        indexes: [
            { name: 'idx_tenant_id', fields: ['tenant_id'] },
            { name: 'idx_payment_date', fields: ['payment_date'] },
            { name: 'idx_payment_type', fields: ['payment_type'] },
            { name: 'idx_status', fields: ['status'] },
        ],
    }),
);

module.exports = DepositPayment;

'use strict';

/**
 * Deposit tables from schema_deposits.sql.
 */

async function run(queryInterface, sql) {
    await queryInterface.sequelize.query(sql);
}

module.exports = {
    async up(queryInterface) {
        await run(
            queryInterface,
            `CREATE TABLE IF NOT EXISTS deposits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL UNIQUE,
    security_deposit DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    monthly_deposit DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant_id (tenant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        );

        await run(
            queryInterface,
            `CREATE TABLE IF NOT EXISTS deposit_payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_type ENUM('security_deposit', 'monthly_deposit') NOT NULL DEFAULT 'monthly_deposit',
    payment_mode ENUM('cash', 'upi', 'bank_transfer', 'cheque', 'other') NOT NULL DEFAULT 'cash',
    transaction_id VARCHAR(100) DEFAULT NULL,
    status ENUM('pending', 'completed', 'failed') DEFAULT 'completed',
    remarks TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant_id (tenant_id),
    INDEX idx_payment_date (payment_date),
    INDEX idx_payment_type (payment_type),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable('deposit_payments');
        await queryInterface.dropTable('deposits');
    },
};

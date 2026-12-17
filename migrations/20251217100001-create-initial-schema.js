'use strict';

/**
 * Initial schema from schema.sql.
 * The database itself must already exist (CREATE DATABASE is not run here).
 */

async function run(queryInterface, sql) {
    await queryInterface.sequelize.query(sql);
}

function triggerErrorMessage(error) {
    return `${error.message || ''} ${error.original?.sqlMessage || ''} ${error.parent?.sqlMessage || ''}`;
}

function triggersUnsupported(error) {
    const errno = error.original?.errno || error.parent?.errno;
    if (errno === 1235 || errno === 8200) {
        return true;
    }

    const message = triggerErrorMessage(error);
    if (/not support|unsupported|doesn't yet support|does not support/i.test(message)) {
        return true;
    }

    // TiDB reports CREATE TRIGGER as a syntax error at the TRIGGER keyword.
    return /syntax/i.test(message) && /trigger/i.test(message);
}

function triggerAlreadyExists(error) {
    const errno = error.original?.errno || error.parent?.errno;
    return errno === 1359 || /already exists/i.test(triggerErrorMessage(error));
}

const triggers = [
    `CREATE TRIGGER after_tenant_insert
AFTER INSERT ON tenants
FOR EACH ROW
BEGIN
    IF NEW.leave_date IS NULL THEN
        UPDATE beds SET status = 'occupied' WHERE id = NEW.bed_id;
    END IF;
END`,
    `CREATE TRIGGER after_tenant_update
AFTER UPDATE ON tenants
FOR EACH ROW
BEGIN
    IF NEW.leave_date IS NOT NULL AND OLD.leave_date IS NULL THEN
        UPDATE beds SET status = 'vacant' WHERE id = NEW.bed_id;
    END IF;
END`,
    `CREATE TRIGGER after_tenant_delete
AFTER DELETE ON tenants
FOR EACH ROW
BEGIN
    UPDATE beds SET status = 'vacant' WHERE id = OLD.bed_id;
END`,
];

module.exports = {
    async up(queryInterface) {
        await run(
            queryInterface,
            `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    reset_token VARCHAR(255) DEFAULT NULL,
    reset_token_expiry DATETIME DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_reset_token (reset_token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        );

        await run(
            queryInterface,
            `CREATE TABLE IF NOT EXISTS pgs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        );

        await run(
            queryInterface,
            `CREATE TABLE IF NOT EXISTS rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pg_id INT NOT NULL,
    room_number VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (pg_id) REFERENCES pgs(id) ON DELETE CASCADE,
    INDEX idx_pg_id (pg_id),
    UNIQUE KEY unique_room_per_pg (pg_id, room_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        );

        await run(
            queryInterface,
            `CREATE TABLE IF NOT EXISTS beds (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_id INT NOT NULL,
    bed_number VARCHAR(50) NOT NULL,
    rent DECIMAL(10, 2) NOT NULL,
    status ENUM('vacant', 'occupied') DEFAULT 'vacant',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
    INDEX idx_room_id (room_id),
    INDEX idx_status (status),
    UNIQUE KEY unique_bed_per_room (room_id, bed_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        );

        await run(
            queryInterface,
            `CREATE TABLE IF NOT EXISTS tenants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    bed_id INT NOT NULL,
    join_date DATE NOT NULL,
    leave_date DATE DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (bed_id) REFERENCES beds(id) ON DELETE CASCADE,
    INDEX idx_bed_id (bed_id),
    INDEX idx_mobile (mobile),
    INDEX idx_leave_date (leave_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        );

        await run(
            queryInterface,
            `CREATE TABLE IF NOT EXISTS expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pg_id INT DEFAULT NULL,
    type VARCHAR(100) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    date DATE NOT NULL,
    description TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (pg_id) REFERENCES pgs(id) ON DELETE SET NULL,
    INDEX idx_pg_id (pg_id),
    INDEX idx_date (date),
    INDEX idx_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        );

        for (const sql of triggers) {
            try {
                await run(queryInterface, sql);
            } catch (error) {
                if (triggerAlreadyExists(error)) {
                    continue;
                }
                if (!triggersUnsupported(error)) {
                    throw error;
                }
                console.warn(
                    'Bed-status triggers were skipped because this database does not support MySQL triggers. Sequelize hooks still update bed status.',
                );
                break;
            }
        }

        await run(
            queryInterface,
            `CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_type ENUM('rent', 'security_deposit', 'maintenance', 'other') NOT NULL DEFAULT 'rent',
    payment_mode ENUM('cash', 'upi', 'bank_transfer', 'cheque') NOT NULL DEFAULT 'cash',
    transaction_id VARCHAR(100) DEFAULT NULL,
    status ENUM('pending', 'completed', 'failed') DEFAULT 'completed',
    remarks TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant_id (tenant_id),
    INDEX idx_payment_date (payment_date),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        );

        await run(
            queryInterface,
            `CREATE TABLE IF NOT EXISTS complaints (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category ENUM('plumbing', 'electrical', 'furniture', 'cleaning', 'internet', 'food', 'other') NOT NULL DEFAULT 'other',
    priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    status ENUM('open', 'in_progress', 'resolved', 'closed') DEFAULT 'open',
    resolution_notes TEXT DEFAULT NULL,
    resolved_at DATETIME DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    INDEX idx_tenant_id (tenant_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        );
    },

    async down(queryInterface) {
        const dropTrigger = async (name) => {
            try {
                await queryInterface.sequelize.query(`DROP TRIGGER IF EXISTS ${name}`);
            } catch (error) {
                if (!triggersUnsupported(error)) {
                    throw error;
                }
            }
        };

        await dropTrigger('after_tenant_delete');
        await dropTrigger('after_tenant_update');
        await dropTrigger('after_tenant_insert');

        await queryInterface.dropTable('complaints');
        await queryInterface.dropTable('payments');
        await queryInterface.dropTable('expenses');
        await queryInterface.dropTable('tenants');
        await queryInterface.dropTable('beds');
        await queryInterface.dropTable('rooms');
        await queryInterface.dropTable('pgs');
        await queryInterface.dropTable('users');
    },
};

-- ============================================
-- PG Management System - Database Schema
-- ============================================

-- Create database
CREATE DATABASE IF NOT EXISTS pg_management
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE pg_management;

-- ============================================
-- Table: users
-- Description: Admin users for authentication
-- ============================================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    reset_token VARCHAR(255) DEFAULT NULL,
    reset_token_expiry DATETIME DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_reset_token (reset_token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: pgs
-- Description: Paying Guest properties
-- ============================================
CREATE TABLE pgs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: rooms
-- Description: Rooms within PG properties
-- ============================================
CREATE TABLE rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pg_id INT NOT NULL,
    room_number VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (pg_id) REFERENCES pgs(id) ON DELETE CASCADE,
    INDEX idx_pg_id (pg_id),
    UNIQUE KEY unique_room_per_pg (pg_id, room_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: beds
-- Description: Beds within rooms (rent stored here)
-- ============================================
CREATE TABLE beds (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: tenants
-- Description: Tenant information and bed assignments
-- ============================================
CREATE TABLE tenants (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: expenses
-- Description: Expense tracking (pg_id nullable for general expenses)
-- ============================================
CREATE TABLE expenses (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Triggers: Auto-update bed status on tenant changes
-- ============================================

DELIMITER $$

-- Trigger: Set bed to occupied when tenant is added
CREATE TRIGGER after_tenant_insert
AFTER INSERT ON tenants
FOR EACH ROW
BEGIN
    IF NEW.leave_date IS NULL THEN
        UPDATE beds SET status = 'occupied' WHERE id = NEW.bed_id;
    END IF;
END$$

-- Trigger: Set bed to vacant when tenant leaves
CREATE TRIGGER after_tenant_update
AFTER UPDATE ON tenants
FOR EACH ROW
BEGIN
    IF NEW.leave_date IS NOT NULL AND OLD.leave_date IS NULL THEN
        UPDATE beds SET status = 'vacant' WHERE id = NEW.bed_id;
    END IF;
END$$

-- Trigger: Set bed to vacant when tenant is deleted
CREATE TRIGGER after_tenant_delete
AFTER DELETE ON tenants
FOR EACH ROW
BEGIN
    UPDATE beds SET status = 'vacant' WHERE id = OLD.bed_id;
END$$

DELIMITER ;

-- ============================================
-- End of Schema
-- ============================================
-- ============================================
-- Table: payments
-- Description: Track rent and other payments from tenants
-- ============================================
CREATE TABLE payments (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: complaints
-- Description: Track issues reported by tenants
-- ============================================
CREATE TABLE complaints (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

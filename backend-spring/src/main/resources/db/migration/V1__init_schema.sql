-- DIVY IMPEX MySQL Schema (divy_impex_dev)
-- Preserves all Google Sheets columns, relationships, precision, and uniqueness rules.

CREATE TABLE companies (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(64) NOT NULL,
    contact_person VARCHAR(255) NULL,
    phone VARCHAR(20) NULL,
    email VARCHAR(255) NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    address TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_companies_code UNIQUE (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE workers (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    employee_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    department VARCHAR(100) NOT NULL DEFAULT 'General',
    phone VARCHAR(20) NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_workers_employee_id UNIQUE (employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE users (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'worker',
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NULL,
    worker_id VARCHAR(64) NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_at VARCHAR(64) NULL,
    created_timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_users_username UNIQUE (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE diamond_statuses (
    id INT NOT NULL PRIMARY KEY,
    code VARCHAR(32) NOT NULL,
    label VARCHAR(64) NOT NULL,
    category VARCHAR(32) NOT NULL,
    sort_order INT NOT NULL,
    CONSTRAINT uk_diamond_statuses_code UNIQUE (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE diamonds (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    serial_no VARCHAR(100) NULL,
    batch_total_weight DECIMAL(12, 4) NULL,
    barcode VARCHAR(100) NOT NULL,
    rough_cut_no VARCHAR(100) NOT NULL DEFAULT '',
    company_id VARCHAR(64) NOT NULL,
    company_code VARCHAR(64) NULL,
    company_name VARCHAR(255) NULL,
    shape VARCHAR(100) NULL,
    size VARCHAR(100) NULL,
    weight DECIMAL(12, 4) NOT NULL DEFAULT 0.0000,
    scale_weight DECIMAL(12, 4) NULL,
    target_weight DECIMAL(12, 4) NULL,
    actual_weight DECIMAL(12, 4) NULL,
    perotick VARCHAR(64) NULL,
    color VARCHAR(64) NULL,
    received_date VARCHAR(32) NULL,
    received_by VARCHAR(255) NULL,
    assigned_worker_id VARCHAR(64) NULL,
    assigned_worker_name VARCHAR(255) NULL,
    assigned_date VARCHAR(32) NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'RECEIVED',
    status_id INT NULL,
    completed_date VARCHAR(32) NULL,
    completed_by VARCHAR(255) NULL,
    deposited_date VARCHAR(32) NULL,
    verified_date VARCHAR(32) NULL,
    verified_by VARCHAR(255) NULL,
    dispatched_date VARCHAR(32) NULL,
    challan_no VARCHAR(100) NULL,
    receiver_name VARCHAR(255) NULL,
    dispatch_remarks TEXT NULL,
    remarks TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_diamonds_barcode_rough UNIQUE (barcode, rough_cut_no),
    CONSTRAINT fk_diamonds_company FOREIGN KEY (company_id) REFERENCES companies (id),
    CONSTRAINT fk_diamonds_worker FOREIGN KEY (assigned_worker_id) REFERENCES workers (id),
    CONSTRAINT fk_diamonds_status FOREIGN KEY (status_id) REFERENCES diamond_statuses (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_diamonds_barcode ON diamonds (barcode);
CREATE INDEX idx_diamonds_status ON diamonds (status);
CREATE INDEX idx_diamonds_status_id ON diamonds (status_id);
CREATE INDEX idx_diamonds_company_id ON diamonds (company_id);
CREATE INDEX idx_diamonds_worker_id ON diamonds (assigned_worker_id);

CREATE TABLE histories (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    diamond_id VARCHAR(64) NULL,
    barcode VARCHAR(100) NULL,
    action VARCHAR(255) NOT NULL,
    performed_by VARCHAR(255) NULL,
    date VARCHAR(32) NULL,
    time VARCHAR(32) NULL,
    remarks TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_histories_diamond_id ON histories (diamond_id);
CREATE INDEX idx_histories_barcode ON histories (barcode);

CREATE TABLE dispatches (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    challan_no VARCHAR(100) NOT NULL,
    company_id VARCHAR(64) NULL,
    company_code VARCHAR(64) NULL,
    company_name VARCHAR(255) NULL,
    dispatch_date VARCHAR(32) NULL,
    dispatch_time VARCHAR(32) NULL,
    diamonds_count INT NOT NULL DEFAULT 0,
    total_original_weight DECIMAL(12, 4) NULL,
    total_actual_weight DECIMAL(12, 4) NULL,
    receiver_name VARCHAR(255) NULL,
    dispatched_by VARCHAR(255) NULL,
    remarks TEXT NULL,
    diamonds_snapshot LONGTEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_dispatches_challan_no ON dispatches (challan_no);
CREATE INDEX idx_dispatches_company_id ON dispatches (company_id);

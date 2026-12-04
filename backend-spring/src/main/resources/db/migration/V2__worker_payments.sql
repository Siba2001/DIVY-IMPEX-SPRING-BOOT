-- DIVY IMPEX Worker Payment Management Schema

ALTER TABLE workers
    ADD COLUMN payment_rate DECIMAL(12, 2) NOT NULL DEFAULT 0.00;

CREATE TABLE worker_rate_history (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    worker_id VARCHAR(64) NOT NULL,
    rate_per_carat DECIMAL(12, 2) NOT NULL,
    effective_from TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(255) NULL,
    remarks TEXT NULL,
    CONSTRAINT fk_wrh_worker FOREIGN KEY (worker_id) REFERENCES workers (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_wrh_worker_id ON worker_rate_history (worker_id);

CREATE TABLE worker_payments (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    worker_id VARCHAR(64) NOT NULL,
    worker_name VARCHAR(255) NOT NULL,
    payment_cycle INT NOT NULL,
    total_deposits_count INT NOT NULL DEFAULT 0,
    total_settled_weight DECIMAL(12, 4) NOT NULL DEFAULT 0.0000,
    applied_rates_summary VARCHAR(255) NULL,
    total_paid_amount DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    payment_date VARCHAR(32) NOT NULL,
    payment_method VARCHAR(64) NOT NULL,
    transaction_reference VARCHAR(128) NULL,
    remarks TEXT NULL,
    payment_status VARCHAR(32) NOT NULL DEFAULT 'PAID',
    paid_by VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wp_worker FOREIGN KEY (worker_id) REFERENCES workers (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_wp_worker_id ON worker_payments (worker_id);
CREATE INDEX idx_wp_payment_date ON worker_payments (payment_date);
CREATE INDEX idx_wp_status ON worker_payments (payment_status);

CREATE TABLE worker_deposit_earnings (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    worker_id VARCHAR(64) NOT NULL,
    diamond_id VARCHAR(64) NOT NULL,
    barcode VARCHAR(100) NOT NULL,
    deposited_date VARCHAR(32) NOT NULL,
    deposited_weight DECIMAL(12, 4) NOT NULL,
    applied_rate DECIMAL(12, 2) NOT NULL,
    earning_amount DECIMAL(14, 2) NOT NULL,
    settlement_status VARCHAR(32) NOT NULL DEFAULT 'UNPAID',
    payment_id VARCHAR(64) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_wde_diamond UNIQUE (diamond_id),
    CONSTRAINT fk_wde_worker FOREIGN KEY (worker_id) REFERENCES workers (id),
    CONSTRAINT fk_wde_diamond FOREIGN KEY (diamond_id) REFERENCES diamonds (id),
    CONSTRAINT fk_wde_payment FOREIGN KEY (payment_id) REFERENCES worker_payments (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_wde_worker_status ON worker_deposit_earnings (worker_id, settlement_status);
CREATE INDEX idx_wde_payment_id ON worker_deposit_earnings (payment_id);

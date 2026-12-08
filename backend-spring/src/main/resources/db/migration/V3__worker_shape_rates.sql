-- Per-worker shape-wise payment rates (₹/ct) and shape snapshot on deposit earnings

CREATE TABLE worker_shape_rates (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    worker_id VARCHAR(64) NOT NULL,
    shape VARCHAR(64) NOT NULL,
    rate_per_carat DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    updated_by VARCHAR(255) NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wsr_worker FOREIGN KEY (worker_id) REFERENCES workers (id),
    CONSTRAINT uk_wsr_worker_shape UNIQUE (worker_id, shape)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_wsr_worker_id ON worker_shape_rates (worker_id);

ALTER TABLE worker_deposit_earnings
    ADD COLUMN shape VARCHAR(64) NULL;

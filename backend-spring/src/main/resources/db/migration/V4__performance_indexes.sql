-- Performance indexes for high-frequency diamond, history, and dispatch queries

CREATE INDEX idx_diamonds_received_date ON diamonds (received_date);
CREATE INDEX idx_diamonds_dispatched_date ON diamonds (dispatched_date);
CREATE INDEX idx_diamonds_deposited_date ON diamonds (deposited_date);
CREATE INDEX idx_diamonds_serial_no ON diamonds (serial_no);
CREATE INDEX idx_diamonds_created_at ON diamonds (created_at);

CREATE INDEX idx_histories_created_at ON histories (created_at);

CREATE INDEX idx_dispatches_dispatch_date ON dispatches (dispatch_date);

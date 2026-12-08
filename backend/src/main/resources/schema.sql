CREATE TABLE machine (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  x_coord DECIMAL(8,2) NOT NULL,
  z_coord DECIMAL(8,2) NOT NULL
);
CREATE TABLE work_order (
  id VARCHAR(30) PRIMARY KEY,
  machine_id VARCHAR(20) NOT NULL UNIQUE,
  part_name VARCHAR(60) NOT NULL,
  target_qty INT NOT NULL,
  standard_seconds INT NOT NULL,
  produced INT NOT NULL DEFAULT 0,
  status VARCHAR(15) NOT NULL DEFAULT 'READY',
  cycle_started BIGINT,
  last_cycle_ms BIGINT,
  revision BIGINT NOT NULL DEFAULT 0,
  FOREIGN KEY (machine_id) REFERENCES machine(id)
);
CREATE TABLE production_event (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(30) NOT NULL,
  kind VARCHAR(15) NOT NULL,
  occurred_at BIGINT NOT NULL,
  cycle_ms BIGINT,
  FOREIGN KEY (order_id) REFERENCES work_order(id)
);

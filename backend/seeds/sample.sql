-- Sample seed data for local testing (safe to re-run)
INSERT OR IGNORE INTO job_order_sequences (year, last_seq) VALUES (2026, 2);

INSERT OR IGNORE INTO cutting_job_orders (
  job_order_no, pi_no, order_date, completion_date, article_no, colour,
  team_name, contact_no, address, fabric_quality, fabric_width, end_condition,
  pcs_rate, total_pcs, total_amount, status, voucher_issued_at, created_at, updated_at
) VALUES
(
  'CUT-2026-0001', 'PI-2026-1001', '2026-12-25', '2026-12-29', 'ART-2045', 'Navy Blue',
  'Murugan Cutting Unit', '9876543210', '14 Sengunthapuram Main Rd, Karur', '20s Cotton Twill, 180 GSM', 60, 'Clean selvedge',
  12.5, 250, 3125, 'pending', NULL, '2026-12-25T04:00:00.000Z', '2026-12-25T04:00:00.000Z'
),
(
  'CUT-2026-0002', 'PI-2026-1002', '2026-12-24', '2026-12-28', 'ART-501', 'Natural White',
  'Sri Velan Cutters', '9443123456', '28 Gandhi Nagar, Karur', '30s Poplin, 140 GSM', 58, 'Minor crease last 0.5m',
  15, 180, 2700, 'confirmed', '2026-12-24T11:30:00.000Z', '2026-12-24T06:00:00.000Z', '2026-12-24T11:30:00.000Z'
);

INSERT OR IGNORE INTO cutting_job_items (id, job_order_no, sort_order, cutting_size, size_tolerance, pieces) VALUES
('seed-item-0001', 'CUT-2026-0001', 0, '40 x 60 cm', '±0.5 cm', 250),
('seed-item-0002', 'CUT-2026-0002', 0, '45 x 70 cm', '±0.5 inch', 180);

INSERT OR IGNORE INTO cutting_job_events (id, job_order_no, event_type, note, created_at) VALUES
('seed-evt-0001', 'CUT-2026-0001', 'CREATED', 'Seeded cutting job order', '2026-12-25T04:00:00.000Z'),
('seed-evt-0002', 'CUT-2026-0002', 'CREATED', 'Seeded cutting job order', '2026-12-24T06:00:00.000Z'),
('seed-evt-0003', 'CUT-2026-0002', 'VOUCHER_ISSUED', 'Seeded voucher confirmation', '2026-12-24T11:30:00.000Z');

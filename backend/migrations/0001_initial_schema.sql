-- Aarupadai Exports | Cutting Module Initial Schema (Cloudflare D1 / SQLite)
-- Flow: Fabric Stock -> Cutting -> Stitching

PRAGMA foreign_keys = ON;

-- Tracks yearly auto-increment sequence for Job Order numbers (e.g. CUT-2026-0001)
CREATE TABLE IF NOT EXISTS job_order_sequences (
  year INTEGER PRIMARY KEY,
  last_seq INTEGER NOT NULL CHECK (last_seq >= 0)
);

-- Main Cutting Job Order record
CREATE TABLE IF NOT EXISTS cutting_job_orders (
  job_order_no TEXT PRIMARY KEY,
  pi_no TEXT NOT NULL CHECK (length(trim(pi_no)) > 0),
  order_date TEXT NOT NULL CHECK (
    length(order_date) = 10
    AND order_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
  ),
  completion_date TEXT NOT NULL CHECK (
    length(completion_date) = 10
    AND completion_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
    AND completion_date >= order_date
  ),
  article_no TEXT NOT NULL CHECK (length(trim(article_no)) > 0),
  -- Single source of truth shared by Order -> Colour and Fabric -> Colour
  colour TEXT NOT NULL CHECK (length(trim(colour)) > 0),
  team_name TEXT NOT NULL CHECK (length(trim(team_name)) > 0),
  contact_no TEXT NOT NULL CHECK (
    length(contact_no) = 10
    AND contact_no NOT GLOB '*[^0-9]*'
  ),
  address TEXT NOT NULL DEFAULT '',
  fabric_quality TEXT NOT NULL CHECK (length(trim(fabric_quality)) > 0),
  fabric_width REAL CHECK (fabric_width IS NULL OR fabric_width > 0),
  end_condition TEXT NOT NULL DEFAULT '',
  pcs_rate REAL NOT NULL CHECK (pcs_rate > 0),
  total_pcs INTEGER NOT NULL CHECK (total_pcs > 0),
  total_amount REAL NOT NULL CHECK (total_amount > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed')),
  voucher_issued_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    (status = 'pending' AND voucher_issued_at IS NULL)
    OR (status = 'confirmed' AND voucher_issued_at IS NOT NULL)
  )
);

-- Cutting detail line items (currently 1 row per job in UI; normalized for multi-size expansion)
CREATE TABLE IF NOT EXISTS cutting_job_items (
  id TEXT PRIMARY KEY,
  job_order_no TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  cutting_size TEXT NOT NULL CHECK (length(trim(cutting_size)) > 0),
  size_tolerance TEXT NOT NULL DEFAULT '',
  pieces INTEGER NOT NULL CHECK (pieces > 0),
  FOREIGN KEY (job_order_no) REFERENCES cutting_job_orders(job_order_no) ON DELETE CASCADE
);

-- Immutable audit trail for ERP traceability
CREATE TABLE IF NOT EXISTS cutting_job_events (
  id TEXT PRIMARY KEY,
  job_order_no TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (
    event_type IN ('CREATED', 'UPDATED', 'VOUCHER_ISSUED', 'VOUCHER_REOPENED')
  ),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (job_order_no) REFERENCES cutting_job_orders(job_order_no) ON DELETE CASCADE
);

-- Indexes for Overview summary, Search filters, and Sorting
CREATE INDEX IF NOT EXISTS idx_cutting_orders_order_date
  ON cutting_job_orders(order_date);

CREATE INDEX IF NOT EXISTS idx_cutting_orders_status
  ON cutting_job_orders(status);

CREATE INDEX IF NOT EXISTS idx_cutting_orders_pi_no
  ON cutting_job_orders(pi_no);

CREATE INDEX IF NOT EXISTS idx_cutting_orders_article_no
  ON cutting_job_orders(article_no);

CREATE INDEX IF NOT EXISTS idx_cutting_orders_colour
  ON cutting_job_orders(colour);

CREATE INDEX IF NOT EXISTS idx_cutting_orders_updated_at
  ON cutting_job_orders(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_cutting_items_job_order_no
  ON cutting_job_items(job_order_no, sort_order);

CREATE INDEX IF NOT EXISTS idx_cutting_events_job_order_no
  ON cutting_job_events(job_order_no, created_at DESC);

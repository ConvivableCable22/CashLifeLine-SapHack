-- Cash Lifeline: Cloudflare D1 Schema (0001_init.sql)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS vendors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sap_vendor_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  is_msme INTEGER NOT NULL DEFAULT 0 CHECK (is_msme IN (0, 1)),
  msme_type TEXT NOT NULL DEFAULT 'Non-MSME',
  udyam_number TEXT,
  written_agreement INTEGER NOT NULL DEFAULT 1 CHECK (written_agreement IN (0, 1)),
  our_revenue_share_pct REAL NOT NULL DEFAULT 10.0,
  historical_delay_days INTEGER NOT NULL DEFAULT 0,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  fragility_score REAL NOT NULL DEFAULT 0.0,
  fragility_level TEXT NOT NULL DEFAULT 'Low' CHECK (fragility_level IN ('High', 'Medium', 'Low')),
  last_checkin_status TEXT NOT NULL DEFAULT 'None',
  last_checkin_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('finance_head', 'procurement_manager', 'production_manager', 'supplier')),
  vendor_id INTEGER REFERENCES vendors(id) ON DELETE SET NULL,
  company TEXT NOT NULL DEFAULT 'Kaveri Auto Components',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS assembly_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sap_work_center TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'On-Track' CHECK (status IN ('On-Track', 'At-Risk', 'Stopped')),
  efficiency_pct REAL NOT NULL DEFAULT 90.0,
  utilization_pct REAL NOT NULL DEFAULT 90.0,
  daily_output_value_lakhs REAL NOT NULL DEFAULT 500.0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS components (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sap_material_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  assembly_line_id INTEGER NOT NULL REFERENCES assembly_lines(id) ON DELETE CASCADE,
  unit_cost_inr REAL NOT NULL,
  stock_cover_days INTEGER NOT NULL,
  lead_time_days INTEGER NOT NULL,
  alt_suppliers_count INTEGER NOT NULL DEFAULT 0,
  dependent_products_count INTEGER NOT NULL DEFAULT 1,
  criticality_score REAL NOT NULL DEFAULT 0.0,
  criticality_level TEXT NOT NULL DEFAULT 'Low' CHECK (criticality_level IN ('Critical', 'High', 'Medium', 'Low')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sap_doc_number TEXT NOT NULL UNIQUE,
  sap_po_number TEXT NOT NULL,
  vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  component_id INTEGER NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  amount_lakhs REAL NOT NULL CHECK (amount_lakhs > 0),
  invoice_date TEXT NOT NULL,
  due_date TEXT NOT NULL,
  days_overdue INTEGER NOT NULL DEFAULT 0,
  msme_deadline_date TEXT,
  msme_days_remaining INTEGER,
  three_way_match TEXT NOT NULL DEFAULT '3-Match' CHECK (three_way_match IN ('3-Match', '2-Match', 'No Match')),
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Approved', 'Paid', 'Partial', 'Deferred', 'Disputed')),
  paid_amount_lakhs REAL NOT NULL DEFAULT 0.0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payment_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_name TEXT NOT NULL,
  available_cash_lakhs REAL NOT NULL,
  strategy TEXT NOT NULL CHECK (strategy IN ('cash_lifeline', 'largest_first')),
  predicted_stoppage_days INTEGER NOT NULL DEFAULT 0,
  msme_interest_saved_lakhs REAL NOT NULL DEFAULT 0.0,
  tax_deduction_protected_lakhs REAL NOT NULL DEFAULT 0.0,
  status TEXT NOT NULL DEFAULT 'Awaiting Approval' CHECK (status IN ('Awaiting Approval', 'Approved', 'Rejected', 'Synced to SAP')),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_at TEXT,
  notes TEXT,
  is_simulated INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payment_plan_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_id INTEGER NOT NULL REFERENCES payment_plans(id) ON DELETE CASCADE,
  invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  recommended_amount_lakhs REAL NOT NULL DEFAULT 0.0,
  priority_rank INTEGER NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('Pay Full', 'Pay Partial', 'Defer', 'Early Payment / Financing')),
  reasoning TEXT NOT NULL,
  risk_level TEXT NOT NULL CHECK (risk_level IN ('Critical', 'High', 'Medium', 'Low')),
  decision_status TEXT NOT NULL DEFAULT 'Pending' CHECK (decision_status IN ('Pending', 'Approved', 'Rejected'))
);

CREATE TABLE IF NOT EXISTS supplier_checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  requested_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  message_sent TEXT NOT NULL,
  supplier_response TEXT NOT NULL DEFAULT 'Pending' CHECK (supplier_response IN ('Pending', 'Can Deliver', 'At Risk', 'Cannot Deliver')),
  supplier_notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  responded_at TEXT
);

CREATE TABLE IF NOT EXISTS sap_sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  direction TEXT NOT NULL CHECK (direction IN ('INBOUND', 'OUTBOUND')),
  sap_module TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('simulated', 'live')),
  status TEXT NOT NULL CHECK (status IN ('SUCCESS', 'ERROR')),
  records_count INTEGER NOT NULL DEFAULT 0,
  payload_summary TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  user_email TEXT NOT NULL,
  user_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_invoices_vendor ON invoices(vendor_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_components_vendor ON components(vendor_id);
CREATE INDEX IF NOT EXISTS idx_plan_items_plan ON payment_plan_items(plan_id);
CREATE INDEX IF NOT EXISTS idx_checkins_vendor ON supplier_checkins(vendor_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);

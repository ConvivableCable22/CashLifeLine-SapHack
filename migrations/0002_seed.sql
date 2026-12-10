-- Cash Lifeline: Kaveri Auto Components Simulated SAP Seed Data (0002_seed.sql)
-- Clearly marked as simulated SAP S/4HANA data for demonstration.

INSERT OR IGNORE INTO vendors (
  id, sap_vendor_code, name, category, is_msme, msme_type, udyam_number,
  written_agreement, our_revenue_share_pct, historical_delay_days,
  contact_email, contact_phone, fragility_score, fragility_level, last_checkin_status, last_checkin_at
) VALUES
  (1, 'V-1001', 'Shree Fasteners', 'Precision Fasteners & Clips', 1, 'Micro', 'UDYAM-KA-03-0041920', 1, 62.0, 24, 'accounts@shreefasteners.in', '+91 98450 11201', 0.91, 'High', 'At Risk', datetime('now', '-2 hours')),
  (2, 'V-1002', 'Precision Springs', 'Suspension & Valve Springs', 1, 'Small', 'UDYAM-KA-03-0088312', 1, 48.0, 19, 'finance@precisionsprings.in', '+91 98450 22402', 0.84, 'High', 'Can Deliver', datetime('now', '-5 hours')),
  (3, 'V-1003', 'BrightCoat Paints', 'Industrial Coatings & Primers', 1, 'Small', 'UDYAM-KA-03-0055104', 1, 35.0, 14, 'billing@brightcoat.in', '+91 98450 33603', 0.72, 'Medium', 'Pending', datetime('now', '-1 day')),
  (4, 'V-1004', 'Metro Steel', 'Cold-Rolled Steel Sheets', 0, 'Non-MSME', NULL, 1, 8.0, 6, 'ar@metrosteel.co.in', '+91 98450 44804', 0.21, 'Low', 'Can Deliver', datetime('now', '-3 days')),
  (5, 'V-1005', 'Global Electronics', 'ECU & Harness Modules', 0, 'Non-MSME', NULL, 1, 5.0, 3, 'collections@globalelec.com', '+91 98450 55905', 0.14, 'Low', 'Can Deliver', datetime('now', '-4 days'));

-- Demo users (password for all demo accounts: CashLifeline@2026)
-- Pre-computed PBKDF2-SHA256 hash using salt 'cl-demo-salt-2026' (verified in auth.js)
INSERT OR IGNORE INTO users (id, email, name, password_hash, role, vendor_id, company) VALUES
  (1, 'finance@kaveriauto.in', 'Ananya Deshmukh (CFO)', 'pbkdf2$cl-demo-salt-2026$3c578a00236f2b578e3d9bf82e5c8cf735abbe7a08c8efd985deca778692bdc8', 'finance_head', NULL, 'Kaveri Auto Components'),
  (2, 'procurement@kaveriauto.in', 'Rajesh Nair (AP & Procurement)', 'pbkdf2$cl-demo-salt-2026$3c578a00236f2b578e3d9bf82e5c8cf735abbe7a08c8efd985deca778692bdc8', 'procurement_manager', NULL, 'Kaveri Auto Components'),
  (3, 'plant@kaveriauto.in', 'Vikram Gowda (Plant Head)', 'pbkdf2$cl-demo-salt-2026$3c578a00236f2b578e3d9bf82e5c8cf735abbe7a08c8efd985deca778692bdc8', 'production_manager', NULL, 'Kaveri Auto Components'),
  (4, 'accounts@shreefasteners.in', 'Suresh Kulkarni (Shree Fasteners)', 'pbkdf2$cl-demo-salt-2026$3c578a00236f2b578e3d9bf82e5c8cf735abbe7a08c8efd985deca778692bdc8', 'supplier', 1, 'Shree Fasteners');

INSERT OR IGNORE INTO assembly_lines (id, sap_work_center, name, status, efficiency_pct, utilization_pct, daily_output_value_lakhs) VALUES
  (1, 'WC-ASM-A', 'Assembly Line A (Powertrain)', 'On-Track', 92.0, 92.0, 220.0),
  (2, 'WC-ASM-B', 'Assembly Line B (Chassis & Suspension)', 'At-Risk', 78.0, 78.0, 500.0),
  (3, 'WC-PKG-1', 'Packaging & Dispatch Line', 'On-Track', 88.0, 88.0, 180.0);

INSERT OR IGNORE INTO components (
  id, sap_material_code, name, vendor_id, assembly_line_id,
  unit_cost_inr, stock_cover_days, lead_time_days, alt_suppliers_count, dependent_products_count,
  criticality_score, criticality_level
) VALUES
  (1, 'MAT-1042', 'M6 Flange Lock Bolt (₹5 Critical Part)', 1, 2, 5.0, 3, 14, 0, 12, 96.0, 'Critical'),
  (2, 'MAT-2088', 'Coil Suspension Spring S4', 2, 2, 420.0, 5, 18, 0, 8, 89.0, 'Critical'),
  (3, 'MAT-3015', 'Anti-Corrosion Primer Coat', 3, 3, 1850.0, 7, 12, 1, 9, 76.0, 'High'),
  (4, 'MAT-4009', 'CR4 Steel Sheet 2mm', 4, 1, 6400.0, 22, 10, 3, 6, 38.0, 'Medium'),
  (5, 'MAT-5021', 'Auxiliary Sensor Harness', 5, 1, 3200.0, 30, 7, 4, 3, 18.0, 'Low');

INSERT OR IGNORE INTO invoices (
  id, sap_doc_number, sap_po_number, vendor_id, component_id, amount_lakhs,
  invoice_date, due_date, days_overdue, msme_deadline_date, msme_days_remaining, three_way_match, status, paid_amount_lakhs
) VALUES
  (1, 'SAP-AP-90011', 'PO-450001821', 1, 1, 6.0, date('now', '-42 days'), date('now', '-12 days'), 12, date('now', '+3 days'), 3, '3-Match', 'Open', 0.0),
  (2, 'SAP-AP-90012', 'PO-450001835', 2, 2, 8.0, date('now', '-39 days'), date('now', '-9 days'), 9, date('now', '+6 days'), 6, '3-Match', 'Open', 0.0),
  (3, 'SAP-AP-90013', 'PO-450001849', 3, 3, 20.0, date('now', '-34 days'), date('now', '-4 days'), 4, date('now', '+11 days'), 11, '3-Match', 'Open', 0.0),
  (4, 'SAP-AP-90014', 'PO-450001862', 4, 4, 30.0, date('now', '-28 days'), date('now', '-2 days'), 2, NULL, NULL, '3-Match', 'Open', 0.0),
  (5, 'SAP-AP-90015', 'PO-450001877', 5, 5, 11.0, date('now', '-20 days'), date('now', '+10 days'), 0, NULL, NULL, '2-Match', 'Open', 0.0);

INSERT OR IGNORE INTO payment_plans (
  id, plan_name, available_cash_lakhs, strategy, predicted_stoppage_days,
  msme_interest_saved_lakhs, tax_deduction_protected_lakhs, status, created_by, notes, is_simulated
) VALUES
  (1, 'Oct-W4 AI Recommended Plan (₹41L)', 41.0, 'cash_lifeline', 0, 1.42, 10.20, 'Awaiting Approval', 2, 'Prioritises MSME critical suppliers (Shree Fasteners ₹6L, Precision Springs ₹8L, BrightCoat Paints ₹20L) + ₹7L partial to Metro Steel. Eliminates predicted 7-day Assembly Line B stoppage.', 1);

INSERT OR IGNORE INTO payment_plan_items (
  id, plan_id, invoice_id, vendor_id, recommended_amount_lakhs, priority_rank, action_type, reasoning, risk_level, decision_status
) VALUES
  (1, 1, 1, 1, 6.0, 1, 'Pay Full', 'Critical ₹5 fastener with 3 days stock cover & 0 alternatives. MSME deadline in 3 days (Sec 43B(h) & 3x RBI interest risk).', 'Critical', 'Pending'),
  (2, 1, 2, 2, 8.0, 2, 'Pay Full', 'Critical suspension spring (5 days stock, 0 alt suppliers). High fragility (0.84); MSME 45-day deadline in 6 days.', 'Critical', 'Pending'),
  (3, 1, 3, 3, 20.0, 3, 'Pay Full', 'High criticality coating feeding 9 products. MSME Small enterprise; paying in full protects Sec 43B(h) tax deduction.', 'High', 'Pending'),
  (4, 1, 4, 4, 7.0, 4, 'Pay Partial', 'Large Non-MSME supplier with 22 days steel stock and 3 alternatives. Allocate remaining ₹7L partial payment; defer ₹23L.', 'Medium', 'Pending'),
  (5, 1, 5, 5, 0.0, 5, 'Defer', 'Low criticality (30 days stock, 4 alternatives). Not yet due (+10 days); safe to defer without production impact.', 'Low', 'Pending');

INSERT OR IGNORE INTO supplier_checkins (
  id, vendor_id, requested_by, message_sent, supplier_response, supplier_notes, created_at, responded_at
) VALUES
  (1, 1, 2, 'Cash Lifeline Check-in: Can Shree Fasteners continue delivering MAT-1042 (M6 Flange Lock Bolt) this week if ₹6L invoice SAP-AP-90011 is cleared within 48 hours?', 'At Risk', 'Raw wire stock is low; need ₹6L clearance by Friday to dispatch next batch.', datetime('now', '-6 hours'), datetime('now', '-2 hours')),
  (2, 2, 2, 'Cash Lifeline Check-in: Confirming delivery readiness for Coil Suspension Spring S4 against PO-450001835.', 'Can Deliver', 'Production ready; dispatch scheduled once payment advice is received.', datetime('now', '-10 hours'), datetime('now', '-5 hours'));

INSERT OR IGNORE INTO sap_sync_logs (
  id, direction, sap_module, endpoint, mode, status, records_count, payload_summary
) VALUES
  (1, 'INBOUND', 'S4HANA_MM_PO', '/sap/opu/odata/sap/API_PURCHASEORDER_PROCESS_SRV/A_PurchaseOrder', 'simulated', 'SUCCESS', 5, 'Synced 5 open POs for Plant 1000 (Kaveri Auto Components)'),
  (2, 'INBOUND', 'S4HANA_AP', '/sap/opu/odata/sap/API_OPLACCTGDOCITEMCUBE_SRV/A_OperationalAcctgDocItemCube', 'simulated', 'SUCCESS', 5, 'Synced 5 open AP invoices totaling ₹75.0L'),
  (3, 'INBOUND', 'S4HANA_PP_BOM', '/sap/opu/odata/sap/API_BILL_OF_MATERIAL_SRV/MaterialBOM', 'simulated', 'SUCCESS', 5, 'Synced 5 BOM components across 3 assembly lines');

INSERT OR IGNORE INTO audit_logs (
  id, user_id, user_email, user_role, action, entity_type, entity_id, details
) VALUES
  (1, 2, 'procurement@kaveriauto.in', 'procurement_manager', 'GENERATE_PAYMENT_PLAN', 'payment_plan', '1', 'Generated Cash Lifeline AI payment plan for ₹41.0L available cash (0-day predicted stoppage vs 7-day baseline).');

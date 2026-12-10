import assert from 'node:assert/strict';
import {
  evaluatePartPulse,
  evaluateSupplierFragility,
  simulatePaymentStrategies,
} from '../src/agents/engine.js';
import { hashPassword, verifyPassword } from '../src/utils/crypto.js';

console.log('Running Cash Lifeline Automated Test Suite...\n');

// 1. PartPulse: ₹5 critical fastener must outscore expensive replaceable part
const cheapCritical = evaluatePartPulse({
  stock_cover_days: 3,
  lead_time_days: 14,
  alt_suppliers_count: 0,
  dependent_products_count: 12,
});
const expensiveReplaceable = evaluatePartPulse({
  stock_cover_days: 30,
  lead_time_days: 7,
  alt_suppliers_count: 4,
  dependent_products_count: 3,
});
assert.ok(cheapCritical.score > expensiveReplaceable.score, 'Cheap critical part must score higher');
assert.equal(cheapCritical.level, 'Critical');
console.log(`✓ PartPulse: ₹5 critical part (${cheapCritical.score}) > replaceable part (${expensiveReplaceable.score})`);

// 2. Fragility Agent: MSME overdue vendor > Non-MSME on-time vendor
const msmeVendor = evaluateSupplierFragility(
  { is_msme: 1, msme_type: 'Micro', historical_delay_days: 24, our_revenue_share_pct: 62 },
  12
);
const largeVendor = evaluateSupplierFragility(
  { is_msme: 0, msme_type: 'Non-MSME', historical_delay_days: 3, our_revenue_share_pct: 5 },
  0
);
assert.ok(msmeVendor.score > 0.75 && msmeVendor.level === 'High');
assert.ok(largeVendor.score < 0.3 && largeVendor.level === 'Low');
console.log(`✓ Fragility Agent: MSME (${msmeVendor.score}) vs Non-MSME (${largeVendor.score})`);

// 3. Payment Prioritiser: Kaveri Auto ₹41L scenario (7-day baseline -> 0-day Cash Lifeline)
const demoItems = [
  {
    invoice_id: 1, sap_doc_number: 'SAP-AP-90011', vendor_id: 1, vendor_name: 'Shree Fasteners',
    is_msme: 1, msme_days_remaining: 3, component_name: 'M6 Flange Lock Bolt',
    stock_cover_days: 3, alt_suppliers_count: 0, criticality_score: 96, fragility_score: 0.91,
    amount_lakhs: 6, status: 'Open',
  },
  {
    invoice_id: 2, sap_doc_number: 'SAP-AP-90012', vendor_id: 2, vendor_name: 'Precision Springs',
    is_msme: 1, msme_days_remaining: 6, component_name: 'Coil Suspension Spring S4',
    stock_cover_days: 5, alt_suppliers_count: 0, criticality_score: 89, fragility_score: 0.84,
    amount_lakhs: 8, status: 'Open',
  },
  {
    invoice_id: 3, sap_doc_number: 'SAP-AP-90013', vendor_id: 3, vendor_name: 'BrightCoat Paints',
    is_msme: 1, msme_days_remaining: 11, component_name: 'Anti-Corrosion Primer Coat',
    stock_cover_days: 7, alt_suppliers_count: 1, criticality_score: 76, fragility_score: 0.72,
    amount_lakhs: 20, status: 'Open',
  },
  {
    invoice_id: 4, sap_doc_number: 'SAP-AP-90014', vendor_id: 4, vendor_name: 'Metro Steel',
    is_msme: 0, msme_days_remaining: null, component_name: 'CR4 Steel Sheet 2mm',
    stock_cover_days: 22, alt_suppliers_count: 3, criticality_score: 38, fragility_score: 0.21,
    amount_lakhs: 30, status: 'Open',
  },
  {
    invoice_id: 5, sap_doc_number: 'SAP-AP-90015', vendor_id: 5, vendor_name: 'Global Electronics',
    is_msme: 0, msme_days_remaining: null, component_name: 'Auxiliary Sensor Harness',
    stock_cover_days: 30, alt_suppliers_count: 4, criticality_score: 18, fragility_score: 0.14,
    amount_lakhs: 11, status: 'Open',
  },
];

const sim = simulatePaymentStrategies(demoItems, 41, 6.5);
assert.equal(sim.baseline.predicted_stoppage_days, 7, 'Baseline should predict 7-day stoppage');
assert.equal(sim.cash_lifeline.predicted_stoppage_days, 0, 'Cash Lifeline should predict 0-day stoppage');
const totalAllocated = sim.cash_lifeline.allocations.reduce((s, a) => s + a.recommended_amount_lakhs, 0);
assert.equal(totalAllocated, 41, 'Total allocated must equal ₹41L budget');
console.log(`✓ Payment Prioritiser (₹41L): Baseline ${sim.baseline.predicted_stoppage_days}d -> Cash Lifeline ${sim.cash_lifeline.predicted_stoppage_days}d`);

// 4. PBKDF2 Password Hashing & Verification
const hash = await hashPassword('CashLifeline@2026', 'cl-demo-salt-2026');
assert.equal(
  hash,
  'pbkdf2$cl-demo-salt-2026$3c578a00236f2b578e3d9bf82e5c8cf735abbe7a08c8efd985deca778692bdc8'
);
assert.equal(await verifyPassword('CashLifeline@2026', hash), true);
assert.equal(await verifyPassword('WrongPassword', hash), false);
console.log('✓ PBKDF2-SHA256 password hashing & verification passed');

console.log('\nAll unit tests passed!');

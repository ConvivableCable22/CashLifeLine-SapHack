/**
 * Cash Lifeline Multi-Agent AI Engine
 * 1. PartPulse (Component Criticality Agent)
 * 2. Fragility Agent (Supplier Cash-Stress Estimator)
 * 3. Payment Prioritiser & Baseline Comparison Simulator
 */

/**
 * Agent 1: PartPulse — Evaluates component criticality (0-100).
 * A ₹5 part with 3 days stock and 0 alternatives scores higher than an expensive replaceable part.
 */
export function evaluatePartPulse(component) {
  const stockCover = Math.max(0, Number(component.stock_cover_days ?? 30));
  const leadTime = Math.max(1, Number(component.lead_time_days ?? 7));
  const altSuppliers = Math.max(0, Number(component.alt_suppliers_count ?? 0));
  const depProducts = Math.max(1, Number(component.dependent_products_count ?? 1));

  // Stock cover risk (max 40 pts): <= 5 days is near-maximal
  const stockRisk = Math.max(0, Math.min(40, ((30 - stockCover) / 28) * 40));
  // Single-source / no alternative risk (max 30 pts)
  const altRisk = altSuppliers === 0 ? 30 : Math.max(0, 20 - altSuppliers * 6);
  // Lead time vs stock cover gap (max 15 pts)
  const leadGapRisk = Math.min(15, Math.max(0, (leadTime - stockCover) * 1.1));
  // Blast radius across dependent products (max 15 pts)
  const blastRisk = Math.min(15, depProducts * 1.3);

  const score = Math.round(Math.min(100, stockRisk + altRisk + leadGapRisk + blastRisk));
  let level = 'Low';
  if (score >= 85) level = 'Critical';
  else if (score >= 65) level = 'High';
  else if (score >= 35) level = 'Medium';

  return {
    score,
    level,
    factors: {
      stockRisk: Math.round(stockRisk),
      altRisk: Math.round(altRisk),
      leadGapRisk: Math.round(leadGapRisk),
      blastRisk: Math.round(blastRisk),
    },
  };
}

/**
 * Agent 2: Fragility Agent — Estimates supplier cash-stress vulnerability (0.00-1.00)
 * using company-held SAP proxies (overdue days, historical delays, MSME status, revenue share).
 */
export function evaluateSupplierFragility(vendor, daysOverdue = 0) {
  const overdue = Math.max(0, Number(daysOverdue || 0));
  const histDelay = Math.max(0, Number(vendor.historical_delay_days || 0));
  const isMsme = Number(vendor.is_msme) === 1;
  const revShare = Math.max(0, Math.min(100, Number(vendor.our_revenue_share_pct || 10)));

  const overdueFactor = Math.min(0.30, (overdue / 15) * 0.30);
  const historyFactor = Math.min(0.25, (histDelay / 25) * 0.25);
  const msmeFactor = isMsme ? 0.25 : 0.05;
  const shareFactor = Math.min(0.20, (revShare / 60) * 0.20);

  const score = Number(Math.min(0.99, overdueFactor + historyFactor + msmeFactor + shareFactor).toFixed(2));
  let level = 'Low';
  if (score >= 0.75) level = 'High';
  else if (score >= 0.45) level = 'Medium';

  return {
    score,
    level,
    disclaimer: 'Estimated from internal SAP payment & dependency proxies; confirm via Supplier Check-in.',
    factors: [
      { label: 'Current Overdue Exposure', weight: Number(overdueFactor.toFixed(2)), detail: `${overdue} days overdue` },
      { label: 'Historical Payment Delay', weight: Number(historyFactor.toFixed(2)), detail: `${histDelay} days avg delay` },
      { label: 'MSME Working-Capital Buffer', weight: msmeFactor, detail: isMsme ? `${vendor.msme_type} MSME` : 'Non-MSME' },
      { label: 'Estimated Buyer Revenue Share', weight: Number(shareFactor.toFixed(2)), detail: `~${revShare}% of supplier business` },
    ],
  };
}

/**
 * Agent 3: Payment Prioritiser — Runs both Baseline (Largest-Invoice-First) and
 * Cash Lifeline AI Prioritisation on open invoices for a given available cash budget.
 */
export function simulatePaymentStrategies(items, availableCashLakhs, rbiBankRate = 5.75) {
  const budget = Math.max(0, Number(availableCashLakhs));
  const openItems = items.filter((i) => i.status !== 'Paid');

  // --- RUN 1: Baseline (Largest Invoice First) ---
  const baselineSorted = [...openItems].sort((a, b) => b.amount_lakhs - a.amount_lakhs);
  let rem1 = budget;
  const run1Allocations = baselineSorted.map((item) => {
    const paid = Number(Math.min(rem1, item.amount_lakhs).toFixed(2));
    rem1 = Number((rem1 - paid).toFixed(2));
    const unpaidCritical = paid < item.amount_lakhs && item.criticality_score >= 80 && item.stock_cover_days <= 7;
    return {
      invoice_id: item.invoice_id,
      vendor_id: item.vendor_id,
      vendor_name: item.vendor_name,
      is_msme: item.is_msme,
      amount_lakhs: item.amount_lakhs,
      allocated_lakhs: paid,
      shortfall_lakhs: Number((item.amount_lakhs - paid).toFixed(2)),
      causes_stoppage: unpaidCritical,
    };
  });

  const run1StoppageDays = run1Allocations.some((a) => a.causes_stoppage)
    ? Math.max(
        7,
        ...openItems
          .filter((i) => run1Allocations.find((a) => a.invoice_id === i.invoice_id)?.causes_stoppage)
          .map((i) => Math.max(3, 10 - i.stock_cover_days))
      )
    : 0;

  // --- RUN 2: Cash Lifeline AI Prioritiser ---
  const scored = openItems.map((item) => {
    const msmeUrgency =
      Number(item.is_msme) === 1
        ? item.msme_days_remaining !== null && item.msme_days_remaining <= 10
          ? 100
          : 75
        : 15;
    const compositeScore =
      item.criticality_score * 0.42 +
      item.fragility_score * 100 * 0.35 +
      msmeUrgency * 0.23;

    return { ...item, compositeScore: Number(compositeScore.toFixed(1)) };
  });

  const aiSorted = [...scored].sort((a, b) => b.compositeScore - a.compositeScore);
  let rem2 = budget;
  const run2Allocations = aiSorted.map((item, idx) => {
    let allocated = 0;
    let action_type = 'Defer';
    let reasoning = '';

    if (rem2 >= item.amount_lakhs) {
      allocated = Number(item.amount_lakhs.toFixed(2));
      rem2 = Number((rem2 - allocated).toFixed(2));
      action_type = 'Pay Full';
      reasoning =
        Number(item.is_msme) === 1
          ? `Critical ${item.component_name} (${item.stock_cover_days}d stock, ${item.alt_suppliers_count} alt). MSME Sec 15/43B(h) protection.`
          : `Sufficient budget after MSMEs; protects ${item.component_name} supply.`;
    } else if (rem2 > 0) {
      allocated = Number(rem2.toFixed(2));
      rem2 = 0;
      if (Number(item.is_msme) === 1 && item.criticality_score >= 70) {
        action_type = 'Early Payment / Financing';
        reasoning = `Cash limit reached; allocate ₹${allocated}L + recommend TReDS/invoice financing for remaining ₹${(item.amount_lakhs - allocated).toFixed(1)}L to prevent line stop.`;
      } else {
        action_type = 'Pay Partial';
        reasoning = `${item.stock_cover_days}d stock cover & ${item.alt_suppliers_count} alt suppliers. Allocate remaining ₹${allocated}L; defer ₹${(item.amount_lakhs - allocated).toFixed(1)}L.`;
      }
    } else {
      allocated = 0;
      if (Number(item.is_msme) === 1 && item.criticality_score >= 70) {
        action_type = 'Early Payment / Financing';
        reasoning = `Insufficient cash (₹0L left); trigger invoice financing / TReDS to avoid MSME stoppage & Sec 43B(h) penalty.`;
      } else {
        action_type = 'Defer';
        reasoning = `Low/medium production urgency (${item.stock_cover_days}d stock, ${item.alt_suppliers_count} alt). Safe to defer.`;
      }
    }

    const unpaidCritical =
      allocated < item.amount_lakhs * 0.5 &&
      item.criticality_score >= 80 &&
      item.stock_cover_days <= 7 &&
      action_type !== 'Early Payment / Financing';

    return {
      invoice_id: item.invoice_id,
      sap_doc_number: item.sap_doc_number,
      vendor_id: item.vendor_id,
      vendor_name: item.vendor_name,
      is_msme: item.is_msme,
      component_name: item.component_name,
      stock_cover_days: item.stock_cover_days,
      criticality_score: item.criticality_score,
      fragility_score: item.fragility_score,
      composite_score: item.compositeScore,
      amount_lakhs: item.amount_lakhs,
      recommended_amount_lakhs: allocated,
      priority_rank: idx + 1,
      action_type,
      reasoning,
      risk_level:
        item.criticality_score >= 85
          ? 'Critical'
          : item.criticality_score >= 65
          ? 'High'
          : item.criticality_score >= 35
          ? 'Medium'
          : 'Low',
      causes_stoppage: unpaidCritical,
    };
  });

  const run2StoppageDays = run2Allocations.some((a) => a.causes_stoppage) ? 3 : 0;

  // MSMED Act Sec 16 (3x RBI bank rate compound interest) & Sec 43B(h) tax deduction protection
  const msmePaidLakhs = run2Allocations
    .filter((a) => Number(a.is_msme) === 1)
    .reduce((sum, a) => sum + a.recommended_amount_lakhs, 0);
  const annualPenaltyRate = (3 * rbiBankRate) / 100; // e.g., 19.5% p.a.
  const msmeInterestSavedLakhs = Number((msmePaidLakhs * annualPenaltyRate * (80 / 365)).toFixed(2));
  const taxDeductionProtectedLakhs = Number((msmePaidLakhs * 0.30).toFixed(2)); // 30% corporate tax shield

  return {
    available_cash_lakhs: budget,
    baseline: {
      strategy: 'largest_first',
      label: 'Run 1 — Largest Invoice First (Baseline)',
      predicted_stoppage_days: run1StoppageDays,
      allocations: run1Allocations,
    },
    cash_lifeline: {
      strategy: 'cash_lifeline',
      label: 'Run 2 — Cash Lifeline AI Prioritiser',
      predicted_stoppage_days: run2StoppageDays,
      msme_interest_saved_lakhs: msmeInterestSavedLakhs,
      tax_deduction_protected_lakhs: taxDeductionProtectedLakhs,
      allocations: run2Allocations,
    },
    simulation_note:
      'Simulated rule-based outcome using Kaveri Auto Components SAP-structured data. Not a live SAP ERP execution.',
  };
}

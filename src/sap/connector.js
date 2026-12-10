/**
 * Modular SAP S/4HANA & SAP BTP Integration Layer
 *
 * Supports two explicit modes:
 * 1. "simulated" (default when SAP credentials are not configured) — uses realistic SAP OData
 *    structures for Kaveri Auto Components and clearly marks every response as simulated.
 * 2. "live" — authenticates via SAP BTP OAuth2 Client Credentials and communicates with
 *    SAP S/4HANA OData APIs (MM-PO, FI-AP, PP-BOM, F110 Payment Proposal).
 */

export function getSapConfig(env) {
  const hasLiveCreds = Boolean(
    env.SAP_BASE_URL && env.SAP_CLIENT_ID && env.SAP_CLIENT_SECRET && env.SAP_TOKEN_URL
  );
  const mode = env.SAP_MODE === 'live' && hasLiveCreds ? 'live' : 'simulated';

  return {
    mode,
    isSimulated: mode !== 'live',
    companyCode: env.SAP_COMPANY_CODE || 'KAV1',
    plant: env.SAP_PLANT || '1000',
    hasLiveCredentials: hasLiveCreds,
    modules: [
      {
        id: 'S4HANA_MM_PO',
        name: 'SAP S/4HANA Sourcing & Procurement (MM)',
        odataService: '/sap/opu/odata/sap/API_PURCHASEORDER_PROCESS_SRV/A_PurchaseOrder',
        purpose: 'Inbound Purchase Orders, lead times, and delivery schedules',
      },
      {
        id: 'S4HANA_AP',
        name: 'SAP S/4HANA Finance — Accounts Payable (FI-AP)',
        odataService: '/sap/opu/odata/sap/API_OPLACCTGDOCITEMCUBE_SRV/A_OperationalAcctgDocItemCube',
        purpose: 'Open vendor invoices, due dates, MSME tags, and 3-way match status',
      },
      {
        id: 'S4HANA_PP_BOM',
        name: 'SAP S/4HANA Manufacturing — Bill of Materials (PP-BOM)',
        odataService: '/sap/opu/odata/sap/API_BILL_OF_MATERIAL_SRV/MaterialBOM',
        purpose: 'Assembly line dependencies, stock cover days, and PartPulse criticality',
      },
      {
        id: 'S4HANA_F110',
        name: 'SAP S/4HANA Automatic Payment Proposal (F110)',
        odataService: '/sap/opu/odata/sap/API_PAYMENT_PROPOSAL_SRV/PaymentProposal',
        purpose: 'Outbound human-approved payment allocation proposals',
      },
    ],
  };
}

async function fetchSapOAuthToken(env) {
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: env.SAP_CLIENT_ID,
    client_secret: env.SAP_CLIENT_SECRET,
  });

  const res = await fetch(env.SAP_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`SAP BTP OAuth2 failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

export async function syncInboundFromSap(env, db) {
  const cfg = getSapConfig(env);

  if (cfg.mode === 'live') {
    const token = await fetchSapOAuthToken(env);
    const url = `${env.SAP_BASE_URL}/sap/opu/odata/sap/API_OPLACCTGDOCITEMCUBE_SRV/A_OperationalAcctgDocItemCube?$top=50&$format=json`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      await db
        .prepare(
          `INSERT INTO sap_sync_logs (direction, sap_module, endpoint, mode, status, records_count, payload_summary)
           VALUES ('INBOUND', 'S4HANA_AP', ?, 'live', 'ERROR', 0, ?)`
        )
        .bind(url, `HTTP ${res.status}`)
        .run();
      throw new Error(`SAP OData call failed with status ${res.status}`);
    }
    const odata = await res.json();
    const count = odata?.d?.results?.length ?? 0;
    await db
      .prepare(
        `INSERT INTO sap_sync_logs (direction, sap_module, endpoint, mode, status, records_count, payload_summary)
         VALUES ('INBOUND', 'S4HANA_AP', ?, 'live', 'SUCCESS', ?, ?)`
      )
      .bind(url, count, `Live OData sync returned ${count} AP items`)
      .run();

    return { mode: 'live', isSimulated: false, syncedRecords: count };
  }

  // Simulated SAP S/4HANA OData Inbound Refresh
  const { results: invoices } = await db.prepare('SELECT COUNT(*) as cnt FROM invoices').all();
  const count = invoices?.[0]?.cnt ?? 5;

  await db
    .prepare(
      `INSERT INTO sap_sync_logs (direction, sap_module, endpoint, mode, status, records_count, payload_summary)
       VALUES ('INBOUND', 'S4HANA_AP', '/sap/opu/odata/sap/API_OPLACCTGDOCITEMCUBE_SRV/A_OperationalAcctgDocItemCube', 'simulated', 'SUCCESS', ?, ?)`
    )
    .bind(count, `Simulated S/4HANA OData pull: refreshed ${count} open AP items for Company Code ${cfg.companyCode}`)
    .run();

  return {
    mode: 'simulated',
    isSimulated: true,
    syncedRecords: count,
    message: `Simulated SAP S/4HANA sync completed (${count} AP records verified for ${cfg.companyCode}).`,
  };
}

export async function pushPaymentProposalToSap(env, db, plan, items) {
  const cfg = getSapConfig(env);
  const endpoint = '/sap/opu/odata/sap/API_PAYMENT_PROPOSAL_SRV/PaymentProposal';

  const sapPayload = {
    CompanyCode: cfg.companyCode,
    PaymentRunID: `CL-${plan.id}-${Date.now()}`,
    PlanName: plan.plan_name,
    AvailableCashLakhs: plan.available_cash_lakhs,
    Items: items.map((it) => ({
      AccountingDocument: it.sap_doc_number,
      Supplier: it.sap_vendor_code,
      ProposedPaymentLakhs: it.recommended_amount_lakhs,
      Action: it.action_type,
    })),
  };

  if (cfg.mode === 'live') {
    const token = await fetchSapOAuthToken(env);
    const res = await fetch(`${env.SAP_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(sapPayload),
    });

    if (!res.ok) {
      await db
        .prepare(
          `INSERT INTO sap_sync_logs (direction, sap_module, endpoint, mode, status, records_count, payload_summary)
           VALUES ('OUTBOUND', 'S4HANA_F110', ?, 'live', 'ERROR', ?, ?)`
        )
        .bind(endpoint, items.length, `HTTP ${res.status}`)
        .run();
      throw new Error(`SAP F110 push failed (${res.status})`);
    }

    await db
      .prepare(
        `INSERT INTO sap_sync_logs (direction, sap_module, endpoint, mode, status, records_count, payload_summary)
         VALUES ('OUTBOUND', 'S4HANA_F110', ?, 'live', 'SUCCESS', ?, ?)`
      )
      .bind(endpoint, items.length, `Pushed approved F110 proposal ${sapPayload.PaymentRunID}`)
      .run();

    return { mode: 'live', isSimulated: false, sapPayload };
  }

  // Simulated SAP F110 Outbound Push
  await db
    .prepare(
      `INSERT INTO sap_sync_logs (direction, sap_module, endpoint, mode, status, records_count, payload_summary)
       VALUES ('OUTBOUND', 'S4HANA_F110', ?, 'simulated', 'SUCCESS', ?, ?)`
    )
    .bind(
      endpoint,
      items.length,
      `Simulated SAP F110 Proposal ${sapPayload.PaymentRunID} (${items.length} items, ₹${plan.available_cash_lakhs}L)`
    )
    .run();

  return {
    mode: 'simulated',
    isSimulated: true,
    sapPayload,
    message: `Simulated SAP S/4HANA F110 Payment Proposal (${sapPayload.PaymentRunID}) logged.`,
  };
}

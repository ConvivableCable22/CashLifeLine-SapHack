import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  parseCookies,
  checkRateLimit,
} from './utils/crypto.js';
import {
  evaluatePartPulse,
  evaluateSupplierFragility,
  simulatePaymentStrategies,
} from './agents/engine.js';
import {
  getSapConfig,
  syncInboundFromSap,
  pushPaymentProposalToSap,
} from './sap/connector.js';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:;",
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}

function errorResponse(message, status = 400) {
  return jsonResponse({ error: message }, status);
}

async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function logAudit(db, user, action, entityType, entityId, details) {
  await db
    .prepare(
      `INSERT INTO audit_logs (user_id, user_email, user_role, action, entity_type, entity_id, details)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(user?.id || null, user?.email || 'system', user?.role || 'system', action, entityType, String(entityId || ''), details)
    .run();
}

async function requireAuth(request, env, allowedRoles = null) {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies.cl_session;
  const user = await verifySessionToken(token, env);
  if (!user) {
    return { error: errorResponse('Authentication required', 401) };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return { error: errorResponse(`Access denied for role '${user.role}'`, 403) };
  }
  return { user };
}

async function getJoinedOpenItems(db) {
  const { results } = await db
    .prepare(
      `SELECT
        i.id AS invoice_id, i.sap_doc_number, i.sap_po_number, i.amount_lakhs,
        i.invoice_date, i.due_date, i.days_overdue, i.msme_deadline_date,
        i.msme_days_remaining, i.three_way_match, i.status, i.paid_amount_lakhs,
        v.id AS vendor_id, v.sap_vendor_code, v.name AS vendor_name, v.category,
        v.is_msme, v.msme_type, v.udyam_number, v.our_revenue_share_pct,
        v.historical_delay_days, v.fragility_score, v.fragility_level, v.last_checkin_status,
        c.id AS component_id, c.sap_material_code, c.name AS component_name,
        c.unit_cost_inr, c.stock_cover_days, c.lead_time_days, c.alt_suppliers_count,
        c.dependent_products_count, c.criticality_score, c.criticality_level,
        a.id AS assembly_line_id, a.name AS assembly_line_name, a.status AS assembly_line_status
       FROM invoices i
       JOIN vendors v ON i.vendor_id = v.id
       JOIN components c ON i.component_id = c.id
       JOIN assembly_lines a ON c.assembly_line_id = a.id
       ORDER BY i.id ASC`
    )
    .all();
  return results || [];
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    try {
      // --- PUBLIC HEALTH ---
      if (path === '/api/health' && method === 'GET') {
        const sap = getSapConfig(env);
        return jsonResponse({
          status: 'ok',
          app: 'Cash Lifeline',
          sapMode: sap.mode,
          isSimulated: sap.isSimulated,
          timestamp: new Date().toISOString(),
        });
      }

      // --- AUTHENTICATION ---
      if (path === '/api/auth/login' && method === 'POST') {
        const ip = request.headers.get('CF-Connecting-IP') || 'local';
        if (!checkRateLimit(`login:${ip}`, 20, 60_000)) {
          return errorResponse('Too many login attempts. Please wait a minute.', 429);
        }
        const body = await readJsonBody(request);
        if (!body?.email || !body?.password) {
          return errorResponse('Email and password are required', 400);
        }
        const email = String(body.email).trim().toLowerCase();
        const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
        if (!user) {
          return errorResponse('Invalid email or password', 401);
        }
        const valid = await verifyPassword(String(body.password), user.password_hash);
        if (!valid) {
          return errorResponse('Invalid email or password', 401);
        }

        const token = await createSessionToken(user, env);
        await logAudit(env.DB, user, 'USER_LOGIN', 'user', user.id, `Logged in as ${user.role}`);
        const secureFlag = url.protocol === 'https:' ? '; Secure' : '';
        return jsonResponse(
          {
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role,
              vendor_id: user.vendor_id,
              company: user.company,
            },
          },
          200,
          {
            'Set-Cookie': `cl_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400${secureFlag}`,
          }
        );
      }

      if (path === '/api/auth/register' && method === 'POST') {
        const ip = request.headers.get('CF-Connecting-IP') || 'local';
        if (!checkRateLimit(`reg:${ip}`, 10, 60_000)) {
          return errorResponse('Rate limit exceeded', 429);
        }
        const body = await readJsonBody(request);
        if (!body?.email || !body?.password || !body?.name || !body?.role) {
          return errorResponse('Name, email, password, and role are required', 400);
        }
        const allowedRoles = ['finance_head', 'procurement_manager', 'production_manager', 'supplier'];
        if (!allowedRoles.includes(body.role)) {
          return errorResponse('Invalid stakeholder role', 400);
        }
        if (String(body.password).length < 8) {
          return errorResponse('Password must be at least 8 characters', 400);
        }
        const email = String(body.email).trim().toLowerCase();
        const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
        if (existing) {
          return errorResponse('An account with this email already exists', 409);
        }
        const pwHash = await hashPassword(String(body.password));
        const vendorId = body.role === 'supplier' ? Number(body.vendor_id || 1) : null;
        const company = String(body.company || 'Kaveri Auto Components').trim();

        const res = await env.DB.prepare(
          `INSERT INTO users (email, name, password_hash, role, vendor_id, company) VALUES (?, ?, ?, ?, ?, ?)`
        )
          .bind(email, String(body.name).trim(), pwHash, body.role, vendorId, company)
          .run();

        const newUser = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(res.meta.last_row_id).first();
        const token = await createSessionToken(newUser, env);
        await logAudit(env.DB, newUser, 'USER_REGISTER', 'user', newUser.id, `Registered as ${newUser.role}`);
        const secureFlag = url.protocol === 'https:' ? '; Secure' : '';
        return jsonResponse(
          {
            user: {
              id: newUser.id,
              email: newUser.email,
              name: newUser.name,
              role: newUser.role,
              vendor_id: newUser.vendor_id,
              company: newUser.company,
            },
          },
          201,
          {
            'Set-Cookie': `cl_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400${secureFlag}`,
          }
        );
      }

      if (path === '/api/auth/logout' && method === 'POST') {
        return jsonResponse(
          { ok: true },
          200,
          { 'Set-Cookie': 'cl_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' }
        );
      }

      if (path === '/api/auth/me' && method === 'GET') {
        const auth = await requireAuth(request, env);
        if (auth.error) return auth.error;
        return jsonResponse({ user: auth.user });
      }

      // --- DASHBOARD SUMMARY ---
      if (path === '/api/dashboard/summary' && method === 'GET') {
        const auth = await requireAuth(request, env);
        if (auth.error) return auth.error;
        const { user } = auth;
        const sap = getSapConfig(env);
        const rbiRate = Number(env.RBI_BANK_RATE || 5.75);

        const allItems = await getJoinedOpenItems(env.DB);
        const scopedItems =
          user.role === 'supplier' ? allItems.filter((i) => i.vendor_id === user.vendor_id) : allItems;

        const { results: lines } = await env.DB.prepare('SELECT * FROM assembly_lines ORDER BY id ASC').all();
        const { results: plans } = await env.DB.prepare(
          `SELECT p.*, u.name AS created_by_name, a.name AS approved_by_name
           FROM payment_plans p
           LEFT JOIN users u ON p.created_by = u.id
           LEFT JOIN users a ON p.approved_by = a.id
           ORDER BY p.id DESC LIMIT 5`
        ).all();

        const openTotal = scopedItems
          .filter((i) => i.status !== 'Paid')
          .reduce((s, i) => s + i.amount_lakhs, 0);
        const msmeOpen = scopedItems
          .filter((i) => i.status !== 'Paid' && Number(i.is_msme) === 1)
          .reduce((s, i) => s + i.amount_lakhs, 0);
        const overdueCount = scopedItems.filter((i) => i.status !== 'Paid' && i.days_overdue > 0).length;

        const defaultSim = simulatePaymentStrategies(allItems, 41.0, rbiRate);

        return jsonResponse({
          user,
          sap,
          kpis: {
            openInvoicesLakhs: Number(openTotal.toFixed(2)),
            msmeAtRiskLakhs: Number(msmeOpen.toFixed(2)),
            overdueCount,
            threeWayMatchPct: Math.round(
              (scopedItems.filter((i) => i.three_way_match === '3-Match').length / Math.max(1, scopedItems.length)) * 100
            ),
            baselineStoppageDays: defaultSim.baseline.predicted_stoppage_days,
            aiStoppageDays: defaultSim.cash_lifeline.predicted_stoppage_days,
            msmeInterestSavedLakhs: defaultSim.cash_lifeline.msme_interest_saved_lakhs,
            taxDeductionProtectedLakhs: defaultSim.cash_lifeline.tax_deduction_protected_lakhs,
          },
          assemblyLines: lines || [],
          recentPlans: plans || [],
          simulationPreview: defaultSim,
        });
      }

      // --- VENDORS (FRAGILITY AGENT) ---
      if (path === '/api/vendors' && method === 'GET') {
        const auth = await requireAuth(request, env);
        if (auth.error) return auth.error;
        const { user } = auth;

        const query =
          user.role === 'supplier'
            ? env.DB.prepare('SELECT * FROM vendors WHERE id = ?').bind(user.vendor_id)
            : env.DB.prepare('SELECT * FROM vendors ORDER BY fragility_score DESC');
        const { results: vendors } = await query.all();
        const { results: invoices } = await env.DB.prepare('SELECT vendor_id, MAX(days_overdue) as max_overdue FROM invoices WHERE status != "Paid" GROUP BY vendor_id').all();
        const overdueMap = Object.fromEntries((invoices || []).map((r) => [r.vendor_id, r.max_overdue]));

        const enriched = (vendors || []).map((v) => ({
          ...v,
          fragility_analysis: evaluateSupplierFragility(v, overdueMap[v.id] || 0),
        }));
        return jsonResponse({ vendors: enriched });
      }

      // --- COMPONENTS (PARTPULSE AGENT & DEPENDENCY GRAPH) ---
      if (path === '/api/components' && method === 'GET') {
        const auth = await requireAuth(request, env, ['finance_head', 'procurement_manager', 'production_manager']);
        if (auth.error) return auth.error;

        const { results } = await env.DB.prepare(
          `SELECT c.*, v.name AS vendor_name, v.sap_vendor_code, v.is_msme, v.fragility_score, v.fragility_level,
                  a.name AS assembly_line_name, a.sap_work_center, a.status AS assembly_line_status
           FROM components c
           JOIN vendors v ON c.vendor_id = v.id
           JOIN assembly_lines a ON c.assembly_line_id = a.id
           ORDER BY c.criticality_score DESC`
        ).all();

        const enriched = (results || []).map((c) => ({
          ...c,
          partpulse: evaluatePartPulse(c),
        }));
        return jsonResponse({ components: enriched });
      }

      const compFlagMatch = path.match(/^\/api\/components\/(\d+)\/flag$/);
      if (compFlagMatch && method === 'POST') {
        const auth = await requireAuth(request, env, ['production_manager', 'procurement_manager']);
        if (auth.error) return auth.error;
        const compId = Number(compFlagMatch[1]);
        const body = await readJsonBody(request);
        const stockCover = Number(body?.stock_cover_days);
        if (Number.isNaN(stockCover) || stockCover < 0 || stockCover > 365) {
          return errorResponse('stock_cover_days must be between 0 and 365', 400);
        }
        const comp = await env.DB.prepare('SELECT * FROM components WHERE id = ?').bind(compId).first();
        if (!comp) return errorResponse('Component not found', 404);

        const updated = { ...comp, stock_cover_days: stockCover };
        const pp = evaluatePartPulse(updated);

        await env.DB.prepare(
          `UPDATE components SET stock_cover_days = ?, criticality_score = ?, criticality_level = ?, updated_at = datetime('now') WHERE id = ?`
        )
          .bind(stockCover, pp.score, pp.level, compId)
          .run();

        // Update assembly line status if critical stock is <= 5 days
        if (stockCover <= 5 && pp.score >= 80) {
          await env.DB.prepare(`UPDATE assembly_lines SET status = 'At-Risk', updated_at = datetime('now') WHERE id = ?`)
            .bind(comp.assembly_line_id)
            .run();
        }

        await logAudit(
          env.DB,
          auth.user,
          'UPDATE_STOCK_COVER',
          'component',
          compId,
          `Updated ${comp.name} stock cover to ${stockCover} days (PartPulse score: ${pp.score})`
        );

        return jsonResponse({ ok: true, component_id: compId, stock_cover_days: stockCover, partpulse: pp });
      }

      // --- INVOICES ---
      if (path === '/api/invoices' && method === 'GET') {
        const auth = await requireAuth(request, env);
        if (auth.error) return auth.error;
        const items = await getJoinedOpenItems(env.DB);
        const scoped = auth.user.role === 'supplier' ? items.filter((i) => i.vendor_id === auth.user.vendor_id) : items;
        return jsonResponse({ invoices: scoped });
      }

      if (path === '/api/invoices' && method === 'POST') {
        const auth = await requireAuth(request, env, ['procurement_manager', 'finance_head']);
        if (auth.error) return auth.error;
        const body = await readJsonBody(request);
        const vendorId = Number(body?.vendor_id);
        const componentId = Number(body?.component_id);
        const amountLakhs = Number(body?.amount_lakhs);
        const daysOverdue = Math.max(0, Number(body?.days_overdue || 0));

        if (!vendorId || !componentId || Number.isNaN(amountLakhs) || amountLakhs <= 0) {
          return errorResponse('Valid vendor_id, component_id, and positive amount_lakhs are required', 400);
        }
        const vendor = await env.DB.prepare('SELECT * FROM vendors WHERE id = ?').bind(vendorId).first();
        if (!vendor) return errorResponse('Vendor not found', 404);

        const docNum = `SAP-AP-${Math.floor(90100 + Math.random() * 8900)}`;
        const poNum = `PO-45000${Math.floor(1900 + Math.random() * 800)}`;
        const msmeDays = Number(vendor.is_msme) === 1 ? Math.max(1, 45 - (30 + daysOverdue)) : null;

        const res = await env.DB.prepare(
          `INSERT INTO invoices (
            sap_doc_number, sap_po_number, vendor_id, component_id, amount_lakhs,
            invoice_date, due_date, days_overdue, msme_deadline_date, msme_days_remaining, three_way_match, status
          ) VALUES (?, ?, ?, ?, ?, date('now', '-30 days'), date('now', ?), ?, ?, ?, '3-Match', 'Open')`
        )
          .bind(
            docNum,
            poNum,
            vendorId,
            componentId,
            amountLakhs,
            `-${daysOverdue} days`,
            daysOverdue,
            msmeDays !== null ? new Date(Date.now() + msmeDays * 86400000).toISOString().slice(0, 10) : null,
            msmeDays
          )
          .run();

        const frag = evaluateSupplierFragility(vendor, daysOverdue);
        await env.DB.prepare(`UPDATE vendors SET fragility_score = ?, fragility_level = ? WHERE id = ?`)
          .bind(frag.score, frag.level, vendorId)
          .run();

        await logAudit(
          env.DB,
          auth.user,
          'CREATE_INVOICE',
          'invoice',
          res.meta.last_row_id,
          `Created ${docNum} for ${vendor.name} (₹${amountLakhs}L)`
        );
        return jsonResponse({ ok: true, id: res.meta.last_row_id, sap_doc_number: docNum }, 201);
      }

      // --- PAYMENT PRIORITISER ("WHAT-IF" SLIDER SIMULATION) ---
      if (path === '/api/prioritise/simulate' && method === 'POST') {
        const auth = await requireAuth(request, env, ['finance_head', 'procurement_manager', 'production_manager']);
        if (auth.error) return auth.error;
        const body = await readJsonBody(request);
        const cash = Number(body?.available_cash_lakhs);
        if (Number.isNaN(cash) || cash < 0 || cash > 500) {
          return errorResponse('available_cash_lakhs must be between 0 and 500', 400);
        }
        const items = await getJoinedOpenItems(env.DB);
        const rbiRate = Number(env.RBI_BANK_RATE || 5.75);
        const simulation = simulatePaymentStrategies(items, cash, rbiRate);
        return jsonResponse(simulation);
      }

      // --- PAYMENT PLANS & HUMAN-IN-THE-LOOP APPROVAL ---
      if (path === '/api/plans' && method === 'GET') {
        const auth = await requireAuth(request, env, ['finance_head', 'procurement_manager', 'production_manager']);
        if (auth.error) return auth.error;

        const { results: plans } = await env.DB.prepare(
          `SELECT p.*, u.name AS created_by_name, a.name AS approved_by_name
           FROM payment_plans p
           LEFT JOIN users u ON p.created_by = u.id
           LEFT JOIN users a ON p.approved_by = a.id
           ORDER BY p.id DESC`
        ).all();

        const { results: items } = await env.DB.prepare(
          `SELECT pi.*, v.name AS vendor_name, v.sap_vendor_code, v.is_msme, i.sap_doc_number, i.amount_lakhs
           FROM payment_plan_items pi
           JOIN vendors v ON pi.vendor_id = v.id
           JOIN invoices i ON pi.invoice_id = i.id
           ORDER BY pi.priority_rank ASC`
        ).all();

        const grouped = (plans || []).map((p) => ({
          ...p,
          items: (items || []).filter((it) => it.plan_id === p.id),
        }));
        return jsonResponse({ plans: grouped });
      }

      if (path === '/api/plans' && method === 'POST') {
        const auth = await requireAuth(request, env, ['procurement_manager', 'finance_head']);
        if (auth.error) return auth.error;
        const body = await readJsonBody(request);
        const cash = Number(body?.available_cash_lakhs);
        if (Number.isNaN(cash) || cash <= 0) {
          return errorResponse('Valid available_cash_lakhs is required', 400);
        }

        const openItems = await getJoinedOpenItems(env.DB);
        const rbiRate = Number(env.RBI_BANK_RATE || 5.75);
        const sim = simulatePaymentStrategies(openItems, cash, rbiRate);
        const cl = sim.cash_lifeline;

        const planName = String(body?.plan_name || `AI Payment Plan (₹${cash}L)`).trim();
        const planRes = await env.DB.prepare(
          `INSERT INTO payment_plans (
            plan_name, available_cash_lakhs, strategy, predicted_stoppage_days,
            msme_interest_saved_lakhs, tax_deduction_protected_lakhs, status, created_by, notes, is_simulated
          ) VALUES (?, ?, 'cash_lifeline', ?, ?, ?, 'Awaiting Approval', ?, ?, 1)`
        )
          .bind(
            planName,
            cash,
            cl.predicted_stoppage_days,
            cl.msme_interest_saved_lakhs,
            cl.tax_deduction_protected_lakhs,
            auth.user.id,
            `Generated for ₹${cash}L budget. Baseline stoppage: ${sim.baseline.predicted_stoppage_days}d -> Cash Lifeline: ${cl.predicted_stoppage_days}d.`
          )
          .run();

        const planId = planRes.meta.last_row_id;
        for (const alloc of cl.allocations) {
          await env.DB.prepare(
            `INSERT INTO payment_plan_items (
              plan_id, invoice_id, vendor_id, recommended_amount_lakhs, priority_rank, action_type, reasoning, risk_level, decision_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`
          )
            .bind(
              planId,
              alloc.invoice_id,
              alloc.vendor_id,
              alloc.recommended_amount_lakhs,
              alloc.priority_rank,
              alloc.action_type,
              alloc.reasoning,
              alloc.risk_level
            )
            .run();
        }

        await logAudit(
          env.DB,
          auth.user,
          'SUBMIT_PAYMENT_PLAN',
          'payment_plan',
          planId,
          `Submitted '${planName}' for Finance Head approval`
        );
        return jsonResponse({ ok: true, plan_id: planId }, 201);
      }

      const planDecideMatch = path.match(/^\/api\/plans\/(\d+)\/decide$/);
      if (planDecideMatch && method === 'POST') {
        // STRICT RBAC: Only Finance Head can approve or reject payment plans
        const auth = await requireAuth(request, env, ['finance_head']);
        if (auth.error) return auth.error;
        const planId = Number(planDecideMatch[1]);
        const body = await readJsonBody(request);
        const decision = body?.decision;
        if (!['Approved', 'Rejected'].includes(decision)) {
          return errorResponse("decision must be 'Approved' or 'Rejected'", 400);
        }

        const plan = await env.DB.prepare('SELECT * FROM payment_plans WHERE id = ?').bind(planId).first();
        if (!plan) return errorResponse('Payment plan not found', 404);

        const { results: planItems } = await env.DB.prepare(
          `SELECT pi.*, v.sap_vendor_code, i.sap_doc_number, i.amount_lakhs
           FROM payment_plan_items pi
           JOIN vendors v ON pi.vendor_id = v.id
           JOIN invoices i ON pi.invoice_id = i.id
           WHERE pi.plan_id = ?`
        )
          .bind(planId)
          .all();

        let sapResult = null;
        if (decision === 'Approved') {
          for (const item of planItems || []) {
            const newStatus =
              item.recommended_amount_lakhs >= item.amount_lakhs
                ? 'Paid'
                : item.recommended_amount_lakhs > 0
                ? 'Partial'
                : 'Deferred';
            await env.DB.prepare(`UPDATE invoices SET status = ?, paid_amount_lakhs = ? WHERE id = ?`)
              .bind(newStatus, item.recommended_amount_lakhs, item.invoice_id)
              .run();
          }
          await env.DB.prepare(`UPDATE payment_plan_items SET decision_status = 'Approved' WHERE plan_id = ?`).bind(planId).run();
          sapResult = await pushPaymentProposalToSap(env, env.DB, plan, planItems || []);
          await env.DB.prepare(
            `UPDATE payment_plans SET status = 'Synced to SAP', approved_by = ?, approved_at = datetime('now') WHERE id = ?`
          )
            .bind(auth.user.id, planId)
            .run();
        } else {
          await env.DB.prepare(`UPDATE payment_plan_items SET decision_status = 'Rejected' WHERE plan_id = ?`).bind(planId).run();
          await env.DB.prepare(
            `UPDATE payment_plans SET status = 'Rejected', approved_by = ?, approved_at = datetime('now') WHERE id = ?`
          )
            .bind(auth.user.id, planId)
            .run();
        }

        await logAudit(
          env.DB,
          auth.user,
          `PLAN_${decision.toUpperCase()}`,
          'payment_plan',
          planId,
          `${decision} payment plan '${plan.plan_name}'${sapResult ? ' & synced F110 proposal to SAP' : ''}`
        );

        return jsonResponse({ ok: true, plan_id: planId, decision, sapResult });
      }

      // --- SUPPLIER CHECK-IN AGENT ---
      if (path === '/api/checkins' && method === 'GET') {
        const auth = await requireAuth(request, env);
        if (auth.error) return auth.error;
        const sql =
          auth.user.role === 'supplier'
            ? `SELECT sc.*, v.name AS vendor_name, v.sap_vendor_code FROM supplier_checkins sc JOIN vendors v ON sc.vendor_id = v.id WHERE sc.vendor_id = ? ORDER BY sc.id DESC`
            : `SELECT sc.*, v.name AS vendor_name, v.sap_vendor_code FROM supplier_checkins sc JOIN vendors v ON sc.vendor_id = v.id ORDER BY sc.id DESC`;
        const stmt = auth.user.role === 'supplier' ? env.DB.prepare(sql).bind(auth.user.vendor_id) : env.DB.prepare(sql);
        const { results } = await stmt.all();
        return jsonResponse({ checkins: results || [] });
      }

      if (path === '/api/checkins' && method === 'POST') {
        const auth = await requireAuth(request, env, ['procurement_manager', 'finance_head']);
        if (auth.error) return auth.error;
        const body = await readJsonBody(request);
        const vendorId = Number(body?.vendor_id);
        const message = String(body?.message_sent || '').trim();
        if (!vendorId || !message) {
          return errorResponse('vendor_id and message_sent are required', 400);
        }
        const vendor = await env.DB.prepare('SELECT * FROM vendors WHERE id = ?').bind(vendorId).first();
        if (!vendor) return errorResponse('Vendor not found', 404);

        const res = await env.DB.prepare(
          `INSERT INTO supplier_checkins (vendor_id, requested_by, message_sent, supplier_response) VALUES (?, ?, ?, 'Pending')`
        )
          .bind(vendorId, auth.user.id, message)
          .run();

        await env.DB.prepare(`UPDATE vendors SET last_checkin_status = 'Pending', last_checkin_at = datetime('now') WHERE id = ?`)
          .bind(vendorId)
          .run();

        await logAudit(env.DB, auth.user, 'SEND_SUPPLIER_CHECKIN', 'vendor', vendorId, `Sent check-in to ${vendor.name}`);
        return jsonResponse({ ok: true, id: res.meta.last_row_id }, 201);
      }

      const checkinRespondMatch = path.match(/^\/api\/checkins\/(\d+)\/respond$/);
      if (checkinRespondMatch && method === 'POST') {
        const auth = await requireAuth(request, env, ['supplier', 'procurement_manager']);
        if (auth.error) return auth.error;
        const checkinId = Number(checkinRespondMatch[1]);
        const body = await readJsonBody(request);
        const responseVal = body?.supplier_response;
        if (!['Can Deliver', 'At Risk', 'Cannot Deliver'].includes(responseVal)) {
          return errorResponse('Invalid supplier_response', 400);
        }
        const checkin = await env.DB.prepare('SELECT * FROM supplier_checkins WHERE id = ?').bind(checkinId).first();
        if (!checkin) return errorResponse('Check-in not found', 404);
        if (auth.user.role === 'supplier' && checkin.vendor_id !== auth.user.vendor_id) {
          return errorResponse('Forbidden: cannot respond for another vendor', 403);
        }

        await env.DB.prepare(
          `UPDATE supplier_checkins SET supplier_response = ?, supplier_notes = ?, responded_at = datetime('now') WHERE id = ?`
        )
          .bind(responseVal, String(body?.supplier_notes || '').trim(), checkinId)
          .run();

        await env.DB.prepare(
          `UPDATE vendors SET last_checkin_status = ?, last_checkin_at = datetime('now') WHERE id = ?`
        )
          .bind(responseVal, checkin.vendor_id)
          .run();

        await logAudit(
          env.DB,
          auth.user,
          'SUPPLIER_CHECKIN_RESPONSE',
          'supplier_checkin',
          checkinId,
          `Responded '${responseVal}'`
        );
        return jsonResponse({ ok: true });
      }

      // --- SAP INTEGRATION & SYNC ---
      if (path === '/api/sap/status' && method === 'GET') {
        const auth = await requireAuth(request, env);
        if (auth.error) return auth.error;
        const sap = getSapConfig(env);
        const { results: logs } = await env.DB.prepare('SELECT * FROM sap_sync_logs ORDER BY id DESC LIMIT 20').all();
        return jsonResponse({ sap, logs: logs || [] });
      }

      if (path === '/api/sap/sync' && method === 'POST') {
        const auth = await requireAuth(request, env, ['finance_head', 'procurement_manager']);
        if (auth.error) return auth.error;
        const result = await syncInboundFromSap(env, env.DB);
        await logAudit(env.DB, auth.user, 'SAP_INBOUND_SYNC', 'sap_sync', 'S4HANA_AP', result.message || 'SAP sync triggered');
        return jsonResponse(result);
      }

      // --- AUDIT LOGS ---
      if (path === '/api/audit-logs' && method === 'GET') {
        const auth = await requireAuth(request, env, ['finance_head', 'procurement_manager', 'production_manager']);
        if (auth.error) return auth.error;
        const { results } = await env.DB.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 40').all();
        return jsonResponse({ logs: results || [] });
      }

      // Unknown API routes return JSON 404
      if (path.startsWith('/api/')) {
        return errorResponse('API endpoint not found', 404);
      }

      // Serve static frontend assets
      return env.ASSETS.fetch(request);
    } catch (err) {
      return errorResponse(err.message || 'Internal server error', 500);
    }
  },
};

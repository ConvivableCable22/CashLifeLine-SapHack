/**
 * Cash Lifeline — Enterprise Frontend (Vanilla ES Modules, zero frameworks)
 */

const state = {
  user: null,
  tab: 'overview',
  summary: null,
  vendors: [],
  components: [],
  invoices: [],
  plans: [],
  checkins: [],
  sapInfo: null,
  auditLogs: [],
  simCash: 41,
  simResult: null,
  authMode: 'login',
  mobileMenuOpen: false,
  selectedGraphNode: null,
  invoiceSearch: '',
  msmeFilter: 'all',
};

const ROLE_LABELS = {
  finance_head: 'Finance Head (CFO)',
  procurement_manager: 'AP & Procurement Manager',
  production_manager: 'Plant / Production Manager',
  supplier: 'MSME Supplier Portal',
};

const NAV_ICONS = {
  overview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  prioritiser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
  approvals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>',
  compliance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  graph: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8.5 6h7M7.2 8.2l3.6 7.6M16.8 8.2l-3.6 7.6"/></svg>',
  checkins: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>',
  invoices: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/></svg>',
  sap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>',
  audit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="9"/></svg>',
  architecture: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>',
};

const ROLE_NAV = {
  finance_head: [
    { id: 'overview', label: 'Executive Overview', icon: NAV_ICONS.overview },
    { id: 'prioritiser', label: 'Payment Prioritiser', icon: NAV_ICONS.prioritiser },
    { id: 'approvals', label: 'Approval Queue', icon: NAV_ICONS.approvals },
    { id: 'compliance', label: 'Compliance & Fragility', icon: NAV_ICONS.compliance },
    { id: 'graph', label: 'Supply Chain Graph', icon: NAV_ICONS.graph },
    { id: 'sap', label: 'SAP S/4HANA Sync', icon: NAV_ICONS.sap },
    { id: 'audit', label: 'Audit Trail', icon: NAV_ICONS.audit },
    { id: 'architecture', label: 'Solution Overview', icon: NAV_ICONS.architecture },
  ],
  procurement_manager: [
    { id: 'overview', label: 'Procurement Overview', icon: NAV_ICONS.overview },
    { id: 'prioritiser', label: 'Payment Prioritiser', icon: NAV_ICONS.prioritiser },
    { id: 'compliance', label: 'Vendor Fragility', icon: NAV_ICONS.compliance },
    { id: 'graph', label: 'Supply Chain Graph', icon: NAV_ICONS.graph },
    { id: 'checkins', label: 'Supplier Check-ins', icon: NAV_ICONS.checkins },
    { id: 'invoices', label: 'Invoices & SAP POs', icon: NAV_ICONS.invoices },
    { id: 'sap', label: 'SAP S/4HANA Sync', icon: NAV_ICONS.sap },
    { id: 'architecture', label: 'Solution Overview', icon: NAV_ICONS.architecture },
  ],
  production_manager: [
    { id: 'overview', label: 'Plant Line Health', icon: NAV_ICONS.overview },
    { id: 'graph', label: 'Supply Chain Graph', icon: NAV_ICONS.graph },
    { id: 'prioritiser', label: 'Stoppage Simulator', icon: NAV_ICONS.prioritiser },
    { id: 'architecture', label: 'Solution Overview', icon: NAV_ICONS.architecture },
  ],
  supplier: [
    { id: 'overview', label: 'Supplier Portal', icon: NAV_ICONS.overview },
    { id: 'checkins', label: 'Delivery Check-ins', icon: NAV_ICONS.checkins },
    { id: 'invoices', label: 'My Invoices & MSMED', icon: NAV_ICONS.invoices },
  ],
};

// --- Utilities ---
function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function riskBadge(level) {
  const l = String(level || 'Low').toLowerCase();
  const cls =
    l === 'critical' || l === 'high' || l === 'at-risk' || l === 'at risk' || l === 'stopped'
      ? l === 'high'
        ? 'badge-high'
        : 'badge-critical'
      : l === 'medium' || l === 'pending'
      ? 'badge-medium'
      : 'badge-low';
  return `<span class="badge ${cls}">${esc(level)}</span>`;
}

// --- Data Loading ---
async function bootstrap() {
  try {
    const me = await api('/api/auth/me');
    state.user = me.user;
    await loadAllDashboardData();
  } catch {
    state.user = null;
  }
  render();
}

async function loadAllDashboardData() {
  if (!state.user) return;
  const role = state.user.role;
  const tasks = [api('/api/dashboard/summary').then((d) => (state.summary = d))];

  tasks.push(api('/api/vendors').then((d) => (state.vendors = d.vendors || [])));
  tasks.push(api('/api/invoices').then((d) => (state.invoices = d.invoices || [])));
  tasks.push(api('/api/sap/status').then((d) => (state.sapInfo = d)));

  if (role !== 'supplier') {
    tasks.push(api('/api/components').then((d) => (state.components = d.components || [])));
    tasks.push(api('/api/plans').then((d) => (state.plans = d.plans || [])));
    tasks.push(api('/api/audit-logs').then((d) => (state.auditLogs = d.logs || [])));
    tasks.push(
      api('/api/prioritise/simulate', {
        method: 'POST',
        body: JSON.stringify({ available_cash_lakhs: state.simCash }),
      }).then((d) => (state.simResult = d))
    );
  }
  if (role !== 'production_manager') {
    tasks.push(api('/api/checkins').then((d) => (state.checkins = d.checkins || [])));
  }
  await Promise.allSettled(tasks);
}

// --- Auth Actions ---
async function handleLogin(email, password) {
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    state.user = data.user;
    state.tab = 'overview';
    await loadAllDashboardData();
    toast(`Welcome, ${data.user.name}`, 'success');
    render();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: fd.get('name'),
        email: fd.get('email'),
        password: fd.get('password'),
        role: fd.get('role'),
        company: fd.get('company'),
      }),
    });
    state.user = data.user;
    state.tab = 'overview';
    await loadAllDashboardData();
    toast('Account created successfully', 'success');
    render();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function handleLogout() {
  await api('/api/auth/logout', { method: 'POST' });
  state.user = null;
  state.summary = null;
  render();
}

// --- Renderers ---
function renderLanding() {
  return `
    <header class="landing-nav">
      <div class="brand-mark">
        <div class="brand-icon">CL</div>
        <div>
          <div>CASH LIFELINE</div>
          <div style="font-size:0.7rem;color:#94a3b8;font-weight:500;">Team ChainPulse • Ramaiah University of Applied Sciences</div>
        </div>
      </div>
      <div style="display:flex;gap:10px;align-items:center;">
        <span class="badge badge-sim">Prototype • Simulated SAP Data</span>
      </div>
    </header>

    <section class="landing-hero">
      <div class="landing-container hero-grid">
        <div>
          <div class="live-pill">
            <span class="live-pill-dot"></span>
            <span>SAP Hackathon · Team ChainPulse · Prototype</span>
          </div>
          <h1 class="hero-title">Pay the right supplier first <span class="hero-highlight">so production keeps moving.</span></h1>
          <p class="hero-sub">
            Most supply chain tools look outside for storms or port strikes. Cash Lifeline prevents the
            disruption companies create themselves by paying critical micro &amp; small suppliers late.
          </p>
          <div class="hero-quote">
            <strong>"A ₹5 part can stop a ₹5 crore line."</strong><br/>
            Current AP runs sort by due date and invoice size—never asking: <em>"If this supplier stops, does our factory stop?"</em>
          </div>
          <div class="pipeline-strip" aria-label="4-Agent Pipeline">
            <span class="pipeline-chip">01 SAP Data</span>
            <span class="pipeline-arrow">→</span>
            <span class="pipeline-chip">02 PartPulse</span>
            <span class="pipeline-arrow">→</span>
            <span class="pipeline-chip">03 Fragility</span>
            <span class="pipeline-arrow">→</span>
            <span class="pipeline-chip">04 Prioritiser</span>
            <span class="pipeline-arrow">→</span>
            <span class="pipeline-chip">05 CFO Approval</span>
          </div>
        </div>

        <div class="auth-card">
          <div class="auth-tabs">
            <button class="auth-tab ${state.authMode === 'login' ? 'active' : ''}" data-auth-mode="login">Sign In</button>
            <button class="auth-tab ${state.authMode === 'register' ? 'active' : ''}" data-auth-mode="register">Create Account</button>
          </div>

          ${
            state.authMode === 'login'
              ? `
            <form id="login-form">
              <div class="form-group">
                <label>Work Email</label>
                <input class="form-control" name="email" type="email" required placeholder="finance@kaveriauto.in" />
              </div>
              <div class="form-group">
                <label>Password</label>
                <input class="form-control" name="password" type="password" required placeholder="••••••••" />
              </div>
              <button class="btn btn-primary" style="width:100%;" type="submit">Sign In to Workspace</button>
            </form>
            <div class="demo-accounts">
              <div class="demo-accounts-title">One-Click Stakeholder Demo Login (Kaveri Auto)</div>
              <div class="demo-grid">
                <button class="demo-btn" data-demo-email="finance@kaveriauto.in">
                  <strong>Finance Head (CFO)</strong>
                  <span>Approve plans &amp; SAP F110</span>
                </button>
                <button class="demo-btn" data-demo-email="procurement@kaveriauto.in">
                  <strong>AP &amp; Procurement</strong>
                  <span>Prioritiser &amp; Check-ins</span>
                </button>
                <button class="demo-btn" data-demo-email="plant@kaveriauto.in">
                  <strong>Plant / Production</strong>
                  <span>Line health &amp; PartPulse</span>
                </button>
                <button class="demo-btn" data-demo-email="accounts@shreefasteners.in">
                  <strong>MSME Supplier</strong>
                  <span>Shree Fasteners Portal</span>
                </button>
              </div>
            </div>
          `
              : `
            <form id="register-form">
              <div class="form-group">
                <label>Full Name</label>
                <input class="form-control" name="name" required placeholder="Priya Sharma" />
              </div>
              <div class="form-group">
                <label>Email</label>
                <input class="form-control" name="email" type="email" required placeholder="priya@company.in" />
              </div>
              <div class="form-group">
                <label>Stakeholder Role</label>
                <select class="form-control" name="role">
                  <option value="procurement_manager">AP &amp; Procurement Manager</option>
                  <option value="finance_head">Finance Head (CFO)</option>
                  <option value="production_manager">Plant / Production Manager</option>
                  <option value="supplier">MSME Supplier</option>
                </select>
              </div>
              <div class="form-group">
                <label>Company</label>
                <input class="form-control" name="company" value="Kaveri Auto Components" required />
              </div>
              <div class="form-group">
                <label>Password (min 8 chars)</label>
                <input class="form-control" name="password" type="password" minlength="8" required />
              </div>
              <button class="btn btn-primary" style="width:100%;" type="submit">Create Stakeholder Account</button>
            </form>
          `
          }
        </div>
        <div class="card" style="margin-top:24px;">
          <div class="card-header">
            <div>
              <h3 class="card-title">Team ChainPulse — Ramaiah University of Applied Sciences</h3>
              <p class="card-sub">SAP Hackathon Prototype • All figures labelled simulated unless validated.</p>
            </div>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:0.84rem;">
            <span class="badge badge-neutral">Arnav Jhawar (25ETAI410018)</span>
            <span class="badge badge-neutral">V P Ghanika (25ETCS002335)</span>
            <span class="badge badge-neutral">Vaishnavi Thakur (25ETCS002337)</span>
            <span class="badge badge-neutral">Neelam Geethika Reddy (25ETCS002197)</span>
            <span class="badge badge-neutral">M Bhavishia (25ETCS002169)</span>
          </div>
        </div>
      </div>
    </section>

    <section class="landing-section">
      <div class="landing-container">
        <h2 class="section-title">Delayed Payments Are a Real MSME Issue</h2>
        <p class="section-sub">MSME Samadhaan Portal (Ministry of MSME reply in Rajya Sabha, March 2026, through Dec 2025) &amp; India Statutory Framework.</p>
        <div class="grid-3" style="margin-bottom:20px;">
          <div class="kpi-card">
            <div class="kpi-label">MSME Samadhaan Cases Filed</div>
            <div class="kpi-value">2,56,892</div>
            <div class="kpi-meta">Reported delayed-payment disputes by micro &amp; small enterprises</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Total Amount Involved</div>
            <div class="kpi-value">₹55,244.26 Cr</div>
            <div class="kpi-meta">Through December 2025 (reported disputes)</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Remains Outstanding (~40%)</div>
            <div class="kpi-value" style="color:var(--critical);">₹22,096.62 Cr</div>
            <div class="kpi-meta">Within reported MSME Samadhaan disputes</div>
          </div>
        </div>
        <div class="grid-3" style="margin-bottom:28px;">
          <div class="card">
            <div class="badge badge-medium" style="margin-bottom:8px;">MSMED Act Section 15</div>
            <h3 class="card-title">45-Day Payment Deadline</h3>
            <p class="card-sub" style="margin-top:6px;">For eligible suppliers, agreed written payment terms cannot exceed 45 days (15 days with no written agreement).</p>
          </div>
          <div class="card">
            <div class="badge badge-high" style="margin-bottom:8px;">MSMED Act Section 16</div>
            <h3 class="card-title">5.75% RBI Rate × 3 = 17.25%</h3>
            <p class="card-sub" style="margin-top:6px;">Compound interest with monthly rests at 3× the RBI-notified bank rate (5.75% as of 21 Oct 2026; illustrative rate).</p>
          </div>
          <div class="card">
            <div class="badge badge-critical" style="margin-bottom:8px;">Income Tax Act Sec 43B(h)</div>
            <h3 class="card-title">Deduction on Actual Payment</h3>
            <p class="card-sub" style="margin-top:6px;">For qualifying sums paid beyond the Section 15 limit, the buyer's tax deduction is deferred until actual payment.</p>
          </div>
        </div>

        <div class="comparison-banner">
          <div class="compare-box compare-baseline">
            <div class="badge badge-critical">Run 1 — Largest Invoice First (Baseline)</div>
            <div style="font-size:1.75rem;font-weight:700;color:#991b1b;margin:8px 0 4px;">7-Day Line Stoppage</div>
            <p style="margin:0;font-size:0.85rem;color:#7f1d1d;">
              With ₹41L available cash, paying Metro Steel (₹30L) &amp; Global Electronics (₹11L) leaves both MSME suppliers unpaid.
              <em>(Simulated SAP-style result)</em>
            </p>
          </div>
          <div class="compare-box compare-ai">
            <div class="badge badge-low">Run 2 — Cash Lifeline AI Prioritiser</div>
            <div style="font-size:1.75rem;font-weight:700;color:#065f46;margin:8px 0 4px;">0-Day Line Stoppage</div>
            <p style="margin:0;font-size:0.85rem;color:#064e3b;">
              Same ₹41L pays Shree Fasteners (₹6L), Precision Springs (₹8L), BrightCoat Paints (₹20L) + Metro Steel partial (₹7L).
              <em>(Simulated SAP-style result)</em>
            </p>
          </div>
        </div>
        <div class="card" style="margin-top:24px;">
          <div class="card-header">
            <div>
              <h3 class="card-title">Team ChainPulse — Ramaiah University of Applied Sciences</h3>
              <p class="card-sub">SAP Hackathon Prototype • All figures labelled simulated unless validated.</p>
            </div>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:0.84rem;">
            <span class="badge badge-neutral">Arnav Jhawar (25ETAI410018)</span>
            <span class="badge badge-neutral">V P Ghanika (25ETCS002335)</span>
            <span class="badge badge-neutral">Vaishnavi Thakur (25ETCS002337)</span>
            <span class="badge badge-neutral">Neelam Geethika Reddy (25ETCS002197)</span>
            <span class="badge badge-neutral">M Bhavishia (25ETCS002169)</span>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderAppShell() {
  const navItems = ROLE_NAV[state.user.role] || ROLE_NAV.procurement_manager;
  const sapMode = state.summary?.sap?.mode || 'simulated';
  const pendingCount = state.plans.filter((p) => p.status === 'Awaiting Approval').length;

  return `
    <div class="app-shell">
      <aside class="sidebar ${state.mobileMenuOpen ? 'open' : ''}">
        <div class="sidebar-header">
          <div class="brand-mark">
            <div class="brand-icon">CL</div>
            <div>
              <div style="font-size:0.95rem;">CASH LIFELINE</div>
              <div style="font-size:0.68rem;color:#94a3b8;">${esc(state.user.company)}</div>
            </div>
          </div>
        </div>
        <nav class="sidebar-nav">
          ${navItems
            .map(
              (item) => `
            <button class="nav-item ${state.tab === item.id ? 'active' : ''}" data-tab="${item.id}">
              <span>${item.icon}</span>
              <span>${esc(item.label)}</span>
              ${item.id === 'approvals' && pendingCount > 0 ? `<span class="badge badge-high" style="margin-left:auto;">${pendingCount}</span>` : ''}
            </button>
          `
            )
            .join('')}
        </nav>
        <div class="sidebar-footer">
          <div style="font-weight:600;color:var(--text);">${esc(state.user.name)}</div>
          <div style="margin:2px 0 10px;font-size:0.74rem;color:var(--text-muted);">${esc(ROLE_LABELS[state.user.role] || state.user.role)}</div>
          <button class="btn btn-secondary btn-sm" id="logout-btn" style="width:100%;">Sign Out</button>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn btn-secondary btn-sm mobile-menu-btn" id="mobile-menu-btn">☰ Menu</button>
            <div>
              <strong style="font-size:0.98rem;">${esc(navItems.find((n) => n.id === state.tab)?.label || 'Dashboard')}</strong>
              <span class="badge ${sapMode === 'live' ? 'badge-live' : 'badge-sim'}" style="margin-left:8px;">
                SAP S/4HANA: ${sapMode === 'live' ? 'Live Connected' : 'Simulated Mode'}
              </span>
            </div>
          </div>
          <div class="topbar-right">
            <span class="badge badge-neutral">${esc(ROLE_LABELS[state.user.role])}</span>
            ${
              state.user.role === 'finance_head' && pendingCount > 0
                ? `<button class="btn btn-primary btn-sm" data-tab="approvals">${pendingCount} Plan Awaiting Approval</button>`
                : ''
            }
          </div>
        </header>

        <main class="content-wrap fade-in">
          ${renderActiveTab()}
        </main>
      </div>
    </div>
  `;
}

function renderActiveTab() {
  switch (state.tab) {
    case 'overview':
      return renderOverviewTab();
    case 'prioritiser':
      return renderPrioritiserTab();
    case 'approvals':
      return renderApprovalsTab();
    case 'graph':
      return renderGraphTab();
    case 'compliance':
      return renderComplianceTab();
    case 'checkins':
      return renderCheckinsTab();
    case 'invoices':
      return renderInvoicesTab();
    case 'sap':
      return renderSapTab();
    case 'audit':
      return renderAuditTab();
    case 'architecture':
      return renderArchitectureTab();
    default:
      return renderOverviewTab();
  }
}

function renderOverviewTab() {
  const k = state.summary?.kpis || {};
  const lines = state.summary?.assemblyLines || [];

  if (state.user.role === 'supplier') {
    const myVendor = state.vendors[0];
    const pendingCheckins = state.checkins.filter((c) => c.supplier_response === 'Pending');
    return `
      <div class="grid-3" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-label">Open Receivables</div>
          <div class="kpi-value">₹${esc(k.openInvoicesLakhs ?? 0)}L</div>
          <div class="kpi-meta">${state.invoices.length} SAP AP document(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">MSME Classification</div>
          <div class="kpi-value">${esc(myVendor?.msme_type || 'Micro')}</div>
          <div class="kpi-meta">Udyam: ${esc(myVendor?.udyam_number || 'Registered')}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Delivery Check-ins</div>
          <div class="kpi-value">${pendingCheckins.length} Pending</div>
          <div class="kpi-meta">Last status: ${esc(myVendor?.last_checkin_status || 'None')}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Welcome, ${esc(myVendor?.name || state.user.company)}</h3>
            <p class="card-sub">Cash Lifeline tracks your invoices under MSMED Act Section 15 (45-day protection) and prioritises critical parts.</p>
          </div>
          <button class="btn btn-primary btn-sm" data-tab="checkins">Respond to Check-ins</button>
        </div>
        ${renderInvoicesTableHtml(state.invoices)}
      </div>
    `;
  }

  return `
    <div class="grid-4" style="margin-bottom:18px;">
      <div class="kpi-card">
        <div class="kpi-label">Total Open AP Exposure</div>
        <div class="kpi-value">₹${esc(k.openInvoicesLakhs ?? 75)}L</div>
        <div class="kpi-meta">${esc(k.overdueCount ?? 0)} overdue invoices in SAP</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">MSME At-Risk Payables</div>
        <div class="kpi-value" style="color:var(--critical);">₹${esc(k.msmeAtRiskLakhs ?? 34)}L</div>
        <div class="kpi-meta">Protected by Sec 15 &amp; Sec 43B(h)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Simulated Stoppage Impact</div>
        <div class="kpi-value" style="color:var(--low);">${esc(k.baselineStoppageDays ?? 7)}d → ${esc(k.aiStoppageDays ?? 0)}d</div>
        <div class="kpi-meta">With ₹41L budget (Simulated)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Sec 16 &amp; 43B(h) Shield</div>
        <div class="kpi-value">₹${esc(((k.msmeInterestSavedLakhs || 0) + (k.taxDeductionProtectedLakhs || 0)).toFixed(2))}L</div>
        <div class="kpi-meta">Interest saved + tax timing protected</div>
      </div>
    </div>

    <div class="grid-asym" style="margin-bottom:18px;">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Assembly Line Health (SAP PP-BOM)</h3>
            <p class="card-sub">Real-time production risk linked to unpaid supplier invoices</p>
          </div>
          <button class="btn btn-secondary btn-sm" data-tab="graph">Open Dependency Graph</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${lines
            .map(
              (l) => `
            <div style="padding:12px 14px;border:1px solid var(--border);border-radius:8px;display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-weight:600;">${esc(l.name)}</div>
                <div style="font-size:0.78rem;color:var(--text-muted);">${esc(l.sap_work_center)} • ${l.efficiency_pct}% efficiency • Output ₹${l.daily_output_value_lakhs}L/day</div>
              </div>
              ${riskBadge(l.status)}
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">4-Agent Pipeline Status</h3>
            <p class="card-sub">AI recommends; humans approve every payment</p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;font-size:0.85rem;">
          <div style="padding:10px;background:var(--surface-muted);border-radius:8px;">
            <strong>1. PartPulse (Criticality):</strong> Flagged <em>M6 Flange Lock Bolt (₹5)</em> at score <strong>96/100</strong> (3d stock, 0 alt).
          </div>
          <div style="padding:10px;background:var(--surface-muted);border-radius:8px;">
            <strong>2. Fragility Agent:</strong> Estimated <strong>2 High-Risk MSMEs</strong> (Shree Fasteners 0.91, Precision Springs 0.84).
          </div>
          <div style="padding:10px;background:var(--surface-muted);border-radius:8px;">
            <strong>3. Payment Prioritiser:</strong> Eliminates 7-day stoppage within ₹41L cash constraint.
          </div>
          <div style="padding:10px;background:var(--surface-muted);border-radius:8px;">
            <strong>4. Human Approval:</strong> ${state.plans.filter((p) => p.status === 'Awaiting Approval').length} plan(s) awaiting CFO sign-off.
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPrioritiserTab() {
  const sim = state.simResult;
  const cl = sim?.cash_lifeline;
  const base = sim?.baseline;
  const canSubmit = ['finance_head', 'procurement_manager'].includes(state.user.role);

  return `
    <div class="slider-box">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:8px;">
        <div>
          <strong style="font-size:1rem;">Available Cash "What-If" Slider: <span id="slider-val-label" style="color:var(--primary);">₹${state.simCash} Lakh</span></strong>
          <div style="font-size:0.8rem;color:var(--text-muted);">Drag to test how Cash Lifeline reallocates limited working capital vs Largest-Invoice-First.</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <button class="btn ${state.simCash === 25 ? 'btn-primary' : 'btn-secondary'} btn-sm" data-cash-preset="25">₹25L Preset</button>
          <button class="btn ${state.simCash === 41 ? 'btn-primary' : 'btn-secondary'} btn-sm" data-cash-preset="41">₹41L Demo</button>
          <button class="btn ${state.simCash === 60 ? 'btn-primary' : 'btn-secondary'} btn-sm" data-cash-preset="60">₹60L Preset</button>
          ${
            canSubmit
              ? `<button class="btn btn-primary btn-sm" id="submit-plan-btn">Submit ₹${state.simCash}L Plan for CFO Approval</button>`
              : `<span class="badge badge-neutral">Read-Only Simulation for Plant Manager</span>`
          }
        </div>
      </div>
      <input type="range" id="cash-slider" class="slider-input" min="15" max="80" step="1" value="${state.simCash}" />
      <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text-muted);">
        <span>₹15L (Severe Crunch)</span>
        <span>₹41L (Kaveri Auto Demo)</span>
        <span>₹80L (Full Coverage)</span>
      </div>
    </div>

    ${
      sim
        ? `
      <div class="comparison-banner">
        <div class="compare-box compare-baseline">
          <div class="badge badge-critical">${esc(base.label)}</div>
          <div style="font-size:1.65rem;font-weight:700;color:#991b1b;margin:6px 0;">${base.predicted_stoppage_days} Days Stoppage</div>
          <div style="font-size:0.8rem;color:#7f1d1d;">Simulated result under assumed supplier-stop rule</div>
        </div>
        <div class="compare-box compare-ai">
          <div class="badge badge-low">${esc(cl.label)}</div>
          <div style="font-size:1.65rem;font-weight:700;color:#065f46;margin:6px 0;">${cl.predicted_stoppage_days} Days Stoppage</div>
          <div style="font-size:0.8rem;color:#064e3b;">
            MSME Interest Saved: <strong>₹${cl.msme_interest_saved_lakhs}L</strong> • Sec 43B(h) Shield: <strong>₹${cl.tax_deduction_protected_lakhs}L</strong>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Ranked Payment Allocation Queue (Explainable AI)</h3>
            <p class="card-sub">${esc(sim.simulation_note)}</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Vendor &amp; Part</th>
                <th>Invoice</th>
                <th>Recommended</th>
                <th>Action</th>
                <th>PartPulse / Fragility</th>
                <th>AI Reasoning</th>
              </tr>
            </thead>
            <tbody>
              ${cl.allocations
                .map(
                  (a) => `
                <tr>
                  <td><strong>#${a.priority_rank}</strong></td>
                  <td>
                    <strong>${esc(a.vendor_name)}</strong> ${Number(a.is_msme) === 1 ? '<span class="badge badge-medium">MSME</span>' : ''}
                    <div style="font-size:0.76rem;color:var(--text-muted);">${esc(a.component_name)} (${a.stock_cover_days}d stock)</div>
                  </td>
                  <td>₹${a.amount_lakhs}L</td>
                  <td><strong>₹${a.recommended_amount_lakhs}L</strong></td>
                  <td>${riskBadge(a.action_type)}</td>
                  <td>
                    <div>PartPulse: <strong>${a.criticality_score}</strong>/100</div>
                    <div style="font-size:0.76rem;color:var(--text-muted);">Fragility: ${a.fragility_score}</div>
                  </td>
                  <td style="max-width:300px;font-size:0.8rem;color:var(--text-muted);">${esc(a.reasoning)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `
        : '<div class="card">Loading simulation...</div>'
    }
  `;
}

function renderApprovalsTab() {
  const isCfo = state.user.role === 'finance_head';
  const pending = state.plans.filter((p) => p.status === 'Awaiting Approval');
  const decided = state.plans.filter((p) => p.status !== 'Awaiting Approval');

  return `
    <div class="grid-3" style="margin-bottom:18px;">
      <div class="kpi-card">
        <div class="kpi-label">Pending Reviews</div>
        <div class="kpi-value">${pending.length}</div>
        <div class="kpi-meta">Paused for human-in-the-loop sign-off</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Approved &amp; Synced to SAP</div>
        <div class="kpi-value">${state.plans.filter((p) => p.status === 'Synced to SAP').length}</div>
        <div class="kpi-meta">Outbound F110 Payment Proposals</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Approval Authority</div>
        <div class="kpi-value" style="font-size:1.15rem;">${isCfo ? 'Authorized (CFO)' : 'View Only'}</div>
        <div class="kpi-meta">AI never moves money autonomously</div>
      </div>
    </div>

    ${state.plans
      .map(
        (plan) => `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <div>
            <h3 class="card-title">${esc(plan.plan_name)} ${riskBadge(plan.status)}</h3>
            <p class="card-sub">Budget: ₹${plan.available_cash_lakhs}L • Predicted Stoppage: ${plan.predicted_stoppage_days}d • Created by ${esc(plan.created_by_name || 'System')}</p>
          </div>
          ${
            plan.status === 'Awaiting Approval' && isCfo
              ? `
            <div style="display:flex;gap:8px;">
              <button class="btn btn-approve btn-sm" data-decide-plan="${plan.id}" data-decision="Approved">Approve &amp; Sync SAP F110</button>
              <button class="btn btn-reject btn-sm" data-decide-plan="${plan.id}" data-decision="Rejected">Reject</button>
            </div>
          `
              : ''
          }
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Rank</th><th>SAP Doc</th><th>Vendor</th><th>Invoice</th><th>Allocated</th><th>Action</th><th>Risk</th><th>Reasoning</th></tr>
            </thead>
            <tbody>
              ${(plan.items || [])
                .map(
                  (it) => `
                <tr>
                  <td>#${it.priority_rank}</td>
                  <td><code>${esc(it.sap_doc_number)}</code></td>
                  <td><strong>${esc(it.vendor_name)}</strong></td>
                  <td>₹${it.amount_lakhs}L</td>
                  <td><strong>₹${it.recommended_amount_lakhs}L</strong></td>
                  <td>${esc(it.action_type)}</td>
                  <td>${riskBadge(it.risk_level)}</td>
                  <td style="font-size:0.78rem;color:var(--text-muted);max-width:280px;">${esc(it.reasoning)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `
      )
      .join('')}
  `;
}

function renderGraphTab() {
  const comps = state.components;
  const lines = state.summary?.assemblyLines || [];
  const canEditStock = ['production_manager', 'procurement_manager'].includes(state.user.role);

  return `
    <div class="grid-asym" style="margin-bottom:18px;">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Supply Chain Dependency Graph</h3>
            <p class="card-sub">Suppliers → BOM Components (PartPulse) → Assembly Lines</p>
          </div>
        </div>
        <div class="graph-container">
          <svg viewBox="0 0 760 360" width="100%" height="340" role="img" aria-label="Supply Chain Dependency Graph">
            <!-- Edges -->
            ${comps
              .map((c, idx) => {
                const y1 = 45 + idx * 65;
                const lineIdx = Math.max(0, lines.findIndex((l) => l.id === c.assembly_line_id));
                const y2 = 75 + lineIdx * 105;
                const stroke = c.criticality_score >= 80 ? '#dc2626' : c.criticality_score >= 60 ? '#d97706' : '#94a3b8';
                return `
                  <line x1="170" y1="${y1}" x2="365" y2="${y1}" stroke="${stroke}" stroke-width="2" stroke-dasharray="${c.criticality_score >= 80 ? '5,3' : '0'}" />
                  <line x1="415" y1="${y1}" x2="600" y2="${y2}" stroke="${stroke}" stroke-width="2" />
                `;
              })
              .join('')}

            <!-- Vendor Nodes (Left) -->
            ${comps
              .map((c, idx) => {
                const y = 45 + idx * 65;
                const dot = c.fragility_score >= 0.75 ? '#b91c1c' : c.fragility_score >= 0.45 ? '#b45309' : '#047857';
                return `
                  <g>
                    <rect x="12" y="${y - 16}" width="158" height="32" rx="6" fill="#ffffff" stroke="#e5e7eb" />
                    <circle cx="26" cy="${y}" r="4" fill="${dot}" />
                    <text x="36" y="${y + 4}" fill="#111827" font-size="11" font-weight="500">${esc(c.vendor_name.slice(0, 17))}</text>
                    <text x="158" y="${y + 4}" text-anchor="end" fill="#6b7280" font-size="10">${c.fragility_score}</text>
                  </g>
                `;
              })
              .join('')}

            <!-- Component Nodes (Center) -->
            ${comps
              .map((c, idx) => {
                const y = 45 + idx * 65;
                const stroke = c.criticality_score >= 85 ? '#fecaca' : '#e5e7eb';
                const dot = c.criticality_score >= 85 ? '#b91c1c' : c.criticality_score >= 65 ? '#b45309' : '#1d4ed8';
                return `
                  <g>
                    <rect x="335" y="${y - 18}" width="110" height="36" rx="6" fill="#ffffff" stroke="${stroke}" />
                    <circle cx="348" cy="${y - 5}" r="3.5" fill="${dot}" />
                    <text x="357" y="${y - 2}" fill="#111827" font-size="10" font-weight="600">${esc(c.sap_material_code)}</text>
                    <text x="348" y="${y + 11}" fill="#6b7280" font-size="9.5">${c.stock_cover_days}d stock · PP ${c.criticality_score}</text>
                  </g>
                `;
              })
              .join('')}

            <!-- Assembly Line Nodes (Right) -->
            ${lines
              .map((l, idx) => {
                const y = 75 + idx * 105;
                const dot = l.status === 'At-Risk' || l.status === 'Stopped' ? '#b45309' : '#047857';
                return `
                  <g>
                    <rect x="580" y="${y - 24}" width="165" height="48" rx="8" fill="#ffffff" stroke="#e5e7eb" />
                    <circle cx="595" cy="${y - 7}" r="4" fill="${dot}" />
                    <text x="605" y="${y - 4}" fill="#111827" font-size="11" font-weight="600">${esc(l.sap_work_center)}</text>
                    <text x="595" y="${y + 12}" fill="#6b7280" font-size="10">${esc(l.status)} · ${l.efficiency_pct}% eff.</text>
                  </g>
                `;
              })
              .join('')}
          </svg>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">PartPulse AI-Surfaced Constraints</h3>
            <p class="card-sub">Update stock cover days to test real-time bottleneck recalculation</p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${comps
            .map(
              (c) => `
            <div style="padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:${c.criticality_score >= 85 ? '#fef2f2' : 'var(--surface-muted)'};">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${esc(c.name)}</strong>
                ${riskBadge(c.criticality_level)}
              </div>
              <div style="font-size:0.78rem;color:var(--text-muted);margin:4px 0;">
                Vendor: ${esc(c.vendor_name)} • Unit Cost: ₹${c.unit_cost_inr} • Stock: <strong>${c.stock_cover_days}d</strong> • Alt Suppliers: ${c.alt_suppliers_count}
              </div>
              ${
                canEditStock
                  ? `
                <form class="stock-update-form" data-comp-id="${c.id}" style="display:flex;gap:6px;margin-top:6px;">
                  <input type="number" name="stock_cover_days" min="0" max="365" value="${c.stock_cover_days}" class="form-control" style="padding:4px 8px;width:90px;" />
                  <button type="submit" class="btn btn-secondary btn-sm">Update Stock Days</button>
                </form>
              `
                  : ''
              }
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderComplianceTab() {
  const k = state.summary?.kpis || {};
  const q = state.invoiceSearch.toLowerCase();
  const filteredVendors = state.vendors.filter((v) => {
    const matchesSearch = !q || v.name.toLowerCase().includes(q) || v.sap_vendor_code.toLowerCase().includes(q);
    const matchesMsme =
      state.msmeFilter === 'all' ||
      (state.msmeFilter === 'msme' && Number(v.is_msme) === 1) ||
      (state.msmeFilter === 'high' && v.fragility_level === 'High');
    return matchesSearch && matchesMsme;
  });

  return `
    <div class="grid-4" style="margin-bottom:18px;">
      <div class="kpi-card">
        <div class="kpi-label">Overdue Invoices</div>
        <div class="kpi-value">${k.overdueCount ?? 0}</div>
        <div class="kpi-meta">Across SAP FI-AP open items</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">3-Way Match Rate</div>
        <div class="kpi-value" style="color:var(--brand);">${k.threeWayMatchPct ?? 80}%</div>
        <div class="kpi-meta">PO + GRN + Invoice verified</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">High-Fragility Vendors</div>
        <div class="kpi-value" style="color:var(--critical);">${state.vendors.filter((v) => v.fragility_level === 'High').length}</div>
        <div class="kpi-meta">Estimated from SAP payment proxies</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">MSME Compliance Focus</div>
        <div class="kpi-value">${state.vendors.filter((v) => Number(v.is_msme) === 1).length} / ${state.vendors.length}</div>
        <div class="kpi-meta">Section 15 &amp; 43B(h) tracked</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Suppliers Compliance &amp; Fragility Intelligence</h3>
          <p class="card-sub">Note: Fragility scores are estimates from internal SAP payment &amp; dependency proxies, not proof of insolvency.</p>
        </div>
      </div>
      <div class="filter-bar">
        <input id="vendor-search-input" class="form-control" style="max-width:260px;" placeholder="Search vendor or SAP code..." value="${esc(state.invoiceSearch)}" />
        <button class="btn btn-sm ${state.msmeFilter === 'all' ? 'btn-primary' : 'btn-secondary'}" data-msme-filter="all">All Vendors</button>
        <button class="btn btn-sm ${state.msmeFilter === 'msme' ? 'btn-primary' : 'btn-secondary'}" data-msme-filter="msme">MSME Only</button>
        <button class="btn btn-sm ${state.msmeFilter === 'high' ? 'btn-primary' : 'btn-secondary'}" data-msme-filter="high">High Fragility</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>SAP Code</th><th>Supplier</th><th>MSME</th><th>Fragility Score</th><th>Rev Share</th><th>Avg Delay</th><th>Last Check-in</th></tr>
          </thead>
          <tbody>
            ${filteredVendors
              .map(
                (v) => `
              <tr>
                <td><code>${esc(v.sap_vendor_code)}</code></td>
                <td><strong>${esc(v.name)}</strong><div style="font-size:0.75rem;color:var(--text-muted);">${esc(v.category)}</div></td>
                <td>${Number(v.is_msme) === 1 ? `<span class="badge badge-medium">${esc(v.msme_type)}</span>` : '<span class="badge badge-neutral">Non-MSME</span>'}</td>
                <td style="min-width:160px;">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <strong>${v.fragility_score}</strong>
                    ${riskBadge(v.fragility_level)}
                  </div>
                  <div class="bar-track" style="margin-top:4px;">
                    <div class="bar-fill" style="width:${Math.round(v.fragility_score * 100)}%;background:${v.fragility_score >= 0.75 ? 'var(--critical)' : v.fragility_score >= 0.45 ? 'var(--high)' : 'var(--low)'};"></div>
                  </div>
                </td>
                <td>~${v.our_revenue_share_pct}%</td>
                <td>${v.historical_delay_days} days</td>
                <td>${riskBadge(v.last_checkin_status)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderCheckinsTab() {
  const canSend = ['procurement_manager', 'finance_head'].includes(state.user.role);
  const canRespond = ['supplier', 'procurement_manager'].includes(state.user.role);

  return `
    ${
      canSend
        ? `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div>
            <h3 class="card-title">Send Supplier Check-in Agent Prompt</h3>
            <p class="card-sub">Confirm whether a cash-stressed supplier can continue delivering as per schedule.</p>
          </div>
        </div>
        <form id="checkin-send-form" style="display:grid;grid-template-columns:1fr 2fr auto;gap:10px;align-items:end;">
          <div class="form-group" style="margin:0;">
            <label>Supplier</label>
            <select class="form-control" name="vendor_id" required>
              ${state.vendors.map((v) => `<option value="${v.id}">${esc(v.name)} (${esc(v.sap_vendor_code)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label>Check-in Message</label>
            <input class="form-control" name="message_sent" required value="Can you continue delivering as per schedule if your open invoice is cleared within 48 hours?" />
          </div>
          <button class="btn btn-primary" type="submit">Send Check-in</button>
        </form>
      </div>
    `
        : ''
    }

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Supplier Check-in Log</h3>
          <p class="card-sub">Responses update vendor delivery confidence across Procurement &amp; Finance dashboards.</p>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;">
        ${state.checkins
          .map(
            (c) => `
          <div style="padding:14px;border:1px solid var(--border);border-radius:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong>${esc(c.vendor_name)} (${esc(c.sap_vendor_code)})</strong>
              ${riskBadge(c.supplier_response)}
            </div>
            <p style="margin:0 0 8px;font-size:0.86rem;">${esc(c.message_sent)}</p>
            ${c.supplier_notes ? `<div style="font-size:0.8rem;color:var(--text-muted);background:var(--surface-muted);padding:8px;border-radius:6px;margin-bottom:8px;"><strong>Supplier Note:</strong> ${esc(c.supplier_notes)}</div>` : ''}
            ${
              canRespond && c.supplier_response === 'Pending'
                ? `
              <form class="checkin-respond-form" data-checkin-id="${c.id}" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <select name="supplier_response" class="form-control" style="width:auto;">
                  <option value="Can Deliver">Can Deliver</option>
                  <option value="At Risk">At Risk (Need Payment)</option>
                  <option value="Cannot Deliver">Cannot Deliver</option>
                </select>
                <input name="supplier_notes" class="form-control" style="flex:1;min-width:200px;" placeholder="Add delivery / dispatch note..." />
                <button class="btn btn-primary btn-sm" type="submit">Submit Response</button>
              </form>
            `
                : ''
            }
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderInvoicesTableHtml(invoices) {
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>SAP Doc</th><th>PO</th><th>Vendor</th><th>Component</th><th>Amount</th><th>Overdue</th><th>MSME Deadline</th><th>3-Way Match</th><th>Status</th></tr>
        </thead>
        <tbody>
          ${invoices
            .map(
              (i) => `
            <tr>
              <td><code>${esc(i.sap_doc_number)}</code></td>
              <td><code>${esc(i.sap_po_number)}</code></td>
              <td><strong>${esc(i.vendor_name)}</strong></td>
              <td>${esc(i.component_name)}</td>
              <td><strong>₹${i.amount_lakhs}L</strong></td>
              <td>${i.days_overdue > 0 ? `<span style="color:var(--critical);font-weight:600;">${i.days_overdue}d</span>` : 'On time'}</td>
              <td>${i.msme_days_remaining !== null ? `${i.msme_days_remaining}d left` : 'N/A'}</td>
              <td>${esc(i.three_way_match)}</td>
              <td>${riskBadge(i.status)}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderInvoicesTab() {
  const canCreate = ['procurement_manager', 'finance_head'].includes(state.user.role);
  return `
    ${
      canCreate
        ? `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><h3 class="card-title">Add SAP AP Invoice (Simulated Inbound)</h3></div>
        <form id="invoice-create-form" style="display:grid;grid-template-columns:1fr 1fr 120px 120px auto;gap:10px;align-items:end;">
          <div class="form-group" style="margin:0;">
            <label>Vendor</label>
            <select class="form-control" name="vendor_id" required>
              ${state.vendors.map((v) => `<option value="${v.id}">${esc(v.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label>Component</label>
            <select class="form-control" name="component_id" required>
              ${state.components.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label>Amount (₹L)</label>
            <input class="form-control" name="amount_lakhs" type="number" step="0.5" min="0.5" value="5" required />
          </div>
          <div class="form-group" style="margin:0;">
            <label>Overdue (d)</label>
            <input class="form-control" name="days_overdue" type="number" min="0" value="10" required />
          </div>
          <button class="btn btn-primary" type="submit">Add Invoice</button>
        </form>
      </div>
    `
        : ''
    }
    <div class="card">
      <div class="card-header"><h3 class="card-title">SAP S/4HANA Open &amp; Processed Invoices</h3></div>
      ${renderInvoicesTableHtml(state.invoices)}
    </div>
  `;
}

function renderSapTab() {
  const sap = state.sapInfo?.sap || state.summary?.sap || {};
  const logs = state.sapInfo?.logs || [];
  const canSync = ['finance_head', 'procurement_manager'].includes(state.user.role);

  return `
    <div class="card" style="margin-bottom:18px;">
      <div class="card-header">
        <div>
          <h3 class="card-title">SAP S/4HANA &amp; SAP BTP Integration Architecture</h3>
          <p class="card-sub">
            Current Mode: <strong>${sap.mode === 'live' ? 'LIVE SAP OData' : 'SIMULATED SAP Mode'}</strong>
            (Company Code: ${esc(sap.companyCode || 'KAV1')} • Plant: ${esc(sap.plant || '1000')})
          </p>
        </div>
        ${canSync ? `<button class="btn btn-primary btn-sm" id="sap-sync-btn">Pull Inbound SAP AP Sync</button>` : ''}
      </div>
      <div class="grid-2">
        ${(sap.modules || [])
          .map(
            (m) => `
          <div style="padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--surface-muted);">
            <div style="font-weight:700;font-size:0.88rem;">${esc(m.name)}</div>
            <div style="font-size:0.75rem;color:var(--primary);margin:4px 0;word-break:break-all;"><code>${esc(m.odataService)}</code></div>
            <div style="font-size:0.8rem;color:var(--text-muted);">${esc(m.purpose)}</div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3 class="card-title">SAP Data Exchange &amp; Sync Logs</h3></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Direction</th><th>Module</th><th>Mode</th><th>Status</th><th>Records</th><th>Summary</th><th>Timestamp</th></tr></thead>
          <tbody>
            ${logs
              .map(
                (l) => `
              <tr>
                <td><span class="badge badge-neutral">${esc(l.direction)}</span></td>
                <td><code>${esc(l.sap_module)}</code></td>
                <td>${l.mode === 'live' ? '<span class="badge badge-live">live</span>' : '<span class="badge badge-sim">simulated</span>'}</td>
                <td>${riskBadge(l.status)}</td>
                <td>${l.records_count}</td>
                <td style="font-size:0.8rem;">${esc(l.payload_summary)}</td>
                <td style="font-size:0.75rem;color:var(--text-muted);">${esc(l.created_at)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderAuditTab() {
  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Immutable Decision &amp; Approval Audit Trail</h3>
          <p class="card-sub">Every agent recommendation, stock update, and CFO approval is logged in Cloudflare D1.</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>User</th><th>Role</th><th>Action</th><th>Entity</th><th>Details</th><th>Time</th></tr></thead>
          <tbody>
            ${state.auditLogs
              .map(
                (a) => `
              <tr>
                <td>${esc(a.user_email)}</td>
                <td><span class="badge badge-neutral">${esc(a.user_role)}</span></td>
                <td><code>${esc(a.action)}</code></td>
                <td>${esc(a.entity_type)} #${esc(a.entity_id)}</td>
                <td style="font-size:0.82rem;">${esc(a.details)}</td>
                <td style="font-size:0.75rem;color:var(--text-muted);">${esc(a.created_at)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderArchitectureTab() {
  return `
    <div class="card" style="margin-bottom:18px;">
      <h2 class="card-title" style="font-size:1.2rem;margin-bottom:10px;">Cash Lifeline — SAP Hackathon Solution Overview</h2>
      <div class="grid-2" style="gap:16px;">
        <div>
          <h4>1. Problem Solved</h4>
          <p style="font-size:0.86rem;color:var(--text-muted);">Companies monitor external disruptions but cause internal stoppages by paying critical MSME suppliers late. A ₹5 fastener can halt a ₹5 crore assembly line and trigger MSMED Act Section 16 interest (3× RBI bank rate) and Income Tax Act Section 43B(h) deduction deferrals.</p>
          <h4>2. Stakeholders</h4>
          <p style="font-size:0.86rem;color:var(--text-muted);">Finance Head (CFO), AP &amp; Procurement Manager, Plant / Production Manager, and MSME Suppliers—each with role-based permissions and dedicated workflows.</p>
          <h4>3. Why SAP Is Essential</h4>
          <p style="font-size:0.86rem;color:var(--text-muted);">SAP S/4HANA holds the exact operational &amp; financial truth needed: MM Purchase Orders, FI-AP Open Invoices, Business Partner MSME tags, PP Bill of Materials, and F110 Payment Proposals.</p>
        </div>
        <div>
          <h4>4. Data Flow (SAP ↔ Cloudflare)</h4>
          <p style="font-size:0.86rem;color:var(--text-muted);">Cloudflare Workers ingest SAP OData payloads (or simulated SAP-structured data when credentials are absent), store operational state in Cloudflare D1, run the 4-agent prioritisation engine, and push human-approved F110 proposals back to SAP.</p>
          <h4>5. Honest Prototype Scope</h4>
          <p style="font-size:0.86rem;color:var(--text-muted);">All Kaveri Auto Components vendor records, fragility proxies, and 7-day → 0-day stoppage comparisons in this demo run in <strong>Simulated SAP Mode</strong> unless live SAP BTP OAuth2 secrets are configured.</p>
        </div>
      </div>
    </div>
  `;
}

// --- Main Render & Event Wiring ---
function render() {
  const root = document.getElementById('app');
  root.innerHTML = state.user ? renderAppShell() : renderLanding();
  wireEvents();
}

function wireEvents() {
  // Auth mode tabs
  document.querySelectorAll('[data-auth-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.authMode = btn.dataset.authMode;
      render();
    });
  });

  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(loginForm);
      handleLogin(fd.get('email'), fd.get('password'));
    });
  }

  // Register form
  const regForm = document.getElementById('register-form');
  if (regForm) {
    regForm.addEventListener('submit', handleRegister);
  }

  // One-click demo buttons
  document.querySelectorAll('[data-demo-email]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handleLogin(btn.dataset.demoEmail, 'CashLifeline@2026');
    });
  });

  // Logout
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

  // Mobile menu
  const mobBtn = document.getElementById('mobile-menu-btn');
  if (mobBtn) {
    mobBtn.addEventListener('click', () => {
      state.mobileMenuOpen = !state.mobileMenuOpen;
      render();
    });
  }

  // Navigation tabs
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tab = btn.dataset.tab;
      state.mobileMenuOpen = false;
      render();
    });
  });

  // Vendor search & MSME filter
  const searchInput = document.getElementById('vendor-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.invoiceSearch = e.target.value;
      render();
      const el = document.getElementById('vendor-search-input');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  }
  document.querySelectorAll('[data-msme-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.msmeFilter = btn.dataset.msmeFilter;
      render();
    });
  });

  // Cash Preset buttons (₹25L, ₹41L, ₹60L)
  document.querySelectorAll('[data-cash-preset]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.simCash = Number(btn.dataset.cashPreset);
      try {
        state.simResult = await api('/api/prioritise/simulate', {
          method: 'POST',
          body: JSON.stringify({ available_cash_lakhs: state.simCash }),
        });
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  // What-If Cash Slider
  const slider = document.getElementById('cash-slider');
  if (slider) {
    let timer = null;
    slider.addEventListener('input', (e) => {
      state.simCash = Number(e.target.value);
      const lbl = document.getElementById('slider-val-label');
      if (lbl) lbl.textContent = `₹${state.simCash} Lakh`;
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          state.simResult = await api('/api/prioritise/simulate', {
            method: 'POST',
            body: JSON.stringify({ available_cash_lakhs: state.simCash }),
          });
          render();
        } catch (err) {
          toast(err.message, 'error');
        }
      }, 150);
    });
  }

  // Submit Plan for CFO Approval
  const submitPlanBtn = document.getElementById('submit-plan-btn');
  if (submitPlanBtn) {
    submitPlanBtn.addEventListener('click', async () => {
      try {
        await api('/api/plans', {
          method: 'POST',
          body: JSON.stringify({
            available_cash_lakhs: state.simCash,
            plan_name: `AI Payment Plan (₹${state.simCash}L)`,
          }),
        });
        toast(`Submitted ₹${state.simCash}L plan for Finance Head approval`, 'success');
        await loadAllDashboardData();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  // Approve / Reject Plan
  document.querySelectorAll('[data-decide-plan]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const planId = btn.dataset.decidePlan;
      const decision = btn.dataset.decision;
      try {
        const res = await api(`/api/plans/${planId}/decide`, {
          method: 'POST',
          body: JSON.stringify({ decision }),
        });
        toast(
          decision === 'Approved'
            ? `Plan approved & synced (${res.sapResult?.mode || 'simulated'} SAP F110)`
            : 'Plan rejected',
          'success'
        );
        await loadAllDashboardData();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  // Stock cover update
  document.querySelectorAll('.stock-update-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const compId = form.dataset.compId;
      const fd = new FormData(form);
      try {
        await api(`/api/components/${compId}/flag`, {
          method: 'POST',
          body: JSON.stringify({ stock_cover_days: Number(fd.get('stock_cover_days')) }),
        });
        toast('Updated stock cover & recalculated PartPulse score', 'success');
        await loadAllDashboardData();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  // Send Supplier Check-in
  const checkinForm = document.getElementById('checkin-send-form');
  if (checkinForm) {
    checkinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(checkinForm);
      try {
        await api('/api/checkins', {
          method: 'POST',
          body: JSON.stringify({
            vendor_id: Number(fd.get('vendor_id')),
            message_sent: fd.get('message_sent'),
          }),
        });
        toast('Supplier Check-in sent', 'success');
        await loadAllDashboardData();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  // Respond to Check-in
  document.querySelectorAll('.checkin-respond-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = form.dataset.checkinId;
      const fd = new FormData(form);
      try {
        await api(`/api/checkins/${id}/respond`, {
          method: 'POST',
          body: JSON.stringify({
            supplier_response: fd.get('supplier_response'),
            supplier_notes: fd.get('supplier_notes'),
          }),
        });
        toast('Delivery status recorded', 'success');
        await loadAllDashboardData();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  // Create Invoice
  const invForm = document.getElementById('invoice-create-form');
  if (invForm) {
    invForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(invForm);
      try {
        await api('/api/invoices', {
          method: 'POST',
          body: JSON.stringify({
            vendor_id: Number(fd.get('vendor_id')),
            component_id: Number(fd.get('component_id')),
            amount_lakhs: Number(fd.get('amount_lakhs')),
            days_overdue: Number(fd.get('days_overdue')),
          }),
        });
        toast('SAP AP Invoice added & fragility updated', 'success');
        await loadAllDashboardData();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  // SAP Inbound Sync
  const sapSyncBtn = document.getElementById('sap-sync-btn');
  if (sapSyncBtn) {
    sapSyncBtn.addEventListener('click', async () => {
      try {
        const res = await api('/api/sap/sync', { method: 'POST' });
        toast(res.message || 'SAP sync completed', 'success');
        await loadAllDashboardData();
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }
}

bootstrap();

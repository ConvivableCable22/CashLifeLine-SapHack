# Cash Lifeline — SAP Hackfest Bengaluru 2026

> **"Pay the right supplier first—so production never stops."**  
> *"A ₹5 part can stop a ₹5 crore line."*

Cash Lifeline is a multi-agent AI supplier payment prioritisation and production-protection web application built with **HTML5, CSS3, Vanilla JavaScript, Cloudflare Workers, and Cloudflare D1**, designed for integration with **SAP S/4HANA** and **SAP BTP**.

---

## 1. Core Problem & India Legal Context
Most supply chain risk tools monitor external disruptions (storms, port strikes, wars). Cash Lifeline addresses the **internal disruption companies cause themselves** by paying critical micro and small (MSME) suppliers late:
- **MSMED Act Section 15:** Micro & small suppliers must be paid within **45 days** (or **15 days** with no written agreement).
- **MSMED Act Section 16:** Delayed payments attract compound interest with monthly rests at **3× the RBI bank rate**.
- **Income Tax Act Section 43B(h):** Delays the buyer's income-tax expense deduction for qualifying MSME invoices until actual payment is made.

---

## 2. Multi-Agent Architecture
1. **PartPulse (Component Criticality Agent):** Evaluates BOM components (`0–100`) using stock cover days, supplier lead time, availability of alternative suppliers, and dependent product count.
2. **Fragility Agent (Supplier Cash-Stress Estimator):** Estimates supplier vulnerability (`0.00–1.00`) from internal SAP proxies (overdue days, historical payment delays, MSME status, and estimated revenue share). *Explicitly labeled as an estimate, not proof of insolvency.*
3. **Payment Prioritiser & What-If Simulator:** Compares **Run 1 (Largest Invoice First)** vs **Run 2 (Cash Lifeline AI)** for any available cash budget (`₹15L–₹80L`). In the Kaveri Auto Components demo (`₹41L` budget), predicted stoppage drops from **7 days → 0 days** (*simulated result*).
4. **Supplier Check-in Agent & Human-in-the-Loop Approval:** Confirms delivery readiness with suppliers and requires **Finance Head (CFO)** approval before any payment proposal is synced to SAP.

---

## 3. SAP Integration Architecture
The modular connector in `src/sap/connector.js` supports two modes:
- **Simulated Mode (`SAP_MODE = "simulated"`, default):** Uses SAP S/4HANA OData-structured payloads for *Kaveri Auto Components* (`Company Code KAV1`, `Plant 1000`) and logs all inbound/outbound exchanges in `sap_sync_logs`. Clearly badged in the UI as **Simulated Mode**.
- **Live Mode (`SAP_MODE = "live"`):** Authenticates via **SAP BTP OAuth2 Client Credentials** (`SAP_TOKEN_URL`, `SAP_CLIENT_ID`, `SAP_CLIENT_SECRET`) against `SAP_BASE_URL`:
  - `API_PURCHASEORDER_PROCESS_SRV` (MM Purchase Orders)
  - `API_OPLACCTGDOCITEMCUBE_SRV` (FI-AP Open Invoices)
  - `API_BILL_OF_MATERIAL_SRV` (PP Bill of Materials)
  - `API_PAYMENT_PROPOSAL_SRV` (Outbound F110 Payment Proposals after CFO approval)

---

## 4. Stakeholders & Demo Credentials
All demo accounts use password: **`CashLifeline@2026`** (or one-click login buttons on the landing page):
- **Finance Head (CFO):** `finance@kaveriauto.in` — Approves/rejects payment plans, triggers SAP F110 sync, views Compliance & Audit Trail.
- **AP & Procurement Manager:** `procurement@kaveriauto.in` — Runs What-If prioritisation, submits plans, manages invoices, sends Supplier Check-ins.
- **Plant / Production Manager:** `plant@kaveriauto.in` — Monitors assembly line health, Supply Chain Dependency Graph, and updates BOM stock cover days.
- **MSME Supplier (Shree Fasteners):** `accounts@shreefasteners.in` — Views open invoices, MSMED countdowns, and responds to delivery check-ins.

---

## 5. Local Setup & Testing
```bash
# 1. Install dependencies
npm install

# 2. Apply Cloudflare D1 schema & seed data locally
npm run db:migrate:local

# 3. Run automated unit & logic tests
npm test

# 4. Start local Cloudflare Worker dev server
npm run dev
```
Open `http://localhost:8787` in your browser.

---

## 6. Cloudflare Production Deployment
```bash
# 1. Create D1 database
npx wrangler d1 create cash_lifeline_db
# Update database_id in wrangler.toml

# 2. Apply remote migrations
npm run db:migrate:remote

# 3. Set production secrets (never commit these!)
npx wrangler secret put SESSION_SECRET
# Optional for Live SAP S/4HANA:
npx wrangler secret put SAP_BASE_URL
npx wrangler secret put SAP_TOKEN_URL
npx wrangler secret put SAP_CLIENT_ID
npx wrangler secret put SAP_CLIENT_SECRET

# 4. Deploy
npm run deploy
```

---

## 7. Known Limitations
- **Simulated SAP Data by Default:** Without live SAP S/4HANA BTP credentials, all ERP syncs and Kaveri Auto Components records are simulated.
- **Rule-Based Simulation:** The 7-day → 0-day stoppage comparison is a deterministic simulation based on assumed stock-cover and fragility thresholds, not a measured real-world factory trial.

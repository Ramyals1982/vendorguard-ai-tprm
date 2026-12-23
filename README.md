# VendorGuard AI — Third-Party AI Risk & Continuous Control Assurance Plane

An independent, open-source reference prototype exploring how regulated banks extend existing vendor risk monitoring beyond infrastructure and uptime into continuous, policy-as-code Third-Party AI Risk Management (TPRM).

Designed as a **last-mile assurance plane** (not a GRC replacement) that feeds verified evidence upstream into existing enterprise GRC platforms like ServiceNow AI Control Tower, Credo AI, RSA Archer, or IBM OpenPages via **NIST OSCAL 1.1.2**.

> **Disclaimer & Synthetic Data Scope:** This is an independent personal educational prototype and is **not** affiliated with, endorsed by, or connected to any commercial product or service using the "VendorGuard" name. All vendor profiles, incidents, FAIR loss calibrations, and telemetry traces use **synthetic BFSI replay fixtures** for demonstration purposes only. `TPAI-07` intentionally remains **Amber** rather than forced Green to reflect realistic Board-visible residual risk on uninspectable proprietary vendor weights.

---

## Dashboard Preview

![Control Tower Overview](docs/control-tower.png)

*Control Tower view: 10-risk BFSI register (`TPAI-01` to `TPAI-10`), 4th-party model concentration, FAIR P50/P90 exposure reduction, and multi-regulator lens.*

![Simulation Lab: Static Green vs Conditional Hold](docs/simulation-lab.png)

*Simulation Lab contrasting point-in-time "Static Green" vendor portals against policy-driven `CONDITIONAL_HOLD`, `BLOCK_PROMOTION`, and `FAILOVER_ACTIVE` decisions.*

---

## Why This Exists: Infrastructure Green vs. AI Behaviour Blind Spots

Mature banks already run strong GRC stacks, continuous external cyber ratings, and APM tools. Yet those dashboards can still stay **Green** on infrastructure and uptime while three high-impact third-party AI risks unfold silently:

1. **Silent SaaS Feature Creep (`TPAI-01`, `04`, `05`):** An approved AML vendor quietly activates an embedded GenAI copilot wrapped around an unvetted 4th-party model under dynamic click-through terms that override the MSA.
2. **Silent Model Swap & Drift (`TPAI-02`, `03`, `09`):** A credit underwriting API keeps 99.98% uptime and 89% aggregate accuracy while a floating `:latest` alias drops multi-run consistency (`pass^3`) from 90% to 60%, fails critical edge-case contracts, leaks synthetic PII, and runs on a broad static key.
3. **Correlated Outage, Sovereignty Drift & Burning Clocks (`TPAI-06`, `08`, `10`):** Separate Tier-1 SaaS contracts collapse onto a single 4th-party foundation-model family (**67% concentration**); an outage triggers unapproved cross-border fallback (`us-east-1`) while statutory incident clocks (4h / 36h / 72h) start burning.

---

## Core Capabilities

* **10-Risk BFSI Register (`TPAI-01` to `TPAI-10`):** Interactive Control Tower with a 3-card **Gap Drawer** (*Current Static Control → What's Missing → Continuous Control + Honest Residual Risk*). `TPAI-07` intentionally remains **Amber** to reflect real-world black-box vendor opacity and time-boxed Board risk acceptance.
* **Policy-as-Code Gate (`opa/tprm_policy.rego`):** Deterministic Open Policy Agent rules enforcing `ALLOW`, `CONDITIONAL_HOLD`, `BLOCK_PROMOTION`, and `FAILOVER_ACTIVE` decisions (with an automatic local parity engine when OPA is offline), plus an action-bound **Human-in-the-Loop (HITL)** rollback approval gate.
* **Multi-Regulator Lens ("Test Once, Evidence Everywhere"):** Instant toggle across **India** (RBI RAAI/MRM Dec 2026, DPDP Rules), **UK** (Provision 29, FCA/PRA PS26/2), **APAC** (MAS AIRG Oct 2026), **US** (OCC 2026-54, NYDFS Part 500, 12 CFR 53.3), **EU** (DORA, EU AI Act), and **ISO/IEC 42001 / 27001 & NIST AI RMF**.
* **FAIR Financial Risk Quantification:** Displays P50 and P90 Annualised Loss Exposure (ALE) reduction in ₹ Crore (`₹159.0 Cr → ₹33.8 Cr`, `-78.7%`) with transparent synthetic calibration assumptions.
* **CycloneDX ML-BOM & 4th-Party Concentration Map:** Surfaces hidden multi-vendor model concentration and baseline-vs-observed sub-processor/region drift.
* **1-Click Audit & Board Pack:** Generates a **Board Provision 29 / RBI / MAS Summary PDF** (ReportLab), a **NIST OSCAL 1.1.2 JSON Bundle**, a **Vendor Legal Gap Brief (Markdown)**, and a **SHA-256 hash-chained audit trail**.

---

## Architecture

`3rd-Party Vendor AI / SaaS` → `Continuous Gate (OPA Rego + CycloneDX ML-BOM + Canary Replay)` → `FAIR + OSCAL Evidence Engine (FastAPI)` → `Enterprise GRC (ServiceNow / Credo AI / Archer) + Board PDF`

**Stack:** Python 3.12 · FastAPI · Open Policy Agent (Rego) · ReportLab · React + Vite + Tailwind CSS · Docker Compose

## Repository Structure

| Path | Description |
| :--- | :--- |
| `backend/` | FastAPI API (`main.py`), OPA client & local parity engine (`policy_engine.py`), Board PDF / OSCAL / Legal Brief builders (`exports.py`), `requirements.txt`, `Dockerfile` |
| `frontend/` | React + Vite + Tailwind CSS dashboard (`ControlTowerTab`, `SimulationLabTab`, `AibomConcentrationTab`, `BoardExportTab`), `Dockerfile` |
| `opa/` | Policy-as-code rules (`tprm_policy.rego`) |
| `data/` | Synthetic BFSI control register (`controls.json`) and vendor replay fixtures (`vendors.json`) |
| `docs/` | Dashboard screenshots |

---

## Quick Start

### Option 1: Full Stack with Live OPA (Docker Compose)

```bash
git clone https://github.com/Ramyals1982/vendorguard-ai-tprm.git
cd vendorguard-ai-tprm
docker compose up --build
```
   
* **Dashboard:** `http://localhost:5173`
* **API Health / Swagger Docs:** `http://localhost:8000/api/health` · `http://localhost:8000/docs`
* **Live OPA Server:** `http://localhost:8181`

### Option 2: Run Locally (Without Docker)

**Terminal 1 — Backend (from repo root):**
```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS / Linux:      source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm install
npm run dev
```

---

## License

Released under the [MIT License](LICENSE).
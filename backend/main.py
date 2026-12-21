from collections import Counter
from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any, Dict, List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse, Response
from pydantic import BaseModel

from .exports import build_board_pdf, build_legal_brief, build_oscal_bundle
from .policy_engine import compute_aibom_diff, compute_audit_hash, evaluate_policy

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

CONTROLS_DATA = json.loads((DATA_DIR / "controls.json").read_text(encoding="utf-8"))
VENDORS_DATA = json.loads((DATA_DIR / "vendors.json").read_text(encoding="utf-8"))

app = FastAPI(
    title="VendorGuard AI — Third-Party AI Risk Assurance API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session state for interactive live demos
STATE: Dict[str, Any] = {
    "active_fixture": None,
    "last_simulation": None,
    "audit_chain": [],
    "hitl_decisions": [],
}


class HitlDecisionRequest(BaseModel):
    approver_name: str = "VP Credit Risk (Demo)"
    action: str = "APPROVE_ROLLBACK_AND_QUARANTINE"
    notes: str = "Rolled back floating alias to pinned snapshot and revoked broad static key."


def _get_vendor(vendor_id: str) -> Dict[str, Any]:
    for v in VENDORS_DATA["vendors"]:
        if v["vendor_id"] == vendor_id:
            return v
    raise KeyError(f"Vendor {vendor_id} not found")


def _compute_concentration() -> Dict[str, Any]:
    vendors = VENDORS_DATA["vendors"]
    counts = Counter(v["approved"]["aibom"]["model_family"] for v in vendors)
    top_family, top_count = counts.most_common(1)[0]
    pct = round((top_count / len(vendors)) * 100)
    breakdown = [
        {
            "model_family": fam,
            "vendor_count": cnt,
            "share_pct": round((cnt / len(vendors)) * 100),
            "vendors": [
                v["vendor_name"]
                for v in vendors
                if v["approved"]["aibom"]["model_family"] == fam
            ],
        }
        for fam, cnt in counts.most_common()
    ]
    return {
        "top_model_family": top_family,
        "top_vendor_count": top_count,
        "total_vendors": len(vendors),
        "concentration_pct": pct,
        "alert_level": "HIGH" if pct >= 50 else "MODERATE",
        "breakdown": breakdown,
    }


def _compute_fair_summary(control_ids: List[str] | None = None) -> Dict[str, Any]:
    controls = CONTROLS_DATA["controls"]
    if control_ids:
        controls = [c for c in controls if c["id"] in control_ids]
    s_p50 = round(sum(c["fair_calibration"]["static_p50_cr"] for c in controls), 1)
    s_p90 = round(sum(c["fair_calibration"]["static_p90_cr"] for c in controls), 1)
    c_p50 = round(sum(c["fair_calibration"]["continuous_p50_cr"] for c in controls), 1)
    c_p90 = round(sum(c["fair_calibration"]["continuous_p90_cr"] for c in controls), 1)
    reduction_pct = round((1 - (c_p50 / s_p50)) * 100, 1) if s_p50 else 0.0
    return {
        "static_p50_cr": s_p50,
        "static_p90_cr": s_p90,
        "continuous_p50_cr": c_p50,
        "continuous_p90_cr": c_p90,
        "avoided_p50_cr": round(s_p50 - c_p50, 1),
        "reduction_pct": reduction_pct,
    }


def _get_enriched_controls() -> List[Dict[str, Any]]:
    active_sim = STATE.get("last_simulation")
    violated_ids = set()
    if active_sim:
        violated_ids = {
            v["control_id"] for v in active_sim["policy_result"].get("violations", [])
        }

    enriched = []
    for ctrl in CONTROLS_DATA["controls"]:
        item = dict(ctrl)
        if ctrl["id"] in violated_ids:
            item["live_status"] = "RED"
        else:
            item["live_status"] = ctrl["baseline_status"]
        enriched.append(item)
    return enriched


def _append_audit_event(event_type: str, summary: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    prev_hash = STATE["audit_chain"][-1]["event_hash"] if STATE["audit_chain"] else "0" * 64
    timestamp = datetime.now(timezone.utc).isoformat()
    record = {
        "seq": len(STATE["audit_chain"]) + 1,
        "timestamp": timestamp,
        "event_type": event_type,
        "summary": summary,
        "prev_hash": prev_hash,
    }
    record["event_hash"] = compute_audit_hash(prev_hash, {**record, "payload": payload})
    STATE["audit_chain"].append(record)
    return record


@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "controls_loaded": len(CONTROLS_DATA["controls"]),
        "vendors_loaded": len(VENDORS_DATA["vendors"]),
        "active_fixture": STATE["active_fixture"],
    }


@app.get("/api/dashboard")
def get_dashboard() -> Dict[str, Any]:
    enriched_controls = _get_enriched_controls()
    concentration = _compute_concentration()
    fair_summary = _compute_fair_summary()

    status_counts = Counter(c["live_status"] for c in enriched_controls)
    return {
        "metadata": CONTROLS_DATA["metadata"],
        "regulatory_lenses": CONTROLS_DATA["regulatory_lenses"],
        "kris": {
            "active_vendors": len(VENDORS_DATA["vendors"]),
            "controls_green": status_counts.get("GREEN", 0),
            "controls_amber": status_counts.get("AMBER", 0),
            "controls_red": status_counts.get("RED", 0),
            "open_exceptions": len(VENDORS_DATA.get("open_exceptions", [])),
            "concentration": concentration,
            "fair_portfolio": fair_summary,
        },
        "controls": enriched_controls,
        "vendors": VENDORS_DATA["vendors"],
        "open_exceptions": VENDORS_DATA.get("open_exceptions", []),
        "available_fixtures": [
            {
                "id": f["id"],
                "label": f["label"],
                "vendor_id": f["vendor_id"],
                "impacted_controls": f["impacted_controls"],
            }
            for f in VENDORS_DATA["simulation_fixtures"].values()
        ],
        "active_fixture": STATE["active_fixture"],
        "last_simulation": STATE["last_simulation"],
        "audit_chain": STATE["audit_chain"][-10:],
    }


@app.post("/api/simulate/reset")
def reset_simulation() -> Dict[str, Any]:
    STATE["active_fixture"] = None
    STATE["last_simulation"] = None
    audit = _append_audit_event("RESET", "Returned control plane to healthy steady-state baseline.", {})
    return {"status": "reset", "audit_event": audit}


@app.post("/api/simulate/{fixture_id}")
def run_simulation(fixture_id: str) -> Dict[str, Any]:
    fixtures = VENDORS_DATA["simulation_fixtures"]
    if fixture_id not in fixtures:
        raise HTTPException(status_code=404, detail=f"Unknown fixture: {fixture_id}")

    fixture = fixtures[fixture_id]
    vendor = _get_vendor(fixture["vendor_id"])

    policy_result = evaluate_policy(vendor["approved"], fixture["observed"])
    aibom_diff = compute_aibom_diff(vendor["approved"], fixture["observed"])
    fair_impact = _compute_fair_summary(fixture["impacted_controls"])

    sim_payload = {
        "fixture_id": fixture_id,
        "fixture_label": fixture["label"],
        "vendor_id": vendor["vendor_id"],
        "vendor_name": vendor["vendor_name"],
        "business_service": vendor["business_service"],
        "impact_tolerance_hours": vendor["impact_tolerance_hours"],
        "impacted_controls": fixture["impacted_controls"],
        "static_portal_view": vendor["static_portal_view"],
        "static_blind_spot": fixture["static_blind_spot"],
        "observed": fixture["observed"],
        "aibom_diff": aibom_diff,
        "policy_result": policy_result,
        "fair_impact": fair_impact,
        "legal_redline_gaps": fixture.get("legal_redline_gaps", []),
        "hitl_approval_card": fixture.get("hitl_approval_card"),
        "hitl_resolved": False,
    }

    audit = _append_audit_event(
        event_type=f"SIMULATION_{policy_result['decision']}",
        summary=f"{fixture['label']} on {vendor['vendor_name']} -> {policy_result['decision']} ({policy_result['violation_count']} violations)",
        payload={
            "fixture_id": fixture_id,
            "decision": policy_result["decision"],
            "active_route": policy_result["active_route"],
        },
    )
    sim_payload["audit_event"] = audit

    STATE["active_fixture"] = fixture_id
    STATE["last_simulation"] = sim_payload
    return sim_payload


@app.post("/api/hitl/decision")
def record_hitl_decision(req: HitlDecisionRequest) -> Dict[str, Any]:
    if not STATE["last_simulation"]:
        raise HTTPException(status_code=400, detail="No active simulation to approve.")
    audit = _append_audit_event(
        event_type="HITL_HUMAN_APPROVAL",
        summary=f"{req.approver_name} executed {req.action}",
        payload=req.model_dump(),
    )
    STATE["last_simulation"]["hitl_resolved"] = True
    STATE["hitl_decisions"].append({**req.model_dump(), "audit_event": audit})
    return {"status": "recorded", "audit_event": audit}


@app.get("/api/aibom")
def get_aibom_view() -> Dict[str, Any]:
    active_sim = STATE.get("last_simulation")
    vendors_out = []
    for v in VENDORS_DATA["vendors"]:
        is_sim_target = active_sim and active_sim["vendor_id"] == v["vendor_id"]
        observed = active_sim["observed"] if is_sim_target else v["baseline_observed"]
        diff = compute_aibom_diff(v["approved"], observed)
        vendors_out.append({
            "vendor_id": v["vendor_id"],
            "vendor_name": v["vendor_name"],
            "business_service": v["business_service"],
            "tier": v["tier"],
            "approved_aibom": v["approved"]["aibom"],
            "approved_region": v["approved"]["approved_region"],
            "fallback_mode": v["approved"]["fallback_mode"],
            "observed_aibom": observed["aibom"],
            "observed_region": observed["observed_region"],
            "has_drift": (
                diff["model_id_changed"]
                or bool(diff["added_subprocessors"])
                or diff["region_changed"]
                or diff["feature_creep_detected"]
            ),
            "diff": diff,
        })
    return {
        "concentration": _compute_concentration(),
        "vendors": vendors_out,
    }


@app.get("/api/exports/oscal")
def export_oscal() -> JSONResponse:
    bundle = build_oscal_bundle(
        CONTROLS_DATA,
        VENDORS_DATA,
        _get_enriched_controls(),
        _compute_fair_summary(),
        _compute_concentration(),
        STATE,
    )
    return JSONResponse(
        content=bundle,
        headers={"Content-Disposition": 'attachment; filename="vendorguard-oscal-assessment.json"'},
    )


@app.get("/api/exports/board-pdf")
def export_board_pdf() -> Response:
    pdf_bytes = build_board_pdf(
        CONTROLS_DATA,
        VENDORS_DATA,
        _get_enriched_controls(),
        _compute_fair_summary(),
        _compute_concentration(),
        STATE,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="vendorguard-board-provision29-pack.pdf"'},
    )


@app.get("/api/exports/legal-brief")
def export_legal_brief() -> PlainTextResponse:
    md_text = build_legal_brief(CONTROLS_DATA, VENDORS_DATA, STATE)
    return PlainTextResponse(
        content=md_text,
        media_type="text/markdown",
        headers={"Content-Disposition": 'attachment; filename="vendorguard-legal-gap-brief.md"'},
    )
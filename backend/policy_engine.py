import hashlib
import json
import os
from typing import Any, Dict, List

import httpx

OPA_URL = os.getenv("OPA_URL", "http://localhost:8181/v1/data/tprm/result")

BLOCK_PROMOTION_RULES = {
    "OPA-TPAI-02-DRIFT-CONSISTENCY",
    "OPA-TPAI-02-EDGE-REGRESSION",
    "OPA-TPAI-03-PII-LEAK",
    "OPA-TPAI-09-OVERPRIVILEGE",
}


def compute_audit_hash(prev_hash: str, payload: Dict[str, Any]) -> str:
    """Create a deterministic SHA-256 hash chained to the previous event."""
    canonical = json.dumps(
        {"prev_hash": prev_hash, "payload": payload},
        sort_keys=True,
        separators=(",", ":"),
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def compute_aibom_diff(approved: Dict[str, Any], observed: Dict[str, Any]) -> Dict[str, Any]:
    """Compare approved baseline ML-BOM and contract posture against live observed state."""
    app_bom = approved.get("aibom", {})
    obs_bom = observed.get("aibom", {})

    app_subs = set(app_bom.get("subprocessors", []))
    obs_subs = set(obs_bom.get("subprocessors", []))
    added_subs = sorted(obs_subs - app_subs)

    return {
        "model_id_changed": app_bom.get("model_id") != obs_bom.get("model_id"),
        "approved_model_id": app_bom.get("model_id"),
        "observed_model_id": obs_bom.get("model_id"),
        "added_subprocessors": added_subs,
        "region_changed": approved.get("approved_region") != observed.get("observed_region"),
        "approved_region": approved.get("approved_region"),
        "observed_region": observed.get("observed_region"),
        "feature_creep_detected": (
            observed.get("embedded_ai_enabled") is True
            and approved.get("embedded_ai_enabled") is False
        ),
        "clickthrough_conflict": observed.get("clickthrough_overrides_msa") is True,
        "zdr_missing": observed.get("zdr_no_training_attested") is False,
    }


def _evaluate_local_parity(approved: Dict[str, Any], observed: Dict[str, Any]) -> Dict[str, Any]:
    """Mirror of opa/tprm_policy.rego used automatically when OPA container is not running."""
    violations: List[Dict[str, str]] = []
    obs_bom = observed.get("aibom", {})
    app_bom = approved.get("aibom", {})
    canary = observed.get("canary", {})
    agent_scope = observed.get("agent_scope", {})

    # Toggle 1: Feature Creep, Contracts & ML-BOM
    if observed.get("embedded_ai_enabled") and not approved.get("embedded_ai_enabled"):
        violations.append({
            "control_id": "TPAI-01",
            "rule_id": "OPA-TPAI-01-FEATURE-CREEP",
            "severity": "HIGH",
            "message": "Unassessed embedded GenAI feature activated mid-contract without risk-tier intake.",
        })

    if observed.get("clickthrough_overrides_msa"):
        violations.append({
            "control_id": "TPAI-04",
            "rule_id": "OPA-TPAI-04-CLICKTHROUGH",
            "severity": "HIGH",
            "message": "Dynamic click-through AI terms override negotiated MSA; precedence clause missing.",
        })

    if not observed.get("zdr_no_training_attested", True):
        violations.append({
            "control_id": "TPAI-04",
            "rule_id": "OPA-TPAI-04-NO-ZDR",
            "severity": "HIGH",
            "message": "Missing contractual Zero-Data-Retention / no-training attestation.",
        })

    approved_subs = set(app_bom.get("subprocessors", []))
    for sub in obs_bom.get("subprocessors", []):
        if sub not in approved_subs:
            violations.append({
                "control_id": "TPAI-05",
                "rule_id": "OPA-TPAI-05-AIBOM-DELTA",
                "severity": "HIGH",
                "message": f"Unvetted 4th-party sub-processor detected in ML-BOM: {sub}",
            })

    model_id = obs_bom.get("model_id", "")
    if model_id.endswith(":latest"):
        violations.append({
            "control_id": "TPAI-02",
            "rule_id": "OPA-TPAI-02-UNPINNED-ALIAS",
            "severity": "HIGH",
            "message": f"Floating model alias detected ({model_id}); dated snapshot pinning required.",
        })

    # Toggle 2: Silent Model Swap, Drift, PII & HITL
    if observed.get("provider_status") == "HEALTHY" and canary.get("pass_cubed", 1.0) < 0.80:
        pct = round(canary.get("pass_cubed", 0) * 100)
        violations.append({
            "control_id": "TPAI-02",
            "rule_id": "OPA-TPAI-02-DRIFT-CONSISTENCY",
            "severity": "CRITICAL",
            "message": f"Canary pass^3 consistency dropped to {pct}% (threshold >= 80%) despite green uptime.",
        })

    edge_fails = canary.get("critical_edge_failures", 0)
    if edge_fails > 0:
        violations.append({
            "control_id": "TPAI-02",
            "rule_id": "OPA-TPAI-02-EDGE-REGRESSION",
            "severity": "CRITICAL",
            "message": f"{edge_fails} critical AML/credit edge-case behavior contracts failed on candidate model.",
        })

    if canary.get("pii_leak_detected"):
        violations.append({
            "control_id": "TPAI-03",
            "rule_id": "OPA-TPAI-03-PII-LEAK",
            "severity": "CRITICAL",
            "message": "Outbound synthetic PII pattern leaked past vendor safety filter; gateway redaction enforced.",
        })

    if agent_scope.get("shared_static_key"):
        violations.append({
            "control_id": "TPAI-09",
            "rule_id": "OPA-TPAI-09-OVERPRIVILEGE",
            "severity": "HIGH",
            "message": "Agent attempted write action with broad static key; downgraded to action-bound human approval.",
        })

    # Toggle 3: Outage, Geo-Fence & Regulatory Clocks
    if observed.get("provider_status") == "OUTAGE":
        violations.append({
            "control_id": "TPAI-06",
            "rule_id": "OPA-TPAI-06-OUTAGE-FAILOVER",
            "severity": "CRITICAL",
            "message": "Primary 4th-party foundation model outage detected; automatic failover triggered.",
        })

    if observed.get("observed_region") != approved.get("approved_region"):
        violations.append({
            "control_id": "TPAI-08",
            "rule_id": "OPA-TPAI-08-GEOFENCE-BREACH",
            "severity": "CRITICAL",
            "message": (
                f"Unapproved cross-border routing detected "
                f"({observed.get('observed_region')} vs approved {approved.get('approved_region')})."
            ),
        })

    if observed.get("vendor_breach_notice"):
        violations.append({
            "control_id": "TPAI-10",
            "rule_id": "OPA-TPAI-10-INCIDENT-CLOCK",
            "severity": "CRITICAL",
            "message": "Vendor security/data incident impacting Important Business Service; statutory clocks started.",
        })

    # Deterministic Decision Priority
    hit_controls = {v["control_id"] for v in violations}
    hit_rules = {v["rule_id"] for v in violations}
    if hit_controls & {"TPAI-06", "TPAI-08", "TPAI-10"}:
        decision = "FAILOVER_ACTIVE"
    elif hit_rules & BLOCK_PROMOTION_RULES:
        decision = "BLOCK_PROMOTION"
    elif violations:
        decision = "CONDITIONAL_HOLD"
    else:
        decision = "ALLOW"

    triggered_clocks: List[Dict[str, Any]] = []
    if decision == "FAILOVER_ACTIVE":
        triggered_clocks = [
            {
                "regime": "EU DORA Art. 19",
                "window_hours": 4,
                "detail": "Initial notification within 4h of classification (max 24h from awareness)",
            },
            {
                "regime": "US 12 CFR 53.3",
                "window_hours": 36,
                "detail": "Federal banking regulator notification within 36 hours",
            },
            {
                "regime": "India DPDP Rule 7 & NYDFS 500.17",
                "window_hours": 72,
                "detail": "Detailed breach report within 72 hours (plus without-delay initial alert)",
            },
        ]

    active_route = (
        approved.get("fallback_mode")
        if decision == "FAILOVER_ACTIVE"
        else app_bom.get("model_id")
    )

    return {
        "decision": decision,
        "violation_count": len(violations),
        "violations": violations,
        "requires_human_approval": decision == "BLOCK_PROMOTION",
        "active_route": active_route,
        "triggered_clocks": triggered_clocks,
        "evaluation_engine": "Local Parity Engine (Start OPA container for live Rego)",
    }


def evaluate_policy(approved: Dict[str, Any], observed: Dict[str, Any]) -> Dict[str, Any]:
    """Call live OPA server first; transparently fall back to local parity evaluator if OPA is offline."""
    try:
        resp = httpx.post(
            OPA_URL,
            json={"input": {"approved": approved, "observed": observed}},
            timeout=1.5,
        )
        if resp.status_code == 200 and "result" in resp.json():
            result = resp.json()["result"]
            result["violations"] = sorted(
                result.get("violations", []),
                key=lambda x: (x.get("control_id", ""), x.get("rule_id", "")),
            )
            result["triggered_clocks"] = sorted(
                result.get("triggered_clocks", []),
                key=lambda x: x.get("window_hours", 999),
            )
            result["evaluation_engine"] = "Open Policy Agent (Live Rego)"
            return result
    except Exception:
        pass

    return _evaluate_local_parity(approved, observed)
package tprm

import rego.v1

# --- TOGGLE 1: Feature Creep, Contracts & ML-BOM (TPAI-01, TPAI-04, TPAI-05) ---
violations contains v if {
    input.observed.embedded_ai_enabled == true
    input.approved.embedded_ai_enabled == false
    v := {
        "control_id": "TPAI-01",
        "rule_id": "OPA-TPAI-01-FEATURE-CREEP",
        "severity": "HIGH",
        "message": "Unassessed embedded GenAI feature activated mid-contract without risk-tier intake."
    }
}

violations contains v if {
    input.observed.clickthrough_overrides_msa == true
    v := {
        "control_id": "TPAI-04",
        "rule_id": "OPA-TPAI-04-CLICKTHROUGH",
        "severity": "HIGH",
        "message": "Dynamic click-through AI terms override negotiated MSA; precedence clause missing."
    }
}

violations contains v if {
    input.observed.zdr_no_training_attested == false
    v := {
        "control_id": "TPAI-04",
        "rule_id": "OPA-TPAI-04-NO-ZDR",
        "severity": "HIGH",
        "message": "Missing contractual Zero-Data-Retention / no-training attestation."
    }
}

violations contains v if {
    some sub in input.observed.aibom.subprocessors
    not sub in input.approved.aibom.subprocessors
    v := {
        "control_id": "TPAI-05",
        "rule_id": "OPA-TPAI-05-AIBOM-DELTA",
        "severity": "HIGH",
        "message": sprintf("Unvetted 4th-party sub-processor detected in ML-BOM: %s", [sub])
    }
}

violations contains v if {
    endswith(input.observed.aibom.model_id, ":latest")
    v := {
        "control_id": "TPAI-02",
        "rule_id": "OPA-TPAI-02-UNPINNED-ALIAS",
        "severity": "HIGH",
        "message": sprintf("Floating model alias detected (%s); dated snapshot pinning required.", [input.observed.aibom.model_id])
    }
}

# --- TOGGLE 2: Silent Model Swap, Drift, PII & HITL (TPAI-02, TPAI-03, TPAI-09) ---
violations contains v if {
    input.observed.provider_status == "HEALTHY"
    input.observed.canary.pass_cubed < 0.80
    v := {
        "control_id": "TPAI-02",
        "rule_id": "OPA-TPAI-02-DRIFT-CONSISTENCY",
        "severity": "CRITICAL",
        "message": sprintf("Canary pass^3 consistency dropped to %d%% (threshold >= 80%%) despite green uptime.", [round(input.observed.canary.pass_cubed * 100)])
    }
}

violations contains v if {
    input.observed.canary.critical_edge_failures > 0
    v := {
        "control_id": "TPAI-02",
        "rule_id": "OPA-TPAI-02-EDGE-REGRESSION",
        "severity": "CRITICAL",
        "message": sprintf("%d critical AML/credit edge-case behavior contracts failed on candidate model.", [input.observed.canary.critical_edge_failures])
    }
}

violations contains v if {
    input.observed.canary.pii_leak_detected == true
    v := {
        "control_id": "TPAI-03",
        "rule_id": "OPA-TPAI-03-PII-LEAK",
        "severity": "CRITICAL",
        "message": "Outbound synthetic PII pattern leaked past vendor safety filter; gateway redaction enforced."
    }
}

violations contains v if {
    input.observed.agent_scope.shared_static_key == true
    v := {
        "control_id": "TPAI-09",
        "rule_id": "OPA-TPAI-09-OVERPRIVILEGE",
        "severity": "HIGH",
        "message": "Agent attempted write action with broad static key; downgraded to action-bound human approval."
    }
}

# --- TOGGLE 3: Outage, Geo-Fence & Regulatory Clocks (TPAI-06, TPAI-08, TPAI-10) ---
violations contains v if {
    input.observed.provider_status == "OUTAGE"
    v := {
        "control_id": "TPAI-06",
        "rule_id": "OPA-TPAI-06-OUTAGE-FAILOVER",
        "severity": "CRITICAL",
        "message": "Primary 4th-party foundation model outage detected; automatic failover triggered."
    }
}

violations contains v if {
    input.observed.observed_region != input.approved.approved_region
    v := {
        "control_id": "TPAI-08",
        "rule_id": "OPA-TPAI-08-GEOFENCE-BREACH",
        "severity": "CRITICAL",
        "message": sprintf("Unapproved cross-border routing detected (%s vs approved %s).", [input.observed.observed_region, input.approved.approved_region])
    }
}

violations contains v if {
    input.observed.vendor_breach_notice == true
    v := {
        "control_id": "TPAI-10",
        "rule_id": "OPA-TPAI-10-INCIDENT-CLOCK",
        "severity": "CRITICAL",
        "message": "Vendor security/data incident impacting Important Business Service; statutory clocks started."
    }
}

# --- Deterministic Decision Priority ---
decision := "FAILOVER_ACTIVE" if {
    some v in violations
    v.control_id in {"TPAI-06", "TPAI-08", "TPAI-10"}
} else := "BLOCK_PROMOTION" if {
    some v in violations
    v.rule_id in {
        "OPA-TPAI-02-DRIFT-CONSISTENCY",
        "OPA-TPAI-02-EDGE-REGRESSION",
        "OPA-TPAI-03-PII-LEAK",
        "OPA-TPAI-09-OVERPRIVILEGE"
    }
} else := "CONDITIONAL_HOLD" if {
    count(violations) > 0
} else := "ALLOW"

requires_human_approval := true if {
    decision == "BLOCK_PROMOTION"
} else := false

active_route := input.approved.fallback_mode if {
    decision == "FAILOVER_ACTIVE"
} else := input.approved.aibom.model_id

triggered_clocks contains c if {
    decision == "FAILOVER_ACTIVE"
    c := {
        "regime": "EU DORA Art. 19",
        "window_hours": 4,
        "detail": "Initial notification within 4h of classification (max 24h from awareness)"
    }
}

triggered_clocks contains c if {
    decision == "FAILOVER_ACTIVE"
    c := {
        "regime": "US 12 CFR 53.3",
        "window_hours": 36,
        "detail": "Federal banking regulator notification within 36 hours"
    }
}

triggered_clocks contains c if {
    decision == "FAILOVER_ACTIVE"
    c := {
        "regime": "India DPDP Rule 7 & NYDFS 500.17",
        "window_hours": 72,
        "detail": "Detailed breach report within 72 hours (plus without-delay initial alert)"
    }
}

result := {
    "decision": decision,
    "violation_count": count(violations),
    "violations": violations,
    "requires_human_approval": requires_human_approval,
    "active_route": active_route,
    "triggered_clocks": triggered_clocks
}
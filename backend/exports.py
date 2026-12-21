from datetime import datetime, timezone
import html
import io
from typing import Any, Dict, List
import uuid

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _esc(text: Any) -> str:
    return html.escape(str(text or ""))


def build_oscal_bundle(
    controls_data: Dict[str, Any],
    vendors_data: Dict[str, Any],
    enriched_controls: List[Dict[str, Any]],
    fair_summary: Dict[str, Any],
    concentration: Dict[str, Any],
    state: Dict[str, Any],
) -> Dict[str, Any]:
    """Generate a NIST OSCAL 1.1.2-aligned Assessment Results JSON bundle for GRC ingestion."""
    now_iso = datetime.now(timezone.utc).isoformat()
    active_sim = state.get("last_simulation")
    audit_chain = state.get("audit_chain", [])

    findings = []
    for ctrl in enriched_controls:
        status = ctrl["live_status"]
        findings.append({
            "uuid": str(uuid.uuid5(uuid.NAMESPACE_DNS, f"vendorguard-{ctrl['id']}")),
            "title": f"{ctrl['id']}: {ctrl['title']}",
            "description": ctrl["whats_missing"] if status == "RED" else ctrl["continuous_control"],
            "target": {
                "type": "objective-id",
                "target-id": ctrl["id"],
                "status": {
                    "state": "not-satisfied" if status == "RED" else ("partially-satisfied" if status == "AMBER" else "satisfied"),
                    "reason": ctrl["residual_risk_note"],
                },
            },
            "props": [
                {"name": "automation-type", "value": ctrl["automation_type"]},
                {"name": "owner-role", "value": ctrl["owner_role"]},
                {"name": "fair-static-p50-cr", "value": str(ctrl["fair_calibration"]["static_p50_cr"])},
                {"name": "fair-continuous-p50-cr", "value": str(ctrl["fair_calibration"]["continuous_p50_cr"])},
                {"name": "evidence-artifact", "value": ctrl["evidence_artifact"]},
            ],
            "regulatory-crosswalk": ctrl["regulatory_mapping"],
        })

    return {
        "assessment-results": {
            "uuid": str(uuid.uuid4()),
            "metadata": {
                "title": "VendorGuard AI — Third-Party AI Continuous Control Assessment Bundle",
                "last-modified": now_iso,
                "version": controls_data["metadata"]["version"],
                "oscal-version": "1.1.2",
                "remarks": controls_data["metadata"]["calibration_note"],
            },
            "results": [
                {
                    "uuid": str(uuid.uuid4()),
                    "title": "Third-Party AI Control Plane Live Posture & Evidence Export",
                    "start": now_iso,
                    "props": [
                        {"name": "target-grc-connectors", "value": "ServiceNow AI Control Tower, Credo AI, RSA Archer, IBM OpenPages"},
                        {"name": "fourth-party-top-model", "value": concentration["top_model_family"]},
                        {"name": "fourth-party-concentration-pct", "value": str(concentration["concentration_pct"])},
                        {"name": "portfolio-static-ale-p50-cr", "value": str(fair_summary["static_p50_cr"])},
                        {"name": "portfolio-continuous-ale-p50-cr", "value": str(fair_summary["continuous_p50_cr"])},
                        {"name": "portfolio-exposure-reduction-pct", "value": str(fair_summary["reduction_pct"])},
                    ],
                    "active-simulation": active_sim,
                    "open-exceptions": vendors_data.get("open_exceptions", []),
                    "findings": findings,
                    "hash-chained-audit-trail": audit_chain,
                }
            ],
        }
    }


def build_board_pdf(
    controls_data: Dict[str, Any],
    vendors_data: Dict[str, Any],
    enriched_controls: List[Dict[str, Any]],
    fair_summary: Dict[str, Any],
    concentration: Dict[str, Any],
    state: Dict[str, Any],
) -> bytes:
    """Generate a crisp Executive Board Provision 29 / RBI / MAS Assurance Summary PDF."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=14 * mm,
        rightMargin=14 * mm,
        topMargin=12 * mm,
        bottomMargin=12 * mm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "BannerTitle", parent=styles["Heading1"], fontSize=14, leading=17, textColor=colors.white
    )
    sub_style = ParagraphStyle(
        "BannerSub", parent=styles["Normal"], fontSize=8.5, leading=11, textColor=colors.HexColor("#CBD5E1")
    )
    h2_style = ParagraphStyle(
        "SecHead", parent=styles["Heading2"], fontSize=10.5, leading=13, textColor=colors.HexColor("#0F172A"), spaceBefore=8, spaceAfter=4
    )
    body_style = ParagraphStyle(
        "BodySmall", parent=styles["Normal"], fontSize=8, leading=10.5, textColor=colors.HexColor("#1E293B")
    )
    cell_style = ParagraphStyle(
        "Cell", parent=styles["Normal"], fontSize=7.2, leading=9.2, textColor=colors.HexColor("#0F172A")
    )
    cell_bold = ParagraphStyle(
        "CellBold", parent=cell_style, fontName="Helvetica-Bold"
    )

    now_str = datetime.now(timezone.utc).strftime("%d %b %Y %H:%M UTC")
    active_sim = state.get("last_simulation")
    audit_chain = state.get("audit_chain", [])
    latest_hash = audit_chain[-1]["event_hash"][:24] + "..." if audit_chain else "GENESIS-BASELINE"

    green_cnt = sum(1 for c in enriched_controls if c["live_status"] == "GREEN")
    amber_cnt = sum(1 for c in enriched_controls if c["live_status"] == "AMBER")
    red_cnt = sum(1 for c in enriched_controls if c["live_status"] == "RED")

    story = []

    # Dark executive header banner
    banner_data = [[
        Paragraph(
            "<b>VendorGuard AI — Board Material Controls &amp; Third-Party AI Assurance Summary</b><br/>"
            "<font size='8' color='#CBD5E1'>Aligned to UK Provision 29, FCA PS26/2, RBI RAAI/MRM (Dec 2026), DPDP &amp; MAS AIRG | Generated: "
            f"{_esc(now_str)}</font>",
            title_style,
        )
    ]]
    banner = Table(banner_data, colWidths=[182 * mm])
    banner.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#0F172A")),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ]))
    story.append(banner)
    story.append(Spacer(1, 5))

    story.append(Paragraph(
        f"<i>Disclaimer: {_esc(controls_data['metadata']['calibration_note'])}</i>",
        ParagraphStyle("Disc", parent=body_style, fontSize=7, textColor=colors.HexColor("#475569")),
    ))
    story.append(Spacer(1, 6))

    # Executive KPI strip
    kpi_data = [
        [
            Paragraph("<b>Material Controls Status</b>", cell_bold),
            Paragraph("<b>4th-Party Concentration</b>", cell_bold),
            Paragraph("<b>FAIR Static ALE (P50)</b>", cell_bold),
            Paragraph("<b>FAIR Continuous ALE (P50)</b>", cell_bold),
        ],
        [
            Paragraph(f"Operating Effectively: <b>{green_cnt}</b><br/>Residual Amber: <b>{amber_cnt}</b> | Active Breach: <b>{red_cnt}</b>", cell_style),
            Paragraph(f"<b>{concentration['concentration_pct']}%</b> of Tier-1 AI vendors share <b>{_esc(concentration['top_model_family'])}</b>", cell_style),
            Paragraph(f"<b>Rs. {fair_summary['static_p50_cr']:.1f} Cr/yr</b><br/>(P90: Rs. {fair_summary['static_p90_cr']:.1f} Cr)", cell_style),
            Paragraph(f"<b>Rs. {fair_summary['continuous_p50_cr']:.1f} Cr/yr</b><br/>(-{fair_summary['reduction_pct']:.1f}% exposure reduction)", cell_style),
        ],
    ]
    kpi_table = Table(kpi_data, colWidths=[48 * mm, 48 * mm, 43 * mm, 43 * mm])
    kpi_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F1F5F9")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(kpi_table)

    # Active Event Box
    story.append(Paragraph("1. Current Control Plane Posture &amp; Active Event", h2_style))
    if active_sim:
        pol = active_sim["policy_result"]
        story.append(Paragraph(
            f"<b>Active Replay Event:</b> {_esc(active_sim['fixture_label'])} on <b>{_esc(active_sim['vendor_name'])}</b> "
            f"({ _esc(active_sim['business_service']) }) | <b>Policy Decision:</b> {_esc(pol['decision'])} "
            f"| <b>Engine:</b> {_esc(pol['evaluation_engine'])}<br/>"
            f"<b>Static Blind Spot Exposed:</b> {_esc(active_sim['static_blind_spot'])}<br/>"
            f"<b>Active Route / Containment:</b> {_esc(pol['active_route'])} "
            f"| <b>Violations Caught:</b> {pol['violation_count']}",
            body_style,
        ))
    else:
        story.append(Paragraph(
            "<b>Posture:</b> Steady-state baseline. 9 of 10 continuous controls are operating effectively; "
            "1 control (<b>TPAI-07</b>) carries Board-visible intentional Amber residual risk due to uninspectable black-box vendor weights.",
            body_style,
        ))

    # 10-Control Provision 29 Declaration Table
    story.append(Paragraph("2. Material Controls Declaration Matrix (TPAI-01 to TPAI-10)", h2_style))
    tbl_rows = [[
        Paragraph("<b>ID</b>", cell_bold),
        Paragraph("<b>Third-Party AI Risk</b>", cell_bold),
        Paragraph("<b>Status</b>", cell_bold),
        Paragraph("<b>FAIR P50 (Rs. Cr)</b>", cell_bold),
        Paragraph("<b>Primary India / UK / APAC Clauses</b>", cell_bold),
    ]]
    status_colors = {
        "GREEN": colors.HexColor("#DCFCE7"),
        "AMBER": colors.HexColor("#FEF3C7"),
        "RED": colors.HexColor("#FEE2E2"),
    }
    row_styles = [
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 3.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]
    # Make header text white explicitly
    tbl_rows[0] = [
        Paragraph("<font color='white'><b>ID</b></font>", cell_bold),
        Paragraph("<font color='white'><b>Third-Party AI Risk</b></font>", cell_bold),
        Paragraph("<font color='white'><b>Status</b></font>", cell_bold),
        Paragraph("<font color='white'><b>FAIR P50 (Rs. Cr)</b></font>", cell_bold),
        Paragraph("<font color='white'><b>India / UK / APAC Regulatory Anchors</b></font>", cell_bold),
    ]

    for idx, c in enumerate(enriched_controls, start=1):
        fc = c["fair_calibration"]
        reg_summary = f"IN: {c['regulatory_mapping']['INDIA']} | UK: {c['regulatory_mapping']['UK']}"
        tbl_rows.append([
            Paragraph(f"<b>{_esc(c['id'])}</b>", cell_style),
            Paragraph(_esc(c["title"]), cell_style),
            Paragraph(f"<b>{_esc(c['live_status'])}</b>", cell_style),
            Paragraph(f"{fc['static_p50_cr']:.1f} to {fc['continuous_p50_cr']:.1f}", cell_style),
            Paragraph(_esc(reg_summary), cell_style),
        ])
        row_styles.append(("BACKGROUND", (2, idx), (2, idx), status_colors.get(c["live_status"], colors.white)))

    ctrl_table = Table(tbl_rows, colWidths=[16 * mm, 46 * mm, 16 * mm, 24 * mm, 80 * mm], repeatRows=1)
    ctrl_table.setStyle(TableStyle(row_styles))
    story.append(ctrl_table)

    # Open Exceptions & Residual Risk
    story.append(Paragraph("3. Time-Boxed Exceptions &amp; Residual Risk for Board Acceptance", h2_style))
    for exc in vendors_data.get("open_exceptions", []):
        story.append(Paragraph(
            f"<b>{_esc(exc['exception_id'])} ({_esc(exc['control_id'])} / {_esc(exc['vendor_id'])}):</b> "
            f"{_esc(exc['summary'])} | <b>Approver:</b> {_esc(exc['approved_by'])} "
            f"| <b>Auto-Expiry:</b> {exc['expires_in_days']} days.",
            body_style,
        ))

    story.append(Spacer(1, 6))
    story.append(Paragraph(
        f"<b>Tamper-Evident Audit Chain Head (SHA-256):</b> {_esc(latest_hash)} "
        f"| <b>Total Logged Events:</b> {len(audit_chain)} "
        f"| <b>GRC Upstream Target:</b> ServiceNow AI Control Tower / Credo AI / Archer (via OSCAL JSON)",
        ParagraphStyle("Foot", parent=body_style, fontSize=7.2, textColor=colors.HexColor("#334155")),
    ))

    doc.build(story)
    return buf.getvalue()


def build_legal_brief(
    controls_data: Dict[str, Any],
    vendors_data: Dict[str, Any],
    state: Dict[str, Any],
) -> str:
    """Generate a Vendor Legal & Procurement Gap Brief in Markdown."""
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    active_sim = state.get("last_simulation")

    lines = [
        "# Vendor Legal & Procurement AI Gap Brief",
        f"**Generated:** {now_str}  ",
        "**Prepared By:** VendorGuard AI Third-Party Risk Control Plane (Synthetic BFSI Fixture)",
        "",
        "---",
        "",
    ]

    if active_sim:
        pol = active_sim["policy_result"]
        diff = active_sim["aibom_diff"]
        lines.extend([
            f"## Triggered Vendor Event: {active_sim['fixture_label']}",
            f"- **Vendor:** {active_sim['vendor_name']} (`{active_sim['vendor_id']}`)",
            f"- **Impacted Banking Service:** {active_sim['business_service']}",
            f"- **Automated Policy Decision:** `{pol['decision']}` ({pol['evaluation_engine']})",
            f"- **Active Route / Containment:** `{pol['active_route']}`",
            "",
            "### Observed ML-BOM & Posture Deltas",
            f"- **Model ID:** `{diff['approved_model_id']}` -> `{diff['observed_model_id']}` (Changed: `{diff['model_id_changed']}`)",
            f"- **Processing Region:** `{diff['approved_region']}` -> `{diff['observed_region']}` (Changed: `{diff['region_changed']}`)",
            f"- **Unvetted 4th-Party Sub-Processors Added:** {', '.join(diff['added_subprocessors']) or 'None'}",
            f"- **Click-Through Terms Override MSA:** `{diff['clickthrough_conflict']}`",
            f"- **Missing ZDR / No-Training Attestation:** `{diff['zdr_missing']}`",
            "",
            "### Policy Violations Requiring Legal / Procurement Remediation",
        ])
        for v in pol.get("violations", []):
            lines.append(f"- **[{v['control_id']} / {v['rule_id']}] ({v['severity']}):** {v['message']}")

        redlines = active_sim.get("legal_redline_gaps", [])
        if redlines:
            lines.extend(["", "### Mandatory AI Addendum Redlines Before Releasing Hold"])
            for idx, r in enumerate(redlines, start=1):
                lines.append(f"{idx}. {r}")
    else:
        lines.extend([
            "## Baseline Portfolio Legal Posture",
            "No active vendor breach or feature-creep hold is currently triggered. Trigger Simulation 1, 2, or 3 in the Simulation Lab to populate incident-specific contract redlines.",
            "",
            "### Active Time-Boxed Exceptions",
        ])
        for exc in vendors_data.get("open_exceptions", []):
            lines.append(
                f"- **{exc['exception_id']} ({exc['control_id']} — {exc['vendor_id']}):** "
                f"{exc['summary']} *(Approved by {exc['approved_by']}; expires in {exc['expires_in_days']} days)*"
            )

    lines.extend([
        "",
        "---",
        "### Multi-Regulatory Clauses Anchoring This Brief",
        "- **India:** RBI RAAI Guidance (Dec 2026), RBI MRM Guidance (para 3, 47, 54), DPDP Rules 6, 7 & 8(3)",
        "- **UK:** FCA/PRA PS26/2 (material third-party register & change notice), UK Provision 29",
        "- **APAC:** MAS AI Risk Management Guidelines (Oct 2026) — Third-Party AI Accountability",
        "- **US / EU:** BPI AI Contract Guidance (Dec 2026), OCC Bulletin 2026-54, NYDFS Part 500, EU DORA Art. 28 & 30",
    ])

    return "\n".join(lines) + "\n"
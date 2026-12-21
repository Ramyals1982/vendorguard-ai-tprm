import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Play,
  RotateCcw,
  Scale,
  ShieldCheck,
  UserCheck,
  Zap,
} from "lucide-react";
import { resetSimulation, runSimulation, submitHitlDecision } from "../api";

const DECISION_STYLES = {
  CONDITIONAL_HOLD: { bg: "bg-amber-950 border-amber-700 text-amber-100", pill: "bg-amber-500 text-slate-950", label: "CONDITIONAL HOLD" },
  BLOCK_PROMOTION: { bg: "bg-rose-950 border-rose-700 text-rose-100", pill: "bg-rose-500 text-white", label: "PROMOTION BLOCKED" },
  FAILOVER_ACTIVE: { bg: "bg-rose-950 border-rose-700 text-rose-100", pill: "bg-amber-400 text-slate-950", label: "FAILOVER ACTIVE" },
  ALLOW: { bg: "bg-emerald-950 border-emerald-700 text-emerald-100", pill: "bg-emerald-500 text-slate-950", label: "ALLOW" },
};

export default function SimulationLabTab({ dashboard, onRefresh, onOpenExports }) {
  const [busyId, setBusyId] = useState(null);
  const [hitlBusy, setHitlBusy] = useState(false);
  const [error, setError] = useState("");

  const sim = dashboard.last_simulation;
  const fixtures = dashboard.available_fixtures || [];
  const decStyle = sim ? DECISION_STYLES[sim.policy_result.decision] || DECISION_STYLES.CONDITIONAL_HOLD : null;

  async function handleTrigger(fixtureId) {
    try {
      setBusyId(fixtureId);
      setError("");
      await runSimulation(fixtureId);
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleReset() {
    try {
      setBusyId("reset");
      setError("");
      await resetSimulation();
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleHitlApprove() {
    try {
      setHitlBusy(true);
      setError("");
      await submitHitlDecision({
        approver_name: "VP Credit Risk & Model Validation Lead",
        action: "APPROVE_ROLLBACK_AND_REVOKE_STATIC_KEY",
        notes: "Pinned snapshot restored; broad static key revoked and replaced with task-scoped token.",
      });
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setHitlBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Before-vs-After Live Simulation Lab (Deterministic Replay Fixtures)</h2>
            <p className="text-xs text-slate-500 mt-0.5">Contrast a legacy static TPRM portal ("False Green") against live policy-as-code enforcement.</p>
          </div>
          {sim && (
            <button onClick={handleReset} disabled={busyId !== null} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" /> Reset to Baseline
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {fixtures.map((f) => {
            const isActive = dashboard.active_fixture === f.id;
            const isRunning = busyId === f.id;
            return (
              <button
                key={f.id}
                onClick={() => handleTrigger(f.id)}
                disabled={busyId !== null}
                className={`text-left p-4 rounded-xl border transition cursor-pointer ${
                  isActive ? "bg-slate-900 text-white border-slate-900 shadow-md" : "bg-slate-50 hover:bg-sky-50 text-slate-900 border-slate-200 hover:border-sky-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{f.label}</span>
                  <Play className={`w-4 h-4 shrink-0 ${isActive ? "text-sky-400" : "text-slate-400"} ${isRunning ? "animate-pulse" : ""}`} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {f.impacted_controls.map((cid) => (
                    <span key={cid} className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${isActive ? "bg-sky-500/20 text-sky-300 border border-sky-400/30" : "bg-white text-slate-700 border border-slate-200"}`}>
                      {cid}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">{error}</div>}
      </div>

      {!sim ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center space-y-2">
          <Activity className="w-8 h-8 text-sky-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900">Select a Replay Fixture Above to Start the 3-Minute Demo</h3>
          <p className="text-xs text-slate-500 max-w-xl mx-auto">Runs offline against your deterministic policy engine, updates Tab 1 statuses, flags AIBOM drift in Tab 3, and stamps a SHA-256 hash into Tab 4 exports.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* LEFT PANEL: Legacy Static Bank Control */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Left View · Today's Static Bank Control</span>
                  <h3 className="text-sm font-bold text-slate-900 mt-0.5">{sim.vendor_name}</h3>
                  <p className="text-xs text-slate-500">{sim.business_service}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <CheckCircle2 className="w-4 h-4" /> {sim.static_portal_view.ddq_status}
                </span>
              </div>

              <div className="p-5 space-y-4 flex-1">
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-slate-500">Annual DDQ</div>
                    <div className="font-bold text-emerald-800 mt-0.5">Passed</div>
                    <div className="text-[11px] text-slate-500">Due in {sim.static_portal_view.next_review_days}d</div>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-slate-500">Assurance</div>
                    <div className="font-bold text-emerald-800 mt-0.5">Valid</div>
                    <div className="text-[11px] text-slate-500 truncate">{sim.static_portal_view.soc2_status}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-slate-500">API Uptime</div>
                    <div className="font-bold text-emerald-800 mt-0.5">{sim.static_portal_view.uptime_pct}%</div>
                    <div className="text-[11px] text-slate-500">SLA Green</div>
                  </div>
                </div>

                <div className="rounded-xl p-4 bg-amber-50 border border-amber-300 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-700" /> False-Green Blind Spot (What Static TPRM Misses)
                  </div>
                  <p className="text-xs text-amber-950 leading-relaxed">{sim.static_blind_spot}</p>
                </div>

                {sim.fixture_id === "model_drift" ? (
                  <div className="rounded-xl p-4 bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">Why Aggregate Averages Lie (Canary Telemetry)</div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 rounded bg-white border border-slate-200">
                        <div className="text-slate-500">Aggregate Acc.</div>
                        <div className="font-bold text-slate-900 mt-0.5">92% → {Math.round(sim.observed.canary.aggregate_accuracy * 100)}%</div>
                        <div className="text-[10px] text-emerald-700">Looks acceptable</div>
                      </div>
                      <div className="p-2.5 rounded bg-rose-50 border border-rose-200">
                        <div className="text-rose-700">pass^3 Consistency</div>
                        <div className="font-bold text-rose-800 mt-0.5">90% → {Math.round(sim.observed.canary.pass_cubed * 100)}%</div>
                        <div className="text-[10px] text-rose-700">Threshold ≥ 80%</div>
                      </div>
                      <div className="p-2.5 rounded bg-rose-50 border border-rose-200">
                        <div className="text-rose-700">Critical Contracts</div>
                        <div className="font-bold text-rose-800 mt-0.5">{sim.observed.canary.critical_edge_failures} Failed</div>
                        <div className="text-[10px] text-rose-700">PII Leak Detected</div>
                      </div>
                    </div>
                    {sim.observed.canary.failed_contracts && (
                      <ul className="space-y-1 text-xs text-rose-900 pt-1">
                        {sim.observed.canary.failed_contracts.map((fc, idx) => (
                          <li key={idx} className="font-mono text-[11px] bg-rose-50 px-2.5 py-1.5 rounded border border-rose-200">✕ {fc}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl p-4 bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div className="font-bold text-slate-700 uppercase tracking-wider">Observed vs. Approved Posture Delta</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2.5 rounded bg-white border border-slate-200">
                        <div className="text-slate-500">Model Snapshot</div>
                        <div className="font-mono text-[11px] text-slate-900 mt-0.5 break-all">
                          {sim.aibom_diff.approved_model_id} → <span className={sim.aibom_diff.model_id_changed ? "text-rose-700 font-bold" : ""}>{sim.aibom_diff.observed_model_id}</span>
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-white border border-slate-200">
                        <div className="text-slate-500">Processing Region</div>
                        <div className="font-mono text-[11px] text-slate-900 mt-0.5">
                          {sim.aibom_diff.approved_region} → <span className={sim.aibom_diff.region_changed ? "text-rose-700 font-bold" : ""}>{sim.aibom_diff.observed_region}</span>
                        </div>
                      </div>
                    </div>
                    {sim.aibom_diff.added_subprocessors.length > 0 && (
                      <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-900">
                        <strong>New Unvetted 4th-Party Sub-Processor:</strong> {sim.aibom_diff.added_subprocessors.join(", ")}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT PANEL: Continuous Control Plane */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
              <div className={`px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2 ${decStyle.bg}`}>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">Right View · Continuous Control Plane</span>
                  <div className="text-xs opacity-90 mt-0.5">Engine: <span className="font-semibold">{sim.policy_result.evaluation_engine}</span></div>
                </div>
                <span className={`px-3 py-1.5 rounded-full text-xs font-extrabold tracking-wide ${decStyle.pill}`}>{decStyle.label}</span>
              </div>

              <div className="p-5 space-y-4 flex-1">
                <div className="rounded-lg bg-slate-900 text-slate-100 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2"><Zap className="w-4 h-4 text-sky-400 shrink-0" /><span className="text-slate-400">Active Route / Containment:</span></div>
                  <span className="font-mono font-bold text-emerald-300">{sim.policy_result.active_route}</span>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Deterministic Policy Rules Tripped ({sim.policy_result.violation_count})</div>
                  {sim.policy_result.violations.map((v, i) => (
                    <div key={i} className="rounded-lg p-3 bg-rose-50 border border-rose-200 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-rose-900">{v.control_id} · {v.rule_id}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-200 text-rose-900">{v.severity}</span>
                      </div>
                      <p className="text-slate-800">{v.message}</p>
                    </div>
                  ))}
                </div>

                {sim.legal_redline_gaps?.length > 0 && (
                  <div className="rounded-xl p-4 bg-sky-50 border border-sky-200 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-900"><Scale className="w-4 h-4 text-sky-700" /> Auto-Generated Legal / Procurement Redlines</div>
                    <ul className="space-y-1 text-xs text-slate-800 list-disc pl-4">
                      {sim.legal_redline_gaps.map((gap, idx) => <li key={idx}>{gap}</li>)}
                    </ul>
                  </div>
                )}

                {sim.hitl_approval_card && (
                  <div className="rounded-xl p-4 bg-amber-50 border border-amber-300 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-950"><UserCheck className="w-4 h-4 text-amber-700" /> Action-Bound Human Approval Gate (TPAI-09)</span>
                      {sim.hitl_resolved && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">ROLLBACK APPROVED</span>}
                    </div>
                    <div className="font-mono text-[11px] bg-slate-900 text-amber-300 px-3 py-2 rounded-lg break-all">Raw Action: {sim.hitl_approval_card.action_requested}</div>
                    <p className="text-xs text-slate-800"><strong>Blast Radius:</strong> {sim.hitl_approval_card.blast_radius}</p>
                    <p className="text-xs text-slate-700"><strong>Required Approver:</strong> {sim.hitl_approval_card.required_approver}</p>
                    {!sim.hitl_resolved ? (
                      <button onClick={handleHitlApprove} disabled={hitlBusy} className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer">
                        <Lock className="w-3.5 h-3.5 text-emerald-400" /> {hitlBusy ? "Recording Sign-Off..." : "Approve Rollback to Pinned Snapshot & Revoke Static Key"}
                      </button>
                    ) : (
                      <div className="text-xs text-emerald-800 font-semibold flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Human override signed and chained into the audit trail.</div>
                    )}
                  </div>
                )}

                {sim.policy_result.triggered_clocks?.length > 0 && (
                  <div className="rounded-xl p-4 bg-rose-50 border border-rose-200 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-900"><Clock className="w-4 h-4 text-rose-700" /> Statutory Incident Clocks Started (IBS Tolerance: {sim.impact_tolerance_hours}h)</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {sim.policy_result.triggered_clocks.map((clk, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-white border border-rose-200 text-xs">
                          <div className="font-bold text-rose-700 text-base">{clk.window_hours}h Window</div>
                          <div className="font-semibold text-slate-900 mt-0.5">{clk.regime}</div>
                          <div className="text-[11px] text-slate-500 mt-1 leading-snug">{clk.detail}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">FAIR Financial Exposure Impact ({sim.impacted_controls.join(", ")})</div>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-sm text-slate-400">Static: <strong className="line-through text-rose-300">₹{sim.fair_impact.static_p50_cr} Cr/yr</strong></span>
                <ArrowRight className="w-4 h-4 text-sky-400" />
                <span className="text-sm text-slate-200">Continuous: <strong className="text-emerald-400 text-lg">₹{sim.fair_impact.continuous_p50_cr} Cr/yr</strong></span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">-{sim.fair_impact.reduction_pct}% (₹{sim.fair_impact.avoided_p50_cr} Cr avoided)</span>
              </div>
              {sim.audit_event && <div className="text-[11px] text-slate-400 font-mono">SHA-256 Chain Event #{sim.audit_event.seq}: {sim.audit_event.event_hash.slice(0, 32)}...</div>}
            </div>
            <button onClick={onOpenExports} className="px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-2 cursor-pointer">
              <FileText className="w-4 h-4" /> Export Board PDF & OSCAL Evidence
            </button>
          </div>
        </>
      )}
    </div>
  );
}
// END OF FILE
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Info,
  Layers,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

const LENS_PRESETS = [
  { key: "DEFAULT_GCC", label: "India + UK + APAC (Default)", codes: ["INDIA", "UK", "APAC"] },
  { key: "ALL", label: "All 6 Regimes", codes: ["INDIA", "UK", "APAC", "US", "EU", "STANDARDS"] },
  { key: "INDIA", label: "India: RBI & DPDP", codes: ["INDIA"] },
  { key: "UK", label: "UK: PS26/2 & Prov 29", codes: ["UK"] },
  { key: "APAC", label: "APAC: MAS AIRG", codes: ["APAC"] },
  { key: "US", label: "US: OCC & NYDFS", codes: ["US"] },
  { key: "EU", label: "EU: DORA & AI Act", codes: ["EU"] },
  { key: "STANDARDS", label: "ISO & NIST", codes: ["STANDARDS"] },
];

function StatusBadge({ status }) {
  const styles = {
    GREEN: "bg-emerald-50 text-emerald-700 border-emerald-200",
    AMBER: "bg-amber-50 text-amber-800 border-amber-200",
    RED: "bg-rose-50 text-rose-700 border-rose-200",
  };
  const labels = {
    GREEN: "PASSING",
    AMBER: "RESIDUAL AMBER",
    RED: "ACTIVE BREACH",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
        styles[status] || styles.GREEN
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === "RED"
            ? "bg-rose-600 animate-pulse"
            : status === "AMBER"
            ? "bg-amber-500"
            : "bg-emerald-500"
        }`}
      />
      {labels[status] || status}
    </span>
  );
}

export default function ControlTowerTab({ dashboard }) {
  const [activeLensKey, setActiveLensKey] = useState("DEFAULT_GCC");
  const [selectedControl, setSelectedControl] = useState(null);
  const [showFairInfo, setShowFairInfo] = useState(false);

  const { kris, controls, regulatory_lenses, open_exceptions, metadata } = dashboard;
  const activePreset = LENS_PRESETS.find((p) => p.key === activeLensKey) || LENS_PRESETS[0];

  return (
    <div className="space-y-6">
      {/* Connector Strip: Makes clear this feeds into ServiceNow / Credo AI / Archer */}
      <div className="bg-slate-900 text-slate-100 rounded-xl px-5 py-3.5 border border-slate-800 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="uppercase tracking-wider font-semibold text-sky-400">
            Last-Mile GRC Architecture
          </span>
          <div className="flex flex-wrap items-center gap-2 text-slate-200">
            <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 font-medium">
              3rd-Party Vendor AI / SaaS
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-sky-400" />
            <span className="px-2.5 py-1 rounded bg-sky-950 border border-sky-700 text-sky-200 font-semibold">
              Continuous Gate (OPA + ML-BOM + Canary)
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-sky-400" />
            <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 font-medium">
              FAIR + OSCAL Evidence Engine
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-sky-400" />
            <span className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-700 text-emerald-200 font-medium">
              Existing GRC (ServiceNow / Credo AI / Archer) + Board PDF
            </span>
          </div>
        </div>
      </div>

      {/* Top 4 Executive KRI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Continuous Controls Health */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Continuous Controls</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {kris.controls_green}/10
            </span>
            <span className="text-xs font-medium text-slate-500">Operating Effectively</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-medium">
              {kris.controls_amber} Residual Amber
            </span>
            <span
              className={`px-2 py-0.5 rounded border font-medium ${
                kris.controls_red > 0
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-slate-50 text-slate-500 border-slate-200"
              }`}
            >
              {kris.controls_red} Active Breach
            </span>
          </div>
        </div>

        {/* Card 2: 4th-Party Concentration */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>4th-Party Concentration</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-amber-700">
              {kris.concentration.concentration_pct}%
            </span>
            <span className="text-xs font-medium text-slate-500">
              ({kris.concentration.top_vendor_count} of {kris.concentration.total_vendors} Tier-1 Vendors)
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-600">
            Shared underlying family:{" "}
            <span className="font-semibold text-slate-900">
              {kris.concentration.top_model_family}
            </span>
          </p>
        </div>

        {/* Card 3: FAIR Financial Exposure with Clickable Assumptions Popover */}
        <div className="relative bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>FAIR Annualised Exposure</span>
            <button
              onClick={() => setShowFairInfo((prev) => !prev)}
              className="inline-flex items-center gap-1 text-sky-700 hover:text-sky-900 font-semibold cursor-pointer"
              title="Inspect FAIR assumptions and calibration"
            >
              <Info className="w-3.5 h-3.5" />
              Assumptions
            </button>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-lg font-semibold text-slate-400 line-through">
              ₹{kris.fair_portfolio.static_p50_cr} Cr
            </span>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <span className="text-2xl font-bold text-emerald-700">
              ₹{kris.fair_portfolio.continuous_p50_cr} Cr
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600">
            <span className="font-semibold text-emerald-700">
              -{kris.fair_portfolio.reduction_pct}% exposure reduction
            </span>{" "}
            (P50) · P90: ₹{kris.fair_portfolio.static_p90_cr} → ₹{kris.fair_portfolio.continuous_p90_cr} Cr
          </p>

          {showFairInfo && (
            <div className="absolute right-0 top-12 z-30 w-80 bg-slate-900 text-slate-100 rounded-xl p-4 shadow-xl border border-slate-700 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sky-300">FAIR Calibration & Formula</span>
                <button
                  onClick={() => setShowFairInfo(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="font-mono text-[11px] bg-slate-800 px-2 py-1.5 rounded text-emerald-300">
                ALE = (TEF × Vulnerability) × Loss Magnitude
              </p>
              <p className="text-slate-300 leading-relaxed">{metadata.calibration_note}</p>
              <p className="text-[11px] text-amber-300">
                Synthetic BFSI Calibration — designed to recalibrate directly against a bank's internal loss-event ledger.
              </p>
            </div>
          )}
        </div>

        {/* Card 4: Time-Boxed Exceptions */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Time-Boxed Exceptions</span>
            <Clock className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">{kris.open_exceptions}</span>
            <span className="text-xs font-medium text-slate-500">Active Waiver</span>
          </div>
          {open_exceptions[0] && (
            <p className="mt-2.5 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">{open_exceptions[0].control_id}</span>{" "}
              ({open_exceptions[0].exception_id}) · Auto-expires in{" "}
              <span className="font-semibold text-amber-700">
                {open_exceptions[0].expires_in_days} days
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Regulatory Lens Bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-700" />
            <span className="text-sm font-semibold text-slate-900">
              Regulatory Lens (Test Once, Evidence Across Regimes)
            </span>
          </div>
          <span className="text-xs text-slate-500">
            Click any risk row below to open the Static vs. Continuous Gap Drawer
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {LENS_PRESETS.map((preset) => {
            const active = preset.key === activeLensKey;
            return (
              <button
                key={preset.key}
                onClick={() => setActiveLensKey(preset.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                  active
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
          {activePreset.codes.map((code) => (
            <span key={code}>
              <strong className="text-slate-700">{code}:</strong> {regulatory_lenses[code]?.status}
            </span>
          ))}
        </div>
      </div>

      {/* TPAI-01 to TPAI-10 Register Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Top 10 Third-Party AI Risk Register (TPAI-01 to TPAI-10)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              TPAI-07 intentionally remains Amber to reflect realistic Board-visible residual risk on proprietary vendor weights.
            </p>
          </div>
          <span className="text-xs font-medium text-sky-700 bg-sky-50 px-2.5 py-1 rounded-md border border-sky-200">
            Showing {activePreset.codes.length} Regulatory Regime{activePreset.codes.length > 1 ? "s" : ""}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 w-24">ID</th>
                <th className="py-3 px-4">Third-Party AI Risk & Owner</th>
                <th className="py-3 px-4 w-36">Status</th>
                <th className="py-3 px-4 w-40">Control Mode</th>
                <th className="py-3 px-4 w-40">FAIR P50 (₹ Cr)</th>
                <th className="py-3 px-4">Mapped Regulatory Clauses ({activePreset.codes.join(" / ")})</th>
                <th className="py-3 px-4 w-24 text-right">Gap View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {controls.map((ctrl) => (
                <tr
                  key={ctrl.id}
                  onClick={() => setSelectedControl(ctrl)}
                  className="hover:bg-sky-50/50 transition cursor-pointer group"
                >
                  <td className="py-3.5 px-4 align-top font-mono text-xs font-bold text-slate-900">
                    {ctrl.id}
                  </td>
                  <td className="py-3.5 px-4 align-top">
                    <div className="font-semibold text-slate-900 group-hover:text-sky-800">
                      {ctrl.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {ctrl.category} · {ctrl.owner_role}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 align-top">
                    <StatusBadge status={ctrl.live_status} />
                  </td>
                  <td className="py-3.5 px-4 align-top text-xs text-slate-700 font-medium">
                    {ctrl.automation_type}
                  </td>
                  <td className="py-3.5 px-4 align-top text-xs whitespace-nowrap">
                    <span className="text-slate-400 line-through">
                      ₹{ctrl.fair_calibration.static_p50_cr}
                    </span>{" "}
                    <span className="text-slate-400">→</span>{" "}
                    <span className="font-bold text-emerald-700">
                      ₹{ctrl.fair_calibration.continuous_p50_cr} Cr
                    </span>
                  </td>
                  <td className="py-3.5 px-4 align-top text-xs text-slate-600 space-y-1">
                    {activePreset.codes.map((code) => (
                      <div key={code} className="leading-snug">
                        <span className="font-semibold text-slate-800">{code}:</span>{" "}
                        {ctrl.regulatory_mapping[code]}
                      </div>
                    ))}
                  </td>
                  <td className="py-3.5 px-4 align-top text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 group-hover:translate-x-0.5 transition">
                      Inspect
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right-Hand Slide-Out 3-Card Gap Drawer */}
      {selectedControl && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]">
          <div className="w-full max-w-xl bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="sticky top-0 bg-slate-900 text-white px-6 py-5 flex items-start justify-between gap-4 z-10">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30">
                    {selectedControl.id}
                  </span>
                  <StatusBadge status={selectedControl.live_status} />
                </div>
                <h3 className="text-lg font-bold mt-2 leading-snug">{selectedControl.title}</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Owner: {selectedControl.owner_role} · {selectedControl.automation_type}
                </p>
              </div>
              <button
                onClick={() => setSelectedControl(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 flex-1">
              {/* Card 1: Current Static Control */}
              <div className="rounded-xl p-4 bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  1. What Banks Have Today (Static Control)
                </div>
                <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
                  {selectedControl.static_control}
                </p>
              </div>

              {/* Card 2: What's Missing */}
              <div className="rounded-xl p-4 bg-rose-50/70 border border-rose-200">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700">
                  <ShieldAlert className="w-4 h-4" />
                  2. What's Missing (Blind Spot & FAIR Driver)
                </div>
                <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
                  {selectedControl.whats_missing}
                </p>
                <div className="mt-3 pt-2.5 border-t border-rose-200/70 text-xs text-rose-900">
                  <strong>FAIR Loss Driver:</strong> {selectedControl.fair_calibration.driver}
                </div>
              </div>

              {/* Card 3: How We Solve It + Honest Residual Risk */}
              <div className="rounded-xl p-4 bg-emerald-50/70 border border-emerald-200">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                  <CheckCircle2 className="w-4 h-4" />
                  3. How We Solve It (Continuous Control Plane)
                </div>
                <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
                  {selectedControl.continuous_control}
                </p>
                <div className="mt-3 pt-2.5 border-t border-emerald-200/70 text-xs space-y-1.5">
                  <div className="text-emerald-950">
                    <strong>Automated Evidence Emitted:</strong> {selectedControl.evidence_artifact}
                  </div>
                  <div className="text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    <strong>Honest Residual Risk:</strong> {selectedControl.residual_risk_note}
                  </div>
                </div>
              </div>

              {/* FAIR P50 & P90 Box */}
              <div className="rounded-xl p-4 bg-white border border-slate-200">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  FAIR Financial Exposure Reduction (Synthetic BFSI)
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">Static Control ALE</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      ₹{selectedControl.fair_calibration.static_p50_cr} Cr/yr
                    </div>
                    <div className="text-[11px] text-slate-500">
                      P90 Worst-Case: ₹{selectedControl.fair_calibration.static_p90_cr} Cr
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-emerald-800">Continuous Control ALE</div>
                    <div className="text-base font-bold text-emerald-800 mt-0.5">
                      ₹{selectedControl.fair_calibration.continuous_p50_cr} Cr/yr
                    </div>
                    <div className="text-[11px] text-emerald-700">
                      P90 Worst-Case: ₹{selectedControl.fair_calibration.continuous_p90_cr} Cr
                    </div>
                  </div>
                </div>
              </div>

              {/* Full Multi-Regulator Mapping */}
              <div className="rounded-xl p-4 bg-white border border-slate-200 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Full Multi-Regulator Crosswalk
                </div>
                {Object.entries(selectedControl.regulatory_mapping).map(([code, clause]) => (
                  <div key={code} className="text-xs flex gap-2 border-t border-slate-100 pt-2">
                    <span className="font-mono font-bold text-slate-700 w-24 shrink-0">{code}</span>
                    <span className="text-slate-600">{clause}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
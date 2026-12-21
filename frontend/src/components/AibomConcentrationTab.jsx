import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Globe,
  Server,
  ShieldAlert,
} from "lucide-react";
import { fetchAibom } from "../api";

export default function AibomConcentrationTab({ activeFixture }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        const res = await fetchAibom();
        if (mounted) setData(res);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [activeFixture]);

  if (loading && !data) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Loading CycloneDX ML-BOM & 4th-Party Dependency Graph...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
        {error}
      </div>
    );
  }

  const { concentration, vendors } = data;

  return (
    <div className="space-y-6">
      {/* 4th-Party Concentration Heatmap Card */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <h2 className="text-base font-bold text-slate-900">
                4th-Party Foundation-Model Concentration Map (TPAI-05 & TPAI-06)
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Separate Tier-1 banking SaaS contracts often collapse into a single underlying foundation-model family—creating correlated outage and exit risk.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
            CONCENTRATION ALERT: {concentration.concentration_pct}% ON {concentration.top_model_family}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {concentration.breakdown.map((item) => {
            const isHigh = item.share_pct >= 50;
            return (
              <div
                key={item.model_family}
                className={`rounded-xl p-4 border ${
                  isHigh
                    ? "bg-amber-50/70 border-amber-300"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between text-sm font-bold text-slate-900">
                  <span className="flex items-center gap-2">
                    <Cpu className={`w-4 h-4 ${isHigh ? "text-amber-700" : "text-sky-700"}`} />
                    {item.model_family}
                  </span>
                  <span className={isHigh ? "text-amber-800" : "text-slate-700"}>
                    {item.share_pct}% ({item.vendor_count}/{concentration.total_vendors} Tier-1)
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-2.5 w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isHigh ? "bg-amber-500" : "bg-sky-600"
                    }`}
                    style={{ width: `${item.share_pct}%` }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.vendors.map((vname) => (
                    <span
                      key={vname}
                      className="text-xs px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 font-medium"
                    >
                      {vname}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Vendor CycloneDX ML-BOM & Sovereignty Diff Cards */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600">
          Living CycloneDX ML-BOM & Geo-Sovereignty Baseline vs. Observed
        </h3>

        {vendors.map((v) => (
          <div
            key={v.vendor_id}
            className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
              v.has_drift ? "border-rose-300 ring-1 ring-rose-200" : "border-slate-200"
            }`}
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                    {v.vendor_id}
                  </span>
                  <span className="font-bold text-slate-900 text-sm">{v.vendor_name}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200">
                    {v.approved_aibom.bom_format}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {v.business_service} · Approved Fallback:{" "}
                  <strong className="text-slate-700">{v.fallback_mode}</strong>
                </p>
              </div>

              {v.has_drift ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  AIBOM / SOVEREIGNTY DRIFT DETECTED
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  MATCHES APPROVED BASELINE
                </span>
              )}
            </div>

            <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              {/* Approved Baseline Column */}
              <div className="rounded-lg p-4 bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="font-bold uppercase tracking-wider text-slate-500 text-[11px]">
                  Approved Baseline ML-BOM
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Pinned Model ID</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {v.approved_aibom.model_id}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5" /> Approved Region
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {v.approved_region}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Server className="w-3.5 h-3.5" /> Cloud Host
                  </span>
                  <span className="font-semibold text-slate-800">
                    {v.approved_aibom.cloud_host}
                  </span>
                </div>
                <div>
                  <div className="text-slate-500 mb-1">Approved Sub-Processors</div>
                  <div className="flex flex-wrap gap-1.5">
                    {v.approved_aibom.subprocessors.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 mb-1">Allowed MCP / Tool Connectors</div>
                  <div className="flex flex-wrap gap-1.5">
                    {v.approved_aibom.mcp_connectors.map((c) => (
                      <span
                        key={c}
                        className="font-mono text-[11px] px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-900"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Observed Column */}
              <div
                className={`rounded-lg p-4 border space-y-2.5 ${
                  v.has_drift
                    ? "bg-rose-50/50 border-rose-200"
                    : "bg-emerald-50/30 border-emerald-200"
                }`}
              >
                <div className="font-bold uppercase tracking-wider text-slate-500 text-[11px]">
                  Live Observed Runtime Posture
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Observed Model ID</span>
                  <span
                    className={`font-mono font-bold ${
                      v.diff.model_id_changed ? "text-rose-700" : "text-emerald-800"
                    }`}
                  >
                    {v.observed_aibom.model_id}
                    {v.diff.model_id_changed && " (UNPINNED DRIFT)"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5" /> Observed Region
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      v.diff.region_changed ? "text-rose-700" : "text-emerald-800"
                    }`}
                  >
                    {v.observed_region}
                  </span>
                </div>
                <div>
                  <div className="text-slate-500 mb-1">Observed Sub-Processors</div>
                  <div className="flex flex-wrap gap-1.5">
                    {v.observed_aibom.subprocessors.map((s) => {
                      const isNew = v.diff.added_subprocessors.includes(s);
                      return (
                        <span
                          key={s}
                          className={`px-2 py-0.5 rounded border ${
                            isNew
                              ? "bg-rose-100 border-rose-400 text-rose-900 font-bold"
                              : "bg-white border-slate-200 text-slate-700"
                          }`}
                        >
                          {isNew ? `+ ${s}` : s}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {v.has_drift && (
                  <div className="pt-2 border-t border-rose-200 text-[11px] text-rose-900 space-y-1">
                    {v.diff.feature_creep_detected && (
                      <div>• Embedded GenAI feature enabled without intake sign-off.</div>
                    )}
                    {v.diff.clickthrough_conflict && (
                      <div>• Dynamic click-through terms conflict with MSA precedence.</div>
                    )}
                    {v.diff.zdr_missing && (
                      <div>• Missing Zero-Data-Retention / no-training attestation.</div>
                    )}
                    {v.diff.region_changed && (
                      <div>• Cross-border fallback violated India data residency policy.</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
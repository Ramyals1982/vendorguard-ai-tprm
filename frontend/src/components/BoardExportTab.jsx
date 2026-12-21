import { useState } from "react";
import {
  Download,
  Eye,
  FileCode,
  FileText,
  Hash,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { EXPORT_URLS } from "../api";

export default function BoardExportTab({ dashboard }) {
  const [previewTitle, setPreviewTitle] = useState("");
  const [previewContent, setPreviewContent] = useState("");
  const [loadingPreview, setLoadingPreview] = useState(false);

  const { kris, audit_chain, last_simulation } = dashboard;

  async function loadPreview(type) {
    try {
      setLoadingPreview(true);
      if (type === "oscal") {
        const res = await fetch(EXPORT_URLS.oscalJson);
        const json = await res.json();
        setPreviewTitle("NIST OSCAL 1.1.2 Assessment Results Bundle (Live JSON)");
        setPreviewContent(JSON.stringify(json, null, 2));
      } else {
        const res = await fetch(EXPORT_URLS.legalBrief);
        const text = await res.text();
        setPreviewTitle("Vendor Legal & Procurement AI Gap Brief (Live Markdown)");
        setPreviewContent(text);
      }
    } finally {
      setLoadingPreview(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Export Session Banner */}
      <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
            One-Click Audit & Board Assurance Pack
          </span>
          <h2 className="text-base font-bold mt-1">
            Live Evidence Snapshot Ready for Committee & GRC Ingestion
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            {last_simulation
              ? `Populated with active replay: ${last_simulation.fixture_label} (${last_simulation.policy_result.decision}) on ${last_simulation.vendor_name}.`
              : "Populated with steady-state baseline posture (9 Green, 1 Intentional Residual Amber on TPAI-07)."}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-center">
            <div className="text-slate-400">Controls</div>
            <div className="font-bold text-white">
              {kris.controls_green}G · {kris.controls_amber}A · {kris.controls_red}R
            </div>
          </div>
          <div className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-center">
            <div className="text-slate-400">Audit Events</div>
            <div className="font-bold text-emerald-400">{audit_chain.length} Chained</div>
          </div>
        </div>
      </div>

      {/* 3 Download Artifact Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Artifact 1: Board Provision 29 PDF */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center">
              <FileText className="w-5 h-5 text-rose-700" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              1. Board Provision 29 / RBI / MAS Summary (PDF)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Executive 1-page committee declaration covering all 10 material controls, 4th-party concentration, FAIR exposure reduction, active breaches, and time-boxed exceptions.
            </p>
          </div>
          <a
            href={EXPORT_URLS.boardPdf}
            target="_blank"
            rel="noreferrer"
            className="w-full py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download Board PDF
          </a>
        </div>

        {/* Artifact 2: OSCAL JSON */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center">
              <FileCode className="w-5 h-5 text-sky-700" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              2. OSCAL 1.1.2 Evidence Bundle (JSON)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Machine-readable assessment findings, regulatory crosswalks, FAIR metrics, and hash-chained logs built to push upstream into ServiceNow, Credo AI, or Archer.
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href={EXPORT_URLS.oscalJson}
              target="_blank"
              rel="noreferrer"
              className="flex-1 py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Download JSON
            </a>
            <button
              onClick={() => loadPreview("oscal")}
              className="py-2.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview
            </button>
          </div>
        </div>

        {/* Artifact 3: Legal Gap Brief */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <Scale className="w-5 h-5 text-emerald-700" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              3. Vendor Legal & Procurement Gap Brief (MD)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Auto-generated AI Addendum clause redlines, ML-BOM sub-processor deltas, and multi-regime citations ready to send to Legal and Vendor Management.
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href={EXPORT_URLS.legalBrief}
              target="_blank"
              rel="noreferrer"
              className="flex-1 py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Download Brief
            </a>
            <button
              onClick={() => loadPreview("legal")}
              className="py-2.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview
            </button>
          </div>
        </div>
      </div>

      {/* Inline Preview Pane (when Preview is clicked) */}
      {(loadingPreview || previewContent) && (
        <div className="bg-slate-950 text-slate-100 rounded-xl border border-slate-800 overflow-hidden shadow-sm">
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs">
            <span className="font-semibold text-sky-300">
              {loadingPreview ? "Loading live payload..." : previewTitle}
            </span>
            <button
              onClick={() => setPreviewContent("")}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              Close Preview
            </button>
          </div>
          <pre className="p-4 text-[11px] font-mono overflow-x-auto max-h-96 leading-relaxed text-emerald-200">
            {previewContent}
          </pre>
        </div>
      )}

      {/* Tamper-Evident SHA-256 Hash-Chained Audit Trail */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-sky-700" />
            <h3 className="text-sm font-bold text-slate-900">
              Tamper-Evident SHA-256 Decision & Failover Audit Chain
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Each event hash links cryptographically to the previous event
          </span>
        </div>

        {audit_chain.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-1">
            <ShieldCheck className="w-6 h-6 text-emerald-600 mx-auto" />
            <p>
              No simulation or human-approval events recorded in this session yet. Trigger any toggle in Tab 2 to populate the immutable hash chain.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4 w-14">Seq</th>
                  <th className="py-2.5 px-4 w-44">Event Type</th>
                  <th className="py-2.5 px-4">Decision Summary</th>
                  <th className="py-2.5 px-4 w-56">SHA-256 Hash Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...audit_chain].reverse().map((ev) => (
                  <tr key={ev.seq} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">#{ev.seq}</td>
                    <td className="py-3 px-4 font-mono text-[11px] font-semibold text-sky-800">
                      {ev.event_type}
                    </td>
                    <td className="py-3 px-4 text-slate-800">
                      <div>{ev.summary}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{ev.timestamp}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-600">
                      <div>Prev: {ev.prev_hash.slice(0, 14)}...</div>
                      <div className="text-emerald-700 font-semibold">
                        Curr: {ev.event_hash.slice(0, 14)}...
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
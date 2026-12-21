import { useEffect, useState } from "react";
import {
  Activity,
  AlertOctagon,
  Database,
  FileText,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { fetchDashboard, resetSimulation } from "./api";
import AibomConcentrationTab from "./components/AibomConcentrationTab";
import BoardExportTab from "./components/BoardExportTab";
import ControlTowerTab from "./components/ControlTowerTab";
import SimulationLabTab from "./components/SimulationLabTab";

const TABS = [
  { id: "tower", label: "1. Control Tower", icon: ShieldCheck },
  { id: "sim", label: "2. Simulation Lab", icon: Activity },
  { id: "aibom", label: "3. AIBOM & Concentration", icon: Database },
  { id: "exports", label: "4. Board & Audit Pack", icon: FileText },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("tower");
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      const data = await fetchDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    await resetSimulation();
    await loadData();
  }

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Executive Navigation Header */}
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight">VendorGuard AI</h1>
              <p className="text-[11px] text-slate-400">
                Third-Party AI Risk & Continuous Control Assurance Plane
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {dashboard?.active_fixture && (
              <button
                onClick={handleReset}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <AlertOctagon className="w-3.5 h-3.5" />
                Reset Active Breach
              </button>
            )}
            <button
              onClick={loadData}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* 4-Tab Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap gap-1 border-t border-slate-800/80">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
                  active
                    ? "border-sky-400 text-white bg-slate-900/60"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {error && (
          <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
            <strong>Backend connection error:</strong> {error} Make sure your FastAPI server is running on port 8000.
          </div>
        )}

        {loading && !dashboard ? (
          <div className="text-center py-20 text-sm text-slate-500">
            Loading Third-Party AI Control Plane...
          </div>
        ) : dashboard ? (
          <>
            {activeTab === "tower" && <ControlTowerTab dashboard={dashboard} />}
            {activeTab === "sim" && (
              <SimulationLabTab
                dashboard={dashboard}
                onRefresh={loadData}
                onOpenExports={() => setActiveTab("exports")}
              />
            )}
            {activeTab === "aibom" && (
              <AibomConcentrationTab activeFixture={dashboard.active_fixture} />
            )}
            {activeTab === "exports" && <BoardExportTab dashboard={dashboard} />}
          </>
        ) : null}
      </main>
    </div>
  );
}
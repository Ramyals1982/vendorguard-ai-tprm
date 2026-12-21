export const API_BASE = "http://127.0.0.1:8000";

export async function fetchDashboard() {
  const res = await fetch(`${API_BASE}/api/dashboard`);
  if (!res.ok) throw new Error("Could not connect to FastAPI backend on port 8000.");
  return res.json();
}

export async function runSimulation(fixtureId) {
  const res = await fetch(`${API_BASE}/api/simulate/${fixtureId}`, { method: "POST" });
  if (!res.ok) throw new Error(`Simulation ${fixtureId} failed.`);
  return res.json();
}

export async function resetSimulation() {
  const res = await fetch(`${API_BASE}/api/simulate/reset`, { method: "POST" });
  if (!res.ok) throw new Error("Failed to reset simulation.");
  return res.json();
}

export async function fetchAibom() {
  const res = await fetch(`${API_BASE}/api/aibom`);
  if (!res.ok) throw new Error("Failed to load AIBOM view.");
  return res.json();
}

export async function submitHitlDecision(payload) {
  const res = await fetch(`${API_BASE}/api/hitl/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to submit HITL decision.");
  return res.json();
}

export const EXPORT_URLS = {
  boardPdf: `${API_BASE}/api/exports/board-pdf`,
  oscalJson: `${API_BASE}/api/exports/oscal`,
  legalBrief: `${API_BASE}/api/exports/legal-brief`,
};
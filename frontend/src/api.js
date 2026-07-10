// Thin fetch wrapper. Base is relative ("/api/...") so the Vite dev proxy
// forwards to the FastAPI server; in production serve both behind one origin.
async function req(path, { method = "GET", body } = {}) {
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  if (!res.ok) {
    let detail = res.statusText;
    try { detail = (await res.json()).detail || detail; } catch { /* ignore */ }
    throw new Error(`${res.status} ${detail}`);
  }
  if (res.status === 204) return null;
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : res.text();
}

export const api = {
  // dashboard
  summary: () => req("/api/kpi/summary"),
  vault: () => req("/api/vault"),
  vaultFund: (body) => req("/api/vault/fund", { method: "POST", body }),
  vaultSpend: (body) => req("/api/vault/spend", { method: "POST", body }),
  vaultBoss: (habit_id) => req("/api/vault/boss", { method: "POST", body: { habit_id } }),
  vaultComebackComplete: (note) => req("/api/vault/comeback/complete", { method: "POST", body: { note } }),
  rewardContractCreate: (body) => req("/api/vault/contracts", { method: "POST", body }),
  rewardContractRedeem: (id) => req(`/api/vault/contracts/${id}/redeem`, { method: "POST" }),

  // habits
  habits: () => req("/api/habits"),
  habitCheckin: (id, body) => req(`/api/habits/${id}/checkin`, { method: "POST", body }),
  habitCreate: (body) => req("/api/habits", { method: "POST", body }),
  habitDelete: (id) => req(`/api/habits/${id}`, { method: "DELETE" }),
  habitLogs: (id) => req(`/api/habits/${id}/logs`),

  // tasks
  tasks: () => req("/api/tasks"),
  taskToggle: (id) => req(`/api/tasks/${id}/toggle`, { method: "POST" }),
  taskCreate: (body) => req("/api/tasks", { method: "POST", body }),
  taskDelete: (id) => req(`/api/tasks/${id}`, { method: "DELETE" }),
  subtaskToggle: (id, done) => req(`/api/subtasks/${id}`, { method: "PATCH", body: { done } }),

  // scratch
  scratch: () => req("/api/scratch"),
  scratchToggle: (id, done) => req(`/api/scratch/${id}`, { method: "PATCH", body: { done } }),
  scratchCreate: (text) => req("/api/scratch", { method: "POST", body: { text } }),
  scratchDelete: (id) => req(`/api/scratch/${id}`, { method: "DELETE" }),

  // goals
  goals: () => req("/api/goals"),
  goalCreate: (body) => req("/api/goals", { method: "POST", body }),
  goalDelete: (id) => req(`/api/goals/${id}`, { method: "DELETE" }),
  milestoneToggle: (id) => req(`/api/goals/milestones/${id}/toggle`, { method: "POST" }),

  // schedule + calendar
  blocks: (date) => {
    const query = date ? `?${new URLSearchParams({ date }).toString()}` : "";
    return req(`/api/blocks${query}`);
  },
  blockCreate: (body) => req("/api/blocks", { method: "POST", body }),
  blockConfirm: (id, confirmed) =>
    req(`/api/blocks/${id}`, { method: "PATCH", body: { adherence_confirmed: confirmed } }),
  blockDelete: (id) => req(`/api/blocks/${id}`, { method: "DELETE" }),
  events: () => req("/api/events"),
  eventCreate: (body) => req("/api/events", { method: "POST", body }),
  eventDelete: (id) => req(`/api/events/${id}`, { method: "DELETE" }),
};

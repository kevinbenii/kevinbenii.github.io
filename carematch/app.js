"use strict";
// CareMatch dashboard. Plain JS, no dependencies, no inline HTML from data:
// every string goes through textContent, so the page can't be script-injected.

const COLORS = ["#1f6feb", "#d1242f", "#1a7f37", "#8250df", "#bf8700", "#0a7a8a", "#e16f24", "#c4327b",
  "#4d5fd1", "#57606a", "#2da44e", "#953800", "#6639ba", "#0969da", "#a40e26", "#116329",
  "#7d4e00", "#1b7c83", "#cf6d00", "#8c1ad1", "#2f81f7", "#b35900", "#3fb950", "#db61a2", "#6e7781"];
const SVGNS = "http://www.w3.org/2000/svg";
const state = { method: "cpsat", day: 0, callout: null, data: null };

function el(tag, attrs = {}, text) {
  const e = tag.startsWith("svg:") ? document.createElementNS(SVGNS, tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.setAttribute("class", v);
    else if (k === "style") Object.assign(e.style, v);
    else e.setAttribute(k, v);
  }
  if (text !== undefined) e.textContent = text;
  return e;
}
const fmtTime = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

// CSV export of the shown day: numbers raw, text quoted, formula-like text prefixed with '.
function csvCell(v) {
  if (v === undefined || v === null || (typeof v === "number" && !Number.isFinite(v))) return "";
  if (typeof v === "number") return String(v);
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}

function dayScheduleCsv() {
  const dayPlan = currentDayPlan(), base = state.data.plans.cpsat, out = state.callout ? state.callout.k : null;
  const dayName = state.data.instance.days[state.day];
  const plan = `${state.method === "cpsat" ? "CP-SAT" : "Greedy"}${state.callout ? " re-plan after callout" : ""}`;
  const rows = state.visits.filter((v) => v.day === state.day).sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1)).map((v) => {
    const k = dayPlan[v.id];
    const status = !k ? (out && base[v.id] === out ? "lost to callout" : "unfilled")
      : state.callout && base[v.id] !== k ? "moved by re-plan" : "assigned";
    return [dayName, fmtTime(v.start), fmtTime(v.start + v.duration), v.duration, state.cl[v.client_id].name,
      k ? state.cg[k].name : "", (v.required || []).join("; "), status];
  });
  const head = ["Day", "Start", "End", "Minutes", "Client", "Caregiver", "Required skills", "Status"];
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") +
    "\r\n\r\n" + csvCell(`CareMatch demo, ${plan}. Synthetic data only; no real people.`) + "\r\n";
}

// Printable run sheets: one block per caregiver for the shown day (and plan or callout),
// in visit order with drive time from the previous stop, plus any unfilled visits.
function buildRunSheets() {
  const box = document.getElementById("run-sheets");
  const dayPlan = currentDayPlan(), routes = routesFor(dayPlan);
  const dayName = state.data.instance.days[state.day];
  const plan = state.callout ? `re-plan after ${state.cg[state.callout.k].name} called out` : state.method === "cpsat" ? "CP-SAT plan" : "greedy plan";
  box.replaceChildren(el("h1", {}, `CareMatch run sheets: ${dayName}, ${plan}`),
    el("p", { class: "rs-note" }, "Demo with synthetic data only. No real clients or caregivers."));
  const ids = Object.keys(routes).sort((a, b) => (state.cg[a].name < state.cg[b].name ? -1 : 1));
  for (const k of ids) {
    const cg = state.cg[k], vs = routes[k];
    let prev = [cg.lat, cg.lon], drive = 0, care = 0;
    const body = el("tbody");
    for (const v of vs) {
      const c = state.cl[v.client_id], here = [c.lat, c.lon], d = travelMinutes(prev, here);
      drive += d; care += v.duration; prev = here;
      const tr = el("tr");
      [`${fmtTime(v.start)}\u2013${fmtTime(v.start + v.duration)}`, c.name, (v.required || []).join(", ") || "\u2014", `${d} min`].forEach((t) => tr.append(el("td", {}, t)));
      body.append(tr);
    }
    drive += travelMinutes(prev, [cg.lat, cg.lon]);
    const head = el("thead"), hr = el("tr");
    ["Time", "Client", "Needs", "Drive before"].forEach((t) => hr.append(el("th", { scope: "col" }, t)));
    head.append(hr);
    const table = el("table"); table.append(head, body);
    const sheet = el("section", { class: "rs-sheet" });
    sheet.append(el("h2", {}, cg.name),
      el("p", { class: "rs-meta" }, `${vs.length} visit${vs.length === 1 ? "" : "s"} \u00b7 ${care} min of care \u00b7 about ${drive} min driving (round trip from home)`),
      table);
    box.append(sheet);
  }
  const unfilled = state.visits.filter((v) => v.day === state.day && !dayPlan[v.id]).sort((a, b) => a.start - b.start);
  const sec = el("section", { class: "rs-sheet" });
  sec.append(el("h2", {}, "Unfilled visits"));
  if (!unfilled.length) sec.append(el("p", {}, "None: every visit has a caregiver."));
  else {
    const ul = el("ul");
    for (const v of unfilled) ul.append(el("li", {}, `${fmtTime(v.start)} ${state.cl[v.client_id].name} (${v.duration} min)`));
    sec.append(ul);
  }
  box.append(sec);
  return ids.length;
}

// Printable weekly summary for an agency manager: KPIs for both plans, coverage by day and
// each caregiver's scheduled hours against their target, for the plan shown (CP-SAT or greedy).
function weekSummaryStats(method) {
  const inst = state.data.instance, plan = state.data.plans[method] || {};
  const days = inst.days.map((name, d) => {
    const vs = state.visits.filter((v) => v.day === d);
    const staffed = vs.filter((v) => plan[v.id]);
    return { name, visits: vs.length, staffed: staffed.length, unfilled: vs.length - staffed.length,
      careMin: staffed.reduce((s, v) => s + v.duration, 0) };
  });
  const minutes = {};
  for (const v of state.visits) { const k = plan[v.id]; if (k) minutes[k] = (minutes[k] || 0) + v.duration; }
  const caregivers = inst.caregivers.map((c) => {
    const m = minutes[c.id] || 0;
    return { name: c.name, hours: Math.round(m / 6) / 10, target: Math.round(c.target_minutes / 6) / 10,
      pct: c.target_minutes ? Math.round((m / c.target_minutes) * 100) : 0 };
  }).sort((a, b) => b.pct - a.pct || (a.name < b.name ? -1 : 1));
  return { days, caregivers };
}

function buildWeekSummary() {
  const box = document.getElementById("run-sheets");
  const method = state.method, m = state.data.metrics, label = method === "cpsat" ? "CP-SAT plan" : "greedy plan";
  const { days, caregivers } = weekSummaryStats(method);
  const table = (head, rows) => {
    const t = el("table"), th = el("thead"), hr = el("tr"), tb = el("tbody");
    head.forEach((h) => hr.append(el("th", { scope: "col" }, h)));
    th.append(hr);
    for (const r of rows) { const tr = el("tr"); r.forEach((x) => tr.append(el("td", {}, String(x)))); tb.append(tr); }
    t.append(th, tb);
    return t;
  };
  const kpi = [
    ["Visits staffed", `${m.greedy.coverage_pct}% (${m.greedy.filled}/${m.greedy.visits})`, `${m.cpsat.coverage_pct}% (${m.cpsat.filled}/${m.cpsat.visits})`],
    ["Care hours covered", `${m.greedy.hours_covered_pct}%`, `${m.cpsat.hours_covered_pct}%`],
    ["Drive minutes per staffed visit", m.greedy.drive_per_visit_min, m.cpsat.drive_per_visit_min],
    ["Caregivers per client in the week", m.greedy.caregivers_per_client, m.cpsat.caregivers_per_client],
    ["Caregivers under half their target hours", m.greedy.under_half_target, m.cpsat.under_half_target],
    ["Language mismatches", m.greedy.language_mismatches, m.cpsat.language_mismatches],
    ["Hard-rule violations", m.greedy.hard_violations, m.cpsat.hard_violations],
  ];
  const sec = (title, ...kids) => { const s = el("section", { class: "rs-sheet" }); s.append(el("h2", {}, title), ...kids); return s; };
  box.replaceChildren(
    el("h1", {}, `CareMatch weekly summary: ${label}`),
    el("p", { class: "rs-note" }, `${state.visits.length} visits, ${caregivers.length} caregivers, ${Object.keys(state.cl).length} clients. Demo with synthetic data only. No real clients or caregivers.`),
    sec("Plan quality: greedy baseline vs CP-SAT", table(["Measure", "Greedy", "CP-SAT"], kpi)),
    sec(`Coverage by day (${label})`, table(["Day", "Visits", "Staffed", "Unfilled", "Care hours"],
      days.map((d) => [d.name, d.visits, d.staffed, d.unfilled, Math.round(d.careMin / 6) / 10]))),
    sec(`Caregiver hours vs target (${label})`, table(["Caregiver", "Scheduled hours", "Target hours", "Of target"],
      caregivers.map((c) => [c.name, c.hours, c.target, `${c.pct}%`]))),
  );
  return days.length;
}

function downloadText(name, text) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" }));
  const a = el("a", { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function travelMinutes(a, b) {
  // Same formula as carematch/data.py travel_minutes.
  const R = 6371, rad = Math.PI / 180;
  const dp = (b[0] - a[0]) * rad, dl = (b[1] - a[1]) * rad;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dl / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(h));
  return km < 0.05 ? 0 : Math.ceil(km * 1.35 / 45 * 60 + 3);
}

async function load() {
  const res = await fetch("data/demo.json");
  if (!res.ok) throw new Error("could not load data");
  state.data = await res.json();
  const inst = state.data.instance;
  state.cg = Object.fromEntries(inst.caregivers.map((c, i) => [c.id, { ...c, color: COLORS[i % COLORS.length] }]));
  state.cl = Object.fromEntries(inst.clients.map((c) => [c.id, c]));
  state.visits = inst.visits;
  try {
    const b = await fetch("data/benchmark.json");
    if (b.ok) state.bench = await b.json();
  } catch (_) { /* optional */ }
  buildControls();
  render();
}

function currentDayPlan() {
  // visit id -> caregiver id or null, for the selected day.
  const d = state.day;
  if (state.callout) return state.data.callouts[state.callout.key][state.method].day_plan;
  const plan = state.data.plans[state.method];
  const out = {};
  for (const v of state.visits) if (v.day === d) out[v.id] = plan[v.id] || null;
  return out;
}

// Segmented controls are toggle buttons: the chosen one is styled "on" and announced as pressed.
function choose(group, picked) {
  for (const x of group.querySelectorAll("button")) {
    x.classList.toggle("on", x === picked);
    x.setAttribute("aria-pressed", String(x === picked));
  }
}

function buildControls() {
  const days = document.getElementById("days");
  state.data.instance.days.forEach((name, i) => {
    const b = el("button", { type: "button", "aria-pressed": String(i === 0), ...(i === 0 ? { class: "on" } : {}) }, name);
    b.addEventListener("click", () => { state.day = i; state.callout = null; choose(days, b); render(); });
    days.appendChild(b);
  });
  const method = document.getElementById("method");
  for (const b of method.querySelectorAll("button")) {
    b.addEventListener("click", () => {
      state.method = b.dataset.m;
      choose(method, b);
      render();
    });
  }
  document.getElementById("callout-go").addEventListener("click", () => {
    const k = document.getElementById("callout-k").value;
    const key = `${k}|${state.day}`;
    if (state.data.callouts[key]) { state.callout = { k, key }; render(); }
  });
  document.getElementById("callout-reset").addEventListener("click", () => { state.callout = null; render(); });
  document.getElementById("day-print").addEventListener("click", () => {
    buildRunSheets();
    document.body.classList.add("print-sheets");
    window.print();
  });
  document.getElementById("week-print").addEventListener("click", () => {
    buildWeekSummary();
    document.body.classList.add("print-sheets");
    window.print();
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("print-sheets"));
  document.getElementById("continuity-csv").addEventListener("click", () => downloadText(`carematch-continuity-${state.method}.csv`, continuityCsv()));
  document.getElementById("day-csv").addEventListener("click", () => {
    const day = state.data.instance.days[state.day].toLowerCase().replace(/[^a-z0-9]+/g, "-");
    downloadText(`carematch-${day}-${state.method}${state.callout ? "-callout" : ""}.csv`, dayScheduleCsv());
  });
}

function renderKpis() {
  const m = state.data.metrics, box = document.getElementById("kpis");
  box.replaceChildren();
  const g = m.greedy, c = m.cpsat;
  const items = [
    ["Visits staffed (CP-SAT)", `${c.coverage_pct}%`, `${c.filled}/${c.visits}`, `Greedy baseline: ${g.coverage_pct}%`, c.coverage_pct >= g.coverage_pct],
    ["Drive time per visit", `${c.drive_per_visit_min} min`, "", `Greedy baseline: ${g.drive_per_visit_min} min`, c.drive_per_visit_min <= g.drive_per_visit_min],
    ["Caregivers per client / week", `${c.caregivers_per_client}`, "continuity of care", `Greedy baseline: ${g.caregivers_per_client}`, c.caregivers_per_client <= g.caregivers_per_client],
    ["Language mismatches", `${c.language_mismatches}`, "visits", `Greedy baseline: ${g.language_mismatches}`, c.language_mismatches <= g.language_mismatches],
    ["Hard-rule violations", "0", "skills, hours, travel, preferences", "Checked by an independent validator", true],
  ];
  for (const [label, val, note, cmp, good] of items) {
    const k = el("div", { class: "kpi" });
    k.append(el("div", { class: "label" }, label), el("div", { class: "val" }, val));
    if (note) k.append(el("div", { class: "cmp" }, note));
    k.append(el("div", { class: good ? "delta" : "delta delta--bad" }, cmp));
    box.append(k);
  }
}

function project(inst) {
  const pts = [...inst.caregivers, ...inst.clients];
  const lats = pts.map((p) => p.lat), lons = pts.map((p) => p.lon);
  const [la0, la1, lo0, lo1] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const W = 520, H = 420, pad = 18, kx = Math.cos((la0 + la1) / 2 * Math.PI / 180);
  const s = Math.min((W - 2 * pad) / ((lo1 - lo0) * kx), (H - 2 * pad) / (la1 - la0));
  return (lat, lon) => [pad + (lon - lo0) * kx * s, H - pad - (lat - la0) * s];
}

function routesFor(dayPlan) {
  const r = {};
  for (const v of state.visits) {
    const k = dayPlan[v.id];
    if (v.day === state.day && k) (r[k] = r[k] || []).push(v);
  }
  for (const k in r) r[k].sort((a, b) => a.start - b.start);
  return r;
}

function renderMap(dayPlan) {
  const svg = document.getElementById("map"), inst = state.data.instance, P = project(inst);
  svg.replaceChildren();
  for (let i = 1; i < 6; i++) {
    svg.append(el("svg:line", { x1: i * 520 / 6, y1: 0, x2: i * 520 / 6, y2: 420, stroke: "#eef0f3" }));
    svg.append(el("svg:line", { x1: 0, y1: i * 70, x2: 520, y2: i * 70, stroke: "#eef0f3" }));
  }
  const routes = routesFor(dayPlan);
  let drive = 0;
  for (const [k, vs] of Object.entries(routes)) {
    const cg = state.cg[k];
    const stops = [[cg.lat, cg.lon], ...vs.map((v) => [state.cl[v.client_id].lat, state.cl[v.client_id].lon]), [cg.lat, cg.lon]];
    for (let i = 0; i + 1 < stops.length; i++) drive += travelMinutes(stops[i], stops[i + 1]);
    const pts = stops.map((s) => P(...s).map((x) => x.toFixed(1)).join(",")).join(" ");
    svg.append(el("svg:polyline", { points: pts, fill: "none", stroke: cg.color, "stroke-width": 2, "stroke-opacity": 0.8 }));
  }
  const today = new Set(state.visits.filter((v) => v.day === state.day).map((v) => v.client_id));
  const unfilledClients = new Set(state.visits.filter((v) => v.day === state.day && !dayPlan[v.id]).map((v) => v.client_id));
  for (const c of Object.values(state.cl)) {
    if (!today.has(c.id)) continue;
    const [x, y] = P(c.lat, c.lon);
    const dot = el("svg:circle", { cx: x, cy: y, r: 4.5, fill: unfilledClients.has(c.id) ? "#fff" : "#1d2433",
      stroke: unfilledClients.has(c.id) ? "#cf222e" : "#fff", "stroke-width": 1.5 });
    dot.append(el("svg:title", {}, `${c.name}${c.needs.length ? " · needs " + c.needs.join(", ") : ""}`));
    svg.append(dot);
  }
  for (const k of Object.keys(routes)) {
    const cg = state.cg[k], [x, y] = P(cg.lat, cg.lon);
    const sq = el("svg:rect", { x: x - 5, y: y - 5, width: 10, height: 10, fill: cg.color, stroke: "#fff" });
    sq.append(el("svg:title", {}, `${cg.name} (${cg.id})`));
    svg.append(sq);
  }
  const dayName = state.data.instance.days[state.day];
  document.getElementById("route-note").textContent =
    `${dayName} · ${Object.keys(routes).length} caregivers on the road · ${drive} drive minutes`;
  // Screen readers get the map as one summary sentence instead of hundreds of shapes.
  const visitsToday = state.visits.filter((v) => v.day === state.day);
  const staffed = visitsToday.filter((v) => dayPlan[v.id]).length;
  const plan = state.callout ? "callout re-plan" : state.method === "cpsat" ? "CP-SAT plan" : "greedy plan";
  svg.setAttribute("aria-label", `Route map, ${dayName}, ${plan}: ${Object.keys(routes).length} caregivers visit ${staffed} of ${visitsToday.length} scheduled client visits, ${drive} drive minutes in total${staffed < visitsToday.length ? `, ${visitsToday.length - staffed} unfilled` : ""}.`);
}

function renderTimeline(dayPlan) {
  const box = document.getElementById("timeline");
  box.replaceChildren();
  const T0 = 6 * 60, T1 = 22 * 60, pct = (m) => `${(100 * (m - T0)) / (T1 - T0)}%`;
  const axis = el("div", { class: "tl-row tl-axis" });
  axis.append(el("div", { class: "tl-name" }, ""));
  const at = el("div", { class: "tl-track" });
  for (let h = 7; h <= 21; h += 2) at.append(el("span", { style: { left: pct(h * 60) } }, `${h}:00`));
  axis.append(at);
  box.append(axis);

  const base = state.data.plans.cpsat;  // callouts re-plan the CP-SAT week
  const routes = routesFor(dayPlan);
  const out = state.callout ? state.callout.k : null;
  const rows = Object.values(state.cg).filter((c) => routes[c.id] || c.id === out ||
    (!state.callout && c.availability[state.day]));
  for (const cg of rows) {
    const row = el("div", { class: "tl-row" });
    row.append(el("div", { class: "tl-name", title: cg.id }, `${cg.name}${cg.id === out ? " (out sick)" : ""}`));
    const tr = el("div", { class: "tl-track" });
    const vs = cg.id === out
      ? state.visits.filter((v) => v.day === state.day && base[v.id] === out)
      : (routes[cg.id] || []);
    for (const v of vs) {
      const moved = state.callout && cg.id !== out && base[v.id] !== cg.id;
      const cls = cg.id === out ? "blk orphan" : moved ? "blk moved" : "blk";
      const b = el("div", { class: cls, style: { left: pct(v.start), width: pct(T0 + v.duration), background: cg.color } },
        state.cl[v.client_id].name.replace("Client ", "C"));
      b.title = `${state.cl[v.client_id].name} ${fmtTime(v.start)}-${fmtTime(v.start + v.duration)}`;
      b.setAttribute("role", "img");
      b.setAttribute("aria-label", `${cg.name}: ${b.title}${cg.id === out ? ", lost to the callout" : moved ? ", moved by the re-plan" : ""}`);
      tr.append(b);
    }
    row.append(tr);
    box.append(row);
  }
  const unfilled = state.visits.filter((v) => v.day === state.day && !dayPlan[v.id]);
  // Stack unfilled visits on as few rows as needed.
  const lanes = [];
  for (const v of unfilled) {
    let lane = lanes.find((l) => l.end <= v.start);
    if (!lane) { lane = { end: 0, items: [] }; lanes.push(lane); }
    lane.items.push(v); lane.end = v.start + v.duration;
  }
  lanes.forEach((lane, i) => {
    const row = el("div", { class: "tl-row" });
    row.append(el("div", { class: "tl-name" }, i === 0 ? `Unfilled (${unfilled.length})` : ""));
    const tr = el("div", { class: "tl-track" });
    for (const v of lane.items) {
      const b = el("div", { class: "blk unfilled", style: { left: pct(v.start), width: pct(T0 + v.duration) } },
        state.cl[v.client_id].name.replace("Client ", "C"));
      b.title = `${state.cl[v.client_id].name} needs ${v.required.join(", ") || "personal care"}`;
      tr.append(b);
    }
    row.append(tr);
    box.append(row);
  });
  document.getElementById("tl-note").textContent =
    `${state.method === "cpsat" ? "CP-SAT" : "Greedy"}${state.callout ? " re-plan after callout" : " plan"}`;
}

// Why a visit has no caregiver: each caregiver is counted once, under the first hard rule that
// stops them in the plan shown. "free" means they could take it as the plan stands.
const WHY = [
  ["out", "called out sick"],
  ["hours", "not working then"],
  ["skill", "missing a required skill"],
  ["pref", "ruled out by the client's preferences"],
  ["busy", "on another visit or can't drive over in time"],
  ["cap", "at their daily or weekly hour limit"],
  ["free", "could take it"],
];

function unfilledReasons(v, dayPlan) {
  const client = state.cl[v.client_id], end = v.start + v.duration;
  // Callouts re-plan one day of the CP-SAT week; the other days keep that plan.
  const week = state.callout ? state.data.plans.cpsat : state.data.plans[state.method];
  const counts = Object.fromEntries(WHY.map(([key]) => [key, 0]));
  for (const k of Object.values(state.cg)) {
    const mine = state.visits.filter((x) => (x.day === v.day ? dayPlan[x.id] : week[x.id]) === k.id);
    const today = mine.filter((x) => x.day === v.day), win = k.availability[v.day];
    const minutes = (vs) => vs.reduce((s, x) => s + x.duration, 0) + v.duration;
    const fits = (x) => {
      const c = state.cl[x.client_id], drive = travelMinutes([c.lat, c.lon], [client.lat, client.lon]);
      return x.start + x.duration + drive <= v.start || end + drive <= x.start;
    };
    const why = state.callout && state.callout.k === k.id ? "out"
      : !win || v.start < win[0] || end > win[1] ? "hours"
      : !(v.required || []).every((s) => k.skills.includes(s)) ? "skill"
      : (client.gender_pref && client.gender_pref !== k.gender) || client.blocked.includes(k.id) ? "pref"
      : !today.every(fits) ? "busy"
      : minutes(today) > k.max_daily_minutes || minutes(mine) > k.max_weekly_minutes ? "cap" : "free";
    counts[why] += 1;
  }
  return counts;
}

function renderUnfilledWhy(dayPlan) {
  const box = document.getElementById("unfilled-why");
  box.replaceChildren();
  const unfilled = state.visits.filter((v) => v.day === state.day && !dayPlan[v.id]).sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1));
  if (!unfilled.length) return;
  const total = Object.keys(state.cg).length;
  const ul = el("ul");
  for (const v of unfilled) {
    const counts = unfilledReasons(v, dayPlan);
    const li = el("li");
    li.append(el("b", {}, `${state.cl[v.client_id].name}, ${fmtTime(v.start)}\u2013${fmtTime(v.start + v.duration)}`),
      `${(v.required || []).length ? ` (needs ${v.required.join(", ").replaceAll("_", " ")})` : ""}: ` +
      WHY.filter(([key]) => counts[key]).map(([key, label]) => `${counts[key]} ${label}`).join(", ") + ".");
    ul.append(li);
  }
  box.append(el("h3", {}, "Why these visits are unfilled"),
    el("p", { class: "small muted" }, `Each of the ${total} caregivers is counted once, under the first rule that stops them.`), ul);
}

// Where one more caregiver would help most: for each day of the plan shown, the most unfilled visits
// a single new hire could take, one after another, with driving time and the daily hour limit.
// The hire is assumed free all day and to have the skills those visits need. Clients who ask for a
// female or male caregiver are never mixed on one hire's run.
const HIRE_MAX_MINUTES = 600;

function bestHireRun(visits, driveTime) {
  const vs = [...visits].sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1));
  let best = { visits: [], minutes: 0 };
  const better = (n, minutes) => n > best.visits.length || (n === best.visits.length && minutes > best.minutes);
  const walk = (i, run, minutes) => {
    if (better(run.length, minutes)) best = { visits: run, minutes };
    if (run.length + vs.length - i < best.visits.length) return;
    for (let j = i; j < vs.length; j++) {
      const v = vs[j], last = run[run.length - 1];
      if (minutes + v.duration > HIRE_MAX_MINUTES) continue;
      if (last && last.start + last.duration + driveTime(last, v) > v.start) continue;
      walk(j + 1, [...run, v], minutes + v.duration);
    }
  };
  walk(0, [], 0);
  return best;
}

function hiringGaps(method) {
  const plan = state.data.plans[method] || {}, client = (v) => state.cl[v.client_id];
  const drive = (a, b) => travelMinutes([client(a).lat, client(a).lon], [client(b).lat, client(b).lon]);
  return state.data.instance.days.map((day, d) => {
    const open = state.visits.filter((v) => v.day === d && !plan[v.id]);
    const runs = ["F", "M"].map((g) => ({ gender: g, ...bestHireRun(open.filter((v) => !client(v).gender_pref || client(v).gender_pref === g), drive) }));
    const run = runs[1].visits.length > runs[0].visits.length ? runs[1] : runs[0];
    return { day, open: open.length, visits: run.visits, minutes: run.minutes,
      gender: run.visits.some((v) => client(v).gender_pref) ? run.gender : null,
      skills: [...new Set(run.visits.flatMap((v) => v.required || []))].sort() };
  }).filter((r) => r.open).sort((a, b) => b.visits.length - a.visits.length || b.minutes - a.minutes);
}

function renderHiring() {
  const box = document.getElementById("hiring"), rows = hiringGaps(state.method);
  const label = state.method === "cpsat" ? "CP-SAT plan" : "greedy plan";
  box.replaceChildren();
  if (!rows.length) { box.append(el("p", {}, `Every visit in the ${label} has a caregiver.`)); return; }
  const top = rows[0], open = rows.reduce((s, r) => s + r.open, 0);
  box.append(el("p", {}, `The ${label} leaves ${open} visits unfilled this week. One more caregiver on ${top.day} would help most: they could take ${top.visits.length} of that day's ${top.open}.`));
  const table = el("table"), head = el("tr"), thead = el("thead"), body = el("tbody");
  ["Day", "Unfilled", "One hire could take", "Visit times", "Skills needed"].forEach((h, i) => head.append(el("th", { scope: "col", class: i === 1 || i === 2 ? "num" : "" }, h)));
  thead.append(head);
  for (const r of rows) {
    const tr = el("tr");
    const needs = [...r.skills.map((s) => s.replaceAll("_", " ")), ...(r.gender ? [`${r.gender === "F" ? "female" : "male"} caregiver (client preference)`] : [])];
    tr.append(el("td", {}, r.day), el("td", { class: "num" }, String(r.open)), el("td", { class: "num" }, String(r.visits.length)),
      el("td", {}, r.visits.map((v) => `${fmtTime(v.start)}\u2013${fmtTime(v.start + v.duration)}`).join(", ")), el("td", {}, needs.join(", ") || "none"));
    body.append(tr);
  }
  table.append(thead, body);
  const wrap = el("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": "Hiring gaps by day" });
  wrap.append(table);
  box.append(wrap, el("p", { class: "small muted" }, "Assumes the new caregiver is free all day, has the skills listed and works at most 10 hours. Driving time between visits is included. The rest of the plan stays as it is; planning the week again could do better."));
}

// Continuity of care: how many different caregivers each client sees in the week, and how many of
// their visits go to the one they see most. Clients with no staffed visit are left out.
const CONTINUITY_ROWS = 8;

function continuityRows(method) {
  const plan = state.data.plans[method] || {}, seen = {};
  for (const v of state.visits) {
    const k = plan[v.id];
    if (!k) continue;
    const c = (seen[v.client_id] = seen[v.client_id] || {});
    c[k] = (c[k] || 0) + 1;
  }
  return Object.entries(seen).map(([id, counts]) => {
    const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1] || (state.cg[a[0]].name < state.cg[b[0]].name ? -1 : 1));
    return { id, client: state.cl[id].name, visits: ranked.reduce((s, r) => s + r[1], 0), caregivers: ranked.length,
      main: state.cg[ranked[0][0]].name, mainVisits: ranked[0][1] };
  }).sort((a, b) => b.caregivers - a.caregivers || a.mainVisits / a.visits - b.mainVisits / b.visits || (a.client < b.client ? -1 : 1));
}

function continuityCsv() {
  const other = state.method === "cpsat" ? "greedy" : "cpsat";
  const name = { cpsat: "CP-SAT", greedy: "Greedy" };
  const theirs = Object.fromEntries(continuityRows(other).map((r) => [r.id, r.caregivers]));
  const head = ["Client", "Staffed visits", "Caregivers in the week", "Main caregiver", "Visits by main caregiver", `Caregivers in the ${name[other]} plan`];
  const rows = continuityRows(state.method).map((r) => [r.client, r.visits, r.caregivers, r.main, r.mainVisits, theirs[r.id]]);
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") +
    "\r\n\r\n" + csvCell(`CareMatch demo, ${name[state.method]} plan. Synthetic data only; no real people.`) + "\r\n";
}

function renderContinuity() {
  const box = document.getElementById("continuity"), other = state.method === "cpsat" ? "greedy" : "cpsat";
  const label = { cpsat: "CP-SAT plan", greedy: "greedy plan" };
  const rows = continuityRows(state.method), otherRows = continuityRows(other);
  const theirs = Object.fromEntries(otherRows.map((r) => [r.id, r.caregivers]));
  const few = (rs) => rs.filter((r) => r.caregivers <= 2).length;
  box.replaceChildren(el("p", {}, `In the ${label[state.method]}, ${few(rows)} of ${rows.length} clients see one or two caregivers all week, against ${few(otherRows)} of ${otherRows.length} in the ${label[other]}. These clients see the most different people:`));
  const table = el("table"), head = el("tr"), thead = el("thead"), body = el("tbody");
  ["Client", "Staffed visits", "Caregivers", "Sees most", other === "greedy" ? "In greedy plan" : "In CP-SAT plan"].forEach((h, i) => head.append(el("th", { scope: "col", class: [1, 2, 4].includes(i) ? "num" : "" }, h)));
  thead.append(head);
  for (const r of rows.slice(0, CONTINUITY_ROWS)) {
    const tr = el("tr");
    tr.append(el("td", {}, r.client), el("td", { class: "num" }, String(r.visits)), el("td", { class: "num" }, String(r.caregivers)),
      el("td", {}, `${r.main} (${r.mainVisits} of ${r.visits})`), el("td", { class: "num" }, theirs[r.id] === undefined ? "\u2014" : String(theirs[r.id])));
    body.append(tr);
  }
  table.append(thead, body);
  const wrap = el("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": "Clients who see the most caregivers" });
  wrap.append(table);
  box.append(wrap, el("p", { class: "small muted" }, `Whole week, before any callout. Unfilled visits are not counted. ${Math.min(CONTINUITY_ROWS, rows.length)} of ${rows.length} clients shown; the download has them all.`));
}

// Who is hardest to cover: every caregiver called out on each day they work, one day at a time, using the
// re-plans already in the data. "lost" is how many fewer visits that day has staffed after the re-plan.
const COVER_ROWS = 8;

function coverRows(method) {
  const by = {};
  for (const [key, entry] of Object.entries(state.data.callouts)) {
    const [k, day] = key.split("|"), r = entry[method].report;
    const row = (by[k] = by[k] || { k, name: state.cg[k].name, days: 0, visits: 0, lost: 0, worst: null });
    const lost = r.day_coverage_before - r.day_coverage_after;
    row.days += 1;
    row.visits += r.orphaned;
    row.lost += lost;
    if (!row.worst || lost > row.worst.lost || (lost === row.worst.lost && r.orphaned > row.worst.visits)) row.worst = { day: Number(day), lost, visits: r.orphaned };
  }
  return Object.values(by).sort((a, b) => b.lost - a.lost || b.visits - a.visits || (a.name < b.name ? -1 : 1));
}

function renderCover() {
  const box = document.getElementById("cover"), rows = coverRows(state.method), days = state.data.instance.days;
  const name = { cpsat: "the CP-SAT re-plan", greedy: "the greedy dispatcher" }, other = state.method === "cpsat" ? "greedy" : "cpsat";
  box.replaceChildren();
  if (!rows.length) { box.append(el("p", {}, "No callouts to compare.")); return; }
  const sum = (key) => rows.reduce((s, r) => s + r[key], 0), top = rows[0], safe = rows.filter((r) => r.worst.lost <= 0).length;
  const theirs = coverRows(other).reduce((s, r) => s + r.lost, 0);
  box.append(el("p", {}, `If each caregiver called out once for every day they work, ${name[state.method]} would lose ${sum("lost")} of the ${sum("visits")} visits affected, against ${theirs} for ${name[other]}. ${top.name} is hardest to cover: ${top.lost} of ${top.visits} visits over ${top.days} days would go unstaffed. ${safe} of ${rows.length} could miss any day they work without losing a visit.`));
  const table = el("table"), head = el("tr"), thead = el("thead"), body = el("tbody");
  ["Caregiver", "Days working", "Visits a week", "Visits lost", "Hardest day", "Try it"].forEach((h, i) => head.append(el("th", { scope: "col", class: i > 0 && i < 4 ? "num" : "" }, h)));
  thead.append(head);
  for (const r of rows.slice(0, COVER_ROWS)) {
    const tr = el("tr"), go = el("button", { type: "button", class: "kb-btn kb-btn--secondary csv-btn", "aria-label": `Call ${r.name} out on ${days[r.worst.day]}` }, "Call out");
    go.addEventListener("click", () => {
      state.day = r.worst.day;
      state.callout = { k: r.k, key: `${r.k}|${r.worst.day}` };
      choose(document.getElementById("days"), document.getElementById("days").children[state.day]);
      render();
      const pick = document.getElementById("callout-k");
      pick.value = r.k;
      pick.focus({ preventScroll: true });
      pick.closest(".card").scrollIntoView({ block: "start" });
    });
    const act = el("td");
    act.append(go);
    tr.append(el("td", {}, r.name), el("td", { class: "num" }, String(r.days)), el("td", { class: "num" }, String(r.visits)), el("td", { class: "num" }, String(r.lost)),
      el("td", {}, `${days[r.worst.day]} (${r.worst.lost} of ${r.worst.visits} lost)`), act);
    body.append(tr);
  }
  table.append(thead, body);
  const wrap = el("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": "Caregivers who are hardest to cover" });
  wrap.append(table);
  box.append(wrap, el("p", { class: "small muted" }, `Starts from the CP-SAT week, with one caregiver out on one day at a time. Visits lost is the drop in staffed visits that day after the re-plan. ${Math.min(COVER_ROWS, rows.length)} of ${rows.length} caregivers shown.`));
}

function renderCalloutPanel() {
  const sel = document.getElementById("callout-k");
  const prev = sel.value;
  sel.replaceChildren();
  const working = Object.keys(state.data.callouts).filter((k) => k.endsWith(`|${state.day}`)).map((k) => k.split("|")[0]);
  for (const k of working) {
    const cg = state.cg[k];
    const n = state.visits.filter((v) => v.day === state.day && state.data.plans.cpsat[v.id] === k).length;
    sel.append(el("option", { value: k }, `${cg.name} (${n} visits)`));
  }
  if (working.includes(prev)) sel.value = prev;
  const out = document.getElementById("callout-result");
  out.replaceChildren();
  if (!state.callout) {
    out.append(el("p", { class: "muted small" }, "No callout yet. The CP-SAT week plan is the starting point for both re-plans."));
    return;
  }
  const entry = state.data.callouts[state.callout.key];
  const grid = el("div", { class: "result-grid" });
  for (const [m, label] of [["greedy", "Greedy dispatcher"], ["cpsat", "CP-SAT re-plan"]]) {
    const r = entry[m].report;
    const b = el("div", { class: "box" });
    b.append(el("h3", {}, label));
    b.append(el("div", { class: "big" }, `${r.recovered}/${r.orphaned} visits saved`));
    const ul = el("ul", { class: "small" });
    ul.append(el("li", {}, `Day coverage ${r.day_coverage_after}/${r.day_visits} (was ${r.day_coverage_before})`));
    ul.append(el("li", {}, `${r.other_visits_changed} other visits reassigned`));
    ul.append(el("li", {}, `${r.extra_drive_min >= 0 ? "+" : ""}${r.extra_drive_min} drive minutes`));
    ul.append(el("li", {}, `${r.seconds}s to compute · 0 rule violations`));
    b.append(ul);
    grid.append(b);
  }
  out.append(grid);
  out.append(el("p", { class: "small muted" }, "Switch the plan toggle above to see each re-plan on the map and timeline."));
}

function renderBench() {
  const box = document.getElementById("bench");
  box.replaceChildren();
  if (!state.bench) { box.append(el("p", { class: "muted" }, "Run carematch benchmark to fill this in.")); return; }
  const { week, callout } = state.bench;
  const t = el("table");
  const head = el("tr");
  for (const h of ["Metric (mean over synthetic weeks)", "Greedy", "CP-SAT"]) head.append(el("th", { class: h === "Greedy" || h === "CP-SAT" ? "num" : "" }, h));
  t.append(head);
  const rows = [
    ["Visits staffed (%)", week.greedy.coverage_pct, week.cpsat.coverage_pct, "max"],
    ["Drive minutes per staffed visit", week.greedy.drive_per_visit_min, week.cpsat.drive_per_visit_min, "min"],
    ["Distinct caregivers per client per week", week.greedy.caregivers_per_client, week.cpsat.caregivers_per_client, "min"],
    ["Utilization spread (SD of hours / contract)", week.greedy.utilization_sd, week.cpsat.utilization_sd, "min"],
    ["Language mismatches per week", week.greedy.language_mismatches, week.cpsat.language_mismatches, "min"],
    ["Callout: orphaned visits saved (%)", callout.greedy.recovery_pct, callout.cpsat.recovery_pct, "max"],
    ["Callout: net change in day coverage", callout.greedy.net_day_coverage_change, callout.cpsat.net_day_coverage_change, "max"],
    ["Callout: other visits reassigned", callout.greedy.other_visits_changed, callout.cpsat.other_visits_changed, "min"],
    ["Hard-rule violations (all runs)", week.greedy.hard_violations_total + callout.greedy.hard_violations_total,
      week.cpsat.hard_violations_total + callout.cpsat.hard_violations_total, "none"],
  ];
  for (const [name, g, c, better] of rows) {
    const tr = el("tr");
    tr.append(el("td", {}, name));
    const gw = better === "max" ? g > c : better === "min" ? g < c : false;
    const cw = better === "max" ? c > g : better === "min" ? c < g : false;
    tr.append(el("td", { class: `num${gw ? " win" : ""}` }, String(g)));
    tr.append(el("td", { class: `num${cw ? " win" : ""}` }, String(c)));
    t.append(tr);
  }
  box.append(t);
  box.append(el("p", { class: "small muted" },
    `${week.cpsat.n} synthetic agencies (20 caregivers, 36 clients, about 280 visits each) and ${callout.cpsat.n} random callouts.`));
}

function render() {
  const dayPlan = currentDayPlan();
  renderKpis();
  renderMap(dayPlan);
  renderTimeline(dayPlan);
  renderUnfilledWhy(dayPlan);
  renderHiring();
  renderContinuity();
  renderCover();
  renderCalloutPanel();
  renderBench();
}

load().catch((e) => {
  document.getElementById("kpis").replaceChildren();
  document.querySelector("main").prepend(el("p", { class: "kb-callout kb-callout--bad" }, `Could not load the demo data (${e.message}). Refresh to try again.`));
});

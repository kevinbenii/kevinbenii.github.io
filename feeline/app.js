"use strict";
// FeeLine dashboard. Plain JS, no dependencies. Every string from the data goes
// through textContent and is never parsed as HTML, so the page cannot be script-injected.

const SVGNS = "http://www.w3.org/2000/svg";
const state = { data: null, sort: { k: "fee_usd_m", dir: -1 }, q: "", pos: "", buy: "" };

function el(tag, attrs = {}, text) {
  const svg = tag.startsWith("svg:");
  const e = svg ? document.createElementNS(SVGNS, tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (text !== undefined) e.textContent = String(text);
  return e;
}
const $ = (id) => document.getElementById(id);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
// All money is US dollars. usdM takes millions; usd takes plain dollars.
const usdM = (m) => (m >= 1000 ? `$${(m / 1000).toFixed(2)}bn` : `$${m.toFixed(m < 10 ? 1 : 0)}m`);
const usd = (v) => (v >= 1e9 ? `$${+(v / 1e9).toFixed(1)}bn` : v >= 1e6 ? `$${+(v / 1e6).toFixed(1)}m` : v >= 1e3 ? `$${+(v / 1e3).toFixed(1)}k` : `$${v}`);
const pct = (v) => `${v > 0 ? "+" : ""}${v.toFixed(0)}%`;
const playerLabel = (t, all) => (all.filter((o) => o.player === t.player).length > 1 ? `${t.player} (${t.move_no})` : t.player);

async function load() {
  const res = await fetch("data/feeline.json", { credentials: "omit" });
  if (!res.ok) throw new Error("load failed");
  state.data = await res.json();
  renderKpis(); renderRecords(); renderEras(); renderBuyers(); buildFilters(); renderTable();
  buildEstimator(); renderEval(); renderClubs(); renderWomen(); renderSource(); renderFx();
}

function renderKpis() {
  const k = state.data.kpis, rec = state.data.transfers[0];
  const box = $("kpis");
  box.replaceChildren();
  const items = [
    ["Top-50 fees, total", usdM(k.total_usd_bn * 1000), `${k.transfers} deals, ${Math.min(...state.data.transfers.map((t) => t.year))} to ${Math.max(...state.data.transfers.map((t) => t.year))}`],
    ["Record fee", usdM(k.record_usd_m), `${rec.player}, ${rec.year}`],
    ["Paid by English clubs", `${k.england_buyer_share_pct.toFixed(0)}%`, "of the top 50 deals"],
    ["Top-50 deals since 2025", String(k.since_2025), "of 50 happened in the last two seasons"],
    ["Record growth", `${k.record_growth_pct}%/yr`, `world record since 1893, doubling every ${state.data.growth.all.doubling_years} yrs`],
  ];
  for (const [l, v, c] of items) {
    const d = el("div", { class: "kpi" });
    d.append(el("div", { class: "label" }, l), el("div", { class: "val" }, v), el("div", { class: "cmp" }, c));
    box.append(d);
  }
}

function renderRecords() {
  const recs = state.data.records, g = state.data.growth;
  const W = 900, H = 340, P = { l: 56, r: 18, t: 16, b: 30 };
  const x0 = 1890, x1 = 2026, yMin = 2, yMax = 9; // log10(USD)
  const X = (yr) => P.l + ((yr - x0) / (x1 - x0)) * (W - P.l - P.r);
  const Y = (v) => H - P.b - ((Math.log10(v) - yMin) / (yMax - yMin)) * (H - P.t - P.b);
  const svg = el("svg:svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `World transfer record fee by year in US dollars, log scale, from ${usd(recs[0].fee_usd)} in ${recs[0].year} to ${usd(recs[recs.length - 1].fee_usd)} in ${recs[recs.length - 1].year}` });
  const axis = el("svg:g", { class: "axis" });
  for (let p = 3; p <= 9; p++) {
    const y = Y(10 ** p);
    axis.append(el("svg:line", { class: "grid-line", x1: P.l, x2: W - P.r, y1: y, y2: y }));
    axis.append(el("svg:text", { x: P.l - 8, y: y + 4, "text-anchor": "end" }, usd(10 ** p)));
  }
  for (let yr = 1900; yr <= 2020; yr += 20) axis.append(el("svg:text", { x: X(yr), y: H - 8, "text-anchor": "middle" }, yr));
  svg.append(axis);
  // least-squares trend on log(fee) – same fit as feeline/model.py log_linear_growth
  const xs = recs.map((r) => r.year), ys = recs.map((r) => Math.log(r.fee_usd));
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  let sxy = 0, sxx = 0;
  xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; });
  const b = sxy / sxx, a = my - b * mx;
  svg.append(el("svg:path", { class: "trend", d: `M${X(1893)},${Y(Math.exp(a + b * 1893))}L${X(2026)},${Y(Math.exp(a + b * 2026))}` }));
  let d = "", area = "";
  recs.forEach((r, i) => {
    const px = X(r.year), py = Y(r.fee_usd);
    d += i === 0 ? `M${px},${py}` : `H${px}V${py}`;
  });
  d += `H${X(2026)}`;
  area = `${d}V${H - P.b}H${X(recs[0].year)}Z`;
  svg.append(el("svg:path", { class: "area", d: area }), el("svg:path", { class: "step", d }));
  const callouts = new Set(["Johan Cruyff", "Diego Maradona", "Luís Figo", "Neymar", "Willie Groves", "Bernabé Ferreyra"]);
  const seen = new Set();
  for (const r of recs) {
    const c = el("svg:circle", { class: "pt", cx: X(r.year), cy: Y(r.fee_usd), r: 4, tabindex: 0 });
    c.append(el("svg:title", {}, `${r.year}: ${r.player}, ${r.from_club} → ${r.to_club}, ${usd(r.fee_usd)}${r.fee_is_range ? " (midpoint of reported range)" : ""}`));
    svg.append(c);
    if (callouts.has(r.player) && !seen.has(r.player)) {
      seen.add(r.player);
      const below = r.year < 2010; // the line rises to the right, so the space below-right is free
      svg.append(el("svg:text", { class: "callout", x: X(r.year) + (below ? 6 : -10), y: Y(r.fee_usd) + (below ? 20 : -10), "text-anchor": below ? "start" : "end" }, `${r.player} ${r.year}`));
    }
  }
  $("rec-chart").replaceChildren(svg);
  $("rec-note").textContent = "(log scale, USD at each year’s exchange rate)";
  const last = recs[recs.length - 1];
  $("rec-caption").textContent = `The record has grown about ${g.all.annual_growth_pct}% a year since 1893 (dashed trend, R² ${g.all.r2}), doubling every ${g.all.doubling_years} years. Since 1990 it still grew ${g.since_1990.annual_growth_pct}% a year. ${last.player}’s ${usd(last.fee_usd)} in ${last.year} is still the record. Hover or tab to a point for the deal.`;
}

function bars(container, rows, { max, fmt, cls } = {}) {
  const m = max ?? Math.max(...rows.map((r) => r.value), 1);
  container.replaceChildren();
  for (const r of rows) {
    const row = el("div", { class: "bar" });
    const track = el("div", { class: "track" });
    track.append(el("div", { class: `fill w${clamp(Math.round((100 * r.value) / m), 0, 100)} ${cls || ""}` }));
    row.append(el("span", { class: "name", title: r.name }, r.name), track, el("span", { class: "v" }, fmt(r.value)));
    container.append(row);
  }
}

function renderEras() {
  bars($("eras"), state.data.eras.map((e) => ({ name: `${e.era} (${e.count})`, value: e.england_buyer_share_pct })), { max: 100, fmt: (v) => `${v.toFixed(0)}%` });
}
function renderBuyers() {
  bars($("buyers"), state.data.by_buyer.map((b) => ({ name: `${b.country} (${b.count})`, value: b.spend_usd_m })), { fmt: usdM });
}

function buildFilters() {
  const ts = state.data.transfers;
  const add = (sel, vals) => { for (const v of vals) sel.append(el("option", { value: v }, v)); };
  add($("f-pos"), [...new Set(ts.map((t) => t.position))].sort());
  add($("f-buy"), [...new Set(ts.map((t) => t.to_country))].sort());
  $("q").addEventListener("input", (e) => { state.q = String(e.target.value).slice(0, 40).toLowerCase(); renderTable(); });
  $("f-pos").addEventListener("change", (e) => { state.pos = e.target.value; renderTable(); });
  $("f-buy").addEventListener("change", (e) => { state.buy = e.target.value; renderTable(); });
  for (const btn of document.querySelectorAll("#tbl th button")) {
    btn.addEventListener("click", () => {
      const k = btn.dataset.k;
      state.sort = { k, dir: state.sort.k === k ? -state.sort.dir : (k === "player" || k === "position" ? 1 : -1) };
      renderTable();
    });
  }
}

function renderTable() {
  const all = state.data.transfers;
  const { k, dir } = state.sort;
  const rows = all.filter((t) => (!state.pos || t.position === state.pos) && (!state.buy || t.to_country === state.buy)
    && (!state.q || `${t.player} ${t.from_club} ${t.to_club}`.toLowerCase().includes(state.q)))
    .sort((a, b) => (typeof a[k] === "string" ? a[k].localeCompare(b[k]) : a[k] - b[k]) * dir || b.fee_usd_m - a.fee_usd_m);
  const tb = $("tbl").tBodies[0];
  tb.replaceChildren();
  for (const t of rows) {
    const tr = el("tr");
    const pl = el("td"); pl.append(el("strong", {}, playerLabel(t, all)), el("span", { class: "sub" }, t.nationality));
    const mv = el("td"); mv.append(document.createTextNode(`${t.from_club} → ${t.to_club}`), el("span", { class: "sub" }, `${t.from_country} → ${t.to_country}`));
    const pr = el("td", { class: "num" });
    pr.append(el("span", { class: `prem ${t.premium_pct > 10 ? "hi" : t.premium_pct < -10 ? "lo" : "mid"}` }, pct(t.premium_pct)));
    tr.append(pl, el("td", {}, t.year), mv, el("td", {}, t.position), el("td", { class: "num" }, t.fee_usd_m.toFixed(1)), el("td", { class: "num" }, t.model_usd_m.toFixed(1)), pr);
    tb.append(tr);
  }
  if (!rows.length) { const tr = el("tr"); tr.append(el("td", { colspan: 7, class: "muted" }, "No transfers match these filters.")); tb.append(tr); }
  for (const th of document.querySelectorAll("#tbl th")) {
    const b = th.querySelector("button");
    if (b && b.dataset.k === k) th.setAttribute("aria-sort", dir > 0 ? "ascending" : "descending"); else th.removeAttribute("aria-sort");
  }
  $("tbl-count").textContent = `(${rows.length} shown)`;
}

// --- estimator: exp(intercept + x·coef), same features as feeline/model.py featurize ---
function featurize(m, year, pos, buyer, seller, repeat) {
  const x = [(year - m.year0) / m.year_scale];
  for (const p of m.positions) x.push(p === pos ? 1 : 0);
  for (const c of m.buyers) x.push(c === buyer ? 1 : 0);
  x.push(m.buyers.includes(buyer) ? 0 : 1);
  for (const c of m.sellers) x.push(c === seller ? 1 : 0);
  x.push(m.sellers.includes(seller) ? 0 : 1);
  x.push(repeat ? 1 : 0, buyer === seller ? 1 : 0);
  return x;
}
// The model predicts the euro fee; convert with that year's average USD per EUR (latest year for later years).
function usdPerEur(m, year) {
  const yrs = Object.keys(m.usd_per_eur).map(Number).sort((a, b) => a - b);
  const y = clamp(year, yrs[0], yrs[yrs.length - 1]);
  return m.usd_per_eur[String(y)];
}
function estimate(m, year, ...rest) {
  const x = featurize(m, year, ...rest);
  return Math.exp(m.intercept + x.reduce((s, v, i) => s + v * m.coef[i], 0)) * usdPerEur(m, year);
}

function buildEstimator() {
  const m = state.data.model;
  const opt = (sel, vals, def) => { for (const v of vals) { const o = el("option", { value: v }, v); if (v === def) o.selected = true; sel.append(o); } };
  opt($("e-year"), Array.from({ length: 12 }, (_, i) => String(2016 + i)), "2026");
  opt($("e-pos"), m.positions, "Midfielder");
  opt($("e-buy"), [...m.buyers, "Other"], "England");
  opt($("e-sell"), [...m.sellers, "Other"], "Germany");
  const run = () => {
    const year = clamp(parseInt($("e-year").value, 10) || 2026, 2000, 2030);
    const allowed = (v, list) => (list.includes(v) ? v : "Other");
    const pos = m.positions.includes($("e-pos").value) ? $("e-pos").value : "Midfielder";
    const v = estimate(m, year, pos, allowed($("e-buy").value, m.buyers), allowed($("e-sell").value, m.sellers), $("e-rep").checked);
    const lo = Math.max(m.floor_usd_m, v * Math.exp(m.interval80[0])), hi = v * Math.exp(m.interval80[1]);
    $("e-val").textContent = usdM(v);
    $("e-range").textContent = `80% of comparable deals land between ${usdM(lo)} and ${usdM(hi)} (from leave-one-out errors).`;
  };
  for (const id of ["e-year", "e-pos", "e-buy", "e-sell", "e-rep"]) $(id).addEventListener("change", run);
  run();
}

function renderEval() {
  const e = state.data.model.eval;
  const tb = $("eval").tBodies[0];
  tb.replaceChildren();
  for (const [name, s] of [["FeeLine ridge model", e.model], ["Baseline: median fee", e.baseline_median], ["Baseline: season trend only", e.baseline_year_only]]) {
    const tr = el("tr");
    tr.append(el("td", {}, name), el("td", { class: "num" }, s.mae_usd_m.toFixed(1)), el("td", { class: "num" }, `${s.mape_pct.toFixed(1)}%`), el("td", { class: "num" }, s.r2_log.toFixed(2)));
    tb.append(tr);
  }
  const m = state.data.model;
  const nice = { "year": "Each 5 seasons later", "repeat_move": "Repeat top-50 move", "domestic": "Same-country move" };
  const rows = m.features.map((f, i) => ({ f, c: m.coef[i] })).filter((r) => Math.abs(r.c) >= 0.05 && !r.f.endsWith(":Other"))
    .sort((a, b) => Math.abs(b.c) - Math.abs(a.c)).slice(0, 8);
  const box = $("coef");
  box.replaceChildren();
  const mx = Math.max(...rows.map((r) => Math.abs(Math.exp(r.c) - 1)));
  for (const r of rows) {
    const eff = (Math.exp(r.c) - 1) * 100;
    const label = nice[r.f] || r.f.replace("pos:", "Position: ").replace("buyer:", "Buyer: ").replace("seller:", "Seller: ");
    const w = clamp(Math.round((50 * Math.abs(eff)) / (mx * 100)), 1, 50);
    const row = el("div", { class: "bar" }), track = el("div", { class: "track" });
    track.append(el("div", { class: `fill w${w} l${eff >= 0 ? 50 : 50 - w} ${eff < 0 ? "neg" : ""}` }));
    row.append(el("span", { class: "name", title: label }, label), track, el("span", { class: "v" }, pct(eff)));
    box.append(row);
  }
  box.classList.add("bars--signed");
  $("eval-note").textContent = `Scored on ${e.n} deals with ${e.method}. The model cuts the average error by ${e.mae_improvement_pct}% against the median baseline. Effects are relative to the average deal and are shrunk by ridge (strength ${m.alpha}). Small groups, like French buyers (two PSG deals), carry big effects from few rows.`;
}

function renderClubs() {
  const rows = [...state.data.clubs].sort((a, b) => b.net_usd_m - a.net_usd_m);
  const pick = [...rows.slice(0, 5), ...rows.slice(-5)];
  const mx = Math.max(...pick.map((r) => Math.abs(r.net_usd_m)));
  const box = $("clubs");
  box.replaceChildren();
  for (const r of pick) {
    const w = clamp(Math.round((50 * Math.abs(r.net_usd_m)) / mx), 1, 50);
    const row = el("div", { class: "bar" }), track = el("div", { class: "track" });
    track.append(el("div", { class: `fill w${w} l${r.net_usd_m >= 0 ? 50 : 50 - w} ${r.net_usd_m < 0 ? "neg" : ""}` }));
    row.append(el("span", { class: "name", title: r.club }, r.club), track, el("span", { class: "v" }, `${r.net_usd_m > 0 ? "+" : "−"}${usdM(Math.abs(r.net_usd_m))}`));
    box.append(row);
  }
}

function renderWomen() {
  const w = state.data.women;
  $("w-note").textContent = `The women’s record is ${w.record.player}’s ${usdM(w.record.fee_usd_k / 1000)} move in ${w.record.year}. The biggest men’s fee that year was ${usdM(w.men_top_same_year_usd_m)}, about ${w.gap_ratio} times as much. ${w.transfers.filter((t) => t.year >= 2025).length} of the ${w.transfers.length} biggest women’s fees were paid in 2025 or later.`;
  const tb = $("wtbl").tBodies[0];
  tb.replaceChildren();
  for (const t of w.transfers) {
    const tr = el("tr");
    const pl = el("td"); pl.append(el("strong", {}, t.player), el("span", { class: "sub" }, `${t.nationality} · ${t.position}`));
    tr.append(pl, el("td", {}, `${t.from_club} → ${t.to_club}`), el("td", { class: "num" }, `${t.fee_is_upper_bound ? "<" : ""}${t.fee_usd_k.toLocaleString("en-US")}`), el("td", { class: "num" }, t.year));
    tb.append(tr);
  }
}

function renderFx() {
  const fx = state.data.fx, box = $("fx-note");
  if (!box) return;
  const r = (c, y) => fx.rates.find((x) => x.currency === c && x.year === y);
  const e17 = r("EUR", 2017), g1893 = r("GBP", 1893);
  box.textContent = `${fx.method} Example: 2017 at $${e17.usd_per_unit.toFixed(4)} per euro; 1893 at $${g1893.usd_per_unit.toFixed(2)} per pound. ` +
    `Sources: ${fx.sources.map((s) => s.name).join("; ")}.`;
}

function renderSource() {
  const s = state.data.source, span = $("src-line");
  span.replaceChildren(document.createTextNode(`${s.publisher}, “`));
  const a = el("a", { href: "https://en.wikipedia.org/wiki/List_of_most_expensive_association_football_transfers", rel: "noopener noreferrer" }, s.title);
  const l = el("a", { href: "https://creativecommons.org/licenses/by-sa/4.0/", rel: "noopener noreferrer" }, s.license);
  span.append(a, document.createTextNode(`”, copy of ${s.retrieved}, `), l, document.createTextNode("."));
}

load().catch(() => { $("load-error").hidden = false; $("kpis").replaceChildren(); });

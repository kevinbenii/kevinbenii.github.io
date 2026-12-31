// ShopLens dashboard. Static: reads data/shoplens.json produced by `python -m shoplens.pipeline`.
// All text goes into the page through textContent only, so data cannot inject markup.
"use strict";

const $ = (id) => document.getElementById(id);
const usd = (v, d = 0) => "$" + Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
const num = (v, d = 0) => Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
const pct = (v, d = 0) => (100 * v).toFixed(d) + "%";
const BLUE = "#008060", GREY = "#a3adbd", GREEN = "#047857", ORANGE = "#d97706";

// Shared portfolio chart style (kb design system): Inter, quiet grid, rounded bars
if (window.Chart) {
  Chart.defaults.font.family = "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.color = "#556070";
  Chart.defaults.borderColor = "#e9edf3";
  Chart.defaults.elements.bar.borderRadius = 4;
  Chart.defaults.elements.line.tension = 0.3;
  Chart.defaults.elements.point.radius = 2;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.boxWidth = 8;
  Chart.defaults.plugins.tooltip.backgroundColor = "#0b1220";
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
}

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined && text !== null) e.textContent = String(text);
  if (cls) e.className = cls;
  return e;
}

const CSV_SOURCE = "Source: ShopLens demo, https://kevinbenii.github.io/shoplens/ . Sales data: Online Retail (Chen, Sain, Guo 2012), UCI Machine Learning Repository, CC BY 4.0, doi:10.24432/C5BW33.";
// CSV export. Numbers stay numbers; text cells that a spreadsheet could run as a formula get a leading quote.
function csvCell(v) {
  if (v === undefined || v === null || (typeof v === "number" && !Number.isFinite(v))) return "";
  if (typeof v === "number") return String(v);
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
function tableCsv(cols, rows) {
  const cell = (c, r) => (c.num && typeof r[c.key] === "number" ? r[c.key] : c.fmt ? c.fmt(r[c.key], r) : r[c.key]);
  return [cols.map((c) => csvCell(c.label)), ...rows.map((r) => cols.map((c) => csvCell(cell(c, r))))]
    .map((line) => line.join(",")).join("\r\n") + "\r\n\r\n" + csvCell(CSV_SOURCE) + "\r\n";
}
function downloadText(name, text) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" }));
  const a = el("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const tableData = {};
function addCsvButton(id) {
  const t = $(id);
  const card = t.closest(".card");
  if (!card || card.querySelector(`[data-csv="${id}"]`)) return;
  const title = card.querySelector("h3")?.firstChild?.textContent.trim() || id;
  const b = el("button", "Download CSV", "kb-btn csv-btn");
  b.type = "button";
  b.dataset.csv = id;
  b.setAttribute("aria-label", "Download CSV: " + title);
  b.addEventListener("click", () => {
    const d = tableData[id];
    if (d) downloadText("shoplens-" + id + ".csv", tableCsv(d.cols, d.rows));
  });
  const bar = el("div", null, "csv-bar");
  bar.appendChild(b);
  card.appendChild(bar);
}

function table(id, cols, rows, rowClass) {
  const t = $(id);
  t.replaceChildren();
  tableData[id] = { cols, rows };
  addCsvButton(id);
  const tr = el("tr");
  cols.forEach((c) => tr.appendChild(el("th", c.label, c.num ? "n" : "")));
  t.appendChild(tr);
  rows.forEach((r) => {
    const row = el("tr", null, rowClass ? rowClass(r) : "");
    cols.forEach((c) => row.appendChild(el("td", c.fmt ? c.fmt(r[c.key], r) : r[c.key], c.num ? "n" : "")));
    t.appendChild(row);
  });
}

function kpis(id, items) {
  const box = $(id);
  box.replaceChildren();
  items.forEach(([v, l]) => {
    const k = el("div", null, "kpi");
    k.appendChild(el("div", v, "v"));
    k.appendChild(el("div", l, "l"));
    box.appendChild(k);
  });
}

const charts = {};
function chart(id, cfg) {
  if (charts[id]) charts[id].destroy();
  cfg.options = Object.assign({ responsive: true, animation: false, plugins: { legend: { position: "bottom" } } }, cfg.options || {});
  charts[id] = new Chart($(id), cfg);
}

const MODEL_LABEL = { seasonal_naive: "Seasonal naive (same weekday last week)", seasonal_mean4: "Mean of last 4 same weekdays", lightgbm: "LightGBM global model" };

function render(D) {
  const A = D.analytics, K = A.kpis, F = D.forecast, S = D.seo;

  // Overview
  kpis("kpis", [
    [usd(K.revenue), "Net merchandise revenue"], [num(K.orders), "Orders"], [usd(K.aov, 2), "Average order value"],
    [num(K.customers), "Identified customers"], [pct(K.repeat_customer_rate), "Customers who ordered again"],
    [pct(K.return_rate_units, 1), "Units returned"],
  ]);
  const months = A.monthly.map((m) => m.month.slice(0, 7));
  chart("ch-monthly", {
    data: { labels: months, datasets: [
      { type: "bar", label: "Revenue (USD)", data: A.monthly.map((m) => m.revenue), backgroundColor: BLUE, yAxisID: "y" },
      { type: "line", label: "Orders", data: A.monthly.map((m) => m.orders), borderColor: ORANGE, backgroundColor: ORANGE, yAxisID: "y1" },
    ] },
    options: { scales: { y: { position: "left" }, y1: { position: "right", grid: { drawOnChartArea: false } } } },
  });
  const lgb = F.summary.find((s) => s.model === "lightgbm"), sn = F.summary.find((s) => s.model === "seasonal_naive");
  const ins = $("insights");
  ins.replaceChildren();
  [
    `${pct(K.champions_customer_share)} of customers (the "Champions" RFM segment) bring in ${pct(K.champions_revenue_share)} of revenue.`,
    `${pct(K.a_class_sku_share)} of products make 80% of revenue (A class). Those are the SKUs to never run out of.`,
    (() => {
      const full = A.monthly.slice(0, -1); // the last month is partial (data ends on the 9th)
      const hi = full.reduce((a, b) => (a.revenue > b.revenue ? a : b)), lo = full.reduce((a, b) => (a.revenue < b.revenue ? a : b));
      const name = (m) => new Date(m.month + "T00:00:00").toLocaleString("en-US", { month: "long", year: "numeric" });
      return `Revenue peaks in ${name(hi)} at ${usd(hi.revenue)}, ${num(hi.revenue / lo.revenue, 1)}x the quietest month (${name(lo)}). Build stock from September.`;
    })(),
    `The next-week SKU forecast cuts error from ${pct(sn.sku_week_wape)} to ${pct(lgb.sku_week_wape)} WAPE vs the seasonal-naive baseline (${F.folds} weekly backtests).`,
    `Product pages scored ${S.store.before.avg_score}/100 on the SEO audit before the copy assistant and ${S.store.after.avg_score}/100 after.`,
  ].forEach((t) => ins.appendChild(el("li", t)));
  buildPrintSummary(D, [...ins.children].map((li) => li.textContent));
  chart("ch-cats", {
    type: "bar",
    data: { labels: A.categories.map((c) => c.category), datasets: [{ label: "Revenue (USD)", data: A.categories.map((c) => c.revenue), backgroundColor: BLUE }] },
    options: { indexAxis: "y", plugins: { legend: { display: false } } },
  });

  buildWeekdays(A.daily);

  // Forecast
  $("fc-note").textContent = `Top ${F.skus} SKUs by revenue, daily units, forecast 7 days ahead from each Monday. ` +
    `${F.folds} rolling weekly origins; every model only sees data before the origin. WAPE = total absolute error ÷ total units.`;
  const best = F.summary.reduce((a, b) => (a.sku_week_wape < b.sku_week_wape ? a : b)).model;
  table("fc-summary", [
    { label: "Model", key: "model", fmt: (v) => MODEL_LABEL[v] || v },
    { label: "SKU-week WAPE", key: "sku_week_wape", num: 1, fmt: (v) => pct(v, 1) },
    { label: "SKU-day WAPE", key: "wape", num: 1, fmt: (v) => pct(v, 1) },
    { label: "Store-week WAPE", key: "weekly_total_wape", num: 1, fmt: (v) => pct(v, 1) },
    { label: "Bias", key: "bias", num: 1, fmt: (v) => (v > 0 ? "+" : "") + pct(v, 1) },
    { label: "Weeks won", key: "folds_won", num: 1 },
  ], F.summary, (r) => (r.model === best ? "best" : ""));
  const wk = F.weekly_totals.map((w) => "w/c " + w.origin);
  chart("ch-fc", {
    type: "line",
    data: { labels: wk, datasets: [
      { label: "Actual", data: F.weekly_totals.map((w) => w.actual), borderColor: "#0f172a", backgroundColor: "#0f172a", borderWidth: 3 },
      { label: "LightGBM", data: F.weekly_totals.map((w) => w.lightgbm), borderColor: GREEN, backgroundColor: GREEN },
      { label: "Seasonal naive", data: F.weekly_totals.map((w) => w.seasonal_naive), borderColor: GREY, backgroundColor: GREY, borderDash: [5, 4] },
    ] },
  });
  chart("ch-folds", {
    type: "bar",
    data: { labels: F.per_fold.map((f) => f.origin), datasets: [
      { label: "Seasonal naive", data: F.per_fold.map((f) => f.seasonal_naive), backgroundColor: GREY },
      { label: "Mean of 4 weeks", data: F.per_fold.map((f) => f.seasonal_mean4), backgroundColor: ORANGE },
      { label: "LightGBM", data: F.per_fold.map((f) => f.lightgbm), backgroundColor: GREEN },
    ] },
  });
  table("fc-next", [
    { label: "SKU", key: "stock_code" }, { label: "Product", key: "description" },
    { label: "Forecast units, w/c " + (F.next_week[0] || {}).week_start, key: "forecast_units", num: 1, fmt: (v) => num(v) },
    { label: "Last week (actual)", key: "last_week_units", num: 1, fmt: (v) => num(v) },
  ], F.next_week.slice(0, 12));
  buildReorder(F, lgb);

  // Customers
  chart("ch-seg", {
    type: "bar",
    data: { labels: A.segments.map((s) => s.rfm_segment), datasets: [
      { label: "Customers", data: A.segments.map((s) => s.customers), backgroundColor: GREY, yAxisID: "y" },
      { label: "Revenue (USD)", data: A.segments.map((s) => s.revenue), backgroundColor: BLUE, yAxisID: "y1" },
    ] },
    options: { scales: { y: { position: "left" }, y1: { position: "right", grid: { drawOnChartArea: false } } } },
  });
  table("seg-table", [
    { label: "Segment", key: "rfm_segment" }, { label: "Customers", key: "customers", num: 1, fmt: (v) => num(v) },
    { label: "Revenue share", key: "revenue_share", num: 1, fmt: (v) => pct(v, 1) },
    { label: "Avg orders", key: "avg_orders", num: 1 }, { label: "Days since last order", key: "avg_recency_days", num: 1 },
  ], A.segments);
  buildNewReturning(A.monthly);
  buildWinback(A.segments);
  const cohorts = [...new Set(A.cohorts.map((c) => c.cohort_month))];
  const maxM = Math.max(...A.cohorts.map((c) => c.months_since));
  const ct = $("cohort");
  ct.replaceChildren();
  const head = el("tr");
  ["Cohort", "Size", ...Array.from({ length: maxM }, (_, i) => "+" + (i + 1))].forEach((h) => head.appendChild(el("th", h)));
  ct.appendChild(head);
  cohorts.forEach((cm) => {
    const r = el("tr");
    const cells = A.cohorts.filter((c) => c.cohort_month === cm);
    r.appendChild(el("td", cm.slice(0, 7)));
    r.appendChild(el("td", cells[0].cohort_size));
    for (let m = 1; m <= maxM; m++) {
      const c = cells.find((x) => x.months_since === m);
      const td = el("td", c ? pct(c.retention) : "");
      if (c) td.style.background = `rgba(0,128,96,${Math.min(1, c.retention * 1.6).toFixed(2)})`;
      if (c && c.retention > 0.35) td.style.color = "#fff";
      r.appendChild(td);
    }
    ct.appendChild(r);
  });
  // CSV: one row per cohort, retention as a 0-1 share per month after the first order.
  tableData.cohort = {
    cols: [{ label: "Cohort month", key: "cohort" }, { label: "Cohort size", key: "size", num: 1 },
      ...Array.from({ length: maxM }, (_, i) => ({ label: "Retention +" + (i + 1) + " mo", key: "m" + (i + 1), num: 1 }))],
    rows: cohorts.map((cm) => {
      const cells = A.cohorts.filter((c) => c.cohort_month === cm);
      const row = { cohort: cm.slice(0, 7), size: cells[0].cohort_size };
      for (let m = 1; m <= maxM; m++) row["m" + m] = cells.find((x) => x.months_since === m)?.retention;
      return row;
    }),
  };
  addCsvButton("cohort");

  // Products
  table("top-products", [
    { label: "#", key: "_i" }, { label: "Product", key: "description" }, { label: "Category", key: "category" },
    { label: "Revenue", key: "revenue", num: 1, fmt: (v) => usd(v) }, { label: "Units", key: "units", num: 1, fmt: (v) => num(v) },
  ], A.top_products.map((p, i) => Object.assign({ _i: i + 1 }, p)));
  table("pairs", [
    { label: "If they buy", key: "description_a" }, { label: "they also buy", key: "description_b" },
    { label: "Orders", key: "orders_together", num: 1, fmt: (v) => num(v) }, { label: "Lift", key: "lift", num: 1, fmt: (v) => num(v, 1) + "x" },
  ], A.basket_pairs);
  const totRev = A.abc.reduce((s, r) => s + r.revenue, 0), totSku = A.abc.reduce((s, r) => s + r.skus, 0);
  table("abc", [
    { label: "Class", key: "abc_class" }, { label: "SKUs", key: "skus", num: 1, fmt: (v) => `${num(v)} (${pct(v / totSku)})` },
    { label: "Revenue", key: "revenue", num: 1, fmt: (v) => `${usd(v)} (${pct(v / totRev)})` },
  ], A.abc);
  table("returns", [
    { label: "Product", key: "description" }, { label: "Sold", key: "units", num: 1, fmt: (v) => num(v) },
    { label: "Returned", key: "units_returned", num: 1, fmt: (v) => num(v) }, { label: "Rate", key: "return_rate", num: 1, fmt: (v) => pct(v, 1) },
  ], A.returns);

  // SEO & copy
  const ev = S.store.evals.pass_rates;
  kpis("seo-kpis", [
    [S.store.before.avg_score + " → " + S.store.after.avg_score, "Avg SEO score, before → after"],
    [S.store.before.products, "Product pages audited"],
    [pct(ev.all_pass), "Generated copy passing every check"],
    [pct(Math.min(ev.faithful_colors, ev.faithful_materials, ev.faithful_numbers)), "Faithfulness (no invented facts)"],
  ]);
  const ic = S.store.before.issue_counts, ia = S.store.after.issue_counts;
  const keys = Object.keys(ic);
  chart("ch-issues", {
    type: "bar",
    data: { labels: keys, datasets: [
      { label: "Before", data: keys.map((k) => ic[k]), backgroundColor: "#b42318" },
      { label: "After", data: keys.map((k) => ia[k] || 0), backgroundColor: GREEN },
    ] },
    options: { indexAxis: "y" },
  });
  table("evals", [{ label: "Check", key: "k" }, { label: "Pass rate", key: "v", num: 1, fmt: (v) => pct(v) }],
    Object.entries(ev).map(([k, v]) => ({ k: k.replaceAll("_", " "), v })));
  const pick = $("product-pick");
  pick.replaceChildren();
  S.store.copies.forEach((c, i) => { const o = el("option", c.raw_title); o.value = String(i); pick.appendChild(o); });
  const audits = Object.fromEntries(S.store.before.audits.map((a) => [a.handle, a]));
  const showProduct = () => {
    const c = S.store.copies[Number(pick.value)];
    const b = audits[c.handle];
    $("b-score").textContent = b.score + "/100";
    $("a-score").textContent = S.store.after_scores[c.handle] + "/100";
    $("provider").textContent = "written by: " + c.provider;
    const field = (box, label, value) => {
      const f = el("div", null, "field");
      f.appendChild(el("b", label));
      f.appendChild(value ? el("div", value) : el("div", "(empty)", "empty"));
      box.appendChild(f);
    };
    const bx = $("before"), ax = $("after");
    bx.replaceChildren(); ax.replaceChildren();
    field(bx, "Title", c.raw_title); field(bx, "SEO title", ""); field(bx, "Meta description", ""); field(bx, "Description", ""); field(bx, "Image alt text", "");
    const iss = el("ul");
    b.issues.forEach((i) => iss.appendChild(el("li", `${i.severity}: ${i.message}`)));
    bx.appendChild(iss);
    field(ax, "Title", c.title); field(ax, "SEO title", c.seo_title); field(ax, "Meta description", c.meta_description);
    field(ax, "Description", c.body); field(ax, "Image alt text", c.alt_text); field(ax, "Tags", c.tags.join(", "));
  };
  pick.addEventListener("change", showProduct);
  showProduct();
  table("boutique", [
    { label: "Product", key: "title" }, { label: "Score", key: "score", num: 1 },
    { label: "Issues", key: "issues", fmt: (v) => v.map((i) => i.check.replaceAll("_", " ")).join(", ") || "none" },
  ], S.demo_boutique.audits);
}

// Orders by day of the week, Monday first. The median is used because a few very large orders
// would pull an average up. Days without any order are not in the data, so they are not counted.
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
function median(values) {
  const v = [...values].sort((a, b) => a - b), m = Math.floor(v.length / 2);
  return v.length ? (v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2) : null;
}
function weekdayRows(daily) {
  const total = daily.reduce((t, d) => t + d.revenue, 0);
  return WEEKDAYS.map((day, i) => {
    const days = daily.filter((d) => (new Date(d.order_date + "T00:00:00Z").getUTCDay() + 6) % 7 === i);
    return {
      day, days: days.length, orders: median(days.map((d) => d.orders)), revenue: median(days.map((d) => d.revenue)),
      share: total ? days.reduce((t, d) => t + d.revenue, 0) / total : 0,
    };
  });
}
function buildWeekdays(daily) {
  const rows = weekdayRows(daily), open = rows.filter((r) => r.days);
  if (!open.length) return;
  const hi = open.reduce((a, b) => (a.revenue >= b.revenue ? a : b)), lo = open.reduce((a, b) => (a.revenue <= b.revenue ? a : b));
  const closed = rows.filter((r) => !r.days).map((r) => r.day + "s");
  $("wd-note").textContent = `${hi.day} is the strongest day: a typical one brings in ${usd(hi.revenue)}, ${num(hi.revenue / lo.revenue, 1)}x a typical ${lo.day}. ` +
    (closed.length ? `The data has no orders on ${closed.join(" or ")}. ` : "") +
    "Typical means the median day, so a few very large orders do not skew it.";
  const dash = (f) => (v) => (v === null ? "–" : f(v));
  table("weekday", [
    { label: "Day", key: "day" }, { label: "Days with orders", key: "days", num: 1 },
    { label: "Typical orders", key: "orders", num: 1, fmt: dash((v) => num(v)) },
    { label: "Typical revenue (USD)", key: "revenue", num: 1, fmt: dash((v) => usd(v)) },
    { label: "Share of revenue", key: "share", num: 1, fmt: (v) => pct(v, 1) },
  ], rows, (r) => (r === hi ? "best" : ""));
  chart("ch-weekday", {
    type: "bar",
    data: { labels: open.map((r) => r.day.slice(0, 3)), datasets: [{ label: "Typical revenue (USD)", data: open.map((r) => Math.round(r.revenue)), backgroundColor: BLUE }] },
    options: { plugins: { legend: { display: false } } },
  });
}

// Reorder planner: units to order = forecast plus safety stock, minus what is on hand, rounded up.
// Stock counts are typed by the visitor, kept in this page only and never saved or sent.
const MAX_STOCK = 1e6;
function parseStock(v) {
  const s = String(v ?? "").trim();
  if (!s) return 0;
  return /^\d{1,7}$/.test(s) && Number(s) <= MAX_STOCK ? Number(s) : null;
}
function orderUnits(forecast, buffer, stock) {
  return Math.max(0, Math.ceil(Number((forecast * (1 + buffer) - stock).toFixed(6))));
}
function buildReorder(F, model) {
  const items = F.next_week.slice(0, 12);
  if (!items.length) return;
  $("ro-note").textContent = `Type the units you have on hand to see what to order for the week of ${items[0].week_start}. Blank counts as zero. ` +
    `In backtests the forecast was off by ${pct(model.sku_week_wape)} per product and week and ran ${pct(Math.abs(model.bias))} ${model.bias < 0 ? "low" : "high"} overall, so keep some safety stock.`;
  const t = $("reorder"), buffer = $("ro-buffer");
  t.replaceChildren();
  const head = el("tr");
  [["Product"], ["Forecast units", 1], ["On hand", 1], ["Order", 1]].forEach(([label, n]) => {
    const th = el("th", label, n ? "n" : "");
    th.scope = "col";
    head.appendChild(th);
  });
  t.appendChild(head);
  const rows = items.map((p) => {
    const input = el("input", null, "ro-input");
    input.type = "text";
    input.inputMode = "numeric";
    input.maxLength = 7;
    input.placeholder = "0";
    input.autocomplete = "off";
    input.setAttribute("aria-label", "Units on hand: " + p.description);
    const out = el("td", "", "n ro-order"), cell = el("td", null, "n"), tr = el("tr");
    cell.appendChild(input);
    tr.append(el("td", p.description), el("td", num(p.forecast_units), "n"), cell, out);
    t.appendChild(tr);
    return { p, input, out };
  });
  const update = () => {
    const b = Number(buffer.value);
    let total = 0, bad = 0;
    const data = rows.map(({ p, input, out }) => {
      const stock = parseStock(input.value);
      input.setAttribute("aria-invalid", String(stock === null));
      const order = stock === null ? null : orderUnits(p.forecast_units, b, stock);
      if (order === null) bad += 1; else total += order;
      out.textContent = order === null ? "–" : num(order);
      return { sku: p.stock_code, product: p.description, forecast: Math.round(p.forecast_units), buffer: b, stock, order };
    });
    $("ro-total").textContent = `Order ${num(total)} units in total.` + (bad ? ` ${bad} ${bad === 1 ? "row needs" : "rows need"} a whole number from 0 to ${num(MAX_STOCK)}.` : "");
    tableData.reorder = {
      cols: [{ label: "SKU", key: "sku" }, { label: "Product", key: "product" }, { label: "Forecast units", key: "forecast", num: 1 },
        { label: "Safety stock share", key: "buffer", num: 1 }, { label: "On hand", key: "stock", num: 1 }, { label: "Order units", key: "order", num: 1 }],
      rows: data,
    };
  };
  rows.forEach(({ input }) => input.addEventListener("input", update));
  buffer.addEventListener("change", update);
  update();
  addCsvButton("reorder");
}

// New and returning customers by month. The first month is left out: with no earlier orders to look at,
// everyone in it counts as new. Only customers with an ID are counted.
function newReturningRows(monthly) {
  return monthly.slice(1).map((m, i, all) => ({
    month: m.month.slice(0, 7), partial: i === all.length - 1, added: m.new_customers,
    returning: m.active_customers - m.new_customers, share: m.returning_revenue_share,
  }));
}
function buildNewReturning(monthly) {
  const rows = newReturningRows(monthly), full = rows.filter((r) => !r.partial);
  if (!full.length) return;
  const name = (r) => new Date(r.month + "-01T00:00:00").toLocaleString("en-US", { month: "long", year: "numeric" });
  const first = full[0], last = full[full.length - 1];
  const low = full.reduce((a, b) => (b.added < a.added ? b : a));
  $("nr-note").textContent = `Returning customers brought in ${pct(last.share)} of revenue in ${name(last)}, up from ${pct(first.share)} in ${name(first)}. ` +
    `${name(low)} added the fewest new customers (${num(low.added)}). ` +
    "The data starts in December 2010, so the early months count some older customers as new. Orders without a customer ID are left out.";
  table("newret", [
    { label: "Month", key: "month", fmt: (v, r) => (r.partial ? v + " (partial)" : v) },
    { label: "New customers", key: "added", num: 1, fmt: (v) => num(v) },
    { label: "Returning customers", key: "returning", num: 1, fmt: (v) => num(v) },
    { label: "Revenue from returning", key: "share", num: 1, fmt: (v) => pct(v, 1) },
  ], rows);
  chart("ch-newret", {
    type: "bar",
    data: { labels: rows.map((r) => r.month), datasets: [
      { label: "Returning customers", data: rows.map((r) => r.returning), backgroundColor: BLUE },
      { label: "New customers", data: rows.map((r) => r.added), backgroundColor: ORANGE },
    ] },
    options: { aspectRatio: 1.15, scales: { x: { stacked: true }, y: { stacked: true } } },
  });
}

// Win-back planner: what one returning order per customer would be worth, by lapsed segment.
// The return rate is the visitor's assumption; only segment sizes and order values come from the data.
const WINBACK_SEGMENTS = ["At risk", "Needs attention", "Hibernating"];
function winbackRows(segments, rate, discount) {
  return WINBACK_SEGMENTS.map((name) => segments.find((s) => s.rfm_segment === name))
    .filter((s) => s && s.customers > 0 && s.avg_orders > 0)
    .map((s) => {
      const order = s.revenue / (s.customers * s.avg_orders);
      const back = Math.round(s.customers * rate);
      return { segment: s.rfm_segment, customers: s.customers, recency: s.avg_recency_days, order: Math.round(order), back, revenue: Math.round(back * order * (1 - discount)) };
    });
}
function buildWinback(segments) {
  const rate = $("wb-rate"), discount = $("wb-discount");
  $("wb-note").textContent = "Estimate what a win-back email could bring in from customers who have gone quiet. Pick the share you expect to return: it is your assumption, not a prediction. " +
    "Each returning customer is counted for one order at their segment's average order value. The same share is used for every segment, but customers who left long ago are usually harder to win back.";
  const update = () => {
    const rows = winbackRows(segments, Number(rate.value), Number(discount.value));
    table("winback", [
      { label: "Segment", key: "segment" }, { label: "Customers", key: "customers", num: 1, fmt: (v) => num(v) },
      { label: "Days since last order", key: "recency", num: 1, fmt: (v) => num(v) },
      { label: "Average order (USD)", key: "order", num: 1, fmt: (v) => usd(v) },
      { label: "Come back", key: "back", num: 1, fmt: (v) => num(v) },
      { label: "Revenue after discount (USD)", key: "revenue", num: 1, fmt: (v) => usd(v) },
    ], rows);
    const sum = (k) => rows.reduce((t, r) => t + r[k], 0);
    const back = sum("back"), revenue = sum("revenue");
    $("wb-total").textContent = back ? `${num(back)} returning customers would bring in about ${usd(revenue)}, or ${usd(revenue / back)} each.` : "";
  };
  rate.addEventListener("change", update);
  discount.addEventListener("change", update);
  update();
}

// One-page printable store summary (Overview > Print summary). Hidden on screen; built with
// textContent only. body.print-summary makes the print stylesheet show only this page.
function buildPrintSummary(D, insights) {
  const A = D.analytics, K = A.kpis, F = D.forecast;
  const range = (D.meta && D.meta.data_range) || [];
  const day = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const page = el("article", null, "sl-print");
  page.id = "print-summary";
  page.setAttribute("aria-hidden", "true");
  const head = el("header", null, "sl-print__head");
  const titles = el("div");
  titles.append(el("p", "ShopLens · Store performance summary", "sl-print__kicker"), el("h1", $("store-name").textContent || "Sample Gift Shop"));
  head.append(titles, el("p", range.length === 2 ? `Orders ${day(range[0])} to ${day(range[1])}` : "", "sl-print__range"));
  const k = el("section", null, "sl-print__kpis");
  [[usd(K.revenue), "Net revenue"], [num(K.orders), "Orders"], [usd(K.aov, 2), "Average order value"],
    [num(K.customers), "Customers"], [pct(K.repeat_customer_rate), "Ordered again"], [pct(K.return_rate_units, 1), "Units returned"]]
    .forEach(([v, l]) => { const d = el("div"); d.append(el("b", v), el("span", l)); k.appendChild(d); });
  const list = el("ul");
  insights.forEach((t) => list.appendChild(el("li", t)));
  const mini = (cols, rows) => {
    const t = el("table");
    const hr = el("tr");
    cols.forEach(([label, , n]) => hr.appendChild(el("th", label, n ? "n" : "")));
    t.appendChild(hr);
    rows.forEach((r) => { const tr = el("tr"); cols.forEach(([, f, n]) => tr.appendChild(el("td", f(r), n ? "n" : ""))); t.appendChild(tr); });
    return t;
  };
  const grid = el("div", null, "sl-print__grid");
  const left = el("section"), right = el("section");
  left.append(el("h2", "Top 5 products by revenue"), mini([["Product", (p) => p.description], ["Revenue", (p) => usd(p.revenue), 1], ["Units", (p) => num(p.units), 1]], A.top_products.slice(0, 5)));
  right.append(el("h2", "Customer segments (RFM)"), mini([["Segment", (s) => s.rfm_segment], ["Customers", (s) => num(s.customers), 1], ["Revenue share", (s) => pct(s.revenue_share, 1), 1]], A.segments));
  grid.append(left, right);
  const lgb = F.summary.find((s) => s.model === "lightgbm"), sn = F.summary.find((s) => s.model === "seasonal_naive");
  const next = el("section");
  next.append(el("h2", "Next steps"));
  const steps = el("ol");
  [
    `Keep the ${pct(K.a_class_sku_share)} of products in A class in stock: they make 80% of revenue.`,
    `Order stock from the weekly forecast: ${pct(lgb.sku_week_wape)} error vs ${pct(sn.sku_week_wape)} for the seasonal-naive baseline.`,
    (() => { const r = A.segments.find((x) => x.rfm_segment === "At risk"); return r ? `Win back the ${num(r.customers)} "At risk" customers before the autumn peak.` : "Win back lapsed customers before the autumn peak."; })(),
    `Publish the rewritten product pages: SEO score ${D.seo.store.before.avg_score} → ${D.seo.store.after.avg_score} out of 100.`,
  ].forEach((t) => steps.appendChild(el("li", t)));
  next.appendChild(steps);
  page.append(head, k, el("h2", "What the numbers say"), list, grid, next,
    el("p", "Data: Online Retail (Chen, Sain, Guo 2012), UCI Machine Learning Repository, CC BY 4.0, doi:10.24432/C5BW33; prices converted to US dollars at monthly Federal Reserve H.10 rates. Demo store and copy generated for this demo. kevinbenii.github.io/shoplens", "sl-print__foot"));
  $("print-summary")?.remove();
  document.body.appendChild(page);
  $("print-btn").disabled = false;
}
$("print-btn").addEventListener("click", () => {
  document.body.classList.add("print-summary");
  window.print();
});
window.addEventListener("afterprint", () => document.body.classList.remove("print-summary"));

// Dashboard tabs: ARIA tab pattern (roles, aria-selected, roving tabindex, arrow/Home/End keys).
const tabButtons = [...document.querySelectorAll("#tabs button")];
$("tabs").setAttribute("role", "tablist");
tabButtons.forEach((b) => {
  const panel = $(b.dataset.tab);
  b.id = "tab-" + b.dataset.tab;
  b.setAttribute("role", "tab");
  b.setAttribute("aria-controls", panel.id);
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", b.id);
  panel.tabIndex = 0;
});
function selectTab(b, focus, updateHash = true) {
  tabButtons.forEach((x) => {
    const on = x === b;
    x.classList.toggle("active", on);
    x.setAttribute("aria-selected", String(on));
    x.tabIndex = on ? 0 : -1;
    $(x.dataset.tab).classList.toggle("active", on);
  });
  if (!updateHash) return;
  history.replaceState(null, "", "#" + b.dataset.tab);
  b.scrollIntoView({ block: "nearest", inline: "center" });
  if (focus) b.focus();
}
tabButtons.forEach((b, i) => {
  b.addEventListener("click", () => selectTab(b, false));
  b.addEventListener("keydown", (e) => {
    const n = tabButtons.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    selectTab(tabButtons[to], true);
  });
});
selectTab(tabButtons.find((b) => b.classList.contains("active")) || tabButtons[0], false, false);

fetch("data/shoplens.json")
  .then((r) => { if (!r.ok) throw new Error("data/shoplens.json: HTTP " + r.status); return r.json(); })
  .then((D) => {
    render(D);
    const tab = location.hash.slice(1);
    const btn = document.querySelector(`#tabs button[data-tab="${CSS.escape(tab)}"]`);
    if (btn) selectTab(btn, false);
  })
  .catch((e) => { $("kpis").replaceChildren(); document.querySelector("main").prepend(el("p", "Could not load the dashboard data (" + e.message + "). Refresh to try again.", "kb-callout kb-callout--bad")); });

import { esc, $, $$, store, mountApp, table, kpis, chip, toast, readFile, download, toCSV, parseCSV, bars, fmt, money } from './shared';

type Pay = { employee_id: string; name: string; department: string; title: string; week: string; regular_hours: number; pto_hours: number; holiday_hours: number; hourly_cost: number };
type Out = { employee_id: string; week: string; units: number; quality: number };
type Metric = { unit: string; source: string; rate: number; qualityMin: number };
type State = { pay: Pay[]; out: Out[]; metrics: Record<string, Metric>; source: string; plan: Record<string, { demand: number; pto: number }> };

const WEEKS = ['2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];
const METRICS: Record<string, Metric> = {
  'Field Service Engineer': { unit: 'service appointments', source: 'Salesforce Field Service', rate: 0.42, qualityMin: 90 },
  'Customer Service Representative': { unit: 'resolved cases', source: 'Salesforce Service Cloud', rate: 1.6, qualityMin: 88 },
  'Accounts Payable Specialist': { unit: 'invoices processed', source: 'ERP', rate: 5.5, qualityMin: 97 },
  'Software Developer': { unit: 'work items (size-weighted)', source: 'Jira', rate: 0.18, qualityMin: 85 },
};
const TEAM: [string, string, string, number][] = [
  ['Field Service', 'Field Service Engineer', 'FSE', 5], ['Customer Service', 'Customer Service Representative', 'CSR', 6],
  ['Finance', 'Accounts Payable Specialist', 'AP', 3], ['Engineering', 'Software Developer', 'DEV', 4],
];
const COST: Record<string, number> = { 'Field Service Engineer': 41, 'Customer Service Representative': 28, 'Accounts Payable Specialist': 32, 'Software Developer': 78 };

function sample(): { pay: Pay[]; out: Out[] } {
  let x = 11; const r = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  const pay: Pay[] = [], out: Out[] = [];
  for (const [dept, title, pre, n] of TEAM) for (let i = 1; i <= n; i++) {
    const id = `${pre}-${String(i).padStart(2, '0')}`;
    const skill = 0.8 + r() * 0.32;
    const reg = dept === 'Customer Service' && i === 3 ? 32 : 40;
    for (const w of WEEKS) {
      const hol = w === '2026-11-23' ? 16 : 0;
      const pto = r() < 0.16 ? 8 * (1 + Math.floor(r() * 3)) : 0;
      const worked = Math.max(0, reg - pto - hol);
      const units = Math.round(worked * METRICS[title].rate * skill * (0.92 + r() * 0.16));
      pay.push({ employee_id: id, name: id, department: dept, title, week: w, regular_hours: reg - hol, pto_hours: pto, holiday_hours: hol, hourly_cost: COST[title] });
      out.push({ employee_id: id, week: w, units, quality: Math.round(Math.min(100, METRICS[title].qualityMin - 4 + r() * 14)) });
    }
  }
  return { pay, out };
}
const S = store<State>('workforce_v1', () => ({ ...sample(), metrics: structuredClone(METRICS), source: 'Sample data', plan: {} }));

/* ------------------------------------------------------------ calculations */
type Row = { id: string; name: string; dept: string; title: string; paid: number; pto: number; hol: number; worked: number; expected: number; actual: number; pct: number; quality: number; cost: number; cpu: number; flag: string };
function compute(s: State, dept: string, weeks: string[], adjust: boolean): Row[] {
  const ids = [...new Set(s.pay.filter((p) => (!dept || p.department === dept) && weeks.includes(p.week)).map((p) => p.employee_id))];
  return ids.map((id) => {
    const ps = s.pay.filter((p) => p.employee_id === id && weeks.includes(p.week));
    const os = s.out.filter((o) => o.employee_id === id && weeks.includes(o.week));
    const p0 = ps[0]; const m = s.metrics[p0.title] ?? { unit: 'units', source: '', rate: 0, qualityMin: 0 };
    const paid = ps.reduce((a, p) => a + p.regular_hours + p.holiday_hours, 0); // regular includes PTO taken
    const pto = ps.reduce((a, p) => a + p.pto_hours, 0), hol = ps.reduce((a, p) => a + p.holiday_hours, 0);
    const worked = ps.reduce((a, p) => a + p.regular_hours - p.pto_hours, 0);
    const expected = Math.round((adjust ? worked : ps.length * 40) * m.rate);
    const actual = os.reduce((a, o) => a + o.units, 0);
    const quality = os.length ? Math.round(os.reduce((a, o) => a + (o.quality || 0), 0) / os.length) : NaN;
    const cost = ps.reduce((a, p) => a + (p.regular_hours + p.holiday_hours) * p.hourly_cost, 0);
    const pct = expected ? Math.round((actual / expected) * 100) : NaN;
    const flag = Number.isFinite(quality) && quality < m.qualityMin ? 'Quality below standard' : pct < 85 ? 'Below target' : pct > 115 ? 'Check target' : '';
    return { id, name: p0.name, dept: p0.department, title: p0.title, paid, pto, hol, worked, expected, actual, pct, quality, cost, cpu: actual ? cost / actual : NaN, flag };
  });
}
const weeksAll = (s: State) => [...new Set(s.pay.map((p) => p.week))].sort();

/* ---------------------------------------------------------------- views */
let f = { dept: 'Field Service', period: '4', adjust: true };
function vDash() {
  const s = S.get(); const all = weeksAll(s); const weeks = f.period === 'all' ? all : all.slice(-+f.period);
  const depts = [...new Set(s.pay.map((p) => p.department))];
  if (f.dept && !depts.includes(f.dept)) f.dept = depts[0] ?? '';
  const rows = compute(s, f.dept, weeks, f.adjust);
  const T = rows.reduce((a, r) => ({ e: a.e + r.expected, a: a.a + r.actual, c: a.c + r.cost, w: a.w + r.worked, p: a.p + r.pto + r.hol }), { e: 0, a: 0, c: 0, w: 0, p: 0 });
  const unit = rows[0] ? (s.metrics[rows[0].title]?.unit ?? 'units') : 'units';
  const trend = all.slice(-8).map((w) => { const rr = compute(s, f.dept, [w], f.adjust); const e = rr.reduce((a, r) => a + r.expected, 0), a = rr.reduce((x, r) => x + r.actual, 0); return { label: 'Week of ' + w.slice(5), value: e ? Math.round((a / e) * 100) : 0 }; });
  return `<h2>Workforce dashboard</h2><p class="sub">Paid hours from payroll, completed work from the systems people work in, compared with targets management set. Source: ${esc(s.source)}.</p>
  <div class="tools"><label>Department<select id="fd">${depts.map((d) => `<option ${d === f.dept ? 'selected' : ''}>${esc(d)}</option>`).join('')}<option value="" ${!f.dept ? 'selected' : ''}>All departments</option></select></label>
  <label>Period<select id="fp"><option value="1" ${f.period === '1' ? 'selected' : ''}>Last week</option><option value="4" ${f.period === '4' ? 'selected' : ''}>Last 4 weeks</option><option value="all" ${f.period === 'all' ? 'selected' : ''}>All weeks (${all.length})</option></select></label>
  <label class="flex" style="flex-direction:row;align-items:center;min-height:42px"><input type="checkbox" id="fa" ${f.adjust ? 'checked' : ''} style="width:20px;height:20px;min-height:0"> Adjust targets for PTO, holidays and reduced hours</label><span class="spacer"></span><button class="b g" id="exp">Download table</button></div>
  ${kpis([[fmt(T.a), `${f.dept ? unit : 'units'} completed`], [T.e ? Math.round((T.a / T.e) * 100) + '%' : '—', `of ${f.adjust ? 'adjusted' : 'unadjusted'} target`, T.e && T.a / T.e < 0.9 ? 'warn' : 'ok'], [money(T.c / Math.max(1, T.a)), 'labor cost per unit'], [fmt(T.p), 'PTO and holiday hours'], [fmt(Math.round(T.w)), 'hours worked']])}
  ${table([{ k: 'name', h: 'Employee' }, { k: 'title', h: 'Role' }, { k: 'paid', h: 'Paid hrs', num: true }, { k: 'pto', h: 'PTO + holiday', num: true, r: (r) => fmt(r.pto + r.hol) }, { k: 'expected', h: 'Expected', num: true, r: (r) => fmt(r.expected) }, { k: 'actual', h: 'Completed', num: true, r: (r) => fmt(r.actual) }, { k: 'pct', h: 'vs target', num: true, r: (r) => `<b class="${r.pct >= 95 ? 'ok-t' : r.pct >= 85 ? 'warn-t' : 'bad-t'}">${Number.isFinite(r.pct) ? r.pct + '%' : '—'}</b>` }, { k: 'quality', h: 'Quality', num: true, r: (r) => (Number.isFinite(r.quality) ? String(r.quality) : '—') }, { k: 'cpu', h: 'Cost per unit', num: true, r: (r) => money(r.cpu) }, { k: 'flag', h: 'Check', r: (r) => (r.flag ? chip(r.flag, r.flag.startsWith('Quality') || r.flag === 'Below target' ? 'warn' : 'info') : '') }], rows, 'No payroll data for this selection.')}
  <p class="hint" style="margin-top:8px">${f.adjust ? 'Expected output uses hours actually worked: PTO and holidays reduce the target, and reduced schedules get a smaller target.' : 'Unadjusted: every week counts as 40 hours, so people who took time off look under target.'} Quality is shown beside volume so nobody is judged on activity alone.</p>
  <h3>Trend · % of target by week</h3><div class="box">${bars(trend.map((t) => ({ ...t, max: 130, note: t.value + '%', tone: t.value >= 95 ? 'ok' : t.value >= 85 ? 'warn' : 'bad' })))}</div>`;
}
function afterDash() {
  $<HTMLSelectElement>('#fd').addEventListener('change', (e) => { f.dept = (e.target as HTMLSelectElement).value; app.track('filter'); app.refresh(); });
  $<HTMLSelectElement>('#fp').addEventListener('change', (e) => { f.period = (e.target as HTMLSelectElement).value; app.refresh(); });
  $<HTMLInputElement>('#fa').addEventListener('change', (e) => { f.adjust = (e.target as HTMLInputElement).checked; app.track('adjust', { on: f.adjust }); app.refresh(); });
  $('#exp').addEventListener('click', () => { const s = S.get(); const all = weeksAll(s); const weeks = f.period === 'all' ? all : all.slice(-+f.period); download('workforce.csv', toCSV(compute(s, f.dept, weeks, f.adjust).map((r) => ({ employee: r.name, department: r.dept, role: r.title, paid_hours: r.paid, pto_hours: r.pto, holiday_hours: r.hol, expected: r.expected, completed: r.actual, pct_of_target: r.pct, quality: r.quality, labor_cost: r.cost.toFixed(2), cost_per_unit: r.cpu.toFixed(2), check: r.flag })))); });
}

function vMetrics() {
  const s = S.get(); const titles = [...new Set(s.pay.map((p) => p.title))];
  const median = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : 0; };
  const observed = (t: string) => median(compute(s, '', weeksAll(s), true).filter((r) => r.title === t && r.worked > 0).map((r) => r.actual / r.worked));
  return `<h2>Metrics by role</h2><p class="sub">For each role: what counts as a completed unit of work, where it comes from, how many per worked hour management expects, and the quality standard. “Suggest” sets the rate to the team's median.</p>
  ${table([{ k: 't', h: 'Role' }, { k: 'unit', h: 'Unit of work', r: (r) => `<input data-m="${esc(r.t)}" data-f="unit" value="${esc(r.m.unit)}" aria-label="Unit for ${esc(r.t)}">` }, { k: 'source', h: 'Source system', r: (r) => `<input data-m="${esc(r.t)}" data-f="source" value="${esc(r.m.source)}" aria-label="Source for ${esc(r.t)}">` }, { k: 'rate', h: 'Expected per hour', r: (r) => `<input type="number" step="0.01" min="0" data-m="${esc(r.t)}" data-f="rate" value="${r.m.rate}" style="width:100px" aria-label="Rate for ${esc(r.t)}">` }, { k: 'obs', h: 'Team median', num: true, r: (r) => fmt(r.obs, 2) }, { k: 'q', h: 'Quality standard', r: (r) => `<input type="number" min="0" max="100" data-m="${esc(r.t)}" data-f="qualityMin" value="${r.m.qualityMin}" style="width:80px" aria-label="Quality standard for ${esc(r.t)}">` }, { k: 'a', h: '', r: (r) => `<button class="b g" data-sug="${esc(r.t)}" data-v="${r.obs.toFixed(2)}">Suggest</button>` }],
    titles.map((t) => ({ t, m: s.metrics[t] ?? { unit: 'units', source: '', rate: 0, qualityMin: 0 }, obs: observed(t) })))}
  <p class="hint" style="margin-top:8px">Changes apply immediately to the dashboard and capacity plan.</p>`;
}
function afterMetrics() {
  $$<HTMLInputElement>('[data-m]').forEach((i) => i.addEventListener('change', () => { const s = S.get(); const m = (s.metrics[i.dataset.m!] ??= { unit: 'units', source: '', rate: 0, qualityMin: 0 }); (m as any)[i.dataset.f!] = i.type === 'number' ? +i.value : i.value; S.set(s); toast('Metric saved.'); }));
  $$('[data-sug]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); (s.metrics[b.dataset.sug!] ??= { unit: 'units', source: '', rate: 0, qualityMin: 0 }).rate = +b.dataset.v!; S.set(s); toast(`Rate set to the team median.`); app.refresh(); }));
}

function vCapacity() {
  const s = S.get(); const depts = [...new Set(s.pay.map((p) => p.department))]; const last4 = weeksAll(s).slice(-4);
  const rows = depts.map((d) => {
    const team = [...new Set(s.pay.filter((p) => p.department === d).map((p) => p.employee_id))];
    const title = s.pay.find((p) => p.department === d)!.title; const m = s.metrics[title];
    const recent = compute(s, d, last4, true); const avgUnits = recent.reduce((a, r) => a + r.actual, 0) / 4;
    const pl = s.plan[d] ?? { demand: Math.round(avgUnits * 1.08), pto: 24 };
    const realRate = recent.reduce((a, r) => a + r.actual, 0) / Math.max(1, recent.reduce((a, r) => a + r.worked, 0));
    const need = pl.demand / Math.max(0.0001, realRate); const avail = team.length * 40 - pl.pto; const gap = need - avail;
    return { d, unit: m?.unit ?? 'units', team: team.length, avgUnits, ...pl, realRate, need, avail, gap, fte: gap / 40 };
  });
  return `<h2>Capacity plan</h2><p class="sub">Next week's expected demand against the hours your team will have, using each team's actual output per hour over the last 4 weeks.</p>
  ${table([{ k: 'd', h: 'Department' }, { k: 'team', h: 'People', num: true }, { k: 'avgUnits', h: 'Avg weekly output', num: true, r: (r) => `${fmt(r.avgUnits)} <span class="hint">${esc(r.unit)}</span>` }, { k: 'demand', h: 'Demand next week', r: (r) => `<input type="number" min="0" data-dem="${esc(r.d)}" value="${r.demand}" style="width:100px" aria-label="Demand for ${esc(r.d)}">` }, { k: 'pto', h: 'Planned PTO hrs', r: (r) => `<input type="number" min="0" step="8" data-pto="${esc(r.d)}" value="${r.pto}" style="width:90px" aria-label="Planned PTO for ${esc(r.d)}">` }, { k: 'need', h: 'Hours needed', num: true, r: (r) => fmt(r.need) }, { k: 'avail', h: 'Hours available', num: true, r: (r) => fmt(r.avail) }, { k: 'gap', h: 'Result', r: (r) => (r.gap > 4 ? chip(`Short ${fmt(r.fte, 1)} FTE`, 'bad') : r.gap < -40 ? chip(`Spare ${fmt(-r.fte, 1)} FTE`, 'info') : chip('Covered', 'ok')) }], rows)}
  <div class="box" style="margin-top:14px">${bars(rows.map((r) => ({ label: r.d, value: r.need, max: Math.max(...rows.map((x) => Math.max(x.need, x.avail))), note: `${fmt(r.need)} / ${fmt(r.avail)} hrs`, tone: r.gap > 4 ? 'bad' : 'ok' })))}<p class="hint" style="margin:8px 0 0">Bars show hours needed; labels show needed / available.</p></div>`;
}
function afterCapacity() {
  const upd = (d: string, k: 'demand' | 'pto', v: number) => { const s = S.get(); const cur = s.plan[d] ?? { demand: +($<HTMLInputElement>(`[data-dem="${d}"]`).value), pto: +($<HTMLInputElement>(`[data-pto="${d}"]`).value) }; cur[k] = v; s.plan[d] = cur; S.set(s); app.refresh(); };
  $$<HTMLInputElement>('[data-dem]').forEach((i) => i.addEventListener('change', () => upd(i.dataset.dem!, 'demand', +i.value || 0)));
  $$<HTMLInputElement>('[data-pto]').forEach((i) => i.addEventListener('change', () => upd(i.dataset.pto!, 'pto', +i.value || 0)));
}

function vData() {
  const s = S.get();
  return `<h2>Data</h2><p class="sub">Load a payroll export and an output export to run the analysis on your own team. Files stay in this browser.</p>
  ${kpis([[fmt(new Set(s.pay.map((p) => p.employee_id)).size), 'employees'], [fmt(weeksAll(s).length), 'weeks'], [fmt(s.pay.length), 'payroll rows'], [fmt(s.out.length), 'output rows']])}
  <div class="grid2"><div class="box"><h3 style="margin-top:0">Payroll and timecards</h3><p class="hint">One row per employee per week. From ADP: a timecard or payroll register report by pay week.</p><p><code>employee_id, name, department, title, week, regular_hours, pto_hours, holiday_hours, hourly_cost</code></p><p class="hint"><code>regular_hours</code> includes PTO taken (as in most payroll exports); worked hours = regular − PTO. <code>week</code> is the week start date.</p><span class="b file">Load payroll CSV<input type="file" accept=".csv,text/csv" id="fp2"></span></div>
  <div class="box"><h3 style="margin-top:0">Completed work</h3><p class="hint">One row per employee per week, counted in the system where the work happens (completed service appointments, closed cases, approved bills, finished Jira issues).</p><p><code>employee_id, week, units, quality</code></p><p class="hint"><code>quality</code> is optional, 0 to 100.</p><span class="b file">Load output CSV<input type="file" accept=".csv,text/csv" id="fo"></span></div></div>
  <div class="flex" style="margin-top:14px"><button class="b g" id="tm">Download templates</button><button class="b g" id="ex">Download current data</button></div>`;
}
function afterData() {
  const num = (v: string) => +String(v || '0').replace(/[$,]/g, '') || 0;
  $<HTMLInputElement>('#fp2').addEventListener('change', async (e) => { try { const rows = parseCSV(await readFile(e.target as HTMLInputElement)); if (!rows.length || !('employee_id' in rows[0]) || !('week' in rows[0])) throw new Error('Expected employee_id and week columns.'); const s = S.get(); s.pay = rows.map((r) => ({ employee_id: r.employee_id, name: r.name || r.employee_id, department: r.department || 'Unassigned', title: r.title || 'Unassigned', week: r.week, regular_hours: num(r.regular_hours), pto_hours: num(r.pto_hours), holiday_hours: num(r.holiday_hours), hourly_cost: num(r.hourly_cost) })); s.source = 'Your data'; for (const t of new Set(s.pay.map((p) => p.title))) s.metrics[t] ??= { unit: 'units', source: '', rate: 0, qualityMin: 0 }; S.set(s); f.dept = ''; toast(`Loaded ${rows.length} payroll rows. Set each role's rate under Metrics.`); app.track('load_payroll', { rows: rows.length }); app.refresh(); } catch (err: any) { toast(err.message); } });
  $<HTMLInputElement>('#fo').addEventListener('change', async (e) => { try { const rows = parseCSV(await readFile(e.target as HTMLInputElement)); if (!rows.length || !('employee_id' in rows[0]) || !('units' in rows[0])) throw new Error('Expected employee_id, week and units columns.'); const s = S.get(); s.out = rows.map((r) => ({ employee_id: r.employee_id, week: r.week, units: num(r.units), quality: r.quality ? num(r.quality) : NaN })); s.source = 'Your data'; S.set(s); toast(`Loaded ${rows.length} output rows.`); app.refresh(); } catch (err: any) { toast(err.message); } });
  $('#tm').addEventListener('click', () => { download('payroll-template.csv', 'employee_id,name,department,title,week,regular_hours,pto_hours,holiday_hours,hourly_cost\n'); setTimeout(() => download('output-template.csv', 'employee_id,week,units,quality\n'), 400); });
  $('#ex').addEventListener('click', () => { const s = S.get(); download('payroll.csv', toCSV(s.pay)); setTimeout(() => download('output.csv', toCSV(s.out)), 400); });
}

const app = mountApp({
  product: 'workforce-analytics',
  onReset: () => { S.reset(); f = { dept: 'Field Service', period: '4', adjust: true }; },
  views: [
    { id: 'dashboard', label: 'Dashboard', render: vDash, after: afterDash },
    { id: 'metrics', label: 'Metrics by role', render: vMetrics, after: afterMetrics },
    { id: 'capacity', label: 'Capacity plan', render: vCapacity, after: afterCapacity },
    { id: 'data', label: 'Data', render: vData, after: afterData },
  ],
});

import { esc, $, $$, store, mountApp, table, kpis, chip, toast, readFile, download, toCSV, parseCSV, bars, fmt } from './shared';

type Kind = 'Automated' | 'Rule-based' | 'Assisted' | 'Review only';
type Step = { id: string; cat: string; name: string; owner: string; system: string; deps: string[]; mDay: number; mHrs: number; aDay: number; aHrs: number; method: string; kind: Kind; on: boolean };
type State = { steps: Step[]; automated: boolean; cat: string };

const R = (id: string, cat: string, name: string, owner: string, system: string, deps: string[], mDay: number, mHrs: number, aDay: number, aHrs: number, method: string, kind: Kind): Step => ({ id, cat, name, owner, system, deps, mDay, mHrs, aDay, aHrs, method, kind, on: true });
const STANDARD: Step[] = [
  R('C01', 'Cash', 'Import bank statements', 'Staff accountant', 'Bank portal → ERP', [], 1, 2, 0, 0, 'Daily bank feeds into the ERP', 'Automated'),
  R('C02', 'Cash', 'Reconcile operating and payroll bank accounts', 'Staff accountant', 'ERP', ['C01'], 2, 6, 1, 0.5, 'Auto-match rules daily; people review exceptions', 'Rule-based'),
  R('C03', 'Cash', 'Record bank fees and interest', 'Staff accountant', 'ERP', ['C01'], 2, 1, 1, 0, 'Posting rules on bank feed lines', 'Automated'),
  R('A01', 'Accounts payable', 'Enter remaining vendor bills', 'AP specialist', 'ERP', [], 2, 8, 0, 1, 'Invoice capture and 3-way match, daily', 'Assisted'),
  R('A02', 'Accounts payable', 'Accrue received-not-invoiced', 'Staff accountant', 'ERP', ['A01'], 3, 4, 1, 0.25, 'Accrual from receipts without bills', 'Rule-based'),
  R('A03', 'Accounts payable', 'Accrue recurring services (legal, utilities, contractors)', 'Staff accountant', 'Excel', ['A01'], 3, 3, 1, 0.25, 'Accrual schedule from PO burn rates', 'Rule-based'),
  R('A04', 'Accounts payable', 'Reconcile AP subledger to GL', 'Senior accountant', 'ERP', ['A01', 'A02'], 4, 2, 1, 0.25, 'Scheduled tie-out with variance alert', 'Automated'),
  R('R01', 'Revenue and AR', 'Final invoicing run', 'Billing specialist', 'CRM → ERP', [], 1, 6, 0, 0.5, 'Daily billing from closed orders', 'Automated'),
  R('R02', 'Revenue and AR', 'Apply cash receipts', 'AR specialist', 'ERP', ['C01'], 2, 5, 0, 0.5, 'Remittance auto-matching', 'Automated'),
  R('R03', 'Revenue and AR', 'Revenue recognition and deferred revenue', 'Revenue accountant', 'ERP', ['R01'], 4, 6, 2, 1, 'Recognition rules on contract lines', 'Rule-based'),
  R('R04', 'Revenue and AR', 'Allowance for doubtful accounts', 'Controller', 'Excel', ['R02'], 5, 2, 2, 0.5, 'Aging-based reserve calculation', 'Assisted'),
  R('R05', 'Revenue and AR', 'Reconcile AR subledger to GL', 'Senior accountant', 'ERP', ['R02'], 4, 2, 1, 0.25, 'Scheduled tie-out with variance alert', 'Automated'),
  R('P01', 'Payroll', 'Import payroll journal', 'Payroll accountant', 'ADP → ERP', [], 2, 2, 1, 0, 'Payroll integration posts the entry', 'Automated'),
  R('P02', 'Payroll', 'Accrue unpaid wages and PTO', 'Payroll accountant', 'Excel', ['P01'], 3, 3, 1, 0.25, 'Calculated from timecards', 'Rule-based'),
  R('P03', 'Payroll', 'Accrue bonuses and commissions', 'Senior accountant', 'Excel + CRM', ['R01'], 4, 4, 2, 0.5, 'Commission calculation from closed deals', 'Assisted'),
  R('F01', 'Prepaids and fixed assets', 'Amortize prepaid expenses', 'Staff accountant', 'Excel', [], 3, 2, 1, 0, 'Amortization schedules post automatically', 'Automated'),
  R('F02', 'Prepaids and fixed assets', 'Capitalize fixed asset additions', 'Senior accountant', 'ERP', ['A01'], 4, 3, 1, 0.5, 'Capitalization rules on PO lines', 'Rule-based'),
  R('F03', 'Prepaids and fixed assets', 'Run depreciation', 'Senior accountant', 'ERP', ['F02'], 4, 1, 1, 0, 'Scheduled depreciation run', 'Automated'),
  R('I01', 'Inventory', 'Post inventory count adjustments', 'Cost accountant', 'ERP + WMS', [], 3, 5, 1, 1, 'Cycle counts post daily', 'Assisted'),
  R('I02', 'Inventory', 'Inventory valuation and COGS true-up', 'Cost accountant', 'ERP', ['I01', 'A02'], 5, 6, 2, 1, 'Variance analysis prepared automatically', 'Assisted'),
  R('X01', 'Intercompany', 'Record intercompany charges', 'Senior accountant', 'ERP', ['P01'], 4, 3, 1, 0, 'Allocation rules post charges', 'Automated'),
  R('X02', 'Intercompany', 'Reconcile intercompany balances', 'Senior accountant', 'Excel', ['X01'], 5, 4, 2, 0.25, 'Both sides auto-matched', 'Automated'),
  R('X03', 'Intercompany', 'FX revaluation', 'Senior accountant', 'ERP', ['X02'], 6, 1, 2, 0, 'Scheduled revaluation', 'Automated'),
  R('B01', 'Balance sheet', 'Reconcile all balance sheet accounts', 'Accounting team', 'Excel', ['C02', 'A04', 'R05', 'F03', 'X02'], 6, 16, 2, 3, 'Continuous reconciliations; review exceptions only', 'Assisted'),
  R('B02', 'Balance sheet', 'Review and approve reconciliations', 'Controller', 'Excel', ['B01'], 7, 4, 3, 1, 'Risk-based review queue', 'Review only'),
  R('K01', 'Consolidation and reporting', 'Consolidation and eliminations', 'Controller', 'ERP + Excel', ['X03', 'B01'], 7, 5, 2, 0.5, 'Automated eliminations', 'Automated'),
  R('K02', 'Consolidation and reporting', 'Flux analysis, P&L and balance sheet', 'Controller', 'Excel', ['K01'], 8, 6, 3, 1, 'Variances flagged, commentary drafted', 'Assisted'),
  R('K03', 'Consolidation and reporting', 'Management reporting package', 'Controller', 'Excel + BI', ['K02'], 9, 6, 3, 1, 'Report pack refreshes from close data', 'Automated'),
  R('K04', 'Consolidation and reporting', 'CFO review and sign-off', 'CFO', 'Report pack', ['K03'], 9, 2, 3, 1, 'Same review, earlier', 'Review only'),
  R('K05', 'Consolidation and reporting', 'Lock the period', 'Controller', 'ERP', ['K04'], 9, 0.5, 3, 0.25, 'Same step, earlier', 'Review only'),
];
const S = store<State>('close_v1', () => ({ steps: structuredClone(STANDARD), automated: false, cat: '' }));
const cats = (s: State) => [...new Set(s.steps.map((x) => x.cat))];
const isAuto = (s: State, x: Step) => s.automated && x.on;

/* Schedule: a step finishes no earlier than its own day and no earlier than the steps it depends on. */
function schedule(s: State) {
  const by = new Map(s.steps.map((x) => [x.id, x]));
  const memo = new Map<string, number>();
  const fin = (id: string, seen = new Set<string>()): number => {
    if (memo.has(id)) return memo.get(id)!;
    const x = by.get(id); if (!x || seen.has(id)) return 0; seen.add(id);
    const own = isAuto(s, x) ? x.aDay : x.mDay;
    const d = Math.max(own, ...x.deps.map((dd) => fin(dd, seen)));
    memo.set(id, d); return d;
  };
  s.steps.forEach((x) => fin(x.id));
  return memo;
}
function totals(s: State) {
  const sch = schedule(s);
  const hrs = s.steps.reduce((a, x) => a + (isAuto(s, x) ? x.aHrs : x.mHrs), 0);
  const manualHrs = s.steps.reduce((a, x) => a + x.mHrs, 0);
  const days = Math.max(...sch.values());
  const auto = s.steps.filter((x) => isAuto(s, x) && x.kind !== 'Review only').length;
  // critical path: walk back from the last-finishing step through the latest dependency
  const by = new Map(s.steps.map((x) => [x.id, x]));
  let cur = [...sch.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]; const path: string[] = [];
  while (cur) { path.unshift(cur); const x = by.get(cur)!; cur = [...x.deps].sort((a, b) => (sch.get(b) ?? 0) - (sch.get(a) ?? 0))[0]; }
  return { sch, hrs, manualHrs, days, auto, path };
}
const kindTone = (k: Kind) => (k === 'Automated' ? 'ok' : k === 'Rule-based' ? 'info' : k === 'Assisted' ? 'warn' : 'plain');
const dayLabel = (d: number) => (d === 0 ? 'During the month' : `Day ${d}`);

function switchHtml(s: State) {
  return `<div class="switchbar"><div><b>${s.automated ? 'Automated close' : 'Today’s close, documented'}</b><span class="hint">${s.automated ? 'Each step shows how it runs once automated.' : 'Every step as your team does it now.'}</span></div>
  <button type="button" class="sw ${s.automated ? 'on' : ''}" id="sw" role="switch" aria-checked="${s.automated}" aria-label="Show the automated close"><span class="lab">Manual</span><span class="knob"></span><span class="lab">Automated</span></button></div>`;
}
const swCss = `<style>.switchbar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 18px;margin-bottom:16px}.switchbar b{display:block;color:var(--ink);font-size:17px}.sw{position:relative;display:inline-flex;align-items:center;gap:10px;font:inherit;font-weight:700;font-size:14px;border:0;border-radius:999px;padding:6px 14px;background:#E2E8F0;color:#334155;cursor:pointer;min-height:48px;transition:background .25s}.sw .knob{width:52px;height:30px;border-radius:999px;background:#94A3B8;position:relative;transition:background .25s}.sw .knob::after{content:'';position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25);transition:left .25s}.sw.on{background:#FFE4E6;color:#881337}.sw.on .knob{background:#F43F5E}.sw.on .knob::after{left:25px}.sw .lab:first-child{opacity:.55}.sw:not(.on) .lab:last-child{opacity:.55}.sw.on .lab:first-child{opacity:.55}.sw.on .lab:last-child{opacity:1}
.gantt{overflow-x:auto;background:#fff;border:1px solid var(--line);border-radius:12px}.gantt table{min-width:860px;font-size:13px}.gantt td,.gantt th{padding:6px 8px}.gantt .cell{height:18px;border-radius:5px}.flash{animation:fl .9s ease}@keyframes fl{0%{background:#FFE4E6}100%{background:transparent}}</style>`;

function vChecklist() {
  const s = S.get(), t = totals(s);
  const rows = s.steps.filter((x) => !s.cat || x.cat === s.cat);
  return `${swCss}<h2>Close checklist</h2><p class="sub">Every step of a standard month-end close, with its owner, system, dependencies, timing and effort. Flip the switch to see how each one runs once automated.</p>
  ${switchHtml(s)}
  ${kpis([[`Day ${t.days}`, 'books closed', s.automated ? 'ok' : 'bad'], [fmt(t.hrs) + ' hrs', 'team hours per close'], [`${t.auto} / ${s.steps.length}`, 'steps automated', t.auto ? 'ok' : ''], [fmt(t.manualHrs - t.hrs) + ' hrs', 'saved every month', s.automated ? 'ok' : '']])}
  <div class="tools"><label>Area<select id="cat"><option value="">All areas</option>${cats(s).map((c) => `<option ${c === s.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label><span class="spacer"></span><button class="b g" id="exp">Download checklist</button></div>
  ${table([
    { k: 'id', h: '#' },
    { k: 'name', h: 'Step', r: (x) => `<b>${esc(x.name)}</b><br><span class="hint">${esc(x.cat)} · ${esc(x.owner)} · ${esc(x.system)}</span>` },
    { k: 'deps', h: 'Waits on', r: (x) => esc(x.deps.join(', ') || '—') },
    { k: 'day', h: 'Finishes', r: (x) => `${esc(dayLabel(t.sch.get(x.id)!))}${t.path.includes(x.id) ? ' ' + chip('Critical path', 'bad') : ''}` },
    { k: 'hrs', h: 'Hours', num: true, r: (x) => (isAuto(s, x) ? `<b class="ok-t">${fmt(x.aHrs, x.aHrs % 1 ? 2 : 0)}</b> <s class="hint">${fmt(x.mHrs)}</s>` : fmt(x.mHrs, x.mHrs % 1 ? 1 : 0)) },
    { k: 'how', h: 'How it runs', r: (x) => (isAuto(s, x) ? `${chip(x.kind, kindTone(x.kind) as any)}<br><span class="hint">${esc(x.method)}</span>` : `<span class="hint">Manual</span>`) },
    { k: 'on', h: 'Automate', r: (x) => `<label class="flex hint"><input type="checkbox" data-on="${esc(x.id)}" ${x.on ? 'checked' : ''} style="width:20px;height:20px"> ${x.on ? 'Yes' : 'Keep manual'}</label>` },
  ], rows)}`;
}
function afterChecklist() {
  $('#sw').addEventListener('click', () => { const s = S.get(); s.automated = !s.automated; S.set(s); app.track('switch', { automated: s.automated }); app.refresh(); $$('#app-main tbody tr').forEach((r) => r.classList.add('flash')); });
  $<HTMLSelectElement>('#cat').addEventListener('change', (e) => { const s = S.get(); s.cat = (e.target as HTMLSelectElement).value; S.set(s); app.refresh(); });
  $$<HTMLInputElement>('[data-on]').forEach((c) => c.addEventListener('change', () => { const s = S.get(); s.steps.find((x) => x.id === c.dataset.on)!.on = c.checked; S.set(s); app.refresh(); }));
  $('#exp').addEventListener('click', () => { const s = S.get(), t = totals(s); download('close-checklist.csv', toCSV(s.steps.map((x) => ({ id: x.id, area: x.cat, step: x.name, owner: x.owner, system: x.system, waits_on: x.deps.join(' '), manual_day: x.mDay, manual_hours: x.mHrs, automated_day: x.aDay, automated_hours: x.aHrs, automation: x.method, type: x.kind, automate: x.on ? 'yes' : 'no', finishes: dayLabel(t.sch.get(x.id)!) })))); });
}

function vTimeline() {
  const s = S.get(), t = totals(s); const maxDay = Math.max(9, t.days);
  const palette = ['#F43F5E', '#FB7185', '#F97316', '#EAB308', '#22C55E', '#14B8A6', '#3B82F6', '#8B5CF6', '#EC4899', '#64748B'];
  const color = (c: string) => palette[cats(s).indexOf(c) % palette.length];
  const days = Array.from({ length: maxDay + 1 }, (_, i) => i);
  return `${swCss}<h2>Close timeline</h2><p class="sub">When each step finishes, by business day after month-end. Steps wait on the ones they depend on.</p>${switchHtml(s)}
  ${kpis([[`Day ${t.days}`, 'books closed', s.automated ? 'ok' : 'bad'], [String(t.path.length), 'steps on the critical path']])}
  <div class="gantt"><table><thead><tr><th scope="col">Step</th>${days.map((d) => `<th scope="col" style="text-align:center">${d === 0 ? 'Month' : 'D' + d}</th>`).join('')}</tr></thead><tbody>
  ${s.steps.map((x) => { const f = t.sch.get(x.id)!; const start = Math.min(f, Math.max(0, ...x.deps.map((d) => t.sch.get(d) ?? 0))); return `<tr><td style="white-space:nowrap"><b>${esc(x.id)}</b> ${esc(x.name)}</td>${days.map((d) => `<td>${d >= start && d <= f ? `<div class="cell" style="background:${color(x.cat)};opacity:${d === f ? 1 : 0.35}" title="${esc(x.name)}"></div>` : ''}</td>`).join('')}</tr>`; }).join('')}
  </tbody></table></div><p class="hint" style="margin-top:8px">Solid: the day the step finishes. Faded: waiting on earlier steps. “Month” means it now runs continuously during the month.</p>`;
}
function afterTimeline() { $('#sw').addEventListener('click', () => { const s = S.get(); s.automated = !s.automated; S.set(s); app.track('switch', { automated: s.automated, view: 'timeline' }); app.refresh(); }); }

function vSavings() {
  const s = S.get();
  const man = { ...s, automated: false } as State, aut = { ...s, automated: true } as State;
  const tm = totals(man), ta = totals(aut);
  const byCat = cats(s).map((c) => { const st = s.steps.filter((x) => x.cat === c); const m = st.reduce((a, x) => a + x.mHrs, 0), a = st.reduce((a2, x) => a2 + (x.on ? x.aHrs : x.mHrs), 0); return { c, m, a }; });
  return `<h2>Savings</h2><p class="sub">Manual close against the automated close, with the steps you chose to automate.</p>
  ${kpis([[`${tm.days} → ${ta.days}`, 'business days to close', 'ok'], [`${fmt(tm.hrs)} → ${fmt(ta.hrs)}`, 'hours per close', 'ok'], [fmt((tm.hrs - ta.hrs) * 12), 'hours saved per year', 'ok'], [`${ta.auto}`, 'steps automated']])}
  <div class="row"><div class="col box"><h3 style="margin-top:0">Hours per close, by area</h3>${bars(byCat.flatMap((r) => [{ label: r.c, value: r.m, max: Math.max(...byCat.map((x) => x.m)), tone: 'muted', note: `${fmt(r.m)} hrs today` }, { label: '', value: r.a, max: Math.max(...byCat.map((x) => x.m)), tone: 'ok', note: `${fmt(r.a, 1)} hrs automated` }]))}</div>
  <div class="col box"><h3 style="margin-top:0">Automation by type</h3>${bars((['Automated', 'Rule-based', 'Assisted', 'Review only'] as Kind[]).map((k) => ({ label: k, value: s.steps.filter((x) => x.kind === k && x.on).length, note: `${s.steps.filter((x) => x.kind === k && x.on).length} steps` })))}
  <p class="hint" style="margin-top:10px"><b>Automated</b> runs on its own. <b>Rule-based</b> posts from rules you approve. <b>Assisted</b> prepares the work for a person to finish. <b>Review only</b> stays with people, earlier in the month.</p></div></div>`;
}

function vEdit() {
  const s = S.get();
  return `<h2>Edit your close</h2><p class="sub">Change any step to match how your team closes today, add steps, or load your own checklist.</p>
  <details class="help"><summary>Load your checklist (CSV)</summary><p>Columns: <code>id, area, step, owner, system, waits_on, manual_day, manual_hours, automated_day, automated_hours, automation, type</code>. <code>waits_on</code> lists step IDs separated by spaces. Download the current checklist from the Close checklist tab for a ready-made template.</p><span class="b file">Load CSV<input type="file" accept=".csv,text/csv" id="imp"></span></details>
  ${table([
    { k: 'id', h: '#' },
    { k: 'name', h: 'Step', r: (x) => `<input data-f="name" data-id="${esc(x.id)}" value="${esc(x.name)}" aria-label="Step name ${esc(x.id)}" style="min-width:240px">` },
    { k: 'owner', h: 'Owner', r: (x) => `<input data-f="owner" data-id="${esc(x.id)}" value="${esc(x.owner)}" aria-label="Owner ${esc(x.id)}">` },
    { k: 'mDay', h: 'Manual day', r: (x) => `<input type="number" min="0" max="20" data-f="mDay" data-id="${esc(x.id)}" value="${x.mDay}" style="width:70px" aria-label="Manual day ${esc(x.id)}">` },
    { k: 'mHrs', h: 'Manual hrs', r: (x) => `<input type="number" min="0" step="0.5" data-f="mHrs" data-id="${esc(x.id)}" value="${x.mHrs}" style="width:80px" aria-label="Manual hours ${esc(x.id)}">` },
    { k: 'aDay', h: 'Automated day', r: (x) => `<input type="number" min="0" max="20" data-f="aDay" data-id="${esc(x.id)}" value="${x.aDay}" style="width:70px" aria-label="Automated day ${esc(x.id)}">` },
    { k: 'aHrs', h: 'Automated hrs', r: (x) => `<input type="number" min="0" step="0.25" data-f="aHrs" data-id="${esc(x.id)}" value="${x.aHrs}" style="width:80px" aria-label="Automated hours ${esc(x.id)}">` },
    { k: 'x', h: '', r: (x) => `<button class="linkbtn" data-del="${esc(x.id)}">Remove</button>` },
  ], s.steps)}
  <div class="tools" style="margin-top:12px"><label>New step<input id="nn" placeholder="e.g. Sales tax accrual"></label><label>Area<select id="nc">${cats(s).map((c) => `<option>${esc(c)}</option>`).join('')}</select></label><label>Waits on<input id="nd" placeholder="A01 C02"></label><button class="b" id="add">Add step</button></div>`;
}
function afterEdit() {
  $$<HTMLInputElement>('[data-f]').forEach((i) => i.addEventListener('change', () => { const s = S.get(); const x = s.steps.find((y) => y.id === i.dataset.id)! as any; x[i.dataset.f!] = i.type === 'number' ? +i.value : i.value; S.set(s); toast('Saved.'); }));
  $$('[data-del]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); s.steps = s.steps.filter((x) => x.id !== b.dataset.del); s.steps.forEach((x) => (x.deps = x.deps.filter((d) => d !== b.dataset.del))); S.set(s); app.refresh(); }));
  $('#add').addEventListener('click', () => { const name = $<HTMLInputElement>('#nn').value.trim(); if (!name) return; const s = S.get(); const id = 'U' + String(s.steps.filter((x) => x.id.startsWith('U')).length + 1).padStart(2, '0'); s.steps.push({ id, cat: $<HTMLSelectElement>('#nc').value, name, owner: 'Staff accountant', system: 'ERP', deps: $<HTMLInputElement>('#nd').value.split(/[\s,]+/).filter((d) => s.steps.some((x) => x.id === d)), mDay: 3, mHrs: 2, aDay: 1, aHrs: 0.5, method: 'To be designed', kind: 'Assisted', on: true }); S.set(s); app.refresh(); });
  $<HTMLInputElement>('#imp').addEventListener('change', async (e) => {
    try {
      const rows = parseCSV(await readFile(e.target as HTMLInputElement)); if (!rows.length || !('step' in rows[0])) throw new Error('Expected a step column. Download the checklist for the template.');
      const s = S.get(); s.steps = rows.map((r, i) => ({ id: r.id || 'S' + (i + 1), cat: r.area || 'General', name: r.step, owner: r.owner || '', system: r.system || '', deps: (r.waits_on || '').split(/[\s,]+/).filter(Boolean), mDay: +r.manual_day || 1, mHrs: +r.manual_hours || 0, aDay: r.automated_day === '' || r.automated_day === undefined ? +r.manual_day || 1 : +r.automated_day, aHrs: r.automated_hours === '' || r.automated_hours === undefined ? +r.manual_hours || 0 : +r.automated_hours, method: r.automation || 'To be designed', kind: (['Automated', 'Rule-based', 'Assisted', 'Review only'].includes(r.type) ? r.type : 'Assisted') as Kind, on: !/no/i.test(r.automate || '') }));
      S.set(s); toast(`Loaded ${rows.length} steps.`); app.go('checklist');
    } catch (err: any) { toast(err.message); }
  });
}

export { S as closeStore, schedule };
export type { Step };
const app = mountApp({
  product: 'three-day-close',
  onReset: () => S.reset(),
  views: [
    { id: 'checklist', label: 'Close checklist', render: vChecklist, after: afterChecklist },
    { id: 'timeline', label: 'Timeline', render: vTimeline, after: afterTimeline },
    { id: 'savings', label: 'Savings', render: vSavings },
    { id: 'edit', label: 'Edit your close', render: vEdit, after: afterEdit },
  ],
});

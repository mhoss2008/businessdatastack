import { esc, $, $$, store, mountApp, table, kpis, chip, toast, download, toCSV, fmt, money } from './shared';

type Inv = { date: string; amount: number };
type PO = { id: string; vendor: string; desc: string; cc: string; category: string; amount: number; start: string; end: string; invoices: Inv[]; status: 'Open' | 'Draft' | 'Pending approval' | 'Approved' | 'Rejected' | 'Closed'; reviewer?: string; parent?: string; createdBy: string; createdAt: string; auto?: boolean; note?: string };
type Rule = { id: string; field: 'amountOver' | 'cc' | 'category' | 'vendor'; value: string; reviewer: string };
type Invoice = { id: string; vendor: string; po: string; amount: number; date: string };
type Msg = { who: 'you' | 'agent'; text: string; po?: string };
type State = { asOf: string; pos: PO[]; rules: Rule[]; invoices: Invoice[]; autoDraft: boolean; window: number; viewer: string; chat: Msg[]; log: { at: string; who: string; what: string }[] };

const VENDORS = [
  { name: 'Northwind Contract Engineering', category: 'Professional services', cc: 'ENG-100', keys: ['northwind', 'contract engineer', 'engineering contractor'] },
  { name: 'Contoso Cloud', category: 'Software', cc: 'IT-200', keys: ['contoso', 'cloud', 'saas', 'software', 'license'] },
  { name: 'Acme Facilities Services', category: 'Facilities', cc: 'FAC-300', keys: ['acme', 'facilities', 'janitorial', 'cleaning'] },
  { name: 'Brightline Marketing', category: 'Marketing services', cc: 'MKT-500', keys: ['brightline', 'marketing', 'agency', 'campaign'] },
  { name: 'Summit Electrical', category: 'Maintenance', cc: 'FAC-300', keys: ['summit', 'electrical', 'electrician'] },
  { name: 'Delta Freight', category: 'Freight', cc: 'OPS-400', keys: ['delta', 'freight', 'shipping', 'trucking'] },
];
const CC: Record<string, string> = { 'ENG-100': 'Engineering', 'IT-200': 'IT', 'FAC-300': 'Facilities', 'OPS-400': 'Operations', 'MKT-500': 'Marketing' };
const PEOPLE = ['Priya Shah (Engineering director)', 'Marcus Webb (IT manager)', 'Elena Ruiz (Facilities manager)', 'Sam Okafor (Operations manager)', 'Jo Bennett (Marketing director)', 'Lee Chen (Controller)', 'Avery Long (CFO)'];
const RULES: Rule[] = [
  { id: 'R1', field: 'amountOver', value: '50000', reviewer: 'Avery Long (CFO)' },
  { id: 'R2', field: 'category', value: 'Software', reviewer: 'Marcus Webb (IT manager)' },
  { id: 'R3', field: 'cc', value: 'ENG-100', reviewer: 'Priya Shah (Engineering director)' },
  { id: 'R4', field: 'cc', value: 'FAC-300', reviewer: 'Elena Ruiz (Facilities manager)' },
  { id: 'R5', field: 'cc', value: 'OPS-400', reviewer: 'Sam Okafor (Operations manager)' },
  { id: 'R6', field: 'cc', value: 'MKT-500', reviewer: 'Jo Bennett (Marketing director)' },
];
const DEFAULT_REVIEWER = 'Lee Chen (Controller)';

const AS_OF = '2026-12-12';
const day = 864e5;
const addDays = (d: string, n: number) => new Date(new Date(d + 'T12:00:00Z').getTime() + n * day).toISOString().slice(0, 10);
const diffDays = (a: string, b: string) => Math.round((new Date(b + 'T12:00:00Z').getTime() - new Date(a + 'T12:00:00Z').getTime()) / day);
const monthly = (start: string, end: string, amt: number): Inv[] => { const out: Inv[] = []; let d = start; while (d <= end) { out.push({ date: d, amount: amt }); d = addDays(d, 30); } return out; };
const fmtDate = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function seed(): State {
  const P = (id: string, vendor: string, desc: string, amount: number, start: string, end: string, invoices: Inv[], cc?: string): PO => { const v = VENDORS.find((x) => x.name === vendor)!; return { id, vendor, desc, cc: cc ?? v.cc, category: v.category, amount, start, end, invoices, status: 'Open', createdBy: 'AP team', createdAt: start }; };
  const s: State = {
    asOf: AS_OF, autoDraft: true, window: 30, viewer: 'Priya Shah (Engineering director)',
    pos: [
      P('PO-1038', 'Contoso Cloud', 'Annual platform subscription', 48000, '2026-01-01', '2026-12-31', monthly('2026-01-15', '2026-11-15', 4000)),
      P('PO-1042', 'Northwind Contract Engineering', 'Contract engineering: ERP integration project', 60000, '2026-09-01', '2027-02-28', [{ date: '2026-10-05', amount: 17600 }, { date: '2026-11-04', amount: 17600 }, { date: '2026-12-04', amount: 17600 }]),
      P('PO-1045', 'Acme Facilities Services', 'Janitorial and facilities services', 24000, '2026-07-01', '2027-06-30', monthly('2026-07-31', '2026-11-30', 2000)),
      P('PO-1047', 'Brightline Marketing', 'Q4–Q1 demand generation retainer', 30000, '2026-10-01', '2027-03-31', monthly('2026-10-20', '2026-12-10', 10500).slice(0, 2)),
      P('PO-1050', 'Summit Electrical', 'Warehouse lighting retrofit', 15000, '2026-11-01', '2027-01-31', [{ date: '2026-11-20', amount: 6000 }]),
      P('PO-1051', 'Delta Freight', 'Outbound freight blanket PO', 20000, '2026-09-15', '2027-03-15', monthly('2026-09-30', '2026-12-01', 5800).slice(0, 3)),
    ],
    rules: structuredClone(RULES),
    invoices: [
      { id: 'INV-88213', vendor: 'Northwind Contract Engineering', po: 'PO-1042', amount: 17600, date: '2026-12-11' },
      { id: 'INV-55120', vendor: 'Delta Freight', po: 'PO-1051', amount: 5800, date: '2026-12-10' },
      { id: 'INV-30144', vendor: 'Acme Facilities Services', po: 'PO-1045', amount: 2000, date: '2026-12-09' },
      { id: 'INV-77031', vendor: 'Contoso Cloud', po: 'PO-1038', amount: 4000, date: '2026-12-08' },
    ],
    chat: [{ who: 'agent', text: 'Hi. Tell me what you need to buy, from whom, how much and for how long. I’ll draft the PO, code it and send it to the right reviewer.' }],
    log: [],
  };
  autoDraft(s);
  return s;
}

/* ------------------------------------------------------------ engine */
const spent = (p: PO) => p.invoices.reduce((a, x) => a + x.amount, 0);
function project(s: State, p: PO) {
  const used = spent(p), remaining = Math.max(0, p.amount - used);
  const recent = p.invoices.filter((x) => diffDays(x.date, s.asOf) <= 90 && x.date <= s.asOf);
  const window = Math.max(30, Math.min(90, diffDays(p.start, s.asOf)));
  const perDay = recent.reduce((a, x) => a + x.amount, 0) / window;
  const runOut = perDay > 0 ? addDays(s.asOf, Math.floor(remaining / perDay)) : '';
  const daysLeft = runOut ? diffDays(s.asOf, runOut) : Infinity;
  const short = !!runOut && runOut < p.end;
  const need = short ? Math.ceil((perDay * diffDays(runOut, p.end)) / 100) * 100 : 0;
  return { used, remaining, perDay, runOut, daysLeft, short, need, pct: Math.min(100, (used / p.amount) * 100) };
}
function route(s: State, p: PO) {
  for (const r of s.rules) {
    if (r.field === 'amountOver' && p.amount > +r.value) return { reviewer: r.reviewer, why: `amount over ${money(+r.value, 0)}` };
    if (r.field === 'cc' && p.cc === r.value) return { reviewer: r.reviewer, why: `cost center ${r.value}` };
    if (r.field === 'category' && p.category === r.value) return { reviewer: r.reviewer, why: `category ${r.value}` };
    if (r.field === 'vendor' && p.vendor === r.value) return { reviewer: r.reviewer, why: `vendor ${r.value}` };
  }
  return { reviewer: DEFAULT_REVIEWER, why: 'default reviewer' };
}
const nextPo = (s: State) => 'PO-' + (Math.max(...s.pos.map((p) => +p.id.slice(3))) + 1);
const log = (s: State, what: string, who = 'You') => s.log.unshift({ at: new Date().toISOString(), who, what });
function submit(s: State, p: PO, who = 'You') {
  const r = route(s, p); p.status = 'Pending approval'; p.reviewer = r.reviewer; p.note = `Routed to ${r.reviewer} by rule: ${r.why}.`;
  log(s, `${p.id} ${money(p.amount, 0)} ${p.vendor} routed to ${r.reviewer} (${r.why}).`, who);
}
function autoDraft(s: State) {
  if (!s.autoDraft) return 0;
  let n = 0;
  for (const p of s.pos.filter((x) => x.status === 'Open')) {
    const pr = project(s, p);
    if (pr.short && pr.daysLeft <= s.window && !s.pos.some((x) => x.parent === p.id && x.status !== 'Rejected')) {
      const f: PO = { id: nextPo(s), vendor: p.vendor, desc: `Follow-on: ${p.desc}`, cc: p.cc, category: p.category, amount: pr.need, start: pr.runOut, end: p.end, invoices: [], status: 'Draft', parent: p.id, createdBy: 'Budget monitor', createdAt: s.asOf, auto: true };
      s.pos.push(f); log(s, `${p.id} projected to run out ${fmtDate(pr.runOut)}, before its ${fmtDate(p.end)} end. Drafted follow-on ${f.id} for ${money(f.amount, 0)}.`, 'Budget monitor');
      submit(s, f, 'Budget monitor'); n++;
    }
  }
  return n;
}

/* --------------------------------------------------------------- agent */
export function parseRequest(text: string) {
  const t = text.toLowerCase();
  const vendor = VENDORS.map((v) => ({ v, score: v.keys.filter((k) => t.includes(k)).length + (t.includes(v.name.toLowerCase()) ? 3 : 0) })).sort((a, b) => b.score - a.score)[0];
  const num = (s: string) => { const m = s.match(/\$?\s*([\d,.]+)\s*(k|thousand|m|million)?/i); if (!m) return NaN; let n = parseFloat(m[1].replace(/,/g, '')); if (/^k|thousand/i.test(m[2] || '')) n *= 1000; if (/^m/i.test(m[2] || '')) n *= 1e6; return n; };
  const monthsM = t.match(/(\d+|one|two|three|four|five|six|twelve)\s*(more\s*)?(months?|mos?)\b/);
  const words: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, twelve: 12 };
  const months = monthsM ? +(words[monthsM[1]] ?? monthsM[1]) : /year|annual/.test(t) ? 12 : 0;
  const amtM = text.match(/\$\s*[\d,.]+\s*(k|thousand|m)?|\b[\d,.]+\s*(k|thousand)\b/i);
  let amount = amtM ? num(amtM[0]) : NaN;
  const perMonth = /(a|per|\/)\s*(month|mo)\b|monthly/.test(t);
  if (perMonth && months) amount *= months;
  const ccHit = Object.entries(CC).find(([k, n]) => (n === 'IT' ? /\bIT\b/.test(text) : new RegExp(`\\b${n.toLowerCase()}\\b`).test(t)) || t.includes(k.toLowerCase()));
  const v = vendor && vendor.score > 0 ? vendor.v : null;
  return { vendor: v?.name ?? '', category: v?.category ?? 'General', cc: ccHit?.[0] ?? v?.cc ?? '', amount: Number.isFinite(amount) ? Math.round(amount) : 0, months: months || (perMonth ? 1 : 0), desc: text.trim().replace(/\s+/g, ' ').slice(0, 120) };
}

function draftFromText(s: State, text: string) {
  s.chat.push({ who: 'you', text });
  const r = parseRequest(text);
  s.pos = s.pos.filter((p) => !(p.status === 'Draft' && !p.auto && p.createdBy === 'You'));
  if (!r.vendor && !r.amount) { s.chat.push({ who: 'agent', text: 'I couldn’t tell the vendor or the amount. Try something like “Northwind Contract Engineering, $18k a month for 3 months”.' }); return; }
  const months = r.months || 1;
  const p: PO = { id: nextPo(s), vendor: r.vendor || VENDORS[0].name, desc: r.desc, cc: r.cc || 'OPS-400', category: r.category, amount: r.amount, start: s.asOf, end: addDays(s.asOf, Math.round(months * 30.4)), invoices: [], status: 'Draft', createdBy: 'You', createdAt: s.asOf };
  const prior = s.pos.filter((x) => x.vendor === p.vendor && x.status === 'Open');
  if (prior[0]) p.parent = prior[0].id;
  s.pos.push(p);
  const rt = route(s, p);
  s.chat.push({ who: 'agent', text: `Drafted ${p.id}: ${p.vendor}, ${money(p.amount, 0)}${r.months ? ` over ${months} month${months > 1 ? 's' : ''}` : ''}, coded to ${p.cc} ${CC[p.cc] ?? ''}${prior.length ? `. You already have ${prior.map((x) => x.id).join(', ')} with this vendor, so I linked it` : ''}. It will go to ${rt.reviewer}. Check the details and submit.` });
  log(s, `Agent drafted ${p.id} from: “${text.slice(0, 80)}”.`, 'Purchasing agent');
}

const S = store<State>('ap_v1', () => { const s = seed(); draftFromText(s, 'Need Acme Facilities for 6 more months of janitorial, about $2k a month'); return s; });
const statusTone = (x: string) => (x === 'Approved' || x === 'Open' ? 'ok' : x === 'Rejected' ? 'bad' : x === 'Pending approval' ? 'info' : 'warn');

/* ---------------------------------------------------------------- views */
function vAgent() {
  const s = S.get();
  const draft = s.pos.find((p) => p.status === 'Draft' && !p.auto && p.createdBy === 'You');
  return `<h2>Request a purchase</h2><p class="sub">Describe what you need in plain language. The purchasing agent drafts a coded PO, and it goes to the right reviewer when you confirm.</p>
  <div class="row"><div class="col box chat">
    <div class="msgs" id="msgs">${s.chat.map((m) => `<div class="msg ${m.who}">${esc(m.text)}${m.po ? `<br><button class="linkbtn" data-go="approvals">See ${esc(m.po)} in approvals</button>` : ''}</div>`).join('')}</div>
    <div class="sugs">${['3 more months of Northwind contract engineering at $16k a month', 'Contoso Cloud licenses for 10 more users, $6,000 for a year', 'Brightline Marketing campaign, $12,500 for two months'].map((x) => `<button class="b g" data-sug="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <form class="flex" id="ask" style="margin-top:10px"><input id="q" placeholder="e.g. Need Delta Freight for 3 more months, about $6k a month" aria-label="Describe your purchase" style="flex:1 1 260px"><button class="b" type="submit">Send</button></form>
    <p class="hint" style="margin:8px 0 0">The agent in this early-access app understands vendor, amount, duration and department from your words; the production version uses an AI model and your ERP’s vendor and coding history.</p>
  </div>
  <div class="col box"><h3 style="margin-top:0">Draft PO</h3>${draft ? draftForm(s, draft) : '<p class="hint">Your drafted PO appears here.</p>'}</div></div>`;
}
function draftForm(s: State, p: PO) {
  const r = route(s, p);
  return `<div class="fld"><label class="fld">Vendor<select id="dv">${VENDORS.map((v) => `<option ${v.name === p.vendor ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label></div>
  <label class="fld" style="margin-top:8px">Description<input id="dd" value="${esc(p.desc)}"></label>
  <div class="row" style="margin-top:8px"><label class="fld col">Amount<input id="da" type="number" min="0" step="100" value="${p.amount}"></label><label class="fld col">Cost center<select id="dc">${Object.entries(CC).map(([k, n]) => `<option value="${k}" ${k === p.cc ? 'selected' : ''}>${k} ${n}</option>`).join('')}</select></label></div>
  <div class="row" style="margin-top:8px"><label class="fld col">Start<input id="ds" type="date" value="${p.start}"></label><label class="fld col">End<input id="de" type="date" value="${p.end}"></label></div>
  <p style="margin:12px 0 6px">${chip(p.category, 'plain')} Will route to <b>${esc(r.reviewer)}</b> <span class="hint">(${esc(r.why)})</span></p>
  <div class="flex"><button class="b" id="submit">Submit for approval</button><button class="b g" id="discard">Discard</button></div>`;
}
function afterAgent() {
  const send = (text: string) => { if (!text.trim()) return; const s = S.get(); draftFromText(s, text); S.set(s); app.track('agent_request'); app.refresh(); };
  $<HTMLFormElement>('#ask').addEventListener('submit', (e) => { e.preventDefault(); const q = $<HTMLInputElement>('#q'); send(q.value); q.value = ''; });
  $$('[data-sug]').forEach((b) => b.addEventListener('click', () => send(b.dataset.sug!)));
  const m = $('#msgs'); m.scrollTop = m.scrollHeight;
  const s = S.get(); const p = s.pos.find((x) => x.status === 'Draft' && !x.auto && x.createdBy === 'You'); if (!p) return;
  const upd = () => { const st = S.get(); const d = st.pos.find((x) => x.id === p.id)!; d.vendor = $<HTMLSelectElement>('#dv').value; d.category = VENDORS.find((v) => v.name === d.vendor)!.category; d.desc = $<HTMLInputElement>('#dd').value; d.amount = +$<HTMLInputElement>('#da').value || 0; d.cc = $<HTMLSelectElement>('#dc').value; d.start = $<HTMLInputElement>('#ds').value; d.end = $<HTMLInputElement>('#de').value; S.set(st); app.refresh(); };
  ['#dv', '#da', '#dc', '#ds', '#de'].forEach((id) => $(id).addEventListener('change', upd)); $('#dd').addEventListener('change', upd);
  $('#submit').addEventListener('click', () => { const st = S.get(); const d = st.pos.find((x) => x.id === p.id)!; if (!d.amount) { toast('Add an amount.'); return; } submit(st, d); st.chat.push({ who: 'agent', text: `${d.id} is with ${d.reviewer} for review. I’ll let you know when it’s approved.`, po: d.id }); S.set(st); toast(`${d.id} routed to ${d.reviewer}.`); app.refresh(); });
  $('#discard').addEventListener('click', () => { const st = S.get(); st.pos = st.pos.filter((x) => x.id !== p.id); st.chat.push({ who: 'agent', text: `Discarded ${p.id}.` }); S.set(st); app.refresh(); });
}

function vBudgets() {
  const s = S.get();
  const open = s.pos.filter((p) => p.status === 'Open');
  const alerts = open.filter((p) => { const pr = project(s, p); return pr.short && pr.daysLeft <= s.window; });
  return `<h2>Budgets and POs</h2><p class="sub">Spend on every open PO against its budget, the current burn rate, and when it will run out. As of ${fmtDate(s.asOf)}.</p>
  ${kpis([[String(open.length), 'open POs'], [money(open.reduce((a, p) => a + project(s, p).remaining, 0), 0), 'remaining budget'], [String(alerts.length), `run out within ${s.window} days`, alerts.length ? 'warn' : 'ok'], [String(s.pos.filter((p) => p.auto).length), 'follow-ons drafted automatically', 'ok']])}
  <div class="box"><div class="flex"><b>Automatic follow-on POs</b>${s.autoDraft ? chip('On', 'ok') : chip('Off', 'warn')}<span class="hint">Draft a follow-on and route it for review when a PO will run out within</span><select id="win" aria-label="Days ahead">${[14, 30, 45, 60].map((d) => `<option value="${d}" ${d === s.window ? 'selected' : ''}>${d} days</option>`).join('')}</select><span class="spacer"></span><button class="b g" id="tog">${s.autoDraft ? 'Turn off' : 'Turn on'}</button><button class="b" id="scan">Check budgets now</button></div></div>
  ${table([
    { k: 'id', h: 'PO', r: (p) => `<b>${esc(p.id)}</b><br><span class="hint">${esc(p.vendor)}</span>` },
    { k: 'desc', h: 'For', r: (p) => `${esc(p.desc)}<br><span class="hint">${esc(p.cc)} · ends ${esc(fmtDate(p.end))}</span>` },
    { k: 'use', h: 'Spent', r: (p) => { const pr = project(s, p); return `${money(pr.used, 0)} of ${money(p.amount, 0)}<div class="bar" style="margin-top:5px;width:160px"><i style="width:${pr.pct}%;background:${pr.short && pr.daysLeft <= s.window ? '#DC2626' : 'var(--accent)'}"></i></div>`; } },
    { k: 'burn', h: 'Burn', num: true, r: (p) => money(project(s, p).perDay * 30, 0) + '/mo' },
    { k: 'run', h: 'Runs out', r: (p) => { const pr = project(s, p); return pr.runOut ? (pr.short ? `${chip(pr.daysLeft <= 0 ? 'Exhausted' : `In ${pr.daysLeft} days`, pr.daysLeft <= s.window ? 'bad' : 'warn')}<br><span class="hint">${esc(fmtDate(pr.runOut))}, before end date</span>` : chip('Covers the term', 'ok')) : '<span class="hint">No spend yet</span>'; } },
    { k: 'f', h: 'Follow-on', r: (p) => { const f = s.pos.find((x) => x.parent === p.id); return f ? `${esc(f.id)} ${money(f.amount, 0)}<br>${chip(f.status, statusTone(f.status) as any)}` : '—'; } },
  ], open)}`;
}
function afterBudgets() {
  $('#tog').addEventListener('click', () => { const s = S.get(); s.autoDraft = !s.autoDraft; log(s, `Automatic follow-on POs turned ${s.autoDraft ? 'on' : 'off'}.`); S.set(s); app.refresh(); });
  $<HTMLSelectElement>('#win').addEventListener('change', (e) => { const s = S.get(); s.window = +(e.target as HTMLSelectElement).value; S.set(s); app.refresh(); });
  $('#scan').addEventListener('click', () => { const s = S.get(); const was = s.autoDraft; s.autoDraft = true; const n = autoDraft(s); s.autoDraft = was; S.set(s); toast(n ? `${n} follow-on PO${n > 1 ? 's' : ''} drafted and routed.` : 'Every budget at risk already has a follow-on.'); app.refresh(); });
}

function vApprovals() {
  const s = S.get();
  const mine = s.pos.filter((p) => p.status === 'Pending approval' && p.reviewer === s.viewer);
  const all = s.pos.filter((p) => p.status === 'Pending approval');
  return `<h2>Approvals</h2><p class="sub">Each request lands with the one person who should decide it, with what they need to decide.</p>
  <div class="tools"><label>Viewing as<select id="viewer">${PEOPLE.map((p) => `<option ${p === s.viewer ? 'selected' : ''}>${esc(p)} (${all.filter((x) => x.reviewer === p).length})</option>`).join('')}</select></label></div>
  ${mine.length ? mine.map((p) => { const parent = s.pos.find((x) => x.id === p.parent); const pr = parent ? project(s, parent) : null; return `<div class="box"><div class="flex"><b>${esc(p.id)} · ${esc(p.vendor)}</b>${p.auto ? chip('Drafted automatically', 'info') : chip('Requested', 'plain')}<span class="spacer"></span><b style="font-size:20px">${money(p.amount, 0)}</b></div>
    <p style="margin:6px 0">${esc(p.desc)} · ${esc(p.cc)} ${esc(CC[p.cc] ?? '')} · ${esc(fmtDate(p.start))} to ${esc(fmtDate(p.end))}</p>
    ${parent && pr ? `<p class="hint" style="margin:0 0 8px">${esc(parent.id)} has ${money(pr.remaining, 0)} left at ${money(pr.perDay * 30, 0)}/month and runs out ${esc(fmtDate(pr.runOut))}; this covers the rest of the term.</p>` : ''}
    <p class="hint" style="margin:0 0 10px">${esc(p.note ?? '')}</p>
    <div class="flex"><button class="b" data-ok="${esc(p.id)}">Approve</button><button class="b r" data-no="${esc(p.id)}">Reject</button></div></div>`; }).join('') : '<p class="empty">Nothing waiting for you. Switch “Viewing as” to see other reviewers’ queues.</p>'}
  <h3>All pending</h3>${table([{ k: 'id', h: 'PO' }, { k: 'vendor', h: 'Vendor' }, { k: 'amount', h: 'Amount', num: true, r: (p) => money(p.amount, 0) }, { k: 'reviewer', h: 'Reviewer' }, { k: 'auto', h: 'Source', r: (p) => (p.auto ? chip('Budget monitor', 'info') : chip(p.createdBy === 'You' ? 'Agent request' : p.createdBy, 'plain')) }], all, 'No pending approvals.')}`;
}
function afterApprovals() {
  $<HTMLSelectElement>('#viewer').addEventListener('change', (e) => { const s = S.get(); s.viewer = PEOPLE[(e.target as HTMLSelectElement).selectedIndex]; S.set(s); app.refresh(); });
  const decide = (id: string, ok: boolean) => { const s = S.get(); const p = s.pos.find((x) => x.id === id)!; p.status = ok ? 'Approved' : 'Rejected'; log(s, `${p.id} ${ok ? 'approved' : 'rejected'} by ${s.viewer}.`, s.viewer); if (ok) { p.status = 'Open'; log(s, `${p.id} issued to ${p.vendor}.`, 'System'); } S.set(s); toast(`${p.id} ${ok ? 'approved and issued' : 'rejected'}.`); app.track(ok ? 'approve' : 'reject'); app.refresh(); };
  $$('[data-ok]').forEach((b) => b.addEventListener('click', () => decide(b.dataset.ok!, true)));
  $$('[data-no]').forEach((b) => b.addEventListener('click', () => decide(b.dataset.no!, false)));
}

function vInvoices() {
  const s = S.get();
  const rows = s.invoices.map((inv) => {
    const p = s.pos.find((x) => x.id === inv.po)!; const pr = project(s, p);
    const follow = s.pos.find((x) => x.parent === p.id && x.status === 'Open');
    const ok = inv.amount <= pr.remaining;
    return { ...inv, status: ok ? 'Matched' : follow ? `Matched to follow-on ${follow.id}` : s.pos.some((x) => x.parent === p.id && x.status === 'Pending approval') ? 'Waiting on follow-on approval' : 'Exceeds PO: on hold', remaining: pr.remaining };
  });
  return `<h2>Invoices</h2><p class="sub">Incoming invoices matched to their POs. When a PO has run out, the approved follow-on picks up the invoice instead of it going on hold.</p>
  ${table([{ k: 'id', h: 'Invoice' }, { k: 'vendor', h: 'Vendor' }, { k: 'po', h: 'PO' }, { k: 'amount', h: 'Amount', num: true, r: (r) => money(r.amount, 0) }, { k: 'remaining', h: 'PO remaining', num: true, r: (r) => money(r.remaining, 0) }, { k: 'status', h: 'Match', r: (r) => chip(r.status, r.status.startsWith('Matched') ? 'ok' : r.status.startsWith('Waiting') ? 'info' : 'bad') }], rows)}`;
}

function vRules() {
  const s = S.get();
  const label = (r: Rule) => (r.field === 'amountOver' ? `Amount over ${money(+r.value, 0)}` : r.field === 'cc' ? `Cost center is ${r.value} ${CC[r.value] ?? ''}` : r.field === 'category' ? `Category is ${r.value}` : `Vendor is ${r.value}`);
  return `<h2>Routing rules</h2><p class="sub">Checked top to bottom; the first match decides the reviewer. Anything unmatched goes to ${esc(DEFAULT_REVIEWER)}.</p>
  ${table([{ k: 'i', h: 'Order', r: (r) => `<span class="flex"><button class="linkbtn" data-up="${esc(r.id)}" aria-label="Move up">↑</button>${s.rules.indexOf(r) + 1}</span>` }, { k: 'when', h: 'When', r: (r) => esc(label(r)) }, { k: 'reviewer', h: 'Route to' }, { k: 'x', h: '', r: (r) => `<button class="linkbtn" data-del="${esc(r.id)}">Remove</button>` }], s.rules)}
  <div class="box" style="margin-top:14px"><div class="tools"><label>When<select id="rf"><option value="amountOver">Amount over</option><option value="cc">Cost center is</option><option value="category">Category is</option><option value="vendor">Vendor is</option></select></label><label>Value<input id="rv" placeholder="e.g. 25000, ENG-100, Software"></label><label>Route to<select id="rr">${PEOPLE.map((p) => `<option>${esc(p)}</option>`).join('')}</select></label><button class="b" id="addr">Add rule</button></div></div>`;
}
function afterRules() {
  $$('[data-del]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); s.rules = s.rules.filter((r) => r.id !== b.dataset.del); log(s, `Removed routing rule ${b.dataset.del}.`); S.set(s); app.refresh(); }));
  $$('[data-up]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); const i = s.rules.findIndex((r) => r.id === b.dataset.up); if (i > 0) [s.rules[i - 1], s.rules[i]] = [s.rules[i], s.rules[i - 1]]; S.set(s); app.refresh(); }));
  $('#addr').addEventListener('click', () => { const v = $<HTMLInputElement>('#rv').value.trim(); if (!v) { toast('Add a value.'); return; } const s = S.get(); const r: Rule = { id: 'R' + (Date.now() % 100000), field: $<HTMLSelectElement>('#rf').value as Rule['field'], value: v, reviewer: $<HTMLSelectElement>('#rr').value }; s.rules.push(r); log(s, `Added routing rule: ${r.field} ${r.value} → ${r.reviewer}.`); S.set(s); app.refresh(); });
}

function vActivity() {
  return `<h2>Activity</h2><p class="sub">Every draft, route, approval and automatic follow-on.</p><div class="tools"><button class="b g" id="expa">Download CSV</button></div>
  ${table([{ k: 'who', h: 'Who' }, { k: 'what', h: 'Event' }], S.get().log)}`;
}

const teamsSlot = () => `<h2>Microsoft Teams</h2><p class="sub">Request, review and approve POs without leaving Teams. Switch “Viewing Teams as” to see each person’s chat: the requester, and the approver the routing rules picked.</p><div id="tslot"></div>`;
export { S as apStore, route, submit, nextPo, project, fmtDate, addDays, CC, VENDORS, PEOPLE, log as apLog, autoDraft };
export type { PO };
const app = mountApp({
  product: 'modern-ap',
  onReset: () => S.reset(),
  views: [
    { id: 'teams', label: 'Microsoft Teams', render: teamsSlot, after: () => { void import('./hub').then((h) => h.mountTeams($('#tslot'), 'modern-ap')); } },
    { id: 'agent', label: 'Request a purchase', render: vAgent, after: afterAgent },
    { id: 'budgets', label: 'Budgets and POs', render: vBudgets, after: afterBudgets },
    { id: 'approvals', label: 'Approvals', render: vApprovals, after: afterApprovals },
    { id: 'invoices', label: 'Invoices', render: vInvoices },
    { id: 'rules', label: 'Routing rules', render: vRules, after: afterRules },
    { id: 'activity', label: 'Activity', render: vActivity, after: () => $('#expa').addEventListener('click', () => download('ap-activity.csv', toCSV(S.get().log))) },
  ],
});
void fmt;

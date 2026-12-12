import { esc, $, $$, store, mountApp, table, kpis, chip, toast, readFile, download, toCSV, now, when, uid } from './shared';
import { FLOW_V7, FLOW_V8, SAMPLE_SOPS } from './validation-sample';

/* ---------------------------------------------------------------- types */
type El = { name: string; kind: string; label: string; sig: string; detail: string[]; next: string[] };
type DiffItem = { type: 'add' | 'del' | 'chg'; kind: string; name: string; label: string; notes: string[] };
type Sop = { id: string; title: string; version: string; effective: string; text: string };
type Impact = { sop: string; num: string; title: string; text: string; terms: string[]; score: number };
type Test = { id: string; name: string; type: string; result: 'Not run' | 'Pass' | 'Fail'; evidence: string };
type Approval = { role: string; name: string; at: string };
type Change = {
  id: string; flow: string; detectedAt: string; status: 'Detected' | 'In review' | 'Approved' | 'Rejected';
  risk: 'High' | 'Medium' | 'Low'; riskWhy: string[]; diff: DiffItem[]; impacts: Impact[];
  revision: { sectionKey: string; original: string; proposed: string; accepted: boolean }[]; tests: Test[]; approvals: Approval[];
  baseline: string; current: string;
};
type State = { baseline: string; current: string; sops: Sop[]; changes: Change[]; audit: { at: string; who: string; what: string }[]; open: string };

/* --------------------------------------------------------- flow parsing */
const KINDS: Record<string, string> = {
  screens: 'Screen', decisions: 'Decision', assignments: 'Assignment', recordCreates: 'Create records', recordUpdates: 'Update records',
  recordLookups: 'Get records', recordDeletes: 'Delete records', actionCalls: 'Action', subflows: 'Subflow', loops: 'Loop', waits: 'Wait',
};
const txt = (n: Element | null | undefined, sel: string) => n?.querySelector(sel)?.textContent?.trim() ?? '';
const kids = (n: Element, tag: string) => [...n.children].filter((c) => c.localName === tag);

export function parseFlow(xml: string): { label: string; els: Map<string, El> } {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('That is not valid Flow XML.');
  const root = doc.documentElement;
  if (root.localName !== 'Flow') throw new Error('Expected a Salesforce Flow metadata file (<Flow> root).');
  const els = new Map<string, El>();
  for (const [tag, kind] of Object.entries(KINDS)) {
    for (const n of kids(root, tag)) {
      const name = txt(n, ':scope > name');
      const label = txt(n, ':scope > label') || name;
      const detail: string[] = [];
      const next = [...n.querySelectorAll('connector > targetReference, defaultConnector > targetReference, nextValueConnector > targetReference, noMoreValuesConnector > targetReference')].map((x) => x.textContent!.trim());
      const obj = txt(n, ':scope > object'); if (obj) detail.push(`object ${obj}`);
      for (const r of kids(n, 'rules')) {
        const conds = [...r.querySelectorAll('conditions')].map((c) => `${txt(c, 'leftValueReference')} ${txt(c, 'operator')} ${c.querySelector('rightValue')?.textContent?.trim() ?? ''}`);
        detail.push(`rule “${txt(r, ':scope > label') || txt(r, ':scope > name')}”: ${conds.join(' AND ')} → ${txt(r, 'connector > targetReference')}`);
      }
      for (const a of n.querySelectorAll('inputAssignments, assignmentItems')) detail.push(`${txt(a, 'field') || txt(a, 'assignToReference')} = ${a.querySelector('value')?.textContent?.trim() ?? ''}`);
      for (const p of n.querySelectorAll('inputParameters')) detail.push(`${txt(p, 'name')} = ${p.querySelector('value')?.textContent?.trim() ?? ''}`);
      for (const f of kids(n, 'fields')) detail.push(`field ${txt(f, 'fieldText') || txt(f, 'name')}`);
      const an = txt(n, ':scope > actionName'); if (an) detail.push(`action ${an}`);
      const def = txt(n, 'defaultConnector > targetReference'); if (def) detail.push(`default → ${def}`);
      const sig = JSON.stringify([label, detail, next]);
      els.set(name, { name, kind, label, sig, detail, next });
    }
  }
  return { label: txt(root, ':scope > label') || 'Flow', els };
}

export function diffFlows(a: Map<string, El>, b: Map<string, El>): DiffItem[] {
  const out: DiffItem[] = [];
  for (const [n, e] of b) if (!a.has(n)) out.push({ type: 'add', kind: e.kind, name: n, label: e.label, notes: e.detail });
  for (const [n, e] of a) if (!b.has(n)) out.push({ type: 'del', kind: e.kind, name: n, label: e.label, notes: e.detail });
  for (const [n, e] of b) {
    const o = a.get(n); if (!o || o.sig === e.sig) continue;
    const notes: string[] = [];
    if (o.label !== e.label) notes.push(`label “${o.label}” → “${e.label}”`);
    const rem = o.detail.filter((d) => !e.detail.includes(d)), add = e.detail.filter((d) => !o.detail.includes(d));
    rem.forEach((d) => notes.push(`removed: ${d}`)); add.forEach((d) => notes.push(`added: ${d}`));
    if (JSON.stringify(o.next) !== JSON.stringify(e.next)) notes.push(`next step ${o.next.join(', ') || 'end'} → ${e.next.join(', ') || 'end'}`);
    out.push({ type: 'chg', kind: e.kind, name: n, label: e.label, notes });
  }
  return out;
}

/* ------------------------------------------------------- impact and risk */
const STOP = new Set('the a an and or of to for in on is are be by with from as at this that it its into than then when not any all each new record records flow create update get send step'.split(' '));
const SYN: Record<string, string[]> = { qa: ['quality', 'assurance', 'qa'], escalate: ['escalate', 'escalated', 'escalation'], route: ['route', 'routed', 'routing', 'queue'], queue: ['queue', 'routing'], severity: ['severity'], support: ['support'], reportable: ['reportable', 'report', 'regulatory'], acknowledge: ['acknowledge', 'acknowledgement', 'template'], investigation: ['investigation'], complaint: ['complaint', 'complaints'] };
const words = (s: string) => s.toLowerCase().replace(/__c\b/g, '').replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 2 && !STOP.has(w));

export function sections(sop: Sop) {
  const out: { num: string; title: string; text: string }[] = [];
  let cur: { num: string; title: string; text: string } | null = null;
  for (const line of sop.text.split(/\n/)) {
    const m = line.match(/^\s*(\d+(?:\.\d+)*)\s+(.{2,80})$/);
    if (m && line.trim().length < 80 && !/[.!?]$/.test(line.trim())) { cur = { num: m[1], title: m[2].trim(), text: '' }; out.push(cur); }
    else if (line.trim()) { if (!cur) { cur = { num: '', title: 'General', text: '' }; out.push(cur); } cur.text += (cur.text ? ' ' : '') + line.trim(); }
  }
  return out;
}

export function impacts(diff: DiffItem[], sops: Sop[]): Impact[] {
  const terms = new Set<string>();
  for (const d of diff) for (const w of words([d.label, d.name, ...d.notes].join(' '))) { terms.add(w); for (const [k, vs] of Object.entries(SYN)) if (vs.includes(w) || k === w) vs.forEach((v) => terms.add(v)); }
  const res: Impact[] = [];
  for (const s of sops) for (const sec of sections(s)) {
    const sw = new Set(words(sec.title + ' ' + sec.text));
    const hit = [...terms].filter((t) => sw.has(t));
    const score = hit.length;
    if (score >= 3) res.push({ sop: s.id, num: sec.num, title: sec.title, text: sec.text, terms: hit, score });
  }
  return res.sort((a, b) => b.score - a.score).slice(0, 6);
}

export function risk(diff: DiffItem[], imp: Impact[]): { risk: Change['risk']; why: string[] } {
  const why: string[] = [];
  const crit = /(escalat|qa|quality|review|approv|reportab|regulat|sign)/i;
  if (diff.some((d) => d.type === 'del' && crit.test(d.label))) why.push('A review, approval or escalation step was removed.');
  if (diff.some((d) => d.kind === 'Decision' && d.type !== 'del')) why.push('Routing logic changed: a decision was added or modified.');
  if (diff.some((d) => crit.test(d.notes.join(' ')) && d.type === 'chg')) why.push('A step tied to review or escalation changed.');
  if (imp.some((i) => /escalat|review|approv|report/i.test(i.text))) why.push('An SOP section about escalation, review or reporting is affected.');
  if (diff.some((d) => /Create|Update|Delete/.test(d.kind))) why.push('Record creation or updates changed.');
  const high = why.length >= 2 && why.some((w) => /removed|decision|escalation/i.test(w));
  return { risk: high ? 'High' : why.length ? 'Medium' : 'Low', why: why.length ? why : ['Cosmetic or low-impact change.'] };
}

export function testPlan(diff: DiffItem[], imp: Impact[]): Test[] {
  const t: Test[] = [];
  const add = (name: string, type: string) => t.push({ id: 'T' + String(t.length + 1).padStart(2, '0'), name, type, result: 'Not run', evidence: '' });
  for (const d of diff) {
    if (d.kind === 'Decision' && d.type !== 'del') {
      d.notes.filter((n) => n.startsWith('rule') || n.startsWith('added: rule')).forEach((n) => add(`${d.label}: ${n.replace(/^added: /, '').replace(/^rule /, 'outcome ')}`, 'New'));
      add(`${d.label}: default path when no rule matches`, 'New');
    } else if (d.type === 'add') add(`${d.label}: runs and sets ${d.notes.filter((n) => n.includes('=')).join('; ') || 'expected values'}`, 'New');
    else if (d.type === 'del') add(`Confirm “${d.label}” no longer runs and nothing depends on it`, 'New');
    else add(`${d.label}: ${d.notes[0] ?? 'changed behavior'}`, 'Changed');
  }
  for (const i of imp.slice(0, 3)) add(`SOP ${i.sop} §${i.num} ${i.title}: process still meets the requirement`, 'Regression');
  add('Audit trail records the change and the user who ran each path', 'Regression');
  return t;
}

/* --------------------------------------------------------------- state */
const S = store<State>('validation_v1', () => {
  const st: State = { baseline: FLOW_V7, current: FLOW_V8, sops: structuredClone(SAMPLE_SOPS), changes: [], audit: [], open: '' };
  const c = buildChange(st, 'CR-2026-118', FLOW_V7, FLOW_V8, '2026-12-08T16:20:00.000Z');
  const sec = c.revision.find((r) => r.sectionKey === 'QA-014 §4.2');
  if (sec) sec.proposed = 'All complaints classified as potentially reportable are escalated to Quality Assurance for review within 2 business days, regardless of severity. Complaints classified as Low severity and not potentially reportable may be routed to the Customer Support queue; QA reviews a weekly sample of these. QA determines whether a regulatory report is required.';
  const wi = c.revision.find((r) => r.sectionKey === 'WI-031 §3');
  if (wi) wi.proposed = 'Complaints are worked from the Quality Assurance queue, except Low-severity complaints that are not potentially reportable, which are worked from the Customer Support queue. Support staff do not close complaints.';
  st.changes.push(c); st.open = c.id;
  st.audit.push({ at: '2026-12-08T16:20:00.000Z', who: 'Monitor', what: 'Detected change in Complaint Intake flow (v7 → v8). Opened CR-2026-118.' });
  return st;
});

function buildChange(st: State, id: string, baseXml: string, curXml: string, at = now()): Change {
  const a = parseFlow(baseXml), b = parseFlow(curXml);
  const diff = diffFlows(a.els, b.els);
  const imp = impacts(diff, st.sops);
  const r = risk(diff, imp);
  return {
    id, flow: b.label, detectedAt: at, status: 'Detected', risk: r.risk, riskWhy: r.why, diff, impacts: imp,
    revision: imp.map((i) => ({ sectionKey: `${i.sop} §${i.num}`, original: i.text, proposed: i.text + `\n\n[Update to reflect: ${diff.map((d) => `${d.type === 'add' ? 'added' : d.type === 'del' ? 'removed' : 'changed'} “${d.label}”`).join('; ')}]`, accepted: false })),
    tests: testPlan(diff, imp), approvals: [{ role: 'QA Manager', name: '', at: '' }, { role: 'Regulatory Affairs', name: '', at: '' }, { role: 'Salesforce Administrator', name: '', at: '' }],
    baseline: baseXml, current: curXml,
  };
}

const save = (who: string, what: string) => { const s = S.get(); s.audit.unshift({ at: now(), who, what }); S.set(s); };
const openChange = () => { const s = S.get(); return s.changes.find((c) => c.id === s.open) ?? s.changes[0]; };
const riskTone = (r: string) => (r === 'High' ? 'bad' : r === 'Medium' ? 'warn' : 'ok');
const statusTone = (s: string) => (s === 'Approved' ? 'ok' : s === 'Rejected' ? 'bad' : s === 'In review' ? 'info' : 'warn');

/* ---------------------------------------------------------------- views */
function vChanges() {
  const s = S.get();
  const open = s.changes.filter((c) => c.status !== 'Approved' && c.status !== 'Rejected');
  return `<h2>Change records</h2><p class="sub">Every detected change to a validated Salesforce process, with its impact, tests and approvals.</p>
  ${kpis([[String(s.changes.length), 'change records'], [String(open.length), 'open', open.length ? 'warn' : 'ok'], [String(s.changes.filter((c) => c.risk === 'High' && c.status !== 'Approved').length), 'high-risk open', 'bad'], [String(s.sops.length), 'controlled documents']])}
  <div class="tools"><button class="b" data-go="compare">Compare two flow versions</button></div>
  ${table([
    { k: 'id', h: 'Change', r: (c) => `<button class="linkbtn" data-open="${esc(c.id)}">${esc(c.id)}</button>` },
    { k: 'flow', h: 'Flow' },
    { k: 'diff', h: 'Changes', r: (c) => `${c.diff.length} element${c.diff.length === 1 ? '' : 's'}` },
    { k: 'impacts', h: 'SOP sections', r: (c) => esc(c.impacts.map((i: Impact) => `${i.sop} §${i.num}`).join(', ') || '—') },
    { k: 'risk', h: 'Risk', r: (c) => chip(c.risk, riskTone(c.risk)) },
    { k: 'status', h: 'Status', r: (c) => chip(c.status, statusTone(c.status)) },
    { k: 'detectedAt', h: 'Detected', r: (c) => esc(when(c.detectedAt)) },
  ], s.changes, 'No change records yet. Compare two flow versions to create one.')}`;
}

function vDetail() {
  const c = openChange();
  if (!c) return `<p class="empty">No change selected. <button class="linkbtn" data-go="changes">See change records</button></p>`;
  const passed = c.tests.filter((t) => t.result === 'Pass').length, failed = c.tests.some((t) => t.result === 'Fail');
  const accepted = c.revision.every((r) => r.accepted);
  const signed = c.approvals.filter((a) => a.name).length;
  const stepCls = (done: boolean, on: boolean) => (done ? 'done' : on ? 'on' : '');
  return `<div class="flex"><h2>${esc(c.id)} · ${esc(c.flow)}</h2>${chip(c.risk + ' risk', riskTone(c.risk))}${chip(c.status, statusTone(c.status))}</div>
  <p class="sub">Detected ${esc(when(c.detectedAt))}. ${c.diff.length} changed element${c.diff.length === 1 ? '' : 's'}, ${c.impacts.length} SOP section${c.impacts.length === 1 ? '' : 's'} affected.</p>
  <div class="steps"><span class="done">1 Detected</span><span class="${stepCls(c.impacts.length > 0, true)}">2 Impact</span><span class="${stepCls(accepted, !accepted)}">3 Revision</span><span class="${stepCls(passed === c.tests.length && !failed, accepted)}">4 Validation</span><span class="${stepCls(c.status === 'Approved', signed > 0)}">5 Approval</span></div>
  <div class="row">
    <div class="col box"><h3 style="margin-top:0">What changed</h3><ul class="diff">${c.diff.map((d) => `<li class="${d.type}"><b>${d.type === 'add' ? 'Added' : d.type === 'del' ? 'Removed' : 'Changed'} ${esc(d.kind.toLowerCase())}: ${esc(d.label)}</b>${d.notes.length ? `<br><span class="hint">${d.notes.map(esc).join('<br>')}</span>` : ''}</li>`).join('') || '<li>No differences found.</li>'}</ul></div>
    <div class="col box"><h3 style="margin-top:0">Risk assessment</h3><p>${chip(c.risk, riskTone(c.risk))}</p><ul>${c.riskWhy.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
      <h3>Impacted SOP sections</h3>${c.impacts.length ? `<ul>${c.impacts.map((i) => `<li><b>${esc(i.sop)} §${esc(i.num)} ${esc(i.title)}</b><br><span class="hint">Matched: ${i.terms.map(esc).join(', ')}</span></li>`).join('')}</ul>` : '<p class="hint">No SOP sections matched. Add your SOPs in the SOP library.</p>'}</div>
  </div>
  <h3>Proposed SOP revisions</h3><p class="hint">Edit each draft, then accept it. In the production version an AI model writes the first draft; here you write or adjust it.</p>
  ${c.revision.map((r, i) => `<div class="box"><div class="flex"><b>${esc(r.sectionKey)}</b>${r.accepted ? chip('Accepted', 'ok') : chip('Draft', 'warn')}</div>
    <p class="hint" style="margin:8px 0 4px">Current text</p><p style="margin:0 0 10px">${esc(r.original)}</p>
    <label class="fld">Proposed text<textarea class="prose-ta" data-rev="${i}" ${r.accepted ? 'disabled' : ''}>${esc(r.proposed)}</textarea></label>
    <div class="flex" style="margin-top:8px">${r.accepted ? `<button class="b g" data-unaccept="${i}">Reopen draft</button>` : `<button class="b" data-accept="${i}">Accept revision</button>`}</div></div>`).join('') || '<p class="empty">No SOP revisions needed.</p>'}
  <h3>Validation tests <span class="hint">(${passed} of ${c.tests.length} passed)</span></h3>
  ${table([
    { k: 'id', h: 'ID' }, { k: 'name', h: 'Test' }, { k: 'type', h: 'Type' },
    { k: 'result', h: 'Result', r: (t) => `<select data-res="${esc(t.id)}" aria-label="Result for ${esc(t.id)}">${['Not run', 'Pass', 'Fail'].map((o) => `<option ${o === t.result ? 'selected' : ''}>${o}</option>`).join('')}</select>` },
    { k: 'evidence', h: 'Evidence', r: (t) => `<input data-ev="${esc(t.id)}" value="${esc(t.evidence)}" placeholder="e.g. recording link, screenshot name" aria-label="Evidence for ${esc(t.id)}" style="min-width:200px">` },
  ], c.tests)}
  <div class="flex" style="margin-top:10px"><input id="newtest" placeholder="Describe another test" aria-label="New test description" style="min-width:260px"><button class="b g" data-addtest>Add test</button><button class="b g" data-passall>Mark all as passed</button></div>
  <h3>Approvals</h3>
  ${!accepted || passed < c.tests.length || failed ? `<p class="hint">Approvals open when every revision is accepted and every test has passed.</p>` : ''}
  <div class="grid2">${c.approvals.map((a, i) => `<div class="box"><b>${esc(a.role)}</b>${a.name ? `<p style="margin:6px 0 0">${chip('Signed', 'ok')} ${esc(a.name)} · ${esc(when(a.at))}</p>` : `<div class="flex" style="margin-top:8px"><input data-signname="${i}" placeholder="Type full name to sign" aria-label="Signature for ${esc(a.role)}" ${!accepted || passed < c.tests.length || failed ? 'disabled' : ''}><button class="b" data-sign="${i}" ${!accepted || passed < c.tests.length || failed ? 'disabled' : ''}>Sign</button></div>`}</div>`).join('')}</div>
  <div class="flex" style="margin-top:14px">${c.status !== 'Approved' ? `<button class="b r" data-rejectc>Reject change</button>` : ''}<button class="b g" data-exportc>Download change record</button></div>`;
}

function afterDetail() {
  const c = openChange(); if (!c) return;
  const persist = (msg?: string) => { const s = S.get(); const i = s.changes.findIndex((x) => x.id === c.id); s.changes[i] = c; S.set(s); if (msg) save('You', msg); };
  $$<HTMLTextAreaElement>('[data-rev]').forEach((t) => t.addEventListener('input', () => { c.revision[+t.dataset.rev!].proposed = t.value; persist(); }));
  $$('[data-accept]').forEach((b) => b.addEventListener('click', () => { const r = c.revision[+b.dataset.accept!]; r.accepted = true; if (c.status === 'Detected') c.status = 'In review'; persist(`Accepted revision of ${r.sectionKey} on ${c.id}.`); app.refresh(); }));
  $$('[data-unaccept]').forEach((b) => b.addEventListener('click', () => { const r = c.revision[+b.dataset.unaccept!]; r.accepted = false; persist(`Reopened revision of ${r.sectionKey} on ${c.id}.`); app.refresh(); }));
  $$<HTMLSelectElement>('[data-res]').forEach((s) => s.addEventListener('change', () => { const t = c.tests.find((x) => x.id === s.dataset.res)!; t.result = s.value as Test['result']; if (c.status === 'Detected') c.status = 'In review'; persist(`${c.id} test ${t.id} marked ${t.result}.`); app.refresh(); }));
  $$<HTMLInputElement>('[data-ev]').forEach((s) => s.addEventListener('change', () => { const t = c.tests.find((x) => x.id === s.dataset.ev)!; t.evidence = s.value; persist(`${c.id} evidence recorded for ${t.id}.`); }));
  $('[data-addtest]')?.addEventListener('click', () => { const name = $<HTMLInputElement>('#newtest').value.trim(); if (!name) { toast('Describe the test first.'); return; } c.tests.push({ id: 'T' + String(c.tests.length + 1).padStart(2, '0'), name, type: 'Manual', result: 'Not run', evidence: '' }); persist(`${c.id} test added: ${name}.`); app.refresh(); });
  $('[data-passall]')?.addEventListener('click', () => { c.tests.forEach((t) => { if (t.result === 'Not run') { t.result = 'Pass'; t.evidence ||= `Run ${new Date().toLocaleDateString()}`; } }); persist(`${c.id} remaining tests marked as passed.`); app.refresh(); });
  $$('[data-sign]').forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.sign!; const name = $<HTMLInputElement>(`[data-signname="${i}"]`).value.trim();
    if (name.length < 3) { toast('Type your full name to sign.'); return; }
    c.approvals[i] = { ...c.approvals[i], name, at: now() };
    let msg = `${c.id} signed by ${name} (${c.approvals[i].role}).`;
    if (c.approvals.every((a) => a.name)) {
      c.status = 'Approved'; const s = S.get(); s.baseline = c.current; S.set(s);
      msg += ` Change approved; new baseline set; ${c.revision.map((r) => r.sectionKey).join(', ') || 'no SOPs'} revised.`;
      toast('Change approved and baseline updated.');
    }
    persist(msg); app.refresh();
  }));
  $('[data-rejectc]')?.addEventListener('click', () => { c.status = 'Rejected'; persist(`${c.id} rejected.`); app.refresh(); });
  $('[data-exportc]')?.addEventListener('click', () => {
    const md = [`# ${c.id} · ${c.flow}`, `Status: ${c.status} · Risk: ${c.risk} · Detected: ${when(c.detectedAt)}`, '', '## Changes', ...c.diff.map((d) => `- ${d.type} ${d.kind}: ${d.label}${d.notes.length ? ' (' + d.notes.join('; ') + ')' : ''}`), '', '## Risk', ...c.riskWhy.map((w) => `- ${w}`), '', '## SOP revisions', ...c.revision.flatMap((r) => [`### ${r.sectionKey} (${r.accepted ? 'accepted' : 'draft'})`, `Current: ${r.original}`, '', `Proposed: ${r.proposed}`, '']), '## Tests', ...c.tests.map((t) => `- ${t.id} ${t.name} [${t.type}]: ${t.result}${t.evidence ? ' — ' + t.evidence : ''}`), '', '## Approvals', ...c.approvals.map((a) => `- ${a.role}: ${a.name ? a.name + ' at ' + when(a.at) : 'pending'}`)].join('\n');
    download(`${c.id}.md`, md, 'text/markdown');
  });
}


function vCompare() {
  const s = S.get();
  return `<h2>Compare flow versions</h2><p class="sub">Paste or upload two versions of a Salesforce Flow metadata file (<code>.flow-meta.xml</code>). The app finds every added, removed and changed element, matches the change to your SOPs, scores the risk and drafts a test plan.</p>
  <details class="help"><summary>How to get the XML</summary><p>In VS Code with Salesforce CLI: <code>sf project retrieve start --metadata Flow:Your_Flow_Name</code>, then open <code>force-app/main/default/flows/Your_Flow_Name.flow-meta.xml</code>. Retrieve once before and once after a change, or use the approved version from source control as the baseline.</p></details>
  <div class="row">
    <div class="col"><label class="fld">Baseline (approved version)<textarea id="xa" spellcheck="false">${esc(s.baseline)}</textarea></label><span class="b g file" style="margin-top:8px">Upload baseline<input type="file" accept=".xml,text/xml" id="fa"></span></div>
    <div class="col"><label class="fld">Current version<textarea id="xb" spellcheck="false">${esc(s.current)}</textarea></label><span class="b g file" style="margin-top:8px">Upload current<input type="file" accept=".xml,text/xml" id="fb"></span></div>
  </div>
  <div class="flex" style="margin-top:14px"><button class="b" id="run">Compare and create change record</button><button class="b g" id="sample">Load sample (v7 → v8)</button></div>
  <div id="cmpout" style="margin-top:16px"></div>`;
}
function afterCompare() {
  const xa = $<HTMLTextAreaElement>('#xa'), xb = $<HTMLTextAreaElement>('#xb');
  $<HTMLInputElement>('#fa').addEventListener('change', async (e) => { try { xa.value = await readFile(e.target as HTMLInputElement); } catch (err: any) { toast(err.message); } });
  $<HTMLInputElement>('#fb').addEventListener('change', async (e) => { try { xb.value = await readFile(e.target as HTMLInputElement); } catch (err: any) { toast(err.message); } });
  $('#sample').addEventListener('click', () => { xa.value = FLOW_V7; xb.value = FLOW_V8; });
  $('#run').addEventListener('click', () => {
    const out = $('#cmpout');
    try {
      const s = S.get();
      const a = parseFlow(xa.value), b = parseFlow(xb.value);
      const d = diffFlows(a.els, b.els);
      if (!d.length) { out.innerHTML = `<p class="empty">No differences between the two versions (${a.els.size} elements compared).</p>`; return; }
      const next = Math.max(118, ...s.changes.map((x) => +x.id.split('-')[2] || 0)) + 1;
      const id = `CR-${new Date().getFullYear()}-${String(next).padStart(3, '0')}`;
      const c = buildChange(s, id, xa.value, xb.value);
      s.baseline = xa.value; s.current = xb.value; s.changes.unshift(c); s.open = c.id; S.set(s);
      save('You', `Compared ${b.label}: ${d.length} differences. Opened ${c.id} (${c.risk} risk).`);
      app.track('compare', { differences: d.length });
      app.go('detail');
    } catch (err: any) { out.innerHTML = `<p class="empty">${esc(err.message)}</p>`; }
  });
}

function vSops() {
  const s = S.get();
  return `<h2>SOP library</h2><p class="sub">Controlled documents the app checks every change against. Paste your own SOPs: each numbered heading (for example “4.2 Escalation”) becomes a section.</p>
  ${s.sops.map((d, i) => `<details class="box"><summary><b>${esc(d.id)} · ${esc(d.title)}</b> <span class="hint">v${esc(d.version)} · effective ${esc(d.effective)} · ${sections(d).length} sections</span></summary>
    <div style="margin-top:10px">${sections(d).map((x) => `<p><b>${esc(x.num)} ${esc(x.title)}</b><br>${esc(x.text)}</p>`).join('')}</div><button class="b r" data-delsop="${i}">Remove</button></details>`).join('')}
  <h3>Add an SOP</h3>
  <div class="box"><div class="row"><label class="fld col">Document ID<input id="sid" placeholder="SOP-021"></label><label class="fld col">Title<input id="stitle" placeholder="Returns handling"></label><label class="fld col">Version<input id="sver" placeholder="1.0"></label></div>
  <label class="fld" style="margin-top:10px">Text<textarea class="prose-ta" id="stext" placeholder="1 Purpose&#10;…&#10;&#10;2 Procedure&#10;…"></textarea></label>
  <div class="flex" style="margin-top:8px"><button class="b" id="addsop">Add to library</button><span class="b g file">Upload .txt<input type="file" accept=".txt,.md,text/plain" id="sfile"></span></div></div>`;
}
function afterSops() {
  $('#sfile').addEventListener('change', async (e) => { try { $<HTMLTextAreaElement>('#stext').value = await readFile(e.target as HTMLInputElement); } catch (err: any) { toast(err.message); } });
  $('#addsop').addEventListener('click', () => {
    const id = $<HTMLInputElement>('#sid').value.trim(), title = $<HTMLInputElement>('#stitle').value.trim(), text = $<HTMLTextAreaElement>('#stext').value.trim();
    if (!id || !title || !text) { toast('Add an ID, a title and the text.'); return; }
    const s = S.get(); s.sops.push({ id, title, version: $<HTMLInputElement>('#sver').value.trim() || '1.0', effective: new Date().toISOString().slice(0, 10), text }); S.set(s);
    save('You', `Added ${id} ${title} to the SOP library.`); app.refresh();
  });
  $$('[data-delsop]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); const [d] = s.sops.splice(+b.dataset.delsop!, 1); S.set(s); save('You', `Removed ${d.id} from the SOP library.`); app.refresh(); }));
}

function vAudit() {
  const s = S.get();
  return `<h2>Audit trail</h2><p class="sub">Every detection, edit, test result and signature, newest first.</p>
  <div class="tools"><button class="b g" id="expaudit">Download CSV</button></div>
  ${table([{ k: 'at', h: 'When', r: (a) => esc(when(a.at)) }, { k: 'who', h: 'Who' }, { k: 'what', h: 'Event' }], s.audit)}`;
}

const app = mountApp({
  product: 'salesforce-validation',
  onReset: () => S.reset(),
  views: [
    { id: 'changes', label: 'Change records', render: vChanges, after: () => $$('[data-open]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); s.open = b.dataset.open!; S.set(s); app.go('detail'); })) },
    { id: 'detail', label: 'Change review', render: vDetail, after: afterDetail },
    { id: 'compare', label: 'Compare flows', render: vCompare, after: afterCompare },
    { id: 'sops', label: 'SOP library', render: vSops, after: afterSops },
    { id: 'audit', label: 'Audit trail', render: vAudit, after: () => $('#expaudit').addEventListener('click', () => download('audit-trail.csv', toCSV(S.get().audit))) },
  ],
});
void uid;

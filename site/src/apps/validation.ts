import { esc, $, $$, store, mountApp, table, kpis, chip, toast, readFile, download, toCSV, parseCSV, now, when } from './shared';
import { parseFlow, diffFlows } from './flowdiff';
import { FLOW_V7, FLOW_V8 } from './validation-sample';
import { controlViews } from './controls';
import { SYSTEMS, ARTIFACTS, SOPS, LINKS, WORKFLOWS, CHANGE_LIBRARY, type Artifact, type Link, type Sop, type Workflow, type LinkKind } from './validation-data';

type Result = { step: string; text: string; expect: string; status: 'Pass' | 'Fail'; actual: string; evidence: string };
type Run = { id: string; wf: string; change: string; at: string; results: Result[]; status: 'Passed' | 'Failed' };
type Status = 'Detected' | 'Failed: deviation open' | 'Passed: awaiting approval' | 'Approved';
type Change = {
  id: string; artifact: string; from: number; to: number; at: string; summary: string[];
  impacts: Link[]; workflows: string[]; runs: string[]; status: Status;
  deviation?: { wf: string; step: string; actual: string; note: string };
  sopNote: string; approvals: { role: string; name: string; at: string }[];
};
type State = {
  artifacts: Artifact[]; sops: Sop[]; links: Link[]; workflows: Workflow[]; changes: Change[]; runs: Run[];
  audit: { at: string; who: string; what: string }[]; open: string; autoRun: boolean; fixed: Record<string, boolean>;
  queue: string[]; baseline: string; current: string;
};

/* ------------------------------------------------------------ engine */
const art = (s: State, id: string) => s.artifacts.find((a) => a.id === id)!;
const impactsFor = (s: State, id: string) => s.links.filter((l) => l.artifact === id);
const workflowsFor = (s: State, id: string) => s.workflows.filter((w) => w.artifacts.includes(id));
const nextId = (p: string, list: { id: string }[], base: number) => `${p}-${Math.max(base, ...list.map((x) => +x.id.split('-').pop()! || 0)) + 1}`;
const log = (s: State, what: string, who = 'You', at = now()) => s.audit.unshift({ at, who, what });

function runWorkflow(s: State, wfId: string, ch: Change | null, at = now()): Run {
  const wf = s.workflows.find((w) => w.id === wfId)!;
  const id = nextId('RUN', s.runs, 500);
  const brk = ch ? CHANGE_LIBRARY[ch.artifact]?.breaks : undefined;
  const results: Result[] = wf.steps.map((st) => {
    const fail = !!(ch && brk && brk.wf === wf.id && brk.step === st.id && !s.fixed[ch.artifact]);
    return { step: st.id, text: st.text, expect: st.expect, status: fail ? 'Fail' : 'Pass', actual: fail ? brk!.actual : st.expect, evidence: `${id}-step${st.id}.png · ${id}.json` };
  });
  const run: Run = { id, wf: wf.id, change: ch?.id ?? '', at, results, status: results.some((r) => r.status === 'Fail') ? 'Failed' : 'Passed' };
  s.runs.unshift(run);
  log(s, `${wf.id} ${wf.name} ${run.status.toLowerCase()} (${run.id})${ch ? ` for ${ch.id}` : ''}.`, 'Validation engine', at);
  return run;
}

function evaluate(s: State, ch: Change) {
  if (ch.status === 'Approved') return;
  const latest = ch.workflows.map((w) => s.runs.find((r) => r.change === ch.id && r.wf === w)).filter(Boolean) as Run[];
  if (latest.length < ch.workflows.length) { ch.status = 'Detected'; return; }
  const failed = latest.find((r) => r.status === 'Failed');
  if (failed) {
    const r = failed.results.find((x) => x.status === 'Fail')!;
    ch.deviation = { wf: failed.wf, step: r.step, actual: r.actual, note: ch.deviation?.note ?? '' };
    ch.status = 'Failed: deviation open';
  } else ch.status = 'Passed: awaiting approval';
}

function recordChange(s: State, id: string, summary?: string[], at = now(), auto = s.autoRun): Change {
  const a = art(s, id);
  const ch: Change = {
    id: nextId('CR', s.changes, 117), artifact: id, from: a.version, to: a.version + 1, at,
    summary: summary ?? CHANGE_LIBRARY[id]?.summary ?? ['Configuration changed'],
    impacts: impactsFor(s, id), workflows: workflowsFor(s, id).map((w) => w.id), runs: [], status: 'Detected', sopNote: '',
    approvals: [{ role: 'Quality Assurance', name: '', at: '' }, { role: `System owner (${a.owner})`, name: '', at: '' }],
  };
  a.version += 1; a.changedAt = at; s.fixed[id] = false;
  s.changes.unshift(ch);
  log(s, `Detected ${a.system} ${a.type.toLowerCase()} “${a.name}” changed v${ch.from} → v${ch.to}. Opened ${ch.id}; ${ch.impacts.length} SOP link${ch.impacts.length === 1 ? '' : 's'} affected.`, 'Change monitor', at);
  if (auto) for (const w of ch.workflows) { if (s.workflows.find((x) => x.id === w)!.auto) ch.runs.push(runWorkflow(s, w, ch, at).id); }
  evaluate(s, ch);
  return ch;
}

const S = store<State>('validation_v2', () => {
  const s: State = { artifacts: structuredClone(ARTIFACTS), sops: structuredClone(SOPS), links: structuredClone(LINKS), workflows: structuredClone(WORKFLOWS), changes: [], runs: [], audit: [], open: '', autoRun: true, fixed: {}, queue: ['NS-WF-021', 'SN-TK-007', 'AR-WF-005', 'NS-SS-102', 'AR-LC-003'], baseline: FLOW_V7, current: FLOW_V8 };
  const c1 = recordChange(s, 'SF-FLOW-001', undefined, '2026-12-08T16:20:00.000Z');
  c1.sopNote = 'QA-014 §4.2: add “regardless of severity”, and state that Low-severity complaints that are not reportable may be routed to Customer Support. WI-031 §3: describe the Customer Support queue.';
  const c2 = recordChange(s, 'DBT-M-031', undefined, '2026-12-11T09:05:00.000Z');
  s.open = c2.id;
  return s;
});

/* ------------------------------------------------------------ helpers */
const tone = (st: string) => (st === 'Approved' || st === 'Passed' ? 'ok' : st.startsWith('Failed') ? 'bad' : st.startsWith('Passed') ? 'info' : 'warn');
const sysChip = (x: string) => `<span class="pill plain">${esc(x)}</span>`;
const kindChip = (k: LinkKind) => chip(k, k === 'Calls directly' ? 'info' : 'plain');
const save = (s: State) => S.set(s);

/* ------------------------------------------------------------ views */
function vOverview() {
  const s = S.get();
  const open = s.changes.filter((c) => c.status !== 'Approved');
  const dev = s.changes.filter((c) => c.status.startsWith('Failed'));
  const cell = (sop: string, a: string) => { const l = s.links.filter((x) => x.sop === sop && x.artifact === a); if (!l.length) return ''; const direct = l.some((x) => x.kind === 'Calls directly'); return `<span title="${esc(l.map((x) => `§${x.section} ${x.kind}`).join(', '))}" class="pill ${direct ? 'info' : 'plain'}">${direct ? 'Calls' : 'Data'}</span>`; };
  return `<h2>System validation</h2><p class="sub">The ISO quality track. Every SOP is linked to the artifacts it depends on, in every system. When any artifact changes, the linked validation workflows run again automatically.</p>
  ${kpis([[String(s.sops.length), 'SOPs'], [String(s.artifacts.length), `artifacts in ${new Set(s.artifacts.map((a) => a.system)).size} systems`], [String(s.links.length), 'SOP links'], [String(open.length), 'changes open', open.length ? 'warn' : 'ok'], [String(dev.length), 'deviations', dev.length ? 'bad' : 'ok']])}
  <div class="box"><div class="flex"><b>Automatic revalidation</b>${s.autoRun ? chip('On', 'ok') : chip('Off', 'warn')}<span class="hint">When a change is detected, linked workflows run with no one pressing a button.</span><span class="spacer"></span><button class="b g" id="toggleauto">${s.autoRun ? 'Turn off' : 'Turn on'}</button><button class="b" id="detect">Check systems for changes</button></div></div>
  <h3>Traceability: artifacts × SOPs</h3>
  <div class="tw"><table><thead><tr><th scope="col">Artifact</th><th scope="col">System</th>${s.sops.map((d) => `<th scope="col" title="${esc(d.title)}">${esc(d.id)}</th>`).join('')}</tr></thead><tbody>
  ${s.artifacts.map((a) => `<tr><td><b>${esc(a.name)}</b><br><span class="hint">${esc(a.type)} · v${a.version}</span></td><td>${sysChip(a.system)}</td>${s.sops.map((d) => `<td>${cell(d.id, a.id)}</td>`).join('')}</tr>`).join('')}
  </tbody></table></div><p class="hint" style="margin-top:6px">${chip('Calls', 'info')} the SOP's process calls this artifact directly. ${chip('Data', 'plain')} the artifact acts on data the SOP relies on.</p>
  <h3>Latest changes</h3>${changeTable(s.changes.slice(0, 5))}`;
}
function changeTable(rows: Change[]) {
  const s = S.get();
  return table([
    { k: 'id', h: 'Change', r: (c) => `<button class="linkbtn" data-open="${esc(c.id)}">${esc(c.id)}</button>` },
    { k: 'a', h: 'Artifact', r: (c) => { const a = art(s, c.artifact); return `${sysChip(a.system)} ${esc(a.name)} <span class="hint">v${c.from}→v${c.to}</span>`; } },
    { k: 'impacts', h: 'SOPs affected', r: (c) => esc([...new Set(c.impacts.map((l: Link) => l.sop))].join(', ') || '—') },
    { k: 'workflows', h: 'Revalidation', r: (c) => esc(c.workflows.join(', ') || 'No workflow linked') },
    { k: 'status', h: 'Status', r: (c) => chip(c.status, tone(c.status) as any) },
    { k: 'at', h: 'Detected', r: (c) => esc(when(c.at)) },
  ], rows, 'No changes detected yet.');
}
const bindOpen = () => $$('[data-open]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); s.open = b.dataset.open!; save(s); app.go('review'); }));
function afterOverview() {
  $('#toggleauto').addEventListener('click', () => { const s = S.get(); s.autoRun = !s.autoRun; log(s, `Automatic revalidation turned ${s.autoRun ? 'on' : 'off'}.`); save(s); app.refresh(); });
  $('#detect').addEventListener('click', () => {
    const s = S.get(); const id = s.queue.shift();
    if (!id) { toast('No new changes in the connected systems.'); return; }
    const c = recordChange(s, id); s.open = c.id; save(s);
    toast(`${c.id}: ${art(s, id).name} changed. ${c.runs.length ? 'Revalidation ran automatically.' : 'Run validation to check it.'}`);
    app.track('detect'); app.go('review');
  });
  bindOpen();
}

function vChanges() {
  return `<h2>Changes</h2><p class="sub">Every detected change to a linked artifact, the SOPs it touches, and the result of revalidation.</p>${changeTable(S.get().changes)}`;
}

function vReview() {
  const s = S.get(); const c = s.changes.find((x) => x.id === s.open) ?? s.changes[0];
  if (!c) return '<p class="empty">No changes yet.</p>';
  const a = art(s, c.artifact);
  const runs = c.workflows.map((w) => s.runs.find((r) => r.change === c.id && r.wf === w));
  const canSign = c.status === 'Passed: awaiting approval';
  const sopsAffected = [...new Set(c.impacts.map((l) => l.sop))];
  return `<div class="flex"><h2>${esc(c.id)} · ${esc(a.name)}</h2>${chip(c.status, tone(c.status) as any)}</div>
  <p class="sub">${esc(a.system)} ${esc(a.type.toLowerCase())}, v${c.from} → v${c.to}, detected ${esc(when(c.at))}. Owner: ${esc(a.owner)}.</p>
  <div class="steps"><span class="done">1 Change detected</span><span class="done">2 SOPs traced</span><span class="${runs.every(Boolean) ? 'done' : 'on'}">3 Revalidation run</span><span class="${c.status.startsWith('Failed') ? 'on' : c.status === 'Detected' ? '' : 'done'}">4 Deviations resolved</span><span class="${c.status === 'Approved' ? 'done' : canSign ? 'on' : ''}">5 Approved</span></div>
  <div class="row">
    <div class="col box"><h3 style="margin-top:0">What changed</h3><ul class="diff">${c.summary.map((x) => `<li class="chg">${esc(x)}</li>`).join('')}</ul></div>
    <div class="col box"><h3 style="margin-top:0">SOPs that depend on it</h3>${c.impacts.length ? `<ul class="diff">${c.impacts.map((l) => { const d = s.sops.find((x) => x.id === l.sop); const sec = d?.sections.find((x) => x.num === l.section); return `<li><b>${esc(l.sop)} §${esc(l.section)} ${esc(sec?.title ?? '')}</b> ${kindChip(l.kind)}<br><span class="hint">${esc(sec?.text ?? '')}</span></li>`; }).join('')}</ul>` : '<p class="hint">No SOP is linked to this artifact. Link it under SOPs and links.</p>'}</div>
  </div>
  <h3>Revalidation</h3>
  ${c.workflows.length ? c.workflows.map((w, i) => { const wf = s.workflows.find((x) => x.id === w)!; const r = runs[i]; return `<div class="box"><div class="flex"><b>${esc(wf.id)} ${esc(wf.name)}</b>${sysChip(wf.system)}${r ? chip(r.status, tone(r.status) as any) : chip('Not run', 'warn')}<span class="hint">${r ? `${esc(r.id)} · ${esc(when(r.at))}${r.at === c.at ? ' · ran automatically' : ''}` : ''}</span><span class="spacer"></span><button class="b g" data-run="${esc(w)}">${r ? 'Run again' : 'Run now'}</button></div>
    ${r ? table([{ k: 'step', h: '#' }, { k: 'text', h: 'Step' }, { k: 'expect', h: 'Expected' }, { k: 'actual', h: 'Actual', r: (x) => (x.status === 'Fail' ? `<b class="bad-t">${esc(x.actual)}</b>` : esc(x.actual)) }, { k: 'status', h: 'Result', r: (x) => chip(x.status, x.status === 'Pass' ? 'ok' : 'bad') }, { k: 'evidence', h: 'Evidence', r: (x) => `<span class="hint">${esc(x.evidence)}</span>` }], r.results) : ''}</div>`; }).join('') : '<p class="empty">No validation workflow covers this artifact. Add it to a workflow under Validation workflows.</p>'}
  ${c.deviation && c.status.startsWith('Failed') ? `<div class="box" style="border-color:#FCA5A5;background:#FEF2F2"><h3 style="margin-top:0">Deviation</h3><p><b>${esc(c.deviation.wf)} step ${esc(c.deviation.step)} failed:</b> ${esc(c.deviation.actual)}.</p>
    <label class="fld">Investigation and fix<textarea class="prose-ta" id="devnote" placeholder="Root cause and the fix that was deployed">${esc(c.deviation.note)}</textarea></label>
    <div class="flex" style="margin-top:8px"><button class="b" id="fix">Fix deployed: record new version and revalidate</button></div></div>` : ''}
  <h3>SOP impact</h3><label class="fld">Does an SOP need to change? Note the sections and wording for document control.<textarea class="prose-ta" id="sopnote" placeholder="e.g. No SOP change: behavior described in QA-030 §2 is unchanged.">${esc(c.sopNote)}</textarea></label>
  <h3>Approval</h3>${!canSign && c.status !== 'Approved' ? '<p class="hint">Approval opens when every linked workflow has passed.</p>' : ''}
  <div class="grid2">${c.approvals.map((ap, i) => `<div class="box"><b>${esc(ap.role)}</b>${ap.name ? `<p style="margin:6px 0 0">${chip('Signed', 'ok')} ${esc(ap.name)} · ${esc(when(ap.at))}</p>` : `<div class="flex" style="margin-top:8px"><input data-signname="${i}" placeholder="Type full name to sign" aria-label="Signature for ${esc(ap.role)}" ${canSign ? '' : 'disabled'}><button class="b" data-sign="${i}" ${canSign ? '' : 'disabled'}>Sign</button></div>`}</div>`).join('')}</div>
  <div class="flex" style="margin-top:14px"><button class="b g" id="exportc">Download validation record</button><span class="hint">Affects: ${esc(sopsAffected.join(', ') || 'no SOPs')}</span></div>`;
}
function afterReview() {
  const s0 = S.get(); const cid = (s0.changes.find((x) => x.id === s0.open) ?? s0.changes[0])?.id; if (!cid) return;
  const withChange = (fn: (st: State, ch: Change) => void) => { const st = S.get(); const ch = st.changes.find((x) => x.id === cid)!; fn(st, ch); save(st); };
  $$('[data-run]').forEach((b) => b.addEventListener('click', () => { withChange((st, ch) => { ch.runs.push(runWorkflow(st, b.dataset.run!, ch).id); evaluate(st, ch); }); app.track('run'); app.refresh(); }));
  $('#sopnote')?.addEventListener('change', (e) => withChange((st, ch) => { ch.sopNote = (e.target as HTMLTextAreaElement).value; }));
  $('#devnote')?.addEventListener('change', (e) => withChange((st, ch) => { ch.deviation!.note = (e.target as HTMLTextAreaElement).value; }));
  $('#fix')?.addEventListener('click', () => {
    const note = $<HTMLTextAreaElement>('#devnote').value.trim();
    if (!note) { toast('Describe the investigation and fix first.'); return; }
    withChange((st, ch) => {
      const a = art(st, ch.artifact); ch.deviation!.note = note;
      st.fixed[a.id] = true; a.version += 1; ch.to = a.version; a.changedAt = now();
      log(st, `Deviation on ${ch.id} closed: ${note}. Fix deployed as ${a.name} v${a.version}.`);
      for (const w of ch.workflows) ch.runs.push(runWorkflow(st, w, ch).id);
      evaluate(st, ch);
    });
    toast('Fix recorded and revalidation ran.'); app.refresh();
  });
  $$('[data-sign]').forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.sign!; const name = $<HTMLInputElement>(`[data-signname="${i}"]`).value.trim();
    if (name.length < 3) { toast('Type your full name to sign.'); return; }
    withChange((st, ch) => {
      ch.approvals[i] = { ...ch.approvals[i], name, at: now() };
      log(st, `${ch.id} signed by ${name} (${ch.approvals[i].role}).`);
      if (ch.approvals.every((x) => x.name)) { ch.status = 'Approved'; log(st, `${ch.id} approved. ${art(st, ch.artifact).name} v${ch.to} is the new validated baseline.`); toast('Change approved. New validated baseline.'); }
    });
    app.refresh();
  }));
  $('#exportc').addEventListener('click', () => {
    const st = S.get(); const ch = st.changes.find((x) => x.id === cid)!; const a = art(st, ch.artifact);
    const md = [`# ${ch.id} · ${a.system} ${a.type}: ${a.name}`, `Version ${ch.from} → ${ch.to} · ${ch.status} · detected ${when(ch.at)}`, '', '## What changed', ...ch.summary.map((x) => `- ${x}`), '', '## SOPs affected', ...ch.impacts.map((l) => `- ${l.sop} §${l.section} (${l.kind})`), '', '## Revalidation',
      ...ch.workflows.flatMap((w) => { const r = st.runs.find((x) => x.change === ch.id && x.wf === w); return r ? [`### ${w} ${r.status} (${r.id}, ${when(r.at)})`, ...r.results.map((x) => `- Step ${x.step}: ${x.text}. Expected: ${x.expect}. Actual: ${x.actual}. ${x.status}. Evidence: ${x.evidence}`)] : [`### ${w}: not run`]; }),
      '', '## Deviation', ch.deviation ? `${ch.deviation.wf} step ${ch.deviation.step}: ${ch.deviation.actual}. ${ch.deviation.note}` : 'None', '', '## SOP impact', ch.sopNote || 'Not recorded', '', '## Approvals', ...ch.approvals.map((x) => `- ${x.role}: ${x.name ? x.name + ', ' + when(x.at) : 'pending'}`)].join('\n');
    download(`${ch.id}-validation-record.md`, md, 'text/markdown');
  });
}

function vArtifacts() {
  const s = S.get();
  const cols = [
    { k: 'name', h: 'Artifact', r: (a: Artifact) => `<b>${esc(a.name)}</b><br><span class="hint">${esc(a.id)} · ${esc(a.type)}</span>` },
    { k: 'version', h: 'Version', r: (a: Artifact) => 'v' + a.version },
    { k: 'sops', h: 'Linked SOPs', r: (a: Artifact) => impactsFor(s, a.id).map((l) => `${esc(l.sop)} §${esc(l.section)} ${kindChip(l.kind)}`).join('<br>') || '<span class="hint">Not linked</span>' },
    { k: 'wf', h: 'Validation workflows', r: (a: Artifact) => esc(workflowsFor(s, a.id).map((w) => w.id).join(', ') || '—') },
    { k: 'x', h: '', r: (a: Artifact) => `<button class="b g" data-chg="${esc(a.id)}">Record a change</button>` },
  ];
  const groups = [...new Set(s.artifacts.map((a) => a.system as string))].sort((x, y) => (SYSTEMS.indexOf(x as any) + 99) % 99 - (SYSTEMS.indexOf(y as any) + 99) % 99);
  return `<h2>Artifacts</h2><p class="sub">Everything your SOPs depend on: flows, rules, workflows, saved searches, tasks, models and tests across Arena, Salesforce, NetSuite, Snowflake and dbt.</p>
  <details class="help"><summary>Import your own artifact inventory (CSV)</summary><p>Artifacts: <code>id, system, type, name, version, owner</code>. SOP links: <code>sop, section, artifact, kind</code> (kind is “Calls directly” or “Acts on data”).</p>
  <div class="flex"><span class="b file">Import artifacts<input type="file" accept=".csv,text/csv" id="ia"></span><span class="b g file">Import SOP links<input type="file" accept=".csv,text/csv" id="il"></span></div></details>
  ${groups.map((sys) => `<h3>${esc(sys)}</h3>${table(cols, s.artifacts.filter((a) => a.system === sys))}`).join('')}`;
}
function afterArtifacts() {
  $$('[data-chg]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); const c = recordChange(s, b.dataset.chg!); s.open = c.id; save(s); app.go('review'); }));
  $<HTMLInputElement>('#ia').addEventListener('change', async (e) => { try { const rows = parseCSV(await readFile(e.target as HTMLInputElement)); if (!rows.length || !('name' in rows[0])) throw new Error('Expected id, system, type, name columns.'); const s = S.get(); for (const r of rows) { const id = r.id || `${(r.system || 'X').slice(0, 3).toUpperCase()}-${s.artifacts.length + 1}`; if (s.artifacts.some((a) => a.id === id)) continue; s.artifacts.push({ id, system: (r.system || 'Other') as any, type: r.type || 'Artifact', name: r.name, version: +r.version || 1, changedAt: now(), owner: r.owner || '' }); } log(s, `Imported ${rows.length} artifacts.`); save(s); toast(`Imported ${rows.length} artifacts.`); app.refresh(); } catch (err: any) { toast(err.message); } });
  $<HTMLInputElement>('#il').addEventListener('change', async (e) => { try { const rows = parseCSV(await readFile(e.target as HTMLInputElement)); if (!rows.length || !('artifact' in rows[0])) throw new Error('Expected sop, section, artifact, kind columns.'); const s = S.get(); for (const r of rows) s.links.push({ sop: r.sop, section: r.section || '', artifact: r.artifact, kind: /data/i.test(r.kind) ? 'Acts on data' : 'Calls directly' }); log(s, `Imported ${rows.length} SOP links.`); save(s); toast(`Imported ${rows.length} links.`); app.refresh(); } catch (err: any) { toast(err.message); } });
}

function vSops() {
  const s = S.get();
  return `<h2>SOPs and links</h2><p class="sub">Tag each SOP section with the artifacts it relies on: ones its process <b>calls directly</b>, and ones that <b>act on its data</b>. These links decide what gets revalidated when something changes.</p>
  ${s.sops.map((d) => `<details class="box"><summary><b>${esc(d.id)} · ${esc(d.title)}</b> <span class="hint">v${esc(d.version)} · ${s.links.filter((l) => l.sop === d.id).length} links</span></summary>
    ${d.sections.map((sec) => { const ls = s.links.map((l, i) => ({ l, i })).filter(({ l }) => l.sop === d.id && l.section === sec.num); return `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><b>§${esc(sec.num)} ${esc(sec.title)}</b><p style="margin:4px 0 6px">${esc(sec.text)}</p>${ls.map(({ l, i }) => { const a = art(s, l.artifact); return `<div class="flex" style="margin:4px 0">${sysChip(a?.system ?? '')}<span>${esc(a?.name ?? l.artifact)}</span>${kindChip(l.kind)}<button class="linkbtn" data-unlink="${i}">Remove</button></div>`; }).join('') || '<span class="hint">No artifacts linked.</span>'}</div>`; }).join('')}</details>`).join('')}
  <h3>Link an artifact to an SOP</h3><div class="box"><div class="tools">
  <label>SOP section<select id="ls">${s.sops.flatMap((d) => d.sections.map((x) => `<option value="${esc(d.id)}|${esc(x.num)}">${esc(d.id)} §${esc(x.num)} ${esc(x.title)}</option>`)).join('')}</select></label>
  <label>Artifact<select id="la">${s.artifacts.map((a) => `<option value="${esc(a.id)}">${esc(a.system)} · ${esc(a.name)}</option>`).join('')}</select></label>
  <label>Relationship<select id="lk"><option>Calls directly</option><option>Acts on data</option></select></label><button class="b" id="addlink">Add link</button></div></div>
  <h3>Add an SOP</h3><div class="box"><div class="tools"><label>ID<input id="sid" placeholder="QA-040"></label><label>Title<input id="stitle" placeholder="Supplier qualification"></label></div>
  <label class="fld">Sections, one per line as “number title: text”<textarea class="prose-ta" id="stext" placeholder="3 Approval: Suppliers are approved by Quality before first purchase."></textarea></label><button class="b" id="addsop" style="margin-top:8px">Add SOP</button></div>`;
}
function afterSops() {
  $$('[data-unlink]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); const [l] = s.links.splice(+b.dataset.unlink!, 1); log(s, `Removed link ${l.sop} §${l.section} → ${l.artifact}.`); save(s); app.refresh(); }));
  $('#addlink').addEventListener('click', () => { const s = S.get(); const [sop, section] = $<HTMLSelectElement>('#ls').value.split('|'); const l: Link = { sop, section, artifact: $<HTMLSelectElement>('#la').value, kind: $<HTMLSelectElement>('#lk').value as LinkKind }; if (s.links.some((x) => x.sop === l.sop && x.section === l.section && x.artifact === l.artifact)) { toast('That link already exists.'); return; } s.links.push(l); log(s, `Linked ${l.sop} §${l.section} → ${art(s, l.artifact).name} (${l.kind}).`); save(s); toast('Link added.'); app.refresh(); });
  $('#addsop').addEventListener('click', () => {
    const id = $<HTMLInputElement>('#sid').value.trim(), title = $<HTMLInputElement>('#stitle').value.trim();
    const sections = $<HTMLTextAreaElement>('#stext').value.split('\n').map((l) => l.match(/^\s*([\d.]+)\s+([^:]+):\s*(.+)$/)).filter(Boolean).map((m) => ({ num: m![1], title: m![2].trim(), text: m![3].trim() }));
    if (!id || !title || !sections.length) { toast('Add an ID, a title and at least one section line.'); return; }
    const s = S.get(); s.sops.push({ id, title, version: '1.0', effective: new Date().toISOString().slice(0, 10), sections }); log(s, `Added SOP ${id} ${title}.`); save(s); app.refresh();
  });
}

function vWorkflows() {
  const s = S.get();
  return `<h2>Validation workflows</h2><p class="sub">Automated test scripts that exercise each process end to end. Each one is tied to the artifacts it covers and runs again whenever one of them changes.</p>
  ${s.workflows.map((w) => { const last = s.runs.find((r) => r.wf === w.id); return `<div class="box"><div class="flex"><b>${esc(w.id)} ${esc(w.name)}</b>${sysChip(w.system)}${last ? chip(`Last run ${last.status.toLowerCase()}`, tone(last.status) as any) : chip('Never run', 'warn')}<span class="spacer"></span><label class="flex hint"><input type="checkbox" data-auto="${esc(w.id)}" ${w.auto ? 'checked' : ''} style="width:20px;height:20px"> Run automatically on change</label><button class="b g" data-runwf="${esc(w.id)}">Run now</button></div>
  <p class="hint" style="margin:8px 0">Covers: ${w.artifacts.map((id) => esc(art(s, id)?.name ?? id)).join(', ')}</p><ol style="margin:0;padding-left:1.3em">${w.steps.map((st) => `<li>${esc(st.text)} <span class="hint">→ ${esc(st.expect)}</span></li>`).join('')}</ol></div>`; }).join('')}`;
}
function afterWorkflows() {
  $$<HTMLInputElement>('[data-auto]').forEach((c) => c.addEventListener('change', () => { const s = S.get(); s.workflows.find((w) => w.id === c.dataset.auto)!.auto = c.checked; log(s, `${c.dataset.auto} automatic runs ${c.checked ? 'on' : 'off'}.`); save(s); }));
  $$('[data-runwf]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); const r = runWorkflow(s, b.dataset.runwf!, null); save(s); toast(`${r.wf} ${r.status.toLowerCase()}.`); app.refresh(); }));
}

function vCompare() {
  const s = S.get();
  return `<h2>Compare Salesforce flow versions</h2><p class="sub">Paste or upload two versions of a Flow metadata file (<code>.flow-meta.xml</code>) to see exactly what changed. Recording it as a change traces the linked SOPs and runs revalidation.</p>
  <div class="row"><div class="col"><label class="fld">Validated version<textarea id="xa" spellcheck="false">${esc(s.baseline)}</textarea></label><span class="b g file" style="margin-top:8px">Upload<input type="file" accept=".xml,text/xml" id="fa"></span></div>
  <div class="col"><label class="fld">Current version<textarea id="xb" spellcheck="false">${esc(s.current)}</textarea></label><span class="b g file" style="margin-top:8px">Upload<input type="file" accept=".xml,text/xml" id="fb"></span></div></div>
  <div class="flex" style="margin-top:12px"><button class="b g" id="cmp">Compare</button><button class="b" id="rec">Compare and record as a change to Complaint Intake</button></div><div id="out" style="margin-top:14px"></div>`;
}
function afterCompare() {
  const xa = $<HTMLTextAreaElement>('#xa'), xb = $<HTMLTextAreaElement>('#xb'), out = $('#out');
  $<HTMLInputElement>('#fa').addEventListener('change', async (e) => { try { xa.value = await readFile(e.target as HTMLInputElement); } catch (err: any) { toast(err.message); } });
  $<HTMLInputElement>('#fb').addEventListener('change', async (e) => { try { xb.value = await readFile(e.target as HTMLInputElement); } catch (err: any) { toast(err.message); } });
  const diff = () => diffFlows(parseFlow(xa.value).els, parseFlow(xb.value).els);
  $('#cmp').addEventListener('click', () => { try { const d = diff(); out.innerHTML = d.length ? `<ul class="diff">${d.map((x) => `<li class="${x.type}"><b>${x.type === 'add' ? 'Added' : x.type === 'del' ? 'Removed' : 'Changed'} ${esc(x.kind.toLowerCase())}: ${esc(x.label)}</b>${x.notes.length ? `<br><span class="hint">${x.notes.map(esc).join('<br>')}</span>` : ''}</li>`).join('')}</ul>` : '<p class="empty">No differences.</p>'; } catch (err: any) { out.innerHTML = `<p class="empty">${esc(err.message)}</p>`; } });
  $('#rec').addEventListener('click', () => { try { const d = diff(); if (!d.length) { toast('No differences to record.'); return; } const s = S.get(); s.baseline = xa.value; s.current = xb.value; const c = recordChange(s, 'SF-FLOW-001', d.map((x) => `${x.type === 'add' ? 'Added' : x.type === 'del' ? 'Removed' : 'Changed'} ${x.kind.toLowerCase()} “${x.label}”`)); s.open = c.id; save(s); app.go('review'); } catch (err: any) { out.innerHTML = `<p class="empty">${esc(err.message)}</p>`; } });
}

function vAudit() {
  return `<h2>Audit trail</h2><p class="sub">Every detection, run, deviation, link and signature, newest first.</p><div class="tools"><button class="b g" id="expa">Download CSV</button></div>
  ${table([{ k: 'at', h: 'When', r: (a) => esc(when(a.at)) }, { k: 'who', h: 'Who' }, { k: 'what', h: 'Event' }], S.get().audit)}`;
}

// Change management results feed the SOX/ISO change-management control (ITGC-CM-01).
const cc = controlViews(() => {
  const s = S.get();
  return { total: s.changes.length, items: s.changes.filter((c) => c.status !== 'Approved').map((c) => ({ id: c.id, ref: `${c.id} · ${art(s, c.artifact).name}`, detail: c.status === 'Failed: deviation open' ? 'Revalidation failed; deviation open.' : c.status === 'Detected' ? 'Change detected; revalidation not complete.' : 'Revalidation passed; approval outstanding.', sev: c.status === 'Failed: deviation open' ? 'open' as const : 'pending' as const })) };
}, () => app);

const app = mountApp({
  product: 'continuous-controls-monitoring',
  onReset: () => { S.reset(); cc.reset(); },
  views: [
    ...cc.views,
    { id: 'overview', label: 'System validation', render: vOverview, after: afterOverview },
    { id: 'changes', label: 'Changes', render: vChanges, after: bindOpen },
    { id: 'review', label: 'Change review', render: vReview, after: afterReview },
    { id: 'artifacts', label: 'Artifacts', render: vArtifacts, after: afterArtifacts },
    { id: 'sops', label: 'SOPs and links', render: vSops, after: afterSops },
    { id: 'workflows', label: 'Validation workflows', render: vWorkflows, after: afterWorkflows },
    { id: 'compare', label: 'Compare flows', render: vCompare, after: afterCompare },
    { id: 'audit', label: 'Audit trail', render: vAudit, after: () => $('#expa').addEventListener('click', () => download('validation-audit.csv', toCSV(S.get().audit))) },
  ],
});

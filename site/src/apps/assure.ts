// Shared engine for the continuous-assurance apps (Training, Vendor Data Exposure, Business Continuity).
// A product supplies sample data and checks. The engine runs the checks, tracks each exception from
// detection to a fix that a re-check confirms, and records every step in an evidence log.
import { esc, $, $$, store, mountApp, table, kpis, chip, toast, download, toCSV, bars, fmt, when, type View } from './shared';

export type Sev = 'High' | 'Medium' | 'Low';
export type Hit = { subject: string; detail: string };
export type Check<D> = {
  id: string; name: string; why: string; sev: Sev | ((h: Hit) => Sev); maps: string[];
  run: (d: D) => Hit[];
  fixLabel?: string;
  /** Demo remediation: changes the underlying data so the re-check can confirm it. */
  fix?: (d: D, subject: string) => void;
};
type Ev = { at: string; kind: string; text: string; key?: string };
type St<D> = { data: D; log: Ev[]; open: string[]; accepted: Record<string, { reason: string; at: string }>; owner: Record<string, string>; runs: number; lastRun: string };
export type Finding = Hit & { key: string; check: string; name: string; sev: Sev; maps: string[]; accepted?: { reason: string; at: string }; owner: string; canFix: boolean; fixLabel: string };
export type Ctx<D> = { get: () => D; set: (fn: (d: D) => void) => void; change: (what: string, fn: (d: D) => void) => void; findings: () => Finding[]; refresh: () => void; go: (id: string) => void };

const REASONS = ['Compensating control in place', 'Risk accepted by the owner', 'Not applicable: false positive'];
const sevTone = (s: Sev) => (s === 'High' ? 'bad' : s === 'Medium' ? 'warn' : 'info');

export function assurance<D>(cfg: {
  product: string; key: string; sample: () => D; checks: Check<D>[]; owners: string[];
  noun: string; // what a subject is, e.g. "person and SOP"
  intro: string; // one line for the overview
  drift: { label: string; apply: (d: D) => string }[];
  views: (ctx: Ctx<D>) => View[]; // product views, shown after the overview
}) {
  const S = store<St<D>>(cfg.key, () => ({ data: cfg.sample(), log: [], open: [], accepted: {}, owner: {}, runs: 0, lastRun: '' }));
  const sevOf = (c: Check<D>, h: Hit) => (typeof c.sev === 'function' ? c.sev(h) : c.sev);

  function evaluate(s: St<D>): Finding[] {
    return cfg.checks.flatMap((c) => c.run(s.data).map((h) => {
      const key = c.id + '::' + h.subject;
      return { ...h, key, check: c.id, name: c.name, sev: sevOf(c, h), maps: c.maps, accepted: s.accepted[key], owner: s.owner[key] ?? '', canFix: !!c.fix, fixLabel: c.fixLabel ?? 'Apply fix' };
    }));
  }
  const log = (s: St<D>, kind: string, text: string, key?: string) => s.log.unshift({ at: new Date().toISOString(), kind, text, key });

  /** Run every check, then compare with the last run: new exceptions are logged as detected,
   *  ones that no longer fire are logged as verified by re-check. */
  function run(s: St<D>, reason = 'Scheduled check run') {
    const f = evaluate(s);
    const now = f.map((x) => x.key);
    const before = new Set(s.open);
    for (const x of f) if (!before.has(x.key)) log(s, 'Detected', `${x.name}: ${x.subject}. ${x.detail}`, x.key);
    const nameOf = (k: string) => cfg.checks.find((c) => c.id === k.split('::')[0])?.name ?? k;
    for (const k of s.open) if (!now.includes(k)) {
      const subj = k.split('::')[1], moved = f.find((x) => x.subject === subj && !before.has(x.key));
      // Same subject failing a different check is a change of problem, not a fix.
      if (moved) log(s, 'Updated', `${subj}: no longer “${nameOf(k)}”, now “${moved.name}”.`, k);
      else log(s, 'Verified', `Re-check passed: ${subj} (${nameOf(k)}).`, k);
      delete s.accepted[k];
    }
    s.open = now; s.runs++; s.lastRun = new Date().toISOString();
    log(s, 'Run', `${reason}: ${cfg.checks.length} checks, ${f.filter((x) => !x.accepted).length} open exceptions.`);
    return f;
  }
  if (!S.get().runs) { const s = S.get(); run(s, 'First check run'); S.set(s); }

  const findings = () => evaluate(S.get());
  const change = (what: string, fn: (d: D) => void) => { const s = S.get(); fn(s.data); log(s, 'Change', what); run(s, 'Re-check after change'); S.set(s); };

  /* ------------------------------------------------------------ views */
  function vOverview() {
    const s = S.get(), f = findings(), open = f.filter((x) => !x.accepted);
    const passing = cfg.checks.filter((c) => !open.some((x) => x.check === c.id)).length;
    const verified = s.log.filter((e) => e.kind === 'Verified').length;
    return `<h2>Overview</h2><p class="sub">${esc(cfg.intro)}</p>
    ${kpis([[`${passing} / ${cfg.checks.length}`, 'checks passing', passing === cfg.checks.length ? 'ok' : 'warn'], [String(open.length), 'open exceptions', open.length ? 'bad' : 'ok'], [String(open.filter((x) => x.sev === 'High').length), 'high severity', open.some((x) => x.sev === 'High') ? 'bad' : 'ok'], [String(verified), 'fixes verified by re-check', verified ? 'ok' : '']])}
    <div class="tools"><button class="b" id="as-run">Run all checks now</button>${cfg.drift.map((d, i) => `<button class="b g" data-drift="${i}">Simulate: ${esc(d.label)}</button>`).join('')}<span class="spacer"></span><span class="hint">Last run ${esc(s.lastRun ? when(s.lastRun) : 'never')} · ${fmt(s.runs)} runs</span></div>
    <div class="row"><div class="col box"><h3 style="margin-top:0">Open exceptions by check</h3>${bars(cfg.checks.map((c) => ({ label: c.name, value: open.filter((x) => x.check === c.id).length, tone: open.some((x) => x.check === c.id && x.sev === 'High') ? 'bad' : open.some((x) => x.check === c.id) ? 'warn' : 'ok', note: String(open.filter((x) => x.check === c.id).length) })))}
    <p style="margin:14px 0 0"><button class="b g" data-go="exceptions">Work the exceptions →</button></p></div>
    <div class="col box"><h3 style="margin-top:0">Latest activity</h3>${s.log.slice(0, 7).map((e) => `<p style="margin:0 0 8px;font-size:14px">${chip(e.kind, e.kind === 'Verified' ? 'ok' : e.kind === 'Detected' ? 'bad' : e.kind === 'Accepted' ? 'warn' : 'plain')} ${esc(e.text)}<br><span class="hint">${esc(when(e.at))}</span></p>`).join('')}
    <p style="margin:6px 0 0"><button class="linkbtn" data-go="evidence">Full evidence log</button></p></div></div>`;
  }
  function afterOverview() {
    $('#as-run').addEventListener('click', () => { const s = S.get(); run(s, 'Manual check run'); S.set(s); app.track('run'); toast('All checks ran.'); app.refresh(); });
    $$('[data-drift]').forEach((b) => b.addEventListener('click', () => { const d = cfg.drift[+b.dataset.drift!]; const s = S.get(); const what = d.apply(s.data); log(s, 'Change', what); run(s, 'Re-check after change'); S.set(s); app.track('drift', { which: d.label }); toast(what); app.refresh(); }));
  }

  let filt = { sev: '', check: '', show: 'open' };
  function vExceptions() {
    const all = findings();
    const rows = all.filter((x) => (filt.show === 'open' ? !x.accepted : filt.show === 'accepted' ? !!x.accepted : true) && (!filt.sev || x.sev === filt.sev) && (!filt.check || x.check === filt.check))
      .sort((a, b) => ['High', 'Medium', 'Low'].indexOf(a.sev) - ['High', 'Medium', 'Low'].indexOf(b.sev));
    return `<h2>Exceptions</h2><p class="sub">Each exception names the ${esc(cfg.noun)}, why it failed and which controls it maps to. Assign an owner, apply the fix, and the next check run confirms it. Or accept the risk with a reason.</p>
    <div class="tools"><label>Show<select id="f-show"><option value="open" ${filt.show === 'open' ? 'selected' : ''}>Open</option><option value="accepted" ${filt.show === 'accepted' ? 'selected' : ''}>Risk accepted</option><option value="all" ${filt.show === 'all' ? 'selected' : ''}>All</option></select></label>
    <label>Severity<select id="f-sev"><option value="">All</option>${['High', 'Medium', 'Low'].map((v) => `<option ${filt.sev === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>Check<select id="f-check"><option value="">All checks</option>${cfg.checks.map((c) => `<option value="${esc(c.id)}" ${filt.check === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <span class="spacer"></span><button class="b g" id="f-exp">Download exceptions</button></div>
    ${table([
      { k: 'sev', h: 'Severity', r: (x: Finding) => chip(x.sev, sevTone(x.sev) as any) },
      { k: 'name', h: 'Exception', r: (x: Finding) => `<b>${esc(x.subject)}</b><br>${esc(x.name)}. ${esc(x.detail)}<br><span class="hint">${esc(x.maps.join(' · '))}</span>` },
      { k: 'owner', h: 'Owner', r: (x: Finding) => `<select data-owner="${esc(x.key)}" aria-label="Owner for ${esc(x.subject)}"><option value="">Unassigned</option>${cfg.owners.map((o) => `<option ${x.owner === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` },
      { k: 'act', h: 'Action', r: (x: Finding) => x.accepted ? `${chip('Risk accepted', 'warn')}<br><span class="hint">${esc(x.accepted.reason)}</span><br><button class="linkbtn" data-reopen="${esc(x.key)}">Reopen</button>`
        : `<div class="flex">${x.canFix ? `<button class="b" data-fix="${esc(x.key)}">${esc(x.fixLabel)}</button>` : ''}<select data-reason="${esc(x.key)}" aria-label="Reason to accept the risk"><option value="">Accept risk…</option>${REASONS.map((r) => `<option>${esc(r)}</option>`).join('')}</select></div>` },
    ], rows, filt.show === 'open' ? 'No open exceptions. Every check passes.' : 'Nothing here.')}`;
  }
  function afterExceptions() {
    const set = (k: 'sev' | 'check' | 'show') => (e: Event) => { filt[k] = (e.target as HTMLSelectElement).value; app.refresh(); };
    $('#f-sev').addEventListener('change', set('sev')); $('#f-check').addEventListener('change', set('check')); $('#f-show').addEventListener('change', set('show'));
    $('#f-exp').addEventListener('click', () => download(`${cfg.product}-exceptions.csv`, toCSV(findings().map((x) => ({ severity: x.sev, check: x.name, subject: x.subject, detail: x.detail, maps_to: x.maps.join('; '), owner: x.owner, status: x.accepted ? 'Risk accepted: ' + x.accepted.reason : 'Open' })))));
    $$<HTMLSelectElement>('[data-owner]').forEach((sel) => sel.addEventListener('change', () => { const s = S.get(); s.owner[sel.dataset.owner!] = sel.value; log(s, 'Assigned', `${sel.dataset.owner!.split('::')[1]} assigned to ${sel.value || 'nobody'}.`, sel.dataset.owner); S.set(s); toast('Owner saved.'); }));
    $$('[data-fix]').forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset.fix!, [cid, subject] = key.split('::'), c = cfg.checks.find((x) => x.id === cid)!;
      const s = S.get(); c.fix!(s.data, subject); log(s, 'Fixed', `${c.fixLabel ?? 'Fix applied'}: ${subject}.`, key); run(s, 'Re-check after fix'); S.set(s);
      const still = s.open.includes(key); app.track('fix', { check: cid }); toast(still ? 'Fix applied, but the re-check still fails.' : 'Fixed. The re-check passed and was recorded.'); app.refresh();
    }));
    $$<HTMLSelectElement>('[data-reason]').forEach((sel) => sel.addEventListener('change', () => { if (!sel.value) return; const s = S.get(); const k = sel.dataset.reason!; s.accepted[k] = { reason: sel.value, at: new Date().toISOString() }; log(s, 'Accepted', `Risk accepted for ${k.split('::')[1]}: ${sel.value}.`, k); S.set(s); app.track('accept'); app.refresh(); }));
    $$('[data-reopen]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); delete s.accepted[b.dataset.reopen!]; log(s, 'Reopened', `${b.dataset.reopen!.split('::')[1]} reopened.`, b.dataset.reopen); S.set(s); app.refresh(); }));
  }

  function vControls() {
    const f = findings().filter((x) => !x.accepted);
    return `<h2>Checks and controls</h2><p class="sub">What runs on every check, and the framework controls each one supports. Mappings are a starting point to agree with your auditor.</p>
    ${table([
      { k: 'name', h: 'Check', r: (c: Check<D>) => `<b>${esc(c.name)}</b><br><span class="hint">${esc(c.why)}</span>` },
      { k: 'maps', h: 'Supports', r: (c: Check<D>) => c.maps.map((m) => `<span class="pill" style="margin:0 4px 4px 0">${esc(m)}</span>`).join('') },
      { k: 'st', h: 'Status', r: (c: Check<D>) => { const n = f.filter((x) => x.check === c.id).length; return n ? chip(`${n} failing`, 'bad') : chip('Passing', 'ok'); } },
    ], cfg.checks)}`;
  }

  function vEvidence() {
    const s = S.get();
    return `<h2>Evidence log</h2><p class="sub">Every check run, exception, owner, fix, re-check and risk decision, with a timestamp. This is the record an auditor asks for.</p>
    <div class="tools"><span class="hint">${fmt(s.log.length)} entries</span><span class="spacer"></span><button class="b g" id="ev-exp">Download evidence</button></div>
    ${table([
      { k: 'at', h: 'When', r: (e: Ev) => esc(when(e.at)) },
      { k: 'kind', h: 'Event', r: (e: Ev) => chip(e.kind, e.kind === 'Verified' ? 'ok' : e.kind === 'Detected' ? 'bad' : e.kind === 'Accepted' ? 'warn' : 'plain') },
      { k: 'text', h: 'Detail', r: (e: Ev) => esc(e.text) },
    ], s.log.slice(0, 300))}`;
  }
  function afterEvidence() { $('#ev-exp').addEventListener('click', () => download(`${cfg.product}-evidence.csv`, toCSV(S.get().log.map((e) => ({ when: e.at, event: e.kind, detail: e.text }))))); }

  const ctx: Ctx<D> = { get: () => S.get().data, set: (fn) => { const s = S.get(); fn(s.data); S.set(s); }, change: (w, fn) => { change(w, fn); }, findings, refresh: () => app.refresh(), go: (id) => app.go(id) };
  const app = mountApp({
    product: cfg.product,
    onReset: () => { filt = { sev: '', check: '', show: 'open' }; const s = S.reset(); run(s, 'First check run'); S.set(s); },
    views: [
      { id: 'overview', label: 'Overview', render: vOverview, after: afterOverview },
      ...cfg.views(ctx),
      { id: 'exceptions', label: 'Exceptions', render: vExceptions, after: afterExceptions },
      { id: 'controls', label: 'Checks and controls', render: vControls },
      { id: 'evidence', label: 'Evidence log', render: vEvidence, after: afterEvidence },
    ],
  });
  return ctx;
}

/* Small date helpers shared by the assurance apps (sample data is relative to today, so the demo never goes stale). */
export const day = 86400000;
export const ago = (days: number) => new Date(Date.now() - days * day).toISOString().slice(0, 10);
export const ahead = (days: number) => new Date(Date.now() + days * day).toISOString().slice(0, 10);
export const age = (iso: string | null) => (iso ? Math.floor((Date.now() - Date.parse(iso)) / day) : Infinity);
export const today = () => new Date().toISOString().slice(0, 10);

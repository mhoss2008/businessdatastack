// Continuous Controls Monitoring: control library, full-population control tests, deficiency grading and the
// quarterly testing pack. Plugs into the validation app, which supplies the change-management results.
import { esc, $, $$, store, table, kpis, chip, toast, download, toCSV, money, fmt, when, type View } from './shared';

type Fw = 'SOX' | 'ISO 27001' | 'ISO 9001' | 'ISO 13485';
type Source = 'Full-population test' | 'Change revalidation' | 'Access Governance';
type Exc = { id: string; ref: string; detail: string; amount: number; resolved: string };
type Control = {
  id: string; name: string; area: 'IT general controls' | 'Financial reporting' | 'Quality system'; key: boolean; freq: string; owner: string;
  source: Source; population: string; popCount: number; maps: { fw: Fw; ref: string }[]; test: string; exc: Exc[];
};
type Grade = 'Effective' | 'Remediated' | 'Deficiency' | 'Significant deficiency' | 'Material weakness';
type St = { controls: Control[]; materiality: number; override: Record<string, Grade>; log: { at: string; text: string }[]; runs: number; lastRun: string; period: string; fw: '' | Fw };

const E = (id: string, ref: string, detail: string, amount = 0): Exc => ({ id, ref, detail, amount, resolved: '' });
const sample = (): St => ({
  materiality: 250000, override: {}, log: [], runs: 0, lastRun: '', period: 'Q4 2026', fw: '',
  controls: [
    { id: 'ITGC-CM-01', name: 'Changes to financial and quality systems are tested and approved', area: 'IT general controls', key: true, freq: 'Every change', owner: 'Business systems', source: 'Change revalidation', population: 'production changes', popCount: 0,
      maps: [{ fw: 'SOX', ref: 'ITGC change management' }, { fw: 'ISO 27001', ref: 'A.8.32' }, { fw: 'ISO 13485', ref: '4.1.6' }, { fw: 'ISO 9001', ref: '8.5.6' }], test: 'Every detected change re-runs the linked validation workflows and needs Quality and system-owner approval.', exc: [] },
    { id: 'ITGC-AC-01', name: 'Access to financial systems is approved and reviewed quarterly', area: 'IT general controls', key: true, freq: 'Quarterly', owner: 'IT security', source: 'Access Governance', population: 'user accounts', popCount: 184,
      maps: [{ fw: 'SOX', ref: 'ITGC logical access' }, { fw: 'ISO 27001', ref: 'A.5.18' }],
      test: 'Results from Access Governance: every account in the ERP, banking portal and CRM is checked against an approved role and a completed review.',
      exc: [E('AC1', 'jpark (ERP)', 'Access not reviewed this quarter; owner left in October.'), E('AC2', 'svc-integration (ERP)', 'Service account with no named owner or review.')] },
    { id: 'ITGC-AC-02', name: 'No one can both create and approve the same transaction', area: 'IT general controls', key: true, freq: 'Continuous', owner: 'Controller', source: 'Access Governance', population: 'user role combinations', popCount: 184,
      maps: [{ fw: 'SOX', ref: 'ITGC segregation of duties' }, { fw: 'ISO 27001', ref: 'A.5.3' }],
      test: 'Results from Access Governance: role assignments checked against the conflict rules (create and approve journal entries, create vendor and pay vendor).',
      exc: [E('SD1', 'mlopez (ERP)', 'Can create vendors and release payments.')] },
    { id: 'ITGC-AC-03', name: 'Privileged access is restricted and monitored', area: 'IT general controls', key: true, freq: 'Continuous', owner: 'IT security', source: 'Access Governance', population: 'administrator accounts', popCount: 9,
      maps: [{ fw: 'SOX', ref: 'ITGC logical access' }, { fw: 'ISO 27001', ref: 'A.8.2' }], test: 'Results from Access Governance: administrator accounts checked for a named owner, MFA and activity review.', exc: [] },
    { id: 'ITGC-OP-01', name: 'Scheduled jobs and interfaces complete, and failures are resolved', area: 'IT general controls', key: false, freq: 'Daily', owner: 'IT operations', source: 'Full-population test', population: 'job and interface runs', popCount: 2760,
      maps: [{ fw: 'SOX', ref: 'ITGC computer operations' }, { fw: 'ISO 27001', ref: 'A.8.16' }], test: 'Every run of the bank feed, payroll import and CRM-to-ERP sync is checked for completion and a resolution ticket on failure.',
      exc: [E('OP1', 'Bank feed, Nov 14', 'Failed run with no resolution ticket. Two days of bank lines imported late.')] },
    { id: 'FR-JE-01', name: 'Manual journal entries over $10,000 are approved by someone other than the preparer', area: 'Financial reporting', key: true, freq: 'Every entry', owner: 'Controller', source: 'Full-population test', population: 'manual journal entries', popCount: 412,
      maps: [{ fw: 'SOX', ref: 'ICFR journal entries' }], test: 'All 412 manual entries this quarter checked for approver, approver ≠ preparer, and approval before posting.',
      exc: [E('JE1', 'JE-20931', 'Prepared and approved by the same user.', 48200), E('JE2', 'JE-21007', 'Approved two days after posting.', 15600), E('JE3', 'JE-21140', 'Over $10,000 with no approval recorded.', 112500)] },
    { id: 'FR-VM-01', name: 'Vendor bank detail changes are verified by call-back and approved by a second person', area: 'Financial reporting', key: true, freq: 'Every change', owner: 'AP manager', source: 'Full-population test', population: 'vendor bank changes', popCount: 38,
      maps: [{ fw: 'SOX', ref: 'ICFR vendor master' }], test: 'Every vendor bank change checked for a call-back record and an approver other than the requester before the next payment.',
      exc: [E('VM1', 'Coastal Lumber Supply', 'No call-back recorded; a $87,550 payment went to the new account.', 87550)] },
    { id: 'FR-P2P-01', name: 'Invoices are paid only on a three-way match within tolerance', area: 'Financial reporting', key: false, freq: 'Every invoice', owner: 'AP manager', source: 'Full-population test', population: 'paid invoices', popCount: 1206,
      maps: [{ fw: 'SOX', ref: 'ICFR purchase to pay' }], test: 'Every paid invoice matched to its PO and receipt; price and quantity within 5%.',
      exc: [E('PP1', 'INV-55120', 'Paid 9% over PO price without an approved variance.', 2140), E('PP2', 'INV-55388', 'Paid before goods were received.', 6900)] },
    { id: 'QMS-DOC-01', name: 'Controlled documents are approved before release', area: 'Quality system', key: true, freq: 'Every revision', owner: 'Quality', source: 'Full-population test', population: 'SOP revisions', popCount: 27,
      maps: [{ fw: 'ISO 9001', ref: '7.5.2' }, { fw: 'ISO 13485', ref: '4.2.4' }], test: 'Every SOP revision released this quarter checked for approval by Quality before its effective date.', exc: [] },
  ],
});
const S = store<St>('ccm_controls_v1', sample);
const log = (s: St, text: string) => s.log.unshift({ at: new Date().toISOString(), text });

export type ChangeFeed = () => { total: number; items: { id: string; ref: string; detail: string; sev: 'open' | 'pending' }[] };

/** The control's open exceptions. Change management comes live from the validation engine. */
function openExc(c: Control, feed: ChangeFeed): Exc[] {
  // A change still being revalidated or awaiting sign-off is in progress, not a failure; failed revalidation is.
  if (c.source === 'Change revalidation') return feed().items.filter((x) => x.sev === 'open').map((x) => ({ id: x.id, ref: x.ref, detail: x.detail, amount: 0, resolved: '' }));
  return c.exc.filter((e) => !e.resolved);
}
const pop = (c: Control, feed: ChangeFeed) => (c.source === 'Change revalidation' ? feed().total : c.popCount);

/** Proposed grade. Management and the auditor make the final call; the user can override it. */
function propose(s: St, c: Control, feed: ChangeFeed): Grade {
  const open = openExc(c, feed), had = c.exc.length > 0;
  if (!open.length) return had && c.source !== 'Change revalidation' ? 'Remediated' : 'Effective';
  const value = open.reduce((a, e) => a + e.amount, 0);
  const itgcPervasive = c.area === 'IT general controls' && c.key && open.length >= 3;
  if (value >= s.materiality || itgcPervasive) return 'Material weakness';
  if (c.key && (open.length >= 2 || value >= s.materiality * 0.05)) return 'Significant deficiency';
  return 'Deficiency';
}
const grade = (s: St, c: Control, feed: ChangeFeed) => s.override[c.id] ?? propose(s, c, feed);
const gTone = (g: Grade) => (g === 'Effective' || g === 'Remediated' ? 'ok' : g === 'Deficiency' ? 'warn' : 'bad');
const inFw = (s: St, c: Control) => !s.fw || c.maps.some((m) => m.fw === s.fw);

export function controlViews(feed: ChangeFeed, app: () => { refresh: () => void; go: (id: string) => void; track: (e: string, p?: any) => void }): { views: View[]; reset: () => void } {
  const fwSelect = (s: St) => `<label>Framework<select id="cc-fw"><option value="">SOX and ISO</option>${(['SOX', 'ISO 27001', 'ISO 9001', 'ISO 13485'] as Fw[]).map((f) => `<option ${s.fw === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>`;
  const bindFw = () => $<HTMLSelectElement>('#cc-fw')?.addEventListener('change', (e) => { const s = S.get(); s.fw = (e.target as HTMLSelectElement).value as any; S.set(s); app().refresh(); });

  function vLibrary() {
    const s = S.get(), list = s.controls.filter((c) => inFw(s, c));
    const g = list.map((c) => grade(s, c, feed));
    return `<h2>Control library</h2><p class="sub">One set of controls, mapped to SOX and ISO at the same time, each tested continuously against its full population. Change management comes live from the validation engine; access controls come from Access Governance.</p>
    ${kpis([[`${g.filter((x) => x === 'Effective' || x === 'Remediated').length} / ${list.length}`, 'controls effective', g.every((x) => gTone(x) === 'ok') ? 'ok' : 'warn'], [String(g.filter((x) => x === 'Deficiency').length), 'deficiencies', 'warn'], [String(g.filter((x) => x === 'Significant deficiency').length), 'significant deficiencies', g.includes('Significant deficiency') ? 'bad' : 'ok'], [String(g.filter((x) => x === 'Material weakness').length), 'material weaknesses (proposed)', g.includes('Material weakness') ? 'bad' : 'ok']])}
    <div class="tools">${fwSelect(s)}<button class="b" id="cc-run">Run all control tests</button><button class="b g" id="cc-drift">Simulate: new period activity</button><span class="spacer"></span><span class="hint">Last run ${esc(s.lastRun ? when(s.lastRun) : 'never')}</span></div>
    ${table([
      { k: 'id', h: 'Control', r: (c: Control) => `<b>${esc(c.id)}</b>${c.key ? ' ' + chip('Key', 'info') : ''}<br>${esc(c.name)}<br><span class="hint">${esc(c.area)} · ${esc(c.freq)} · ${esc(c.owner)}</span>` },
      { k: 'maps', h: 'Maps to', r: (c: Control) => c.maps.map((m) => `<span class="pill" style="margin:0 4px 4px 0">${esc(m.fw)} ${esc(m.ref)}</span>`).join('') },
      { k: 'src', h: 'Tested by', r: (c: Control) => `${esc(c.source)}<br><span class="hint">${fmt(pop(c, feed))} ${esc(c.population)}</span>` },
      { k: 'exc', h: 'Open exceptions', num: true, r: (c: Control) => String(openExc(c, feed).length) + (c.source === 'Change revalidation' && feed().items.some((x) => x.sev === 'pending') ? `<br><span class="hint">${feed().items.filter((x) => x.sev === 'pending').length} in progress</span>` : '') },
      { k: 'g', h: 'Result', r: (c: Control) => chip(grade(s, c, feed), gTone(grade(s, c, feed)) as any) },
    ], list)}
    <p class="hint" style="margin-top:8px">Mappings are a starting point to agree with your auditor. Grades are proposals; management and your auditor make the final evaluation.</p>`;
  }
  function afterLibrary() {
    bindFw();
    $('#cc-run').addEventListener('click', () => { const s = S.get(); s.runs++; s.lastRun = new Date().toISOString(); const n = s.controls.reduce((a, c) => a + openExc(c, feed).length, 0); log(s, `All control tests ran: ${s.controls.length} controls, ${fmt(s.controls.reduce((a, c) => a + pop(c, feed), 0))} items tested, ${n} open exceptions.`); S.set(s); app().track('ccm_run'); toast('All control tests ran on full populations.'); app().refresh(); });
    $('#cc-drift').addEventListener('click', () => { const s = S.get(); const c = s.controls.find((x) => x.id === 'FR-JE-01')!; const n = c.exc.length + 1; c.popCount += 37; c.exc.push(E('JE' + (n + 10), `JE-21${300 + n}`, 'Prepared and approved by the same user.', 23400)); s.lastRun = new Date().toISOString(); log(s, `New activity tested: 37 journal entries, 1 new exception on FR-JE-01 (JE-21${300 + n}).`); S.set(s); toast('37 new journal entries tested. One was self-approved.'); app().refresh(); });
  }

  function vTests() {
    const s = S.get(), list = s.controls.filter((c) => inFw(s, c) && c.source !== 'Change revalidation');
    const rows = list.flatMap((c) => c.exc.map((e) => ({ c, e })));
    return `<h2>Control tests</h2><p class="sub">Every item in the population is tested, not a sample. Each exception names the record, why it failed and the money at stake. Resolve it and the next test confirms it.</p>
    <div class="tools">${fwSelect(s)}<span class="spacer"></span><button class="b g" id="cc-exp">Download exceptions</button></div>
    ${table([
      { k: 'c', h: 'Control', r: (x: any) => `<b>${esc(x.c.id)}</b><br><span class="hint">${esc(x.c.source)}</span>` },
      { k: 'ref', h: 'Record', r: (x: any) => `<b>${esc(x.e.ref)}</b><br>${esc(x.e.detail)}` },
      { k: 'amt', h: 'At stake', num: true, r: (x: any) => (x.e.amount ? money(x.e.amount, 0) : '—') },
      { k: 'st', h: 'Status', r: (x: any) => (x.e.resolved ? `${chip('Resolved', 'ok')}<br><span class="hint">${esc(x.e.resolved)}</span>` : `<select data-res="${esc(x.c.id)}|${esc(x.e.id)}" aria-label="Resolve ${esc(x.e.ref)}"><option value="">Open: resolve as…</option><option>Corrected and re-approved</option><option>Access removed</option><option>Reviewed: valid business reason</option></select>`) },
    ], rows, 'No exceptions in the tested populations.')}
    <p class="hint" style="margin-top:8px">Change management exceptions are worked in Change review; access exceptions in Access Governance.</p>`;
  }
  function afterTests() {
    bindFw();
    $('#cc-exp').addEventListener('click', () => { const s = S.get(); download('control-exceptions.csv', toCSV(s.controls.flatMap((c) => [...openExc(c, feed), ...c.exc.filter((e) => e.resolved)].map((e) => ({ control: c.id, record: e.ref, detail: e.detail, amount: e.amount, status: e.resolved || 'Open' }))))); });
    $$<HTMLSelectElement>('[data-res]').forEach((sel) => sel.addEventListener('change', () => { if (!sel.value) return; const [cid, eid] = sel.dataset.res!.split('|'); const s = S.get(); const c = s.controls.find((x) => x.id === cid)!; const e = c.exc.find((x) => x.id === eid)!; e.resolved = `${sel.value} · re-tested ${new Date().toISOString().slice(0, 10)}`; log(s, `${cid} ${e.ref} resolved: ${sel.value}. Re-test passed.`); S.set(s); app().track('ccm_resolve'); toast('Resolved. The re-test passed and was recorded.'); app().refresh(); }));
  }

  function vDeficiencies() {
    const s = S.get(), list = s.controls.filter((c) => inFw(s, c) && openExc(c, feed).length);
    const grades: Grade[] = ['Deficiency', 'Significant deficiency', 'Material weakness'];
    return `<h2>Deficiencies</h2><p class="sub">Each failing control gets a proposed grade from its exceptions, whether it is a key control and the money at stake against your materiality threshold. Override the grade when your judgment differs; the reason is in the log.</p>
    <div class="tools">${fwSelect(s)}<label>Materiality threshold<input id="cc-mat" type="number" step="10000" min="0" value="${s.materiality}" style="width:140px"></label></div>
    ${table([
      { k: 'c', h: 'Control', r: (c: Control) => `<b>${esc(c.id)}</b>${c.key ? ' ' + chip('Key', 'info') : ''}<br>${esc(c.name)}` },
      { k: 'n', h: 'Open exceptions', num: true, r: (c: Control) => String(openExc(c, feed).length) },
      { k: 'v', h: 'At stake', num: true, r: (c: Control) => money(openExc(c, feed).reduce((a, e) => a + e.amount, 0), 0) },
      { k: 'p', h: 'Proposed', r: (c: Control) => chip(propose(s, c, feed), gTone(propose(s, c, feed)) as any) },
      { k: 'g', h: 'Your evaluation', r: (c: Control) => `<select data-grade="${esc(c.id)}" aria-label="Grade for ${esc(c.id)}"><option value="">Use proposed</option>${grades.map((g) => `<option ${s.override[c.id] === g ? 'selected' : ''}>${g}</option>`).join('')}</select>` },
    ], list, 'No failing controls.')}
    <details class="help"><summary>How grades are proposed</summary><p>Material weakness: open exceptions worth at least the materiality threshold, or three or more failures in a key IT general control (which can undermine every control that relies on it). Significant deficiency: a key control with two or more exceptions, or exceptions worth at least 5% of materiality. Otherwise: deficiency. These are prompts for judgment, not a substitute for it. Consider related deficiencies together.</p></details>`;
  }
  function afterDeficiencies() {
    bindFw();
    $<HTMLInputElement>('#cc-mat').addEventListener('change', (e) => { const s = S.get(); s.materiality = Math.max(0, +(e.target as HTMLInputElement).value || 0); log(s, `Materiality threshold set to ${money(s.materiality, 0)}.`); S.set(s); app().refresh(); });
    $$<HTMLSelectElement>('[data-grade]').forEach((sel) => sel.addEventListener('change', () => { const s = S.get(); const id = sel.dataset.grade!; if (sel.value) s.override[id] = sel.value as Grade; else delete s.override[id]; log(s, `${id} evaluated as ${sel.value || 'the proposed grade'}.`); S.set(s); app().refresh(); }));
  }

  function vPack() {
    const s = S.get(), list = s.controls.filter((c) => inFw(s, c));
    return `<h2>Testing pack</h2><p class="sub">The quarter’s testing in the shape your auditors and management review ask for: every control, what was tested, how many items, the exceptions, the result and the evidence trail. Filter by framework for a SOX pack or an ISO pack.</p>
    <div class="tools">${fwSelect(s)}<label>Period<select id="cc-per">${['Q3 2026', 'Q4 2026'].map((p) => `<option ${s.period === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label><span class="spacer"></span><button class="b" id="cc-pack">Download testing pack</button></div>
    ${table([
      { k: 'id', h: 'Control', r: (c: Control) => `<b>${esc(c.id)}</b><br><span class="hint">${esc(c.name)}</span>` },
      { k: 't', h: 'Test performed', r: (c: Control) => esc(c.test) },
      { k: 'p', h: 'Tested', num: true, r: (c: Control) => `${fmt(pop(c, feed))}<br><span class="hint">of ${fmt(pop(c, feed))} (100%)</span>` },
      { k: 'e', h: 'Exceptions', num: true, r: (c: Control) => String(openExc(c, feed).length + c.exc.filter((e) => e.resolved).length) },
      { k: 'g', h: 'Result', r: (c: Control) => chip(grade(s, c, feed), gTone(grade(s, c, feed)) as any) },
    ], list)}
    <h3>Activity this period</h3>${s.log.length ? table([{ k: 'at', h: 'When', r: (e: any) => esc(when(e.at)) }, { k: 'text', h: 'Event' }], s.log.slice(0, 50)) : '<p class="empty">Run the control tests to start the log.</p>'}`;
  }
  function afterPack() {
    bindFw();
    $<HTMLSelectElement>('#cc-per').addEventListener('change', (e) => { const s = S.get(); s.period = (e.target as HTMLSelectElement).value; S.set(s); });
    $('#cc-pack').addEventListener('click', () => {
      const s = S.get();
      const rows = s.controls.filter((c) => inFw(s, c)).map((c) => ({ period: s.period, control: c.id, description: c.name, area: c.area, key_control: c.key ? 'Yes' : 'No', frequency: c.freq, owner: c.owner, maps_to: c.maps.map((m) => `${m.fw} ${m.ref}`).join('; '), test_performed: c.test, tested_by: c.source, population: pop(c, feed), tested: pop(c, feed), exceptions_open: openExc(c, feed).length, exceptions_resolved: c.exc.filter((e) => e.resolved).length, result: grade(s, c, feed) }));
      download(`testing-pack-${s.period.replace(' ', '-')}${s.fw ? '-' + s.fw.replace(' ', '') : ''}.csv`, toCSV(rows)); app().track('ccm_pack');
    });
  }

  return {
    reset: () => S.reset(),
    views: [
      { id: 'controls', label: 'Control library', render: vLibrary, after: afterLibrary },
      { id: 'tests', label: 'Control tests', render: vTests, after: afterTests },
      { id: 'deficiencies', label: 'Deficiencies', render: vDeficiencies, after: afterDeficiencies },
      { id: 'pack', label: 'Testing pack', render: vPack, after: afterPack },
    ],
  };
}

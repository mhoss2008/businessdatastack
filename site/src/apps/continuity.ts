// Business Continuity Assurance: maps which systems each revenue process depends on, models revenue at risk,
// and keeps backups, restore tests and contingency procedures tested as the systems change.
import { esc, $, $$, table, chip, money, fmt, bars, kpis } from './shared';
import { assurance, ago, age, today, type Check } from './assure';

type Sys = { name: string; owner: string; rto: number; rpo: number; backupHrs: number; restoreTest: string | null; restoreHrs: number | null; immutable: boolean; changed: string };
type Proc = { name: string; perDay: number; systems: string[]; contingency: string; coverage: number; lastTested: string | null };
type D = { systems: Sys[]; procs: Proc[]; scenario: { system: string; days: number } };

const sample = (): D => ({
  systems: [
    { name: 'ERP', owner: 'Finance systems', rto: 8, rpo: 1, backupHrs: 0.5, restoreTest: ago(70), restoreHrs: 6, immutable: true, changed: '' },
    { name: 'Identity provider (SSO)', owner: 'IT', rto: 2, rpo: 24, backupHrs: 6, restoreTest: null, restoreHrs: null, immutable: false, changed: '' },
    { name: 'E-commerce storefront', owner: 'Digital', rto: 4, rpo: 1, backupHrs: 0.5, restoreTest: ago(120), restoreHrs: 3, immutable: true, changed: '' },
    { name: 'Warehouse management (WMS)', owner: 'Operations', rto: 8, rpo: 4, backupHrs: 26, restoreTest: ago(300), restoreHrs: 12, immutable: false, changed: '' },
    { name: 'Manufacturing execution (MES)', owner: 'Plant engineering', rto: 12, rpo: 4, backupHrs: 3, restoreTest: ago(150), restoreHrs: 20, immutable: true, changed: '' },
    { name: 'Carrier shipping integration', owner: 'Operations', rto: 4, rpo: 24, backupHrs: 12, restoreTest: ago(40), restoreHrs: 2, immutable: true, changed: '' },
    { name: 'Billing and invoicing', owner: 'Finance systems', rto: 24, rpo: 4, backupHrs: 2, restoreTest: ago(90), restoreHrs: 10, immutable: true, changed: 'Moved to new tax engine' },
    { name: 'Field service app', owner: 'Service', rto: 8, rpo: 4, backupHrs: 3, restoreTest: ago(60), restoreHrs: 5, immutable: true, changed: '' },
  ],
  procs: [
    { name: 'Order intake', perDay: 185000, systems: ['E-commerce storefront', 'ERP', 'Identity provider (SSO)'], contingency: 'Phone and email orders keyed into the ERP later', coverage: 0.4, lastTested: ago(200) },
    { name: 'Manufacturing', perDay: 240000, systems: ['Manufacturing execution (MES)', 'ERP', 'Identity provider (SSO)'], contingency: 'Paper travelers from the last printed schedule', coverage: 0.5, lastTested: ago(420) },
    { name: 'Warehouse and shipping', perDay: 210000, systems: ['Warehouse management (WMS)', 'Carrier shipping integration', 'ERP'], contingency: 'Pick lists from the morning export; carrier web portal', coverage: 0.6, lastTested: ago(150) },
    { name: 'Invoicing and collections', perDay: 90000, systems: ['Billing and invoicing', 'ERP'], contingency: '', coverage: 0, lastTested: null },
    { name: 'Field service', perDay: 45000, systems: ['Field service app', 'ERP', 'Identity provider (SSO)'], contingency: 'Paper work orders; dispatch by phone', coverage: 0.7, lastTested: ago(90) },
  ],
  scenario: { system: 'ERP', days: 3 },
});
const S_ = (d: D, n: string) => d.systems.find((s) => s.name === n)!;
const P_ = (d: D, n: string) => d.procs.find((p) => p.name === n)!;
const sys = (fn: (s: Sys) => string | null) => (d: D) => d.systems.flatMap((s) => { const r = fn(s); return r ? [{ subject: s.name, detail: r }] : []; });
const dependents = (d: D, name: string) => d.procs.filter((p) => p.systems.includes(name));

const checks: Check<D>[] = [
  { id: 'rpo', name: 'Backup older than the recovery point', why: 'The last good backup must be newer than the data loss you agreed to accept.', sev: 'High', maps: ['ISO 27001 A.8.13', 'SOC 2 A1.2', 'NIST CSF PR.DS-11'],
    run: sys((s) => (s.backupHrs > s.rpo ? `Last good backup ${fmt(s.backupHrs)} hours ago; recovery point objective is ${s.rpo} hours.` : null)),
    fixLabel: 'Run backup now', fix: (d, n) => { S_(d, n).backupHrs = 0.2; } },
  { id: 'tested', name: 'Restore not tested in 180 days', why: 'A backup you have not restored is a hope, not a plan.', sev: 'High', maps: ['ISO 27001 A.8.13', 'SOC 2 A1.3', 'NIST CSF RC.RP-03'],
    run: sys((s) => (age(s.restoreTest) > 180 ? (s.restoreTest ? `Last restore test ${age(s.restoreTest)} days ago.` : 'Never restored from backup.') : null)),
    fixLabel: 'Run restore test', fix: (d, n) => { const s = S_(d, n); s.restoreTest = today(); s.restoreHrs = Math.min(s.restoreHrs ?? s.rto, s.rto * 0.75); s.changed = ''; } },
  { id: 'rto', name: 'Restore takes longer than the target', why: 'Measured recovery time has to fit the downtime the business can absorb.', sev: 'High', maps: ['ISO 27001 A.5.30', 'SOC 2 A1.3', 'ISO 22301 8.4'],
    run: sys((s) => (s.restoreHrs !== null && age(s.restoreTest) <= 180 && s.restoreHrs > s.rto ? `Last test took ${s.restoreHrs} hours; recovery time objective is ${s.rto} hours.` : null)),
    fixLabel: 'Re-test after tuning', fix: (d, n) => { const s = S_(d, n); s.restoreHrs = Math.round(s.rto * 0.8 * 10) / 10; s.restoreTest = today(); } },
  { id: 'immutable', name: 'No offline or immutable copy', why: 'Ransomware targets backups. Keep one copy that cannot be changed or deleted.', sev: 'Medium', maps: ['ISO 27001 A.8.13', 'NIST CSF PR.DS-11'],
    run: sys((s) => (!s.immutable ? 'All backup copies are online and deletable with admin credentials.' : null)),
    fixLabel: 'Enable immutable copy', fix: (d, n) => { S_(d, n).immutable = true; } },
  { id: 'changed', name: 'Changed since its last recovery test', why: 'A system that changed after its last test may not restore the same way.', sev: 'Medium', maps: ['ISO 27001 A.5.30', 'ISO 22301 8.5'],
    run: sys((s) => (s.changed ? `${s.changed} after the last restore test on ${s.restoreTest ?? 'record'}.` : null)),
    fixLabel: 'Run restore test', fix: (d, n) => { const s = S_(d, n); s.changed = ''; s.restoreTest = today(); s.restoreHrs = Math.min(s.restoreHrs ?? s.rto, s.rto * 0.75); } },
  { id: 'contingency', name: 'No tested contingency procedure', why: 'Each revenue process needs a way to keep working while systems are down, practiced within the year.', sev: 'High', maps: ['ISO 27001 A.5.29', 'ISO 22301 8.4', 'NIST CSF RC.RP-01'],
    run: (d) => d.procs.flatMap((p) => !p.contingency ? [{ subject: p.name, detail: `No manual workaround documented. ${money(p.perDay, 0)} a day of revenue depends on it.` }] : age(p.lastTested) > 365 ? [{ subject: p.name, detail: `Workaround last practiced ${p.lastTested ? age(p.lastTested) + ' days ago' : 'never'}.` }] : []),
    fixLabel: 'Record tabletop exercise', fix: (d, n) => { const p = P_(d, n); if (!p.contingency) { p.contingency = 'Manual invoicing from ERP shipment report'; p.coverage = 0.5; } p.lastTested = today(); } },
];

/** Revenue at risk when one system is down for N days: each dependent process loses its daily revenue,
 *  less what its contingency procedure keeps flowing (only if that procedure was practiced in the last year). */
function atRisk(d: D, system: string, days: number) {
  const s = S_(d, system);
  const rows = dependents(d, system).map((p) => { const cov = p.contingency && age(p.lastTested) <= 365 ? p.coverage : 0; return { p, cov, loss: p.perDay * days * (1 - cov) }; });
  const recoverHrs = s.restoreHrs !== null && age(s.restoreTest) <= 180 ? s.restoreHrs : null;
  return { rows, total: rows.reduce((a, r) => a + r.loss, 0), recoverHrs };
}

assurance<D>({
  product: 'continuity-assurance', key: 'continuity_v1', sample, checks,
  owners: ['IT operations', 'Finance systems', 'Operations', 'Plant engineering'],
  noun: 'system or process',
  intro: 'Which systems your order, production, shipping and invoicing depend on, what an outage would cost, and whether backups, restores and workarounds still work as those systems change.',
  drift: [
    { label: 'add a carrier integration', apply: (d) => { if (!d.systems.some((s) => s.name === 'Freight rate API')) { d.systems.push({ name: 'Freight rate API', owner: 'Operations', rto: 4, rpo: 24, backupHrs: 48, restoreTest: null, restoreHrs: null, immutable: false, changed: '' }); P_(d, 'Warehouse and shipping').systems.push('Freight rate API'); } return 'A new freight rate API went live in shipping, with no backup or restore test yet.'; } },
    { label: 'upgrade the ERP', apply: (d) => { S_(d, 'ERP').changed = 'Upgraded to the new ERP release'; return 'The ERP was upgraded. Its last restore test was on the old release.'; } },
  ],
  views: (ctx) => [
    { id: 'map', label: 'Dependency map', render: () => {
      const d = ctx.get(), f = ctx.findings().filter((x) => !x.accepted);
      const tone = (n: string) => (f.some((x) => x.subject === n && x.sev === 'High') ? 'bad' : f.some((x) => x.subject === n) ? 'warn' : 'ok');
      const rank = { ok: 0, warn: 1, bad: 2 } as const;
      // A process is only as ready as its own workaround and the systems it depends on.
      const ptone = (p: Proc) => [tone(p.name), ...p.systems.map(tone)].sort((a, b) => rank[b] - rank[a])[0];
      return `<h2>Dependency map</h2><p class="sub">Each revenue process, the systems it cannot run without, and the state of their recovery. Shared systems such as the ERP and single sign-on take several processes down at once.</p>
      ${kpis([[money(d.procs.reduce((a, p) => a + p.perDay, 0), 0), 'revenue a day through these processes'], [String(d.systems.length), 'systems mapped'], [String(d.systems.filter((s) => dependents(d, s.name).length >= 3).length), 'systems shared by 3+ processes', 'warn']])}
      ${table([
        { k: 'name', h: 'Process', r: (p: Proc) => `<b>${esc(p.name)}</b><br><span class="hint">${money(p.perDay, 0)} a day</span>` },
        { k: 'sys', h: 'Depends on', r: (p: Proc) => p.systems.map((n) => chip(n, tone(n) as any)).join(' ') },
        { k: 'c', h: 'If systems are down', r: (p: Proc) => (p.contingency ? `${esc(p.contingency)}<br><span class="hint">Keeps ~${Math.round(p.coverage * 100)}% flowing · practiced ${p.lastTested ? age(p.lastTested) + ' days ago' : 'never'}</span>` : chip('No workaround', 'bad')) },
        { k: 'st', h: 'Status', r: (p: Proc) => chip(ptone(p) === 'ok' ? 'Ready' : tone(p.name) === 'ok' ? 'System at risk' : 'Exception', ptone(p) as any) },
      ], d.procs)}
      <h3>Systems</h3>
      ${table([
        { k: 'name', h: 'System', r: (s: Sys) => `<b>${esc(s.name)}</b><br><span class="hint">${esc(s.owner)} · used by ${dependents(d, s.name).length} process${dependents(d, s.name).length === 1 ? '' : 'es'}</span>` },
        { k: 'tgt', h: 'Targets', r: (s: Sys) => `RTO ${s.rto} h · RPO ${s.rpo} h` },
        { k: 'bk', h: 'Last backup', r: (s: Sys) => `${fmt(s.backupHrs, s.backupHrs < 1 ? 1 : 0)} h ago${s.immutable ? '' : ' · no immutable copy'}` },
        { k: 'rt', h: 'Last restore test', r: (s: Sys) => (s.restoreTest ? `${esc(s.restoreTest)} · ${s.restoreHrs} h` : chip('Never', 'bad')) },
        { k: 'st', h: 'Status', r: (s: Sys) => chip(tone(s.name) === 'ok' ? 'Ready' : 'Exception', tone(s.name) as any) },
      ], d.systems)}`;
    } },
    { id: 'risk', label: 'Revenue at risk', render: () => {
      const d = ctx.get(), sc = d.scenario, r = atRisk(d, sc.system, sc.days);
      const all = d.systems.map((s) => ({ s, v: atRisk(d, s.name, sc.days).total })).sort((a, b) => b.v - a.v);
      return `<h2>Revenue at risk</h2><p class="sub">Pick a system and an outage length. Each process that depends on it loses its daily revenue, less what a practiced workaround keeps flowing. Workarounds not practiced in the last year count as zero.</p>
      <div class="tools"><label>System down<select id="rk-sys">${d.systems.map((s) => `<option ${s.name === sc.system ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <label>For<select id="rk-days">${[1, 2, 3, 5, 7, 10].map((n) => `<option value="${n}" ${n === sc.days ? 'selected' : ''}>${n} day${n > 1 ? 's' : ''}</option>`).join('')}</select></label></div>
      ${kpis([[money(r.total, 0), `revenue at risk over ${sc.days} day${sc.days > 1 ? 's' : ''}`, r.total ? 'bad' : 'ok'], [String(r.rows.length), 'processes affected'], [r.recoverHrs === null ? 'Unknown' : `${r.recoverHrs} h`, 'proven restore time', r.recoverHrs === null ? 'bad' : '']])}
      ${table([
        { k: 'p', h: 'Process', r: (x: any) => `<b>${esc(x.p.name)}</b>` },
        { k: 'd', h: 'Revenue a day', num: true, r: (x: any) => money(x.p.perDay, 0) },
        { k: 'c', h: 'Workaround keeps', num: true, r: (x: any) => `${Math.round(x.cov * 100)}%` },
        { k: 'l', h: 'At risk', num: true, r: (x: any) => `<b>${money(x.loss, 0)}</b>` },
      ], r.rows, 'No revenue process depends on this system.')}
      <h3>Every system, same outage</h3><div class="box">${bars(all.map((x) => ({ label: x.s.name, value: x.v, tone: x.v === all[0].v ? 'bad' : '', note: money(x.v, 0) })))}</div>
      <p class="hint" style="margin-top:8px">Sample figures. Revenue at risk is not lost forever: some orders come back once systems are restored. It shows where testing and workarounds pay off first.</p>`;
    }, after: () => {
      const upd = () => ctx.set((d) => { d.scenario = { system: $<HTMLSelectElement>('#rk-sys').value, days: +$<HTMLSelectElement>('#rk-days').value }; });
      $$('#rk-sys, #rk-days').forEach((el) => el.addEventListener('change', () => { upd(); ctx.refresh(); }));
    } },
  ],
});

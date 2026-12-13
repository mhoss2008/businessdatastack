// Continuous Training Assurance: proves the right people completed the right training on the current revision,
// from LMS and assessment records rather than self-attestation.
import { esc, $, table, chip, kpis, toast, readFile, parseCSV, download, toCSV } from './shared';
import { assurance, ago, age, today, type Check } from './assure';

type Sop = { id: string; title: string; rev: string; annual: boolean };
type Person = { name: string; role: string; perms: string[] };
type Rec = { person: string; sop: string; rev: string; date: string; method: 'LMS assessment' | 'Instructor-led' | 'Self-attested'; score: number | null };
type D = { sops: Sop[]; roles: Record<string, string[]>; perms: Record<string, string[]>; people: Person[]; recs: Rec[]; pass: number };

const PERMS: Record<string, string[]> = {
  'ERP: Post journal entries': ['FIN-007'],
  'ERP: Edit vendor bank details': ['FIN-012'],
  'CRM: Close complaints': ['QA-014'],
};
const sample = (): D => ({
  pass: 80,
  sops: [
    { id: 'QA-014', title: 'Complaint handling', rev: 'D', annual: false },
    { id: 'QA-030', title: 'Corrective and preventive action', rev: 'B', annual: false },
    { id: 'SV-210', title: 'Field service reporting', rev: 'C', annual: false },
    { id: 'WH-105', title: 'Receiving inspection', rev: 'E', annual: false },
    { id: 'FIN-007', title: 'Journal entry preparation and approval', rev: 'B', annual: false },
    { id: 'FIN-012', title: 'Vendor bank detail changes', rev: 'C', annual: false },
    { id: 'IT-001', title: 'Security awareness', rev: '2026', annual: true },
  ],
  roles: {
    'Quality engineer': ['QA-014', 'QA-030', 'IT-001'],
    'Customer service rep': ['QA-014', 'IT-001'],
    'Field service tech': ['SV-210', 'QA-014', 'IT-001'],
    'Warehouse lead': ['WH-105', 'IT-001'],
    'Accountant': ['FIN-007', 'IT-001'],
    'AP specialist': ['FIN-012', 'IT-001'],
    'Controller': ['FIN-007', 'FIN-012', 'IT-001'],
  },
  perms: PERMS,
  people: [
    { name: 'Dana Ortiz', role: 'Quality engineer', perms: ['CRM: Close complaints'] },
    { name: 'Sam Patel', role: 'Customer service rep', perms: ['CRM: Close complaints'] },
    { name: 'Jordan Price', role: 'Customer service rep', perms: ['ERP: Edit vendor bank details'] },
    { name: 'Rosa Kim', role: 'Field service tech', perms: [] },
    { name: 'Eli Turner', role: 'Field service tech', perms: [] },
    { name: 'Mia Lopez', role: 'Warehouse lead', perms: [] },
    { name: 'Alex Kim', role: 'Accountant', perms: ['ERP: Post journal entries'] },
    { name: 'Chris Walsh', role: 'AP specialist', perms: ['ERP: Edit vendor bank details'] },
    { name: 'Lee Chen', role: 'Controller', perms: ['ERP: Post journal entries', 'ERP: Edit vendor bank details'] },
  ],
  recs: [
    ...['Dana Ortiz', 'Sam Patel', 'Jordan Price', 'Rosa Kim', 'Mia Lopez', 'Alex Kim', 'Chris Walsh', 'Lee Chen'].map((p, i) => ({ person: p, sop: 'IT-001', rev: '2026', date: ago(40 + i * 9), method: 'LMS assessment' as const, score: 88 + (i % 3) * 4 })),
    { person: 'Eli Turner', sop: 'IT-001', rev: '2025', date: ago(410), method: 'LMS assessment', score: 90 },
    { person: 'Dana Ortiz', sop: 'QA-014', rev: 'D', date: ago(60), method: 'LMS assessment', score: 95 },
    { person: 'Dana Ortiz', sop: 'QA-030', rev: 'B', date: ago(75), method: 'Instructor-led', score: null },
    { person: 'Sam Patel', sop: 'QA-014', rev: 'C', date: ago(220), method: 'LMS assessment', score: 91 },
    { person: 'Jordan Price', sop: 'QA-014', rev: 'D', date: ago(30), method: 'LMS assessment', score: 86 },
    { person: 'Rosa Kim', sop: 'SV-210', rev: 'C', date: ago(50), method: 'LMS assessment', score: 92 },
    { person: 'Rosa Kim', sop: 'QA-014', rev: 'D', date: ago(50), method: 'Self-attested', score: null },
    { person: 'Eli Turner', sop: 'SV-210', rev: 'C', date: ago(20), method: 'LMS assessment', score: 72 },
    { person: 'Eli Turner', sop: 'QA-014', rev: 'D', date: ago(20), method: 'LMS assessment', score: 84 },
    { person: 'Mia Lopez', sop: 'WH-105', rev: 'E', date: ago(100), method: 'Instructor-led', score: null },
    { person: 'Alex Kim', sop: 'FIN-007', rev: 'B', date: ago(140), method: 'LMS assessment', score: 94 },
    { person: 'Chris Walsh', sop: 'FIN-012', rev: 'B', date: ago(300), method: 'LMS assessment', score: 89 },
    { person: 'Lee Chen', sop: 'FIN-007', rev: 'B', date: ago(200), method: 'LMS assessment', score: 97 },
    { person: 'Lee Chen', sop: 'FIN-012', rev: 'C', date: ago(90), method: 'LMS assessment', score: 93 },
  ],
});

/** Required SOPs for a person, with the reason each is required (role or a system permission). */
function required(d: D, p: Person): { sop: string; why: string }[] {
  const out = new Map<string, string>();
  (d.roles[p.role] ?? []).forEach((s) => out.set(s, `role: ${p.role}`));
  p.perms.forEach((perm) => (d.perms[perm] ?? []).forEach((s) => out.set(s, out.has(s) ? out.get(s)! + `; permission: ${perm}` : `permission: ${perm}`)));
  return [...out].map(([sop, why]) => ({ sop, why }));
}
const latest = (d: D, person: string, sop: string) => d.recs.filter((r) => r.person === person && r.sop === sop).sort((a, b) => b.date.localeCompare(a.date))[0];
const sopOf = (d: D, id: string) => d.sops.find((s) => s.id === id)!;
type Status = 'Missing' | 'Outdated revision' | 'Self-attested only' | 'Below pass mark' | 'Refresher overdue' | 'Current';
function status(d: D, person: string, sop: string): Status {
  const r = latest(d, person, sop), s = sopOf(d, sop);
  if (!r) return 'Missing';
  if (r.rev !== s.rev) return s.annual && age(r.date) > 365 ? 'Refresher overdue' : 'Outdated revision';
  if (r.method === 'Self-attested') return 'Self-attested only';
  if (r.score !== null && r.score < d.pass) return 'Below pass mark';
  if (s.annual && age(r.date) > 365) return 'Refresher overdue';
  return 'Current';
}
const pairs = (d: D) => d.people.flatMap((p) => required(d, p).map((q) => ({ p, ...q })));
const complete = (d: D, subject: string) => { const [person, sop] = subject.split(' · '); d.recs.push({ person, sop, rev: sopOf(d, sop).rev, date: today(), method: 'LMS assessment', score: 92 }); };
const MAPS = ['ISO 9001 7.2', 'ISO 13485 6.2', 'ISO 27001 A.6.3'];

function check(id: string, st: Status, name: string, why: string, sev: Check<D>['sev'], maps: string[], detail: (d: D, p: Person, sop: string, reason: string) => string): Check<D> {
  return {
    id, name, why, sev, maps,
    run: (d) => pairs(d).filter((x) => status(d, x.p.name, x.sop) === st).map((x) => ({ subject: `${x.p.name} · ${x.sop}`, detail: detail(d, x.p, x.sop, x.why) })),
    fixLabel: 'Record LMS completion (demo)', fix: complete,
  };
}
const checks: Check<D>[] = [
  check('missing', 'Missing', 'Required training missing', 'Everyone completes the SOPs their role and system permissions require.', 'High', [...MAPS, 'SOX ITGC'],
    (d, p, sop, why) => `No record for ${sop} ${sopOf(d, sop).title}, required by ${why}.`),
  check('outdated', 'Outdated revision', 'Trained on an outdated revision', 'Training must match the revision in effect, not the one before it.', 'Medium', MAPS,
    (d, p, sop) => `Trained on rev ${latest(d, p.name, sop).rev}; rev ${sopOf(d, sop).rev} is in effect.`),
  check('selfatt', 'Self-attested only', 'No system evidence', 'A tick box is not evidence of competence. Needs an assessment or trainer record.', 'Medium', MAPS,
    (d, p, sop) => `Only a self-attestation on ${latest(d, p.name, sop).date}.`),
  check('score', 'Below pass mark', 'Assessment below pass mark', 'Completion alone does not establish competency.', 'High', MAPS,
    (d, p, sop) => `Scored ${latest(d, p.name, sop).score}%; pass mark is ${d.pass}%.`),
  check('annual', 'Refresher overdue', 'Annual refresher overdue', 'Annual courses must be repeated every 12 months.', 'Medium', ['ISO 27001 A.6.3', 'SOC 2 CC1.4'],
    (d, p, sop) => `Last completed ${latest(d, p.name, sop).date} (${age(latest(d, p.name, sop).date)} days ago).`),
];

const tone = (s: Status) => (s === 'Current' ? 'ok' : s === 'Missing' || s === 'Below pass mark' ? 'bad' : 'warn');

assurance<D>({
  product: 'training-assurance', key: 'training_v1', sample, checks,
  owners: ['Dana Ortiz (Quality)', 'Lee Chen (Controller)', 'HR training coordinator'],
  noun: 'person and SOP',
  intro: 'Every course each role’s workflows require, for every person, checked against LMS and assessment records on each run. System access stays locked until training is passed. Missing, outdated, self-attested and failed training becomes an exception until a re-check confirms it.',
  drift: [
    { label: 'publish SOP revision', apply: (d) => { const s = sopOf(d, 'QA-014'); s.rev = String.fromCharCode(s.rev.charCodeAt(0) + 1); return `QA-014 Complaint handling rev ${s.rev} published. Everyone trained on the old revision needs retraining.`; } },
    { label: 'grant ERP permission', apply: (d) => { const p = d.people.find((x) => x.name === 'Sam Patel')!; if (!p.perms.includes('ERP: Post journal entries')) p.perms.push('ERP: Post journal entries'); return 'Sam Patel was granted ERP: Post journal entries, which requires FIN-007.'; } },
  ],
  views: (ctx) => [
    { id: 'matrix', label: 'Training matrix', render: () => {
      const d = ctx.get(), sops = d.sops.map((s) => s.id);
      return `<h2>Training matrix</h2><p class="sub">Each person against every SOP their role or system permissions require, from the latest LMS record. Grey means not required.</p>
      ${table([
        { k: 'name', h: 'Person', r: (p: Person) => `<b>${esc(p.name)}</b><br><span class="hint">${esc(p.role)}${p.perms.length ? ' · ' + esc(p.perms.join(', ')) : ''}</span>` },
        ...sops.map((id) => ({ k: id, h: `${id} rev ${sopOf(d, id).rev}`, r: (p: Person) => { const req = required(d, p).some((q) => q.sop === id); if (!req) return '<span class="hint">—</span>'; const st = status(d, p.name, id); return chip(st === 'Current' ? 'Current' : st, tone(st) as any); } })),
      ], d.people)}
      <p class="hint" style="margin-top:8px">Pass mark ${d.pass}%. Annual courses: ${esc(d.sops.filter((s) => s.annual).map((s) => s.id).join(', '))}.</p>`;
    } },
    { id: 'records', label: 'LMS records', render: () => {
      const d = ctx.get();
      return `<h2>LMS records</h2><p class="sub">The completion records each check reads. Load an export from your LMS to check your own people.</p>
      <details class="help"><summary>Load your LMS export (CSV)</summary><p>Columns: <code>person, sop, rev, date, method, score</code>. <code>method</code> is LMS assessment, Instructor-led or Self-attested. Download the current records for a template.</p><span class="b file">Load CSV<input type="file" accept=".csv,text/csv" id="tr-imp"></span> <button class="b g" id="tr-exp">Download records</button></details>
      ${table([
        { k: 'person', h: 'Person' }, { k: 'sop', h: 'SOP' }, { k: 'rev', h: 'Revision' }, { k: 'date', h: 'Completed' },
        { k: 'method', h: 'Evidence', r: (r: Rec) => chip(r.method, r.method === 'Self-attested' ? 'warn' : 'plain') },
        { k: 'score', h: 'Score', num: true, r: (r: Rec) => (r.score === null ? '—' : `${r.score}%`) },
      ], [...d.recs].sort((a, b) => b.date.localeCompare(a.date)))}`;
    }, after: () => {
      $('#tr-exp').addEventListener('click', () => download('lms-records.csv', toCSV(ctx.get().recs)));
      $<HTMLInputElement>('#tr-imp').addEventListener('change', async (e) => {
        try {
          const rows = parseCSV(await readFile(e.target as HTMLInputElement));
          if (!rows.length || !('person' in rows[0]) || !('sop' in rows[0])) throw new Error('Expected person and sop columns.');
          ctx.change(`Loaded ${rows.length} LMS records from a CSV export.`, (d) => {
            d.recs = rows.map((r) => ({ person: r.person, sop: r.sop, rev: r.rev, date: r.date, method: (['LMS assessment', 'Instructor-led', 'Self-attested'].includes(r.method) ? r.method : 'Self-attested') as Rec['method'], score: r.score === '' || r.score === undefined ? null : +r.score }));
            for (const n of new Set(d.recs.map((r) => r.person))) if (!d.people.some((p) => p.name === n)) d.people.push({ name: n, role: 'Customer service rep', perms: [] });
          });
          toast(`Loaded ${rows.length} records and re-ran every check.`); ctx.go('matrix');
        } catch (err: any) { toast(err.message); }
      });
    } },
    { id: 'gates', label: 'Training gates', render: () => {
      const d = ctx.get();
      const rows = d.people.flatMap((p) => p.perms.map((perm) => {
        const need = (d.perms[perm] ?? []).map((sop) => ({ sop, st: status(d, p.name, sop) }));
        const blocking = need.filter((n) => n.st !== 'Current');
        return { p, perm, need, blocking };
      }));
      const locked = rows.filter((r) => r.blocking.length);
      return `<h2>Training gates</h2><p class="sub">No training, no access. Each system permission unlocks only when the training its workflow requires is passed on the revision in effect. A lapsed refresher or a new SOP revision locks it again, and the person and their manager are told in Teams how to unlock it.</p>
      ${kpis([[String(locked.length), 'permissions locked', locked.length ? 'warn' : 'ok'], [String(rows.length - locked.length), 'permissions unlocked', 'ok']])}
      ${table([
        { k: 'p', h: 'Person', r: (r: any) => `<b>${esc(r.p.name)}</b><br><span class="hint">${esc(r.p.role)}</span>` },
        { k: 'perm', h: 'System permission', r: (r: any) => esc(r.perm) },
        { k: 'need', h: 'Requires', r: (r: any) => r.need.map((n: any) => `${esc(n.sop)} rev ${esc(sopOf(d, n.sop).rev)} ${chip(n.st, tone(n.st) as any)}`).join('<br>') },
        { k: 'gate', h: 'Access', r: (r: any) => (r.blocking.length ? `${chip('Locked', 'bad')}<br><span class="hint">Unlocks when ${esc(r.blocking.map((b: any) => b.sop).join(', '))} is passed</span>` : chip('Unlocked', 'ok')) },
      ], rows, 'No gated permissions.')}
      <p class="hint" style="margin-top:8px">Fix a training exception and the matching permission unlocks on the next check. Try “Simulate: publish SOP revision” on the overview to see access lock again.</p>`;
    } },
    { id: 'requirements', label: 'Requirements', render: () => {
      const d = ctx.get();
      return `<h2>Requirements</h2><p class="sub">Training follows the job and the access. Hiring roles set the baseline from what the job does; system permissions add the SOPs for what a person can actually do, and stay locked until that training is passed.</p>
      <div class="row"><div class="col">${table([{ k: 'role', h: 'Role' }, { k: 'sops', h: 'Requires', r: (x: any) => esc(x.sops.join(', ')) }], Object.entries(d.roles).map(([role, sops]) => ({ role, sops })))}</div>
      <div class="col">${table([{ k: 'perm', h: 'System permission' }, { k: 'sops', h: 'Requires', r: (x: any) => esc(x.sops.join(', ')) }], Object.entries(d.perms).map(([perm, sops]) => ({ perm, sops })))}</div></div>
      <h3>SOPs in effect</h3>${table([{ k: 'id', h: 'SOP' }, { k: 'title', h: 'Title' }, { k: 'rev', h: 'Revision' }, { k: 'annual', h: 'Repeat', r: (s: Sop) => (s.annual ? 'Every 12 months' : 'On each new revision') }], d.sops)}`;
    } },
  ],
});

// Vendor Data Exposure Assurance: what each vendor holds, whether it needs it, and whether the
// evidence behind the relationship (certificates, scope, contract terms, reviews) is still current.
import { esc, $, table, chip, toast, readFile, parseCSV, download, toCSV, fmt, bars } from './shared';
import { assurance, ago, ahead, age, today, type Check } from './assure';

type Cert = { kind: 'ISO 27001' | 'SOC 2 Type II' | 'PCI DSS AOC' | 'None'; scope: string; covers: boolean; expires: string };
type Vendor = { name: string; service: string; cats: string[]; needed: string[]; records: number; retainDays: number; contractDays: number; cert: Cert; dpa: boolean; notifyHrs: number | null; lastReview: string; subChanged: boolean };
type D = { vendors: Vendor[] };

const WEIGHT: Record<string, number> = { 'Card data': 10, 'Bank details': 9, 'Health data': 9, 'Government ID': 9, 'Date of birth': 5, 'Payroll': 7, 'Home address': 4, 'Contact details': 2, 'Order history': 2, 'Booking references': 2, 'Usage data': 1 };
const SENSITIVE = ['Card data', 'Bank details', 'Health data', 'Government ID', 'Payroll', 'Date of birth'];
const exposure = (v: Vendor) => Math.round(v.cats.reduce((a, c) => a + (WEIGHT[c] ?? 2), 0) * Math.log10(10 + v.records));

const sample = (): D => ({
  vendors: [
    { name: 'Payline Orchestration', service: 'Card payment routing', cats: ['Card data', 'Contact details', 'Order history', 'Booking references'], needed: ['Card data', 'Contact details'], records: 480000, retainDays: 2555, contractDays: 395, cert: { kind: 'ISO 27001', scope: 'Corporate IT and office operations', covers: false, expires: ahead(140) }, dpa: true, notifyHrs: 72, lastReview: ago(200), subChanged: false },
    { name: 'Northwind Payroll', service: 'Payroll and tax filing', cats: ['Payroll', 'Bank details', 'Government ID', 'Home address', 'Date of birth'], needed: ['Payroll', 'Bank details', 'Government ID', 'Home address', 'Date of birth'], records: 210, retainDays: 2555, contractDays: 2555, cert: { kind: 'SOC 2 Type II', scope: 'Payroll platform', covers: true, expires: ahead(35) }, dpa: true, notifyHrs: 48, lastReview: ago(150), subChanged: false },
    { name: 'Brightline Marketing', service: 'Email campaigns', cats: ['Contact details', 'Order history', 'Date of birth'], needed: ['Contact details'], records: 96000, retainDays: 9999, contractDays: 730, cert: { kind: 'None', scope: '', covers: false, expires: '' }, dpa: false, notifyHrs: null, lastReview: ago(500), subChanged: false },
    { name: 'CloudDesk Support', service: 'Customer helpdesk', cats: ['Contact details', 'Order history'], needed: ['Contact details', 'Order history'], records: 61000, retainDays: 1095, contractDays: 1095, cert: { kind: 'SOC 2 Type II', scope: 'Helpdesk SaaS', covers: true, expires: ahead(220) }, dpa: true, notifyHrs: 72, lastReview: ago(100), subChanged: true },
    { name: 'FleetTrack Routing', service: 'Field service scheduling', cats: ['Contact details', 'Home address'], needed: ['Contact details', 'Home address'], records: 18000, retainDays: 365, contractDays: 365, cert: { kind: 'ISO 27001', scope: 'Routing platform and data centers', covers: true, expires: ago(12) }, dpa: true, notifyHrs: 72, lastReview: ago(250), subChanged: false },
    { name: 'Harbor Backup', service: 'Offsite backup', cats: ['Contact details', 'Order history', 'Payroll', 'Bank details'], needed: ['Contact details', 'Order history', 'Payroll', 'Bank details'], records: 650000, retainDays: 90, contractDays: 90, cert: { kind: 'SOC 2 Type II', scope: 'Backup service', covers: true, expires: ahead(300) }, dpa: true, notifyHrs: 24, lastReview: ago(60), subChanged: false },
    { name: 'Vantage Analytics', service: 'BI dashboards', cats: ['Order history', 'Usage data', 'Contact details'], needed: ['Order history', 'Usage data'], records: 120000, retainDays: 730, contractDays: 730, cert: { kind: 'ISO 27001', scope: 'Analytics SaaS', covers: true, expires: ahead(400) }, dpa: true, notifyHrs: 72, lastReview: ago(320), subChanged: false },
  ],
});
const V = (d: D, name: string) => d.vendors.find((v) => v.name === name)!;
const each = (fn: (v: Vendor) => string | null) => (d: D) => d.vendors.flatMap((v) => { const r = fn(v); return r ? [{ subject: v.name, detail: r }] : []; });

const checks: Check<D>[] = [
  { id: 'cert', name: 'Security evidence expired or expiring', why: 'Certificates and audit reports must be current for the whole time a vendor holds your data.', maps: ['ISO 27001 A.5.22', 'SOC 2 CC9.2', 'NIST CSF GV.SC-07'],
    sev: (h) => (/expired/.test(h.detail) ? 'High' : 'Medium'),
    run: each((v) => v.cert.kind === 'None' ? null : age(v.cert.expires) >= 0 ? `${v.cert.kind} expired ${v.cert.expires}.` : -age(v.cert.expires) <= 60 ? `${v.cert.kind} expires ${v.cert.expires}, in ${-age(v.cert.expires)} days.` : null),
    fixLabel: 'Record renewed report', fix: (d, n) => { V(d, n).cert.expires = ahead(365); } },
  { id: 'scope', name: 'Certificate does not cover the service', why: 'A certificate only covers its stated scope. It has to include the service you actually use.', maps: ['ISO 27001 A.5.19', 'ISO 27001 A.5.21', 'SOC 2 CC9.2'], sev: 'High',
    run: each((v) => (v.cert.kind === 'None' ? `No ISO 27001, SOC 2 or PCI evidence on file for a vendor holding ${v.records.toLocaleString()} records.` : !v.cert.covers ? `${v.cert.kind} scope is “${v.cert.scope}”, not ${v.service.toLowerCase()}.` : null)),
    fixLabel: 'Record scope confirmation', fix: (d, n) => { const v = V(d, n); if (v.cert.kind === 'None') v.cert = { kind: 'SOC 2 Type II', scope: v.service, covers: true, expires: ahead(365) }; else { v.cert.covers = true; v.cert.scope = v.service; } } },
  { id: 'minimize', name: 'Vendor holds data it does not need', why: 'Every field you send is a field that can leak. Send only what the service requires.', maps: ['GDPR Art. 5(1)(c)', 'CCPA data minimization', 'ISO 27001 A.5.34'],
    sev: (h) => (SENSITIVE.some((s) => h.detail.includes(s)) ? 'High' : 'Medium'),
    run: each((v) => { const extra = v.cats.filter((c) => !v.needed.includes(c)); return extra.length ? `Receives ${extra.join(', ')} that the service does not need.` : null; }),
    fixLabel: 'Stop sending extra fields', fix: (d, n) => { const v = V(d, n); v.cats = v.cats.filter((c) => v.needed.includes(c)); } },
  { id: 'retain', name: 'Kept longer than the contract allows', why: 'Data a vendor no longer holds cannot be breached.', maps: ['GDPR Art. 5(1)(e)', 'CCPA retention disclosures', 'ISO 27001 A.8.10'], sev: 'Medium',
    run: each((v) => (v.retainDays > v.contractDays ? `Keeps data ${v.retainDays >= 9999 ? 'indefinitely' : fmt(v.retainDays) + ' days'}; contract allows ${fmt(v.contractDays)} days.` : null)),
    fixLabel: 'Apply contract retention', fix: (d, n) => { const v = V(d, n); v.retainDays = v.contractDays; } },
  { id: 'contract', name: 'Missing data protection terms', why: 'Contracts need a data processing agreement and a breach notification deadline.', maps: ['GDPR Art. 28', 'CCPA service provider terms', 'ISO 27001 A.5.20'], sev: 'High',
    run: each((v) => (!v.dpa || v.notifyHrs === null ? [!v.dpa && 'no data processing agreement', v.notifyHrs === null && 'no breach notification deadline'].filter(Boolean).join(' and ').replace(/^./, (c) => c.toUpperCase()) + '.' : null)),
    fixLabel: 'Record signed DPA (72-hour notice)', fix: (d, n) => { const v = V(d, n); v.dpa = true; v.notifyHrs = 72; } },
  { id: 'review', name: 'Review overdue or vendor changed', why: 'Review each vendor at least yearly, and again when its sub-processors change.', maps: ['ISO 27001 A.5.22', 'NIST CSF GV.SC-07', 'SOC 2 CC9.2'], sev: 'Medium',
    run: each((v) => [age(v.lastReview) > 365 && `Last reviewed ${age(v.lastReview)} days ago.`, v.subChanged && 'Added a sub-processor since the last review.'].filter(Boolean).join(' ') || null),
    fixLabel: 'Record completed review', fix: (d, n) => { const v = V(d, n); v.lastReview = today(); v.subChanged = false; } },
];

assurance<D>({
  product: 'vendor-assurance', key: 'vendors_v1', sample, checks,
  owners: ['Procurement', 'IT security', 'Privacy lead', 'Finance'],
  noun: 'vendor',
  intro: 'What every vendor holds, whether it needs it, and whether the certificates, scope and contract terms behind the relationship are still current. Re-checked continuously, not once a year.',
  drift: [
    { label: 'vendor adds a sub-processor', apply: (d) => { V(d, 'Vantage Analytics').subChanged = true; return 'Vantage Analytics notified a new sub-processor for hosting.'; } },
    { label: 'new field sent to a vendor', apply: (d) => { const v = V(d, 'CloudDesk Support'); if (!v.cats.includes('Date of birth')) v.cats.push('Date of birth'); return 'A form change started sending Date of birth to CloudDesk Support.'; } },
  ],
  views: (ctx) => [
    { id: 'vendors', label: 'Vendors', render: () => {
      const d = ctx.get(), f = ctx.findings().filter((x) => !x.accepted);
      return `<h2>Vendors</h2><p class="sub">Every vendor that holds your data, ranked by exposure: how sensitive the data is and how much of it they hold.</p>
      <details class="help"><summary>Load your vendor list (CSV)</summary><p>Columns: <code>name, service, data, needed, records, retain_days, contract_days, evidence, scope_covers, expires, dpa, notify_hours, last_review</code>. Separate data categories with semicolons. Download the current list for a template.</p><span class="b file">Load CSV<input type="file" accept=".csv,text/csv" id="vd-imp"></span> <button class="b g" id="vd-exp">Download vendors</button></details>
      ${table([
        { k: 'name', h: 'Vendor', r: (v: Vendor) => `<b>${esc(v.name)}</b><br><span class="hint">${esc(v.service)}</span>` },
        { k: 'cats', h: 'Data held', r: (v: Vendor) => v.cats.map((c) => `<span class="pill ${v.needed.includes(c) ? (SENSITIVE.includes(c) ? 'info' : '') : 'bad'}" style="margin:0 4px 4px 0">${esc(c)}</span>`).join('') },
        { k: 'records', h: 'Records', num: true, r: (v: Vendor) => fmt(v.records) },
        { k: 'exp', h: 'Exposure', num: true, r: (v: Vendor) => `<b>${exposure(v)}</b>` },
        { k: 'ev', h: 'Evidence', r: (v: Vendor) => (v.cert.kind === 'None' ? chip('None on file', 'bad') : `${esc(v.cert.kind)}<br><span class="hint">to ${esc(v.cert.expires)}${v.cert.covers ? '' : ' · scope gap'}</span>`) },
        { k: 'st', h: 'Status', r: (v: Vendor) => { const n = f.filter((x) => x.subject === v.name).length; return n ? chip(`${n} exception${n > 1 ? 's' : ''}`, f.some((x) => x.subject === v.name && x.sev === 'High') ? 'bad' : 'warn') : chip('Clear', 'ok'); } },
      ], [...d.vendors].sort((a, b) => exposure(b) - exposure(a)))}
      <p class="hint" style="margin-top:8px">Red data categories are not needed for the service. Vendor-side checks rely on the evidence and access your contracts give you.</p>`;
    }, after: () => {
      $('#vd-exp').addEventListener('click', () => download('vendors.csv', toCSV(ctx.get().vendors.map((v) => ({ name: v.name, service: v.service, data: v.cats.join('; '), needed: v.needed.join('; '), records: v.records, retain_days: v.retainDays, contract_days: v.contractDays, evidence: v.cert.kind, scope_covers: v.cert.covers ? 'yes' : 'no', expires: v.cert.expires, dpa: v.dpa ? 'yes' : 'no', notify_hours: v.notifyHrs ?? '', last_review: v.lastReview })))));
      $<HTMLInputElement>('#vd-imp').addEventListener('change', async (e) => {
        try {
          const rows = parseCSV(await readFile(e.target as HTMLInputElement));
          if (!rows.length || !('name' in rows[0])) throw new Error('Expected a name column. Download the vendor list for a template.');
          const list = (s: string) => (s || '').split(/;\s*/).filter(Boolean);
          ctx.change(`Loaded ${rows.length} vendors from a CSV.`, (d) => { d.vendors = rows.map((r) => ({ name: r.name, service: r.service || '', cats: list(r.data), needed: list(r.needed || r.data), records: +r.records || 0, retainDays: +r.retain_days || 0, contractDays: +r.contract_days || +r.retain_days || 0, cert: { kind: (['ISO 27001', 'SOC 2 Type II', 'PCI DSS AOC'].includes(r.evidence) ? r.evidence : 'None') as Cert['kind'], scope: r.service || '', covers: /^y/i.test(r.scope_covers || ''), expires: r.expires || '' }, dpa: /^y/i.test(r.dpa || ''), notifyHrs: r.notify_hours ? +r.notify_hours : null, lastReview: r.last_review || ago(400), subChanged: false })); });
          toast(`Loaded ${rows.length} vendors and re-ran every check.`); ctx.refresh();
        } catch (err: any) { toast(err.message); }
      });
    } },
    { id: 'datamap', label: 'Data map', render: () => {
      const d = ctx.get(); const cats = [...new Set(d.vendors.flatMap((v) => v.cats))].sort((a, b) => (WEIGHT[b] ?? 2) - (WEIGHT[a] ?? 2));
      return `<h2>Data map</h2><p class="sub">Where each kind of personal data goes, and how many copies exist outside your walls. Start minimizing at the top.</p>
      <div class="row"><div class="col">${table([
        { k: 'c', h: 'Data category', r: (c: string) => `<b>${esc(c)}</b>${SENSITIVE.includes(c) ? ' ' + chip('Sensitive', 'bad') : ''}` },
        { k: 'v', h: 'Sent to', r: (c: string) => d.vendors.filter((v) => v.cats.includes(c)).map((v) => `<span class="pill ${v.needed.includes(c) ? '' : 'bad'}" style="margin:0 4px 4px 0">${esc(v.name)}</span>`).join('') },
        { k: 'n', h: 'Records out', num: true, r: (c: string) => fmt(d.vendors.filter((v) => v.cats.includes(c)).reduce((a, v) => a + v.records, 0)) },
      ], cats)}</div>
      <div class="col box"><h3 style="margin-top:0">Exposure by vendor</h3>${bars([...d.vendors].sort((a, b) => exposure(b) - exposure(a)).map((v) => ({ label: v.name, value: exposure(v), tone: v.cats.some((c) => !v.needed.includes(c)) ? 'bad' : '', note: String(exposure(v)) })))}
      <p class="hint" style="margin-top:10px">Exposure weighs each data category by sensitivity and scales with the number of records held.</p></div></div>`;
    } },
  ],
});

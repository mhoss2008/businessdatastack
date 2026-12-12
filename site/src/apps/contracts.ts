import { esc, $, $$, store, mountApp, table, kpis, chip, toast, download, toCSV, parseCSV, readFile, fmt, money } from './shared';

/* ------------------------------------------------------------------ types */
type Lic = { product: string; qty: number; used: number; unit: number };
type Clause = { id: string; title: string; text: string };
type Redline = { clause: string; from: string; to: string; note: string; status: 'Open' | 'Accepted' | 'Rejected' | 'Countered'; reviewer: string; cc?: string; counter?: string; round: number };
type Stage = 'Draft' | 'With counterparty' | 'Legal review' | 'Ready to sign' | 'Active' | 'Renewed' | 'Merged';
type Kind = 'Customer' | 'Vendor';
type Contract = {
  id: string; kind: Kind; type: 'New' | 'Renewal' | 'Amendment'; party: string; contact: string; template: string; stage: Stage;
  start: string; termMonths: number; autoRenew: boolean; noticeDays: number; upliftCap: number; paymentDays: number; liabilityMonths: number;
  requested: string[]; info: Record<string, string>; licenses: Lic[]; clauses: Clause[]; redlines: Redline[];
  parent?: string; owner: string; created: string; sent?: string; signed?: string; round: number; auto?: boolean; note?: string;
};
type State = { asOf: string; contracts: Contract[]; autoRenewals: boolean; window: number; portalSel: string; legalSel: string; log: { at: string; who: string; what: string }[] };

/* -------------------------------------------------------------- constants */
const AS_OF = '2026-12-12';
const US = 'Your Company, Inc.';
const LEGAL = 'Morgan Lee (Legal counsel)';
const FINANCE = 'Lee Chen (Controller)';
const FINANCE_CLAUSES = ['licenses', 'payment'];
const TEMPLATES = ['SaaS subscription agreement', 'Vendor software order form', 'Professional services agreement'];
const REQUEST_FIELDS = ['Legal entity name', 'Billing address', 'Signer name and title', 'Signer email', 'PO number', 'Tax ID or W-9 reference', 'Certificate of insurance reference'];

const day = 864e5;
const toDate = (d: string) => new Date(d + 'T12:00:00Z');
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: string, n: number) => iso(new Date(toDate(d).getTime() + n * day));
const addMonths = (d: string, n: number) => { const x = toDate(d); x.setUTCMonth(x.getUTCMonth() + n); return iso(x); };
const diffDays = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / day);
const longDate = (d: string) => toDate(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const shortDate = (d: string) => toDate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
function parseDate(s: string): string {
  const m = s.match(/([A-Za-z]+)\.? (\d{1,2}),? (\d{4})/);
  if (m) { const i = MONTHS.findIndex((x) => x.startsWith(m[1].toLowerCase().slice(0, 3))); if (i >= 0) return `${m[3]}-${String(i + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`; }
  const n = s.match(/\d{4}-\d{2}-\d{2}/); return n ? n[0] : '';
}

const endDate = (c: Contract) => addMonths(c.start, c.termMonths);
const noticeDate = (c: Contract) => addDays(endDate(c), -c.noticeDays);
const annual = (ls: Lic[]) => ls.reduce((a, l) => a + l.qty * l.unit, 0);
const custOf = (c: Contract) => (c.kind === 'Customer' ? c.party : US);
const provOf = (c: Contract) => (c.kind === 'Customer' ? US : c.party);

/* ------------------------------------------------------------- the paper */
const ADDON = 'Additional licenses may be added at the same unit price, prorated to the end of the current term.';
function licenseText(c: Contract) {
  if (!c.licenses.length) return 'Services are billed monthly as performed.';
  const lines = c.licenses.map((l) => `${fmt(l.qty)} × ${l.product} at $${fmt(l.unit)} per unit per year`).join('; ');
  return c.type === 'Amendment' ? `Customer purchases ${lines}, prorated to ${longDate(endDate(c))}.` : `Customer purchases ${lines}. ${ADDON}`;
}
function buildClauses(c: Contract): Clause[] {
  return [
    { id: 'parties', title: 'Parties', text: `This ${c.type === 'Amendment' ? 'amendment to the ' : ''}${c.template} is between ${custOf(c)} ("Customer") and ${provOf(c)} ("Provider").` },
    { id: 'term', title: 'Term', text: `This Agreement starts on ${longDate(c.start)} and continues for ${c.termMonths} months.` },
    { id: 'renewal', title: 'Renewal', text: c.autoRenew ? `It renews automatically for successive 12-month terms unless either party gives written notice of non-renewal at least ${c.noticeDays} days before the end of the then-current term. Renewal pricing may increase by no more than ${c.upliftCap}%.` : `It does not renew automatically. Either party should give notice at least ${c.noticeDays} days before the end of the term if it intends to renew. Renewal pricing may increase by no more than ${c.upliftCap}%.` },
    { id: 'licenses', title: 'Licenses and fees', text: licenseText(c) },
    { id: 'payment', title: 'Payment', text: `Customer pays each invoice within ${c.paymentDays} days of the invoice date. Fees are billed annually in advance.` },
    { id: 'liability', title: 'Limitation of liability', text: `Each party’s total liability is limited to the fees paid or payable in the ${c.liabilityMonths} months before the claim.` },
    { id: 'data', title: 'Data protection', text: 'Provider processes personal data only on Customer’s documented instructions and under the Data Processing Addendum.' },
    { id: 'termination', title: 'Termination', text: 'Either party may terminate for material breach that is not cured within 30 days of written notice.' },
  ];
}
const fullText = (c: Contract) => c.clauses.map((x, i) => `${i + 1}. ${x.title}. ${x.text}`).join('\n\n');

/* ------------------------------------------------------------ extraction */
type Hit = { field: string; value: string; start: number; end: number };
export function extract(text: string) {
  const hits: Hit[] = [];
  const one = (field: string, rx: RegExp, val: (m: RegExpExecArray) => string) => { const m = rx.exec(text); if (m) hits.push({ field, value: val(m), start: m.index, end: m.index + m[0].length }); return m; };
  const parties = one('Parties', /between (.+?) \(["“]?Customer["”]?\) and (.+?) \(["“]?Provider["”]?\)/i, (m) => `${m[1]} (Customer) · ${m[2]} (Provider)`);
  const start = one('Start date', /(?:starts|begins|commences|is effective) on ([A-Z][a-z]+\.? \d{1,2},? \d{4}|\d{4}-\d{2}-\d{2})/i, (m) => shortDate(parseDate(m[1]) || AS_OF));
  const term = one('Term', /(?:continues for|term of|period of) (\d+) months/i, (m) => `${m[1]} months`);
  const auto = one('Auto-renewal', /\brenews automatically\b/i, () => 'Yes');
  const notice = one('Notice period', /at least (\d+) days (?:before|prior)/i, (m) => `${m[1]} days`);
  const uplift = one('Renewal price cap', /increase by no more than (\d+(?:\.\d+)?)\s*%/i, (m) => `${m[1]}%`);
  const pay = one('Payment terms', /within (\d+) days of the invoice|\bnet (\d+)\b/i, (m) => `Net ${m[1] ?? m[2]}`);
  const liab = one('Liability cap', /in the (\d+) months before the claim/i, (m) => `${m[1]} months of fees`);
  const addon = one('Add-on pricing', /additional licenses may be added at the same unit price/i, () => 'Same unit price, prorated');
  const licenses: Lic[] = [];
  const rx = /(\d[\d,]*)\s*(?:×|x)\s*(.+?) at \$([\d,]+(?:\.\d+)?) per (?:unit|user|seat|license)(?: per year)?/gi;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(text))) {
    const l = { product: m[2].trim(), qty: +m[1].replace(/,/g, ''), unit: +m[3].replace(/,/g, ''), used: 0 };
    licenses.push(l);
    hits.push({ field: 'License', value: `${fmt(l.qty)} × ${l.product} at ${money(l.unit, 0)}/yr`, start: m.index, end: m.index + m[0].length });
  }
  return {
    hits, licenses,
    customer: parties?.[1] ?? '', provider: parties?.[2] ?? '',
    start: start ? parseDate(start[1]) : '', termMonths: term ? +term[1] : 0, autoRenew: !!auto,
    noticeDays: notice ? +notice[1] : 0, upliftCap: uplift ? +uplift[1] : 0, paymentDays: pay ? +(pay[1] ?? pay[2]) : 0,
    liabilityMonths: liab ? +liab[1] : 0, addOnSamePrice: !!addon,
  };
}
function marked(text: string, hits: Hit[]) {
  const hs = [...hits].sort((a, b) => a.start - b.start).filter((h, i, a) => i === 0 || h.start >= a[i - 1].end);
  let out = '', at = 0;
  for (const h of hs) { out += esc(text.slice(at, h.start)) + `<mark title="${esc(h.field)}">${esc(text.slice(h.start, h.end))}</mark>`; at = h.end; }
  return (out + esc(text.slice(at))).replace(/\n/g, '<br>');
}

/* ------------------------------------------------------------- redlines */
export function wdiff(a: string, b: string) {
  const A = a.split(/(\s+)/), B = b.split(/(\s+)/);
  const n = A.length, m = B.length;
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0, out = '', del = '', ins = '';
  const flush = () => { if (del) out += `<del>${esc(del)}</del>`; if (ins) out += `<ins>${esc(ins)}</ins>`; del = ins = ''; };
  while (i < n && j < m) {
    if (A[i] === B[j]) { flush(); out += esc(A[i]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) del += A[i++];
    else ins += B[j++];
  }
  while (i < n) del += A[i++];
  while (j < m) ins += B[j++];
  flush();
  return `<span class="rl">${out}</span>`;
}

/* ----------------------------------------------------------------- seed */
function mk(p: Partial<Contract> & Pick<Contract, 'id' | 'kind' | 'party' | 'contact' | 'start' | 'licenses'>): Contract {
  const c: Contract = {
    type: 'New', template: p.kind === 'Customer' ? TEMPLATES[0] : TEMPLATES[1], stage: 'Active', termMonths: 12, autoRenew: true, noticeDays: 60, upliftCap: 5,
    paymentDays: 30, liabilityMonths: 12, requested: REQUEST_FIELDS.slice(0, 5), info: {}, clauses: [], redlines: [], owner: 'Dana Ortiz (Sales ops)', created: AS_OF, round: 1, ...p,
  } as Contract;
  c.clauses = buildClauses(c);
  return c;
}
function seed(): State {
  const filled = (party: string, signer: string, email: string) => ({ 'Legal entity name': party, 'Billing address': '100 Main Street, San Diego, CA', 'Signer name and title': signer, 'Signer email': email, 'PO number': 'PO-' + (40000 + party.length * 37) });
  const s: State = {
    asOf: AS_OF, autoRenewals: true, window: 90, portalSel: 'C-2052', legalSel: 'C-2050', log: [],
    contracts: [
      mk({ id: 'C-2041', kind: 'Customer', party: 'Harbor Biologics, Inc.', contact: 'legal@harborbio.example', start: '2026-01-15', signed: '2026-01-09', created: '2026-01-02',
        licenses: [{ product: 'Platform seats', qty: 40, used: 46, unit: 1200 }, { product: 'Analytics add-on', qty: 1, used: 1, unit: 9000 }], info: filled('Harbor Biologics, Inc.', 'Ruth Adler, COO', 'radler@harborbio.example') }),
      mk({ id: 'C-2044', kind: 'Vendor', party: 'Contoso Cloud LLC', contact: 'contracts@contoso.example', start: '2026-03-01', noticeDays: 30, upliftCap: 3, signed: '2026-02-24', created: '2026-02-10', owner: 'Marcus Webb (IT manager)',
        licenses: [{ product: 'Contoso Workspace', qty: 120, used: 94, unit: 360 }, { product: 'Contoso Security', qty: 120, used: 118, unit: 96 }] }),
      mk({ id: 'C-2046', kind: 'Vendor', party: 'Atlas Data Co.', contact: 'deals@atlasdata.example', start: '2026-06-01', termMonths: 24, autoRenew: false, signed: '2026-05-28', created: '2026-05-01', owner: 'Jo Bennett (Data lead)',
        licenses: [{ product: 'Atlas Analyst seats', qty: 25, used: 21, unit: 1800 }] }),
      mk({ id: 'C-2050', kind: 'Customer', party: 'Pinecrest Health', contact: 'contracts@pinecrest.example', start: '2027-01-01', stage: 'Legal review', sent: '2026-12-03', created: '2026-12-01',
        licenses: [{ product: 'Platform seats', qty: 60, used: 0, unit: 1150 }, { product: 'Analytics add-on', qty: 1, used: 0, unit: 9000 }], info: filled('Pinecrest Health System', 'Alan Grier, CFO', 'agrier@pinecrest.example') }),
      mk({ id: 'C-2052', kind: 'Customer', party: 'Ridgeway Labs', contact: 'ops@ridgewaylabs.example', start: '2027-01-15', stage: 'With counterparty', sent: '2026-12-10', created: '2026-12-09',
        licenses: [{ product: 'Platform seats', qty: 25, used: 0, unit: 1200 }] }),
      mk({ id: 'C-2053', kind: 'Customer', party: 'Oakline Foods', contact: 'finance@oakline.example', start: '2027-01-01', stage: 'Ready to sign', sent: '2026-12-04', created: '2026-12-02',
        licenses: [{ product: 'Platform seats', qty: 15, used: 0, unit: 1200 }], info: filled('Oakline Foods LLC', 'Mia Torres, VP Operations', 'mtorres@oakline.example') }),
    ],
  };
  const pc = s.contracts.find((c) => c.id === 'C-2050')!;
  const t = (id: string) => pc.clauses.find((c) => c.id === id)!.text;
  pc.redlines = [
    { clause: 'liability', from: t('liability'), to: t('liability').replace('12 months', '24 months'), note: 'Our policy requires 24 months for vendors that handle patient data.', status: 'Open', reviewer: LEGAL, round: 1 },
    { clause: 'payment', from: t('payment'), to: t('payment').replace('within 30 days', 'within 45 days'), note: 'Our AP runs on Net 45.', status: 'Open', reviewer: LEGAL, cc: FINANCE, round: 1 },
    { clause: 'data', from: t('data'), to: t('data') + ' Provider will notify Customer of a security breach within 72 hours.', note: 'Required by our security office.', status: 'Open', reviewer: LEGAL, round: 1 },
  ];
  log(s, 'C-2050 Pinecrest Health submitted the portal with 3 changes. Routed to legal.', 'Pinecrest Health (portal)');
  autoRenew(s);
  return s;
}

/* ---------------------------------------------------------------- engine */
function log(s: State, what: string, who = 'You') { s.log.unshift({ at: new Date().toISOString(), who, what }); }
const nextId = (s: State) => 'C-' + (Math.max(...s.contracts.map((c) => +c.id.slice(2))) + 1);
const byId = (s: State, id?: string) => s.contracts.find((c) => c.id === id);
const childOf = (s: State, c: Contract, type: Contract['type']) => s.contracts.filter((x) => x.parent === c.id && x.type === type);
const live = (s: State) => s.contracts.filter((c) => c.stage === 'Active' && c.type !== 'Amendment');

function send(s: State, c: Contract, who = 'You') {
  c.stage = 'With counterparty'; c.sent = s.asOf;
  log(s, `${c.id} ${c.party} sent to the counterparty portal (${c.contact}). Requested: ${c.requested.join(', ') || 'signature only'}.`, who);
}
function portalSubmit(s: State, c: Contract, info: Record<string, string>, edits: { clause: string; to: string; note: string }[]) {
  c.info = { ...c.info, ...info };
  const changed = edits.filter((e) => e.to.trim() && e.to.trim() !== c.clauses.find((x) => x.id === e.clause)!.text.trim());
  c.round = c.round || 1;
  for (const e of changed) {
    const cl = c.clauses.find((x) => x.id === e.clause)!;
    c.redlines.push({ clause: e.clause, from: cl.text, to: e.to.trim(), note: e.note.trim(), status: 'Open', reviewer: LEGAL, cc: FINANCE_CLAUSES.includes(e.clause) ? FINANCE : undefined, round: c.round });
  }
  if (changed.length) { c.stage = 'Legal review'; s.legalSel = c.id; log(s, `${c.id} ${c.party} submitted the portal with ${changed.length} change${changed.length > 1 ? 's' : ''}. Routed to ${LEGAL}${changed.some((e) => FINANCE_CLAUSES.includes(e.clause)) ? `, with ${FINANCE} copied on commercial terms` : ''}.`, `${c.party} (portal)`); }
  else { c.stage = 'Ready to sign'; log(s, `${c.id} ${c.party} completed the portal and accepted the contract as written. Ready to sign.`, `${c.party} (portal)`); }
  return changed.length;
}
const openLines = (c: Contract) => c.redlines.filter((r) => r.round === c.round);
function finishReview(s: State, c: Contract) {
  const cur = openLines(c);
  let countered = 0;
  for (const r of cur) {
    const cl = c.clauses.find((x) => x.id === r.clause)!;
    if (r.status === 'Accepted') cl.text = r.to;
    if (r.status === 'Countered') { cl.text = r.counter || r.from; countered++; }
  }
  const sum = `${cur.filter((r) => r.status === 'Accepted').length} accepted, ${cur.filter((r) => r.status === 'Rejected').length} rejected, ${countered} countered`;
  if (countered) { c.round++; c.stage = 'With counterparty'; c.sent = s.asOf; s.portalSel = c.id; log(s, `${c.id} legal review done (${sum}). Counter-proposal sent back to ${c.party}.`, LEGAL); }
  else { c.stage = 'Ready to sign'; log(s, `${c.id} legal review done (${sum}). Ready to sign.`, LEGAL); }
}
function applyTerms(c: Contract, keepUsed: Lic[]) {
  const x = extract(fullText(c));
  if (x.start) c.start = x.start;
  if (x.termMonths) c.termMonths = x.termMonths;
  c.autoRenew = x.autoRenew;
  if (x.noticeDays) c.noticeDays = x.noticeDays;
  if (x.upliftCap) c.upliftCap = x.upliftCap;
  if (x.paymentDays) c.paymentDays = x.paymentDays;
  if (x.liabilityMonths) c.liabilityMonths = x.liabilityMonths;
  if (x.licenses.length) c.licenses = x.licenses.map((l) => ({ ...l, used: keepUsed.find((k) => k.product === l.product)?.used ?? 0 }));
  return x;
}
function sign(s: State, c: Contract) {
  const parent = byId(s, c.parent);
  const x = applyTerms(c, c.type === 'Renewal' && parent ? parent.licenses : c.licenses);
  c.stage = 'Active'; c.signed = s.asOf;
  const terms = `${c.termMonths}-month term, Net ${c.paymentDays}, liability cap ${c.liabilityMonths} months${c.autoRenew ? `, auto-renews with ${c.noticeDays} days’ notice` : ''}, ${x.licenses.length} license line${x.licenses.length === 1 ? '' : 's'}`;
  if (c.type === 'Amendment' && parent) {
    for (const l of c.licenses) {
      const pl = parent.licenses.find((p) => p.product === l.product);
      if (pl) pl.qty += l.qty; else parent.licenses.push({ ...l });
    }
    parent.clauses.find((x) => x.id === 'licenses')!.text = licenseText(parent);
    c.stage = 'Merged';
    log(s, `${c.id} signed. Added ${c.licenses.map((l) => `${l.qty} × ${l.product}`).join(', ')} to ${parent.id}; the license ledger and ${parent.id}’s order form are updated.`);
  } else {
    if (c.type === 'Renewal' && parent) parent.stage = 'Renewed';
    log(s, `${c.id} ${c.party} signed. Extracted from the signed contract: ${terms}.`);
  }
}
function proposal(c: Contract) {
  const notes: string[] = [];
  const lic = c.licenses.map((l) => {
    let qty = l.qty, unit = l.unit;
    if (c.kind === 'Customer') {
      if (l.used > l.qty) { qty = l.used; notes.push(`true-up ${l.product} ${l.qty}→${l.used}`); }
      unit = Math.round(l.unit * (1 + c.upliftCap / 100));
    } else if (l.used < l.qty) {
      const right = Math.min(l.qty, Math.ceil(l.used * 1.05));
      if (right < l.qty) { notes.push(`right-size ${l.product} ${l.qty}→${right}`); qty = right; }
    }
    return { product: l.product, qty, used: l.used, unit };
  });
  if (c.kind === 'Customer' && c.upliftCap) notes.push(`+${c.upliftCap}% price (contract cap)`);
  if (c.kind === 'Vendor') notes.push(`hold price flat (cap ${c.upliftCap}%)`);
  return { lic, notes, now: annual(c.licenses), next: annual(lic) };
}
function draftRenewal(s: State, c: Contract, who = 'You') {
  const p = proposal(c);
  const r = mk({ id: nextId(s), kind: c.kind, type: 'Renewal', party: c.party, contact: c.contact, template: c.template, stage: 'Draft', start: endDate(c), termMonths: 12, autoRenew: c.autoRenew, noticeDays: c.noticeDays, upliftCap: c.upliftCap, paymentDays: c.paymentDays, liabilityMonths: c.liabilityMonths, licenses: p.lic, parent: c.id, owner: c.owner, created: s.asOf, requested: ['Signer name and title', 'Signer email', 'PO number'], auto: who !== 'You', note: p.notes.join('; ') });
  s.contracts.push(r);
  log(s, `Drafted renewal ${r.id} for ${c.id} ${c.party}: ${p.notes.join('; ')}. ${money(p.now, 0)} → ${money(p.next, 0)} a year.`, who);
  send(s, r, who);
  return r;
}
function autoRenew(s: State) {
  if (!s.autoRenewals) return 0;
  let n = 0;
  for (const c of live(s)) {
    if (endDate(c) <= s.asOf || childOf(s, c, 'Renewal').length) continue;
    if (diffDays(s.asOf, noticeDate(c)) <= s.window) { draftRenewal(s, c, 'Renewal monitor'); n++; }
  }
  return n;
}
function addLicenses(s: State, parent: Contract, product: string, qty: number) {
  const pl = parent.licenses.find((l) => l.product === product)!;
  const end = endDate(parent), days = Math.max(1, diffDays(s.asOf, end));
  const a = mk({ id: nextId(s), kind: parent.kind, type: 'Amendment', party: parent.party, contact: parent.contact, template: parent.template, stage: 'Draft', start: s.asOf, termMonths: Math.max(1, Math.ceil(days / 30.4)), autoRenew: false, noticeDays: parent.noticeDays, upliftCap: parent.upliftCap, paymentDays: parent.paymentDays, liabilityMonths: parent.liabilityMonths, licenses: [{ product, qty, used: 0, unit: pl.unit }], parent: parent.id, owner: parent.owner, created: s.asOf, requested: ['Signer name and title', 'PO number'] });
  a.clauses.find((x) => x.id === 'term')!.text = `This amendment starts on ${longDate(s.asOf)} and ends with ${parent.id} on ${longDate(end)}.`;
  a.clauses.find((x) => x.id === 'licenses')!.text = `Customer purchases ${fmt(qty)} × ${product} at $${fmt(pl.unit)} per unit per year, prorated to ${longDate(end)}.`;
  a.clauses = a.clauses.filter((x) => ['parties', 'term', 'licenses', 'payment'].includes(x.id));
  const prorated = Math.round((qty * pl.unit * days) / 365);
  a.note = `${money(prorated, 0)} prorated for ${days} days`;
  const preAgreed = /additional licenses may be added at the same unit price/i.test(parent.clauses.find((x) => x.id === 'licenses')!.text);
  s.contracts.push(a);
  if (preAgreed) { a.stage = 'Ready to sign'; log(s, `${a.id} amendment to ${parent.id}: ${qty} × ${product} at the contracted ${money(pl.unit, 0)}/yr, ${a.note}. Pricing is pre-agreed in ${parent.id}, so no negotiation is needed. Ready to sign.`); }
  else { log(s, `${a.id} amendment to ${parent.id}: ${qty} × ${product}. ${parent.id} has no add-on pricing clause, so it goes to ${parent.party} for review.`); send(s, a); }
  return { a, prorated, preAgreed };
}

const S = store<State>('contracts_v1', seed);
const stageTone = (x: Stage) => (x === 'Active' || x === 'Merged' ? 'ok' : x === 'Ready to sign' ? 'info' : x === 'Legal review' ? 'warn' : x === 'With counterparty' ? 'plain' : x === 'Renewed' ? 'plain' : 'warn');
const kindChip = (k: Kind) => chip(k === 'Customer' ? 'Customer · we sell' : 'Vendor · we buy', k === 'Customer' ? 'info' : 'plain');

/* ----------------------------------------------------------------- views */
function nextAction(c: Contract) {
  switch (c.stage) {
    case 'Draft': return `<button class="b g" data-send="${c.id}">Send to portal</button>`;
    case 'With counterparty': return `<button class="b g" data-portal="${c.id}">Open portal</button>`;
    case 'Legal review': return `<button class="b" data-legal="${c.id}">Review redlines</button>`;
    case 'Ready to sign': return `<button class="b" data-sign="${c.id}">Mark signed</button>`;
    case 'Active': return c.licenses.length ? `<button class="b g" data-go="licenses">Licenses</button>` : '';
    default: return '';
  }
}
function wireActions() {
  $$('[data-send]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); send(s, byId(s, b.dataset.send)!); S.set(s); toast('Sent to the counterparty portal.'); app.refresh(); }));
  $$('[data-portal]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); s.portalSel = b.dataset.portal!; S.set(s); app.go('portal'); }));
  $$('[data-legal]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); s.legalSel = b.dataset.legal!; S.set(s); app.go('legal'); }));
  $$('[data-sign]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); const c = byId(s, b.dataset.sign)!; sign(s, c); S.set(s); toast(`${c.id} signed. Terms and licenses extracted.`); app.track('sign'); app.refresh(); }));
}

function vContracts() {
  const s = S.get();
  const act = live(s);
  const neg = s.contracts.filter((c) => c.stage === 'With counterparty' || c.stage === 'Legal review');
  const due = act.filter((c) => diffDays(s.asOf, endDate(c)) <= 120);
  const stages: Stage[] = ['Draft', 'With counterparty', 'Legal review', 'Ready to sign', 'Active'];
  const rows = [...s.contracts].filter((c) => c.stage !== 'Merged').sort((a, b) => stages.indexOf(a.stage) - stages.indexOf(b.stage) || b.id.localeCompare(a.id));
  return `<h2>Contracts</h2><p class="sub">Every customer and vendor contract, where it is, and what happens next. As of ${shortDate(s.asOf)}.</p>
  ${kpis([[String(act.length), 'active contracts'], [money(annual(act.filter((c) => c.kind === 'Customer').flatMap((c) => c.licenses)), 0), 'customer contract value a year', 'ok'], [money(annual(act.filter((c) => c.kind === 'Vendor').flatMap((c) => c.licenses)), 0), 'vendor license spend a year'], [String(neg.length), 'in negotiation', neg.length ? 'warn' : ''], [String(due.length), 'renewing within 120 days', due.length ? 'warn' : '']])}
  <div class="steps" style="margin-bottom:14px">${stages.map((st) => `<span class="${s.contracts.some((c) => c.stage === st) ? 'on' : ''}">${esc(st)} · ${s.contracts.filter((c) => c.stage === st).length}</span>`).join('')}</div>
  ${table([
    { k: 'id', h: 'Contract', r: (c: Contract) => `<b>${esc(c.id)}</b> ${c.type !== 'New' ? chip(c.type, 'plain') : ''}<br><span class="hint">${esc(c.party)}</span>` },
    { k: 'kind', h: 'Type', r: (c: Contract) => `${kindChip(c.kind)}<br><span class="hint">${esc(c.template)}</span>` },
    { k: 'stage', h: 'Stage', r: (c: Contract) => chip(c.stage, stageTone(c.stage) as any) + (c.stage === 'Legal review' ? `<br><span class="hint">${openLines(c).filter((r) => r.status === 'Open').length} open redlines</span>` : c.stage === 'With counterparty' && c.sent ? `<br><span class="hint">sent ${shortDate(c.sent)}${c.round > 1 ? ` · round ${c.round}` : ''}</span>` : '') },
    { k: 'v', h: 'Value a year', num: true, r: (c: Contract) => (c.licenses.length ? money(annual(c.licenses), 0) : '—') },
    { k: 'end', h: 'Term', r: (c: Contract) => `${shortDate(c.start)} – ${shortDate(endDate(c))}` },
    { k: 'a', h: 'Next', r: (c: Contract) => nextAction(c) },
  ], rows)}
  <div class="flex" style="margin-top:12px"><button class="b" data-go="request">New contract request</button><button class="b g" id="dl">Download contract list</button></div>`;
}
function afterContracts() {
  wireActions();
  $('#dl').addEventListener('click', () => { const s = S.get(); download('contracts.csv', toCSV(s.contracts.map((c) => ({ id: c.id, type: c.type, kind: c.kind, party: c.party, stage: c.stage, start: c.start, end: endDate(c), term_months: c.termMonths, auto_renew: c.autoRenew, notice_days: c.noticeDays, notice_deadline: noticeDate(c), uplift_cap_pct: c.upliftCap, payment_days: c.paymentDays, liability_months: c.liabilityMonths, annual_value: annual(c.licenses), parent: c.parent ?? '' })))); });
}

function vRequest() {
  const lic = (i: number, p = '', q = '', u = '') => `<div class="row lic" style="margin-top:6px"><input class="col" data-lp="${i}" placeholder="Product or license" value="${esc(p)}" aria-label="Product"><input class="col" data-lq="${i}" type="number" min="0" placeholder="Qty" value="${q}" aria-label="Quantity" style="max-width:110px"><input class="col" data-lu="${i}" type="number" min="0" step="1" placeholder="Unit price a year" value="${u}" aria-label="Unit price a year" style="max-width:170px"></div>`;
  return `<h2>New contract request</h2><p class="sub">Describe the deal once. The contract is drafted from your standard template, and the counterparty gets a portal link to fill in what you need and suggest changes.</p>
  <form id="req" class="box">
    <div class="row"><label class="fld col">This is a<select id="rk"><option value="Customer">Customer contract (we sell)</option><option value="Vendor">Vendor contract (we buy)</option></select></label>
    <label class="fld col">Counterparty<input id="rp" required placeholder="e.g. Ridgeway Labs"></label><label class="fld col">Contact email<input id="rc" type="email" required placeholder="contracts@example.com"></label></div>
    <div class="row" style="margin-top:8px"><label class="fld col">Template<select id="rt">${TEMPLATES.map((t) => `<option>${esc(t)}</option>`).join('')}</select></label>
    <label class="fld col">Start<input id="rs" type="date" value="${addDays(AS_OF, 20)}"></label><label class="fld col">Term (months)<input id="rm" type="number" min="1" value="12"></label></div>
    <div class="row" style="margin-top:8px"><label class="fld col">Renewal notice (days)<input id="rn" type="number" min="0" value="60"></label><label class="fld col">Renewal price cap (%)<input id="ru" type="number" min="0" step="0.5" value="5"></label>
    <label class="fld col">Payment (days)<input id="rpay" type="number" min="0" value="30"></label><label class="fld col">Liability cap (months of fees)<input id="rl" type="number" min="1" value="12"></label></div>
    <label class="flex" style="margin-top:10px"><input type="checkbox" id="ra" checked> Renews automatically</label>
    <h3>Licenses</h3><div id="lics">${lic(0, 'Platform seats', '25', '1200')}${lic(1)}${lic(2)}</div>
    <h3>Ask the counterparty for</h3><div class="flex" style="flex-wrap:wrap;gap:6px 16px">${REQUEST_FIELDS.map((f, i) => `<label class="flex"><input type="checkbox" data-rq="${esc(f)}" ${i < 5 ? 'checked' : ''}> ${esc(f)}</label>`).join('')}</div>
    <div class="flex" style="margin-top:14px"><button class="b" type="submit">Create and send to portal</button><button class="b g" type="button" id="draft">Save as draft</button></div>
  </form>`;
}
function afterRequest() {
  const make = (andSend: boolean) => {
    const v = (id: string) => $<HTMLInputElement>(id).value.trim();
    if (!v('#rp')) { toast('Add the counterparty.'); return; }
    if (!/^\S+@\S+\.\S+$/.test(v('#rc'))) { toast('Add a valid contact email.'); return; }
    const licenses: Lic[] = [0, 1, 2].map((i) => ({ product: v(`[data-lp="${i}"]`), qty: +v(`[data-lq="${i}"]`) || 0, unit: +v(`[data-lu="${i}"]`) || 0, used: 0 })).filter((l) => l.product && l.qty > 0);
    const s = S.get();
    const c = mk({ id: nextId(s), kind: v('#rk') as Kind, party: v('#rp'), contact: v('#rc'), template: v('#rt'), stage: 'Draft', start: v('#rs') || AS_OF, termMonths: +v('#rm') || 12, noticeDays: +v('#rn') || 0, upliftCap: +v('#ru') || 0, paymentDays: +v('#rpay') || 30, liabilityMonths: +v('#rl') || 12, autoRenew: $<HTMLInputElement>('#ra').checked, licenses, owner: 'You', created: s.asOf, requested: $$<HTMLInputElement>('[data-rq]').filter((x) => x.checked).map((x) => x.dataset.rq!) });
    s.contracts.push(c);
    log(s, `Created contract request ${c.id} for ${c.party} from the ${c.template} template.`);
    if (andSend) { send(s, c); s.portalSel = c.id; }
    S.set(s); app.track('request', { send: andSend });
    toast(andSend ? `${c.id} sent. Open the portal to see what ${c.party} sees.` : `${c.id} saved as a draft.`);
    app.go(andSend ? 'portal' : 'contracts');
  };
  $<HTMLFormElement>('#req').addEventListener('submit', (e) => { e.preventDefault(); make(true); });
  $('#draft').addEventListener('click', () => make(false));
}

function vPortal() {
  const s = S.get();
  const list = s.contracts.filter((c) => c.stage === 'With counterparty');
  const c = byId(s, s.portalSel) && byId(s, s.portalSel)!.stage === 'With counterparty' ? byId(s, s.portalSel)! : list[0];
  if (!c) return `<h2>Counterparty portal</h2><p class="sub">Nothing is waiting on a counterparty.</p><button class="b" data-go="request">New contract request</button>`;
  const prev = c.redlines.filter((r) => r.round === c.round - 1 && r.status === 'Countered').map((r) => r.clause);
  return `<h2>Counterparty portal</h2><p class="sub">What the customer or vendor sees at their secure link. They fill in what you asked for, and can suggest changes to any clause as a redline.</p>
  <div class="flex" style="margin-bottom:12px"><label class="fld">Viewing the portal for <select id="psel">${list.map((x) => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.id)} · ${esc(x.party)}${x.type !== 'New' ? ` (${x.type.toLowerCase()})` : ''}</option>`).join('')}</select></label></div>
  <div class="box portal"><div class="flex"><b style="font-size:17px">${esc(c.party)}</b>${chip(c.type === 'New' ? c.template : `${c.type}: ${c.template}`, 'plain')}<span class="spacer"></span><span class="hint">From ${esc(US)}${c.round > 1 ? ` · round ${c.round}` : ''}</span></div>
    ${c.note ? `<p class="hint" style="margin:6px 0 0">${esc(c.note)}</p>` : ''}
    <h3>1. Information we need from you</h3>
    ${c.requested.length ? `<div class="row" style="flex-wrap:wrap">${c.requested.map((f) => `<label class="fld col" style="min-width:220px">${esc(f)}<input data-info="${esc(f)}" value="${esc(c.info[f] ?? '')}"></label>`).join('')}</div>` : '<p class="hint">Nothing requested.</p>'}
    <h3>2. Review the contract</h3><p class="hint" style="margin-top:-4px">Use “Suggest a change” to redline any clause. Your changes go to their legal team.</p>
    ${c.clauses.map((cl, i) => `<div class="clause ${prev.includes(cl.id) ? 'changed' : ''}" data-cl="${cl.id}"><div class="flex"><h4>${i + 1}. ${esc(cl.title)}</h4>${prev.includes(cl.id) ? chip('Counter-proposal from their legal team', 'warn') : ''}<span class="spacer"></span><button type="button" class="linkbtn" data-redline="${cl.id}">Suggest a change</button></div>
      <p class="ct">${esc(cl.text)}</p>
      <div class="rlbox" hidden><textarea data-edit="${cl.id}" rows="3" aria-label="Your wording for ${esc(cl.title)}">${esc(cl.text)}</textarea><input data-note="${cl.id}" placeholder="Why? (optional)" aria-label="Reason"><div class="pv" id="pv-${cl.id}"></div></div></div>`).join('')}
    <div class="flex" style="margin-top:14px"><button class="b" id="psub">Accept and submit</button><span class="hint" id="pcount"></span></div>
  </div>`;
}
function afterPortal() {
  const s = S.get();
  $('#psel')?.addEventListener('change', (e) => { const st = S.get(); st.portalSel = (e.target as HTMLSelectElement).value; S.set(st); app.refresh(); });
  const btn = $('#psub'); if (!btn) return;
  const c = byId(s, $<HTMLSelectElement>('#psel').value)!;
  const count = () => {
    const n = $$<HTMLTextAreaElement>('[data-edit]').filter((t) => !t.closest<HTMLElement>('.rlbox')!.hidden && t.value.trim() !== c.clauses.find((x) => x.id === t.dataset.edit)!.text.trim()).length;
    btn.textContent = n ? `Submit with ${n} suggested change${n > 1 ? 's' : ''}` : 'Accept and submit';
    $('#pcount').textContent = n ? 'Changes go to their legal team for review.' : '';
  };
  $$('[data-redline]').forEach((b) => b.addEventListener('click', () => {
    const box = b.closest<HTMLElement>('.clause')!.querySelector<HTMLElement>('.rlbox')!;
    box.hidden = !box.hidden; b.textContent = box.hidden ? 'Suggest a change' : 'Cancel change';
    if (!box.hidden) box.querySelector('textarea')!.focus(); count();
  }));
  $$<HTMLTextAreaElement>('[data-edit]').forEach((t) => t.addEventListener('input', () => {
    const orig = c.clauses.find((x) => x.id === t.dataset.edit)!.text;
    $(`#pv-${t.dataset.edit}`).innerHTML = t.value.trim() !== orig.trim() ? wdiff(orig, t.value) : '';
    t.closest('.clause')!.classList.toggle('changed', t.value.trim() !== orig.trim()); count();
  }));
  btn.addEventListener('click', () => {
    const info = Object.fromEntries($$<HTMLInputElement>('[data-info]').map((i) => [i.dataset.info!, i.value.trim()]));
    const missing = Object.entries(info).filter(([, v]) => !v).map(([k]) => k);
    if (missing.length) { toast(`Fill in: ${missing.join(', ')}.`); return; }
    const edits = $$<HTMLTextAreaElement>('[data-edit]').filter((t) => !t.closest<HTMLElement>('.rlbox')!.hidden).map((t) => ({ clause: t.dataset.edit!, to: t.value, note: $<HTMLInputElement>(`[data-note="${t.dataset.edit}"]`).value }));
    const st = S.get(); const cc = byId(st, c.id)!;
    const n = portalSubmit(st, cc, info, edits); S.set(st); app.track('portal_submit', { redlines: n });
    toast(n ? `${n} change${n > 1 ? 's' : ''} routed to legal.` : `${cc.id} is ready to sign.`);
    app.go(n ? 'legal' : 'contracts');
  });
}

function vLegal() {
  const s = S.get();
  const list = s.contracts.filter((c) => c.stage === 'Legal review');
  const c = list.find((x) => x.id === s.legalSel) ?? list[0];
  const rules = `<div class="box"><h3 style="margin-top:0">Routing</h3>${table([{ k: 'c', h: 'Clause changed' }, { k: 'r', h: 'Goes to' }], [{ c: 'Any clause', r: LEGAL }, { c: 'Licenses and fees, Payment', r: `${LEGAL}, with ${FINANCE} copied` }])}</div>`;
  if (!c) return `<h2>Legal review</h2><p class="sub">No redlines are waiting. When a counterparty suggests changes in the portal, they show up here.</p>${rules}`;
  const cur = openLines(c);
  const left = cur.filter((r) => r.status === 'Open').length;
  return `<h2>Legal review</h2><p class="sub">Changes the counterparty suggested in the portal, as redlines against your standard wording. Accept, reject or counter each one.</p>
  <div class="flex" style="margin-bottom:12px">${list.map((x) => `<button class="b ${x.id === c.id ? '' : 'g'}" data-lsel="${x.id}">${esc(x.id)} · ${esc(x.party)}</button>`).join('')}</div>
  <div class="box"><div class="flex"><b>${esc(c.id)} ${esc(c.party)}</b>${kindChip(c.kind)}${chip(`${cur.length} change${cur.length === 1 ? '' : 's'} · round ${c.round}`, 'warn')}<span class="spacer"></span><span class="hint">${c.licenses.length ? money(annual(c.licenses), 0) + ' a year' : ''}</span></div></div>
  ${cur.map((r, i) => { const cl = c.clauses.find((x) => x.id === r.clause)!; return `<div class="box redline" data-ri="${i}">
    <div class="flex"><b>${esc(cl.title)}</b>${chip(r.reviewer, 'info')}${r.cc ? chip(`${r.cc} copied`, 'plain') : ''}<span class="spacer"></span>${r.status === 'Open' ? '' : chip(r.status, r.status === 'Accepted' ? 'ok' : r.status === 'Rejected' ? 'bad' : 'warn')}</div>
    <p class="ct">${wdiff(r.from, r.to)}</p>
    ${r.note ? `<p class="hint" style="margin:0 0 10px">${esc(c.party)}: “${esc(r.note)}”</p>` : ''}
    ${r.status === 'Countered' ? `<p class="ct" style="margin-top:0"><span class="hint">Your counter: </span>${wdiff(r.from, r.counter || r.from)}</p>` : ''}
    <div class="flex"><button class="b g" data-dec="Accepted">Accept</button><button class="b g" data-dec="Rejected">Reject</button><button class="b g" data-counter>Counter</button></div>
    <div class="ctrbox" hidden style="margin-top:10px"><textarea rows="3" aria-label="Counter wording">${esc(r.counter || r.to)}</textarea><div class="flex" style="margin-top:6px"><button class="b" data-ctrsave>Save counter</button></div></div>
  </div>`; }).join('')}
  <div class="flex" style="margin:14px 0"><button class="b" id="finish" ${left ? 'disabled' : ''}>Finish review</button><span class="hint">${left ? `${left} change${left > 1 ? 's' : ''} still to decide.` : 'Accepted changes go into the contract. Counters go back to the counterparty; otherwise it moves to signature.'}</span></div>
  ${rules}`;
}
function afterLegal() {
  const s = S.get();
  $$('[data-lsel]').forEach((b) => b.addEventListener('click', () => { const st = S.get(); st.legalSel = b.dataset.lsel!; S.set(st); app.refresh(); }));
  const c = s.contracts.filter((x) => x.stage === 'Legal review').find((x) => x.id === s.legalSel) ?? s.contracts.find((x) => x.stage === 'Legal review');
  if (!c) return;
  const upd = (i: number, f: (r: Redline) => void) => { const st = S.get(); const cc = byId(st, c.id)!; const r = openLines(cc)[i]; f(r); log(st, `${cc.id} ${cc.clauses.find((x) => x.id === r.clause)!.title}: ${r.status.toLowerCase()}.`, LEGAL); S.set(st); app.refresh(); };
  $$<HTMLElement>('.redline').forEach((box) => {
    const i = +box.dataset.ri!;
    box.querySelectorAll<HTMLElement>('[data-dec]').forEach((b) => b.addEventListener('click', () => upd(i, (r) => { r.status = b.dataset.dec as any; })));
    box.querySelector('[data-counter]')!.addEventListener('click', () => { const x = box.querySelector<HTMLElement>('.ctrbox')!; x.hidden = !x.hidden; });
    box.querySelector('[data-ctrsave]')!.addEventListener('click', () => { const v = box.querySelector('textarea')!.value.trim(); upd(i, (r) => { r.status = 'Countered'; r.counter = v; }); });
  });
  $('#finish').addEventListener('click', () => { const st = S.get(); const cc = byId(st, c.id)!; finishReview(st, cc); S.set(st); app.track('legal_finish'); toast(cc.stage === 'Ready to sign' ? `${cc.id} is ready to sign.` : `Counter-proposal sent to ${cc.party}.`); app.go(cc.stage === 'Ready to sign' ? 'contracts' : 'portal'); });
}

function vLicenses() {
  const s = S.get();
  const act = live(s).filter((c) => c.licenses.length);
  const lines = act.flatMap((c) => c.licenses.map((l, i) => ({ c, l, i })));
  const vend = lines.filter((x) => x.c.kind === 'Vendor'), cust = lines.filter((x) => x.c.kind === 'Customer');
  const unused = vend.reduce((a, x) => a + Math.max(0, x.l.qty - x.l.used), 0);
  const unusedCost = vend.reduce((a, x) => a + Math.max(0, x.l.qty - x.l.used) * x.l.unit, 0);
  const over = cust.reduce((a, x) => a + Math.max(0, x.l.used - x.l.qty), 0);
  const overVal = cust.reduce((a, x) => a + Math.max(0, x.l.used - x.l.qty) * x.l.unit, 0);
  const pending = s.contracts.filter((c) => c.type === 'Amendment' && c.stage !== 'Merged');
  return `<h2>Licenses</h2><p class="sub">Every license line on every active contract, extracted from the signed paper: quantity, unit price, annual cost and term, next to actual usage.</p>
  ${kpis([[money(annual(vend.map((x) => x.l)), 0), 'vendor license spend a year'], [`${fmt(unused)} seats`, `unused, ${money(unusedCost, 0)} a year`, unused ? 'warn' : 'ok'], [money(annual(cust.map((x) => x.l)), 0), 'customer license revenue a year', 'ok'], [`${fmt(over)} seats`, `over contract, ${money(overVal, 0)} to true up`, over ? 'warn' : 'ok']])}
  ${table([
    { k: 'c', h: 'Contract', r: (x: any) => `<b>${esc(x.c.id)}</b><br><span class="hint">${esc(x.c.party)}</span>` },
    { k: 'p', h: 'License', r: (x: any) => `${esc(x.l.product)}<br>${kindChip(x.c.kind)}` },
    { k: 'q', h: 'Contracted', num: true, r: (x: any) => fmt(x.l.qty) },
    { k: 'u', h: 'In use', num: true, r: (x: any) => fmt(x.l.used) },
    { k: 'ut', h: 'Use', r: (x: any) => { const pct = x.l.qty ? (x.l.used / x.l.qty) * 100 : 0; const tone = pct > 100 ? (x.c.kind === 'Customer' ? '#D97706' : '#DC2626') : pct < 85 && x.c.kind === 'Vendor' ? '#D97706' : 'var(--accent)'; return `<div class="bar" style="width:120px"><i style="width:${Math.min(100, pct)}%;background:${tone}"></i></div><span class="hint">${fmt(pct)}%${pct > 100 ? (x.c.kind === 'Customer' ? ' · true-up due' : ' · over') : pct < 85 && x.c.kind === 'Vendor' ? ' · right-size at renewal' : ''}</span>`; } },
    { k: 'pr', h: 'Unit a year', num: true, r: (x: any) => money(x.l.unit, 0) },
    { k: 'a', h: 'Annual', num: true, r: (x: any) => money(x.l.qty * x.l.unit, 0) },
    { k: 'e', h: 'Term ends', r: (x: any) => shortDate(endDate(x.c)) },
  ], lines)}
  <div class="row" style="margin-top:14px"><div class="col box"><h3 style="margin-top:0">Add licenses</h3>
    <label class="fld">License<select id="al">${lines.map((x) => `<option value="${x.c.id}|${esc(x.l.product)}">${esc(x.c.id)} · ${esc(x.c.party)} · ${esc(x.l.product)}</option>`).join('')}</select></label>
    <label class="fld" style="margin-top:8px">How many more<input id="aq" type="number" min="1" value="10"></label>
    <p class="hint" id="aprev" style="margin:10px 0"></p><button class="b" id="addl">Create amendment</button></div>
  <div class="col box"><h3 style="margin-top:0">Usage</h3><p class="hint" style="margin-top:0">Load seat counts from your admin consoles or SSO as a CSV with columns contract, product, used.</p>
    <label class="file"><input type="file" id="uf" accept=".csv,text/csv">Load usage CSV</label> <button class="b g" id="dlu">Download license ledger</button>
    ${pending.length ? `<h3>Amendments in progress</h3>${pending.map((a) => `<p class="flex" style="margin:6px 0"><b>${esc(a.id)}</b> ${esc(a.licenses.map((l) => `${l.qty} × ${l.product}`).join(', '))} ${chip(a.stage, stageTone(a.stage) as any)} ${a.stage === 'Ready to sign' ? `<button class="b g" data-sign="${a.id}">Mark signed</button>` : ''}</p>`).join('')}` : ''}</div></div>`;
}
function afterLicenses() {
  wireActions();
  const sel = $<HTMLSelectElement>('#al'); if (!sel) return;
  const prev = () => {
    const s = S.get(); const [id, product] = sel.value.split('|'); const c = byId(s, id)!; const l = c.licenses.find((x) => x.product === product)!;
    const q = +$<HTMLInputElement>('#aq').value || 0; const days = Math.max(1, diffDays(s.asOf, endDate(c)));
    const pre = /additional licenses may be added at the same unit price/i.test(c.clauses.find((x) => x.id === 'licenses')!.text);
    $('#aprev').innerHTML = `${esc(id)} sets ${money(l.unit, 0)} per unit a year. ${q} more, prorated for ${days} days to ${shortDate(endDate(c))}: <b>${money(Math.round((q * l.unit * days) / 365), 0)}</b>. ${pre ? 'Pricing is pre-agreed in the contract, so the amendment goes straight to signature.' : 'The contract has no add-on pricing, so the amendment goes to the counterparty.'}`;
  };
  sel.addEventListener('change', prev); $('#aq').addEventListener('input', prev); prev();
  $('#addl').addEventListener('click', () => { const s = S.get(); const [id, product] = sel.value.split('|'); const q = +$<HTMLInputElement>('#aq').value || 0; if (q < 1) { toast('Enter a quantity.'); return; } const r = addLicenses(s, byId(s, id)!, product, q); S.set(s); app.track('add_licenses'); toast(`${r.a.id} created${r.preAgreed ? ' and ready to sign' : ' and sent to the counterparty'}.`); app.refresh(); });
  $('#dlu').addEventListener('click', () => { const s = S.get(); download('license-ledger.csv', toCSV(live(s).flatMap((c) => c.licenses.map((l) => ({ contract: c.id, party: c.party, kind: c.kind, product: l.product, contracted: l.qty, used: l.used, unit_price_year: l.unit, annual: l.qty * l.unit, term_end: endDate(c) }))))); });
  $<HTMLInputElement>('#uf').addEventListener('change', async (e) => {
    try {
      const rows = parseCSV(await readFile(e.target as HTMLInputElement)); const s = S.get(); let n = 0;
      for (const r of rows) { const c = byId(s, r.contract); const l = c?.licenses.find((x) => x.product.toLowerCase() === (r.product ?? '').toLowerCase()); if (l && r.used !== '' && Number.isFinite(+r.used)) { l.used = +r.used; n++; } }
      log(s, `Loaded usage for ${n} license line${n === 1 ? '' : 's'}.`); S.set(s); toast(n ? `Updated ${n} license lines.` : 'No matching contract and product rows found.'); app.refresh();
    } catch (err: any) { toast(err.message || 'Could not read that file.'); }
  });
}

function vRenewals() {
  const s = S.get();
  const act = live(s).sort((a, b) => noticeDate(a).localeCompare(noticeDate(b)));
  return `<h2>Renewals</h2><p class="sub">Every active contract by its notice deadline, with a renewal proposal built from the contract terms and actual usage: true-ups for customers, right-sizing for vendors.</p>
  <div class="box"><div class="flex"><b>Renewal monitor</b>${s.autoRenewals ? chip('On', 'ok') : chip('Off', 'warn')}<span class="hint">Draft the renewal and send it to the counterparty when a notice deadline is within</span><select id="rw" aria-label="Days before notice deadline">${[30, 60, 90, 120].map((d) => `<option value="${d}" ${d === s.window ? 'selected' : ''}>${d} days</option>`).join('')}</select><span class="spacer"></span><button class="b g" id="rtog">${s.autoRenewals ? 'Turn off' : 'Turn on'}</button><button class="b" id="rscan">Check renewals now</button></div></div>
  ${table([
    { k: 'c', h: 'Contract', r: (c: Contract) => `<b>${esc(c.id)}</b><br><span class="hint">${esc(c.party)}</span>` },
    { k: 'k', h: 'Type', r: (c: Contract) => kindChip(c.kind) + `<br><span class="hint">${c.autoRenew ? 'Auto-renews' : 'Manual renewal'}</span>` },
    { k: 'e', h: 'Ends', r: (c: Contract) => shortDate(endDate(c)) },
    { k: 'n', h: 'Notice deadline', r: (c: Contract) => { const d = diffDays(s.asOf, noticeDate(c)); return `${shortDate(noticeDate(c))}<br>${d < 0 ? chip(c.autoRenew ? 'Passed · renews automatically' : 'Passed', 'bad') : chip(`In ${d} days`, d <= s.window ? 'warn' : 'plain')}`; } },
    { k: 'p', h: 'Proposed', r: (c: Contract) => { const p = proposal(c); const d = p.next - p.now; return `${money(p.now, 0)} → <b>${money(p.next, 0)}</b> <span class="hint">${d === 0 ? '' : `(${d > 0 ? '+' : '−'}${money(Math.abs(d), 0)})`}</span><br><span class="hint">${esc(p.notes.join('; '))}</span>`; } },
    { k: 'r', h: 'Renewal', r: (c: Contract) => { const r = childOf(s, c, 'Renewal')[0]; return r ? `${esc(r.id)} ${chip(r.stage, stageTone(r.stage) as any)}${r.auto ? '<br><span class="hint">drafted automatically</span>' : ''}` : `<button class="b g" data-ren="${c.id}">Draft renewal</button>`; } },
  ], act)}`;
}
function afterRenewals() {
  $('#rtog').addEventListener('click', () => { const s = S.get(); s.autoRenewals = !s.autoRenewals; log(s, `Renewal monitor turned ${s.autoRenewals ? 'on' : 'off'}.`); S.set(s); app.refresh(); });
  $('#rw').addEventListener('change', (e) => { const s = S.get(); s.window = +(e.target as HTMLSelectElement).value; S.set(s); app.refresh(); });
  $('#rscan').addEventListener('click', () => { const s = S.get(); if (!s.autoRenewals) { toast('Turn the renewal monitor on first.'); return; } const n = autoRenew(s); S.set(s); toast(n ? `Drafted ${n} renewal${n > 1 ? 's' : ''}.` : 'No new renewals due in the window.'); app.refresh(); });
  $$('[data-ren]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); const r = draftRenewal(s, byId(s, b.dataset.ren)!); S.set(s); toast(`${r.id} drafted and sent to the portal.`); app.refresh(); }));
}

let exText = '';
function vExtract() {
  const s = S.get();
  const src = live(s)[0];
  if (!exText) exText = src ? fullText(src) : '';
  const x = extract(exText);
  return `<h2>Extract terms</h2><p class="sub">Terms, dates and license lines are read from the contract itself, so the ledger and renewal dates always match the paper. Paste a contract, load a text file, or pick one of yours.</p>
  <div class="flex" style="margin-bottom:10px"><label class="fld">Load<select id="xs"><option value="">Choose a contract…</option>${s.contracts.filter((c) => c.stage !== 'Merged').map((c) => `<option value="${c.id}">${esc(c.id)} · ${esc(c.party)}</option>`).join('')}</select></label><label class="file"><input type="file" id="xf" accept=".txt,text/plain">Load a .txt contract</label></div>
  <div class="row"><div class="col"><textarea id="xt" class="prose-ta" rows="16" aria-label="Contract text">${esc(exText)}</textarea><div class="flex" style="margin-top:8px"><button class="b" id="xgo">Extract terms</button></div></div>
  <div class="col">${table([{ k: 'field', h: 'Found' }, { k: 'value', h: 'Value' }], x.hits, 'No terms found yet.')}
    ${x.licenses.length ? `<p style="margin:10px 0 0">${kpis([[money(annual(x.licenses), 0), 'annual license value'], [String(x.licenses.length), 'license lines']])}</p>` : ''}
    <div class="flex" style="margin-top:10px"><label class="fld">This is a<select id="xk"><option value="Customer">Customer contract</option><option value="Vendor">Vendor contract</option></select></label><button class="b g" id="xadd" ${x.start && x.termMonths ? '' : 'disabled'}>Add as an active contract</button></div></div></div>
  <div class="box" style="margin-top:14px"><h3 style="margin-top:0">Where each term came from</h3><p class="ct">${marked(exText, x.hits)}</p></div>
  <p class="hint">This early-access app reads standard contract wording with pattern rules. The production version uses an AI model on PDF and Word contracts and asks a person to confirm each value before it reaches the ledger.</p>`;
}
function afterExtract() {
  const s = S.get();
  $('#xgo').addEventListener('click', () => { exText = $<HTMLTextAreaElement>('#xt').value; app.track('extract'); app.refresh(); });
  $('#xs').addEventListener('change', (e) => { const c = byId(S.get(), (e.target as HTMLSelectElement).value); if (c) { exText = fullText(c); app.refresh(); } });
  $<HTMLInputElement>('#xf').addEventListener('change', async (e) => { try { exText = await readFile(e.target as HTMLInputElement); app.refresh(); } catch (err: any) { toast(err.message || 'Could not read that file.'); } });
  $('#xadd').addEventListener('click', () => {
    const x = extract(exText); const kind = $<HTMLSelectElement>('#xk').value as Kind;
    const party = (kind === 'Customer' ? x.customer : x.provider) || 'Unnamed counterparty';
    const st = S.get();
    const c = mk({ id: nextId(st), kind, party, contact: '', start: x.start, termMonths: x.termMonths, autoRenew: x.autoRenew, noticeDays: x.noticeDays, upliftCap: x.upliftCap, paymentDays: x.paymentDays || 30, liabilityMonths: x.liabilityMonths || 12, licenses: x.licenses, signed: s.asOf, owner: 'You', created: s.asOf });
    st.contracts.push(c); log(st, `Added ${c.id} ${c.party} from extracted terms: ${x.hits.length} terms, ${x.licenses.length} license lines.`); S.set(st);
    toast(`${c.id} added. Its licenses are in the ledger.`); app.go('licenses');
  });
}

function vActivity() {
  const s = S.get();
  return `<h2>Activity</h2><p class="sub">Every request, portal submission, legal decision, signature and renewal, in order.</p>
  ${table([{ k: 'at', h: 'When', r: (r: any) => esc(new Date(r.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) }, { k: 'who', h: 'Who' }, { k: 'what', h: 'What' }], s.log)}
  <button class="b g" id="dla" style="margin-top:12px">Download activity</button>`;
}

export { S as contractsStore, byId, openLines, finishReview, sign, addLicenses, send, live, endDate, noticeDate, proposal, annual, mk, nextId, log as contractLog, childOf, longDate, shortDate };
export type { Contract };
const app = mountApp({
  product: 'automated-contracts',
  views: [
    { id: 'contracts', label: 'Contracts', render: vContracts, after: afterContracts },
    { id: 'request', label: 'New request', render: vRequest, after: afterRequest },
    { id: 'portal', label: 'Counterparty portal', render: vPortal, after: afterPortal },
    { id: 'legal', label: 'Legal review', render: vLegal, after: afterLegal },
    { id: 'licenses', label: 'Licenses', render: vLicenses, after: afterLicenses },
    { id: 'renewals', label: 'Renewals', render: vRenewals, after: afterRenewals },
    { id: 'extract', label: 'Extract terms', render: vExtract, after: afterExtract },
    { id: 'activity', label: 'Activity', render: vActivity, after: () => $('#dla').addEventListener('click', () => download('contract-activity.csv', toCSV(S.get().log))) },
  ],
  onReset: () => { S.reset(); exText = ''; },
});

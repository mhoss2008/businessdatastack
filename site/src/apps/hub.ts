// BDS Assistant: one Microsoft Teams bot over the product engines (Modern AP, Access Governance,
// Automated Contracts, 3-Day Close). It reads and writes the same records as each web app.
import { store, money, fmt, toast } from './shared';
import { renderTeams, wireTeams, say, sayCard, heard, closeCards, type TeamsState, type TCard, type Persona } from './teams';
import * as AP from './ap';
import * as AC from './access';
import * as CT from './contracts';
import * as CL from './close';

type Req = { id: string; user: string; who: string; system: string; permission: string; env: string; sensitive: boolean; stage: 'manager' | 'security' | 'granted' | 'denied'; manager: string };
type Hub = TeamsState & { reqs: Req[]; close: { day: number; done: Record<string, string> }; seen: string[]; log: { at: string; who: string; what: string }[] };

export const BOT = 'BDS Assistant';
const BASE: Persona[] = [
  { name: 'Taylor Reed', role: 'Sales rep' },
  { name: 'Jo Bennett', role: 'Sales and marketing director' },
  { name: 'Priya Shah', role: 'Engineering director' },
  { name: 'Marcus Webb', role: 'IT manager' },
  { name: 'Lee Chen', role: 'Controller' },
  { name: 'Alex Kim', role: 'Accountant' },
  { name: 'Avery Long', role: 'CFO' },
  { name: 'Morgan Lee', role: 'Legal counsel' },
  { name: 'Quinn Hart', role: 'IT security' },
];
const H = store<Hub>('hub_v1', () => ({ persona: 'Jo Bennett', msgs: [], reqs: [], close: { day: 0, done: {} }, seen: [], log: [] }));
export const hubStore = H;
const short = (k: string) => k.replace(/ \(.*\)$/, '');
const has = (h: Hub, n: string) => BASE.some((p) => p.name === n) || h.msgs.some((m) => m.chat === n);
function personas(h: Hub): Persona[] {
  const extra = [...new Set(h.msgs.map((m) => m.chat))].filter((c) => !BASE.some((p) => p.name === c));
  return [...BASE, ...extra.map((name) => ({ name, role: AP.PEOPLE.find((x) => short(x) === name)?.replace(/^.*\((.*)\)$/, '$1') ?? 'approver' }))];
}
const hlog = (h: Hub, what: string, who: string) => h.log.unshift({ at: new Date().toISOString(), who, what });
const once = (h: Hub, key: string) => (h.seen.includes(key) ? false : (h.seen.push(key), true));
const MANAGER: Record<string, string> = { Sales: 'Jo Bennett', Finance: 'Lee Chen' };
const managerOf = (dept: string) => MANAGER[dept] ?? 'Marcus Webb';
const CLOSE_OWNER = (o: string) => (o === 'Controller' ? 'Lee Chen' : o === 'CFO' ? 'Avery Long' : 'Alex Kim');
const ownerOf = (c: CT.Contract) => { const o = short(c.owner); return BASE.some((p) => p.name === o) ? o : c.kind === 'Customer' ? 'Jo Bennett' : 'Lee Chen'; };

/* ================================================================ sync */
/** Make sure every open item has a card in the right person's chat, and close cards for items decided elsewhere. */
function sync(h: Hub) {
  const ap = AP.apStore.get(), ct = CT.contractsStore.get(), ac = AC.accessStore.get();
  // Modern AP: approvals
  for (const p of ap.pos.filter((x) => x.status === 'Pending approval' && x.reviewer)) {
    if (!h.msgs.some((m) => m.card?.actions?.some((a) => a.act === 'po-approve' && a.arg === p.id))) sayCard(h, short(p.reviewer!), poCard(p));
  }
  for (const p of ap.pos.filter((x) => x.status !== 'Pending approval' && x.status !== 'Draft')) closeCards(h, (a) => a.arg === p.id && a.act.startsWith('po-'), p.status === 'Rejected' ? 'Rejected' : 'Approved and issued');
  // Contracts: redlines to legal, finish, signature, renewals
  for (const c of ct.contracts) {
    if (c.stage === 'Legal review') {
      CT.openLines(c).forEach((r, i) => {
        if (r.status === 'Open' && !h.msgs.some((m) => m.card?.actions?.some((a) => a.act === 'rl-accept' && a.arg === `${c.id}|${c.round}|${i}`))) {
          const cl = c.clauses.find((x) => x.id === r.clause)!;
          sayCard(h, 'Morgan Lee', { tone: 'info', title: `Redline: ${c.party} · ${cl.title}`, sub: `${c.id} · round ${c.round}${r.cc ? ` · ${short(r.cc)} copied` : ''}`, html: CT.wdiff(r.from, r.to), text: r.note ? `${c.party}: “${r.note}”` : undefined, actions: [{ label: 'Accept', act: 'rl-accept', arg: `${c.id}|${c.round}|${i}`, style: 'primary' }, { label: 'Reject', act: 'rl-reject', arg: `${c.id}|${c.round}|${i}` }] });
        }
      });
      if (CT.openLines(c).every((r) => r.status !== 'Open') && once(h, `fin:${c.id}:${c.round}`)) sayCard(h, 'Morgan Lee', { title: `${c.id} ${c.party}: every change decided`, text: 'Accepted changes go into the contract. If nothing was countered, it moves to signature.', actions: [{ label: 'Finish review', act: 'ct-finish', arg: c.id, style: 'primary' }] });
    } else closeCards(h, (a) => (a.act.startsWith('rl-') && a.arg.startsWith(c.id + '|')) || (a.act === 'ct-finish' && a.arg === c.id), 'Review finished');
    if (c.stage === 'Ready to sign' && once(h, `sign:${c.id}`)) {
      sayCard(h, ownerOf(c), { tone: 'ok', title: `${c.id} ${c.party} is ready to sign`, sub: `${c.type === 'Amendment' ? 'Amendment' : c.template} · ${c.licenses.length ? money(CT.annual(c.licenses), 0) + ' a year' : ''}`, facts: c.licenses.map((l) => [l.product, `${fmt(l.qty)} × ${money(l.unit, 0)}/yr`] as [string, string]), actions: [{ label: 'Send for e-signature', act: 'ct-sign', arg: c.id, style: 'primary' }] });
    }
    if (c.stage !== 'Ready to sign') closeCards(h, (a) => a.act === 'ct-sign' && a.arg === c.id, c.stage === 'Active' || c.stage === 'Merged' ? 'Signed' : c.stage);
    if (c.type === 'Renewal' && c.auto && once(h, `ren:${c.id}`)) {
      const parent = CT.byId(ct, c.parent)!;
      sayCard(h, ownerOf(parent), { tone: 'alert', title: `Renewal drafted: ${parent.party}`, sub: `${parent.id} ends ${CT.shortDate(CT.endDate(parent))} · notice deadline ${CT.shortDate(CT.noticeDate(parent))}`, facts: [['Proposal', c.note ?? ''], ['Annual value', `${money(CT.annual(parent.licenses), 0)} → ${money(CT.annual(c.licenses), 0)}`], ['Status', `${c.id} sent to ${parent.party}’s portal`]], actions: [{ label: 'Open renewals', act: 'open', arg: '/products/automated-contracts/app/#renewals' }] });
    }
  }
  // Access: quarterly review items and leavers
  const a = AC.analyze(ac);
  for (const g of a.excess.filter((x) => AC.SENSITIVE.test(x.permission))) {
    const u = ac.users.find((x) => x.id === g.user)!; const k = AC.key(g);
    if (once(h, `ar:${k}`)) sayCard(h, managerOf(u.dept), { tone: 'alert', title: `Access review: ${u.name}`, sub: `${u.title} · ${u.dept}`, facts: [['System', g.system], ['Access', `${g.permission} (${g.env})`], ['Finding', g.why]], text: 'Keep it as an approved exception, or revoke it in every system.', actions: [{ label: 'Revoke', act: 'ar-revoke', arg: k, style: 'danger' }, { label: 'Keep as exception', act: 'ar-keep', arg: k }] });
  }
  for (const u of ac.users.filter((x) => x.status === 'Terminated')) {
    const gs = ac.grants.filter((g) => g.user === u.id);
    if (gs.length && once(h, `lv:${u.id}`)) sayCard(h, 'Quinn Hart', { tone: 'alert', title: `Leaver still has access: ${u.name}`, sub: `${u.title} · marked as left in HR`, facts: gs.map((g) => [g.system, `${g.permission} (${g.env})`] as [string, string]), actions: [{ label: 'Remove all access', act: 'lv-remove', arg: u.id, style: 'danger' }] });
    if (!gs.length) closeCards(h, (x) => x.act === 'lv-remove' && x.arg === u.id, 'All access removed');
  }
  for (const m of h.msgs) for (const x of m.card?.actions ?? []) if ((x.act === 'ar-keep' || x.act === 'ar-revoke') && !m.card!.done && (!ac.grants.some((g) => AC.key(g) === x.arg) || ac.exceptions[x.arg])) m.card!.done = ac.exceptions[x.arg] ? 'Kept as an approved exception' : 'Revoked';
  // 3-Day Close
  if (h.close.day === 0 && once(h, 'close-start')) {
    const t = closeTotals();
    sayCard(h, 'Lee Chen', { title: 'December close is ready to start', sub: `${t.steps} steps · ${t.auto} run automatically · planned close: day ${t.days}`, text: 'I’ll run the automated steps, post each person’s steps to them here on the right day, and keep you posted.', actions: [{ label: 'Start the close', act: 'cl-start', style: 'primary' }] });
  }
  // welcomes
  for (const p of personas(h)) if (!h.msgs.some((m) => m.chat === p.name)) say(h, p.name, welcome(p.name));
}

function welcome(name: string) {
  if (name === 'Taylor Reed') return 'Hi Taylor. I’m BDS Assistant. Ask me for access to a system, to buy something, or to set up or extend a customer contract. Approvals happen here in Teams, and I’ll tell you when things are done.';
  if (name === 'Morgan Lee') return 'Hi Morgan. Redlines from customers and vendors come to you here, clause by clause.';
  if (name === 'Lee Chen') return 'Hi Lee. Month-end close, finance approvals and access reviews for your team come to you here.';
  if (name === 'Quinn Hart') return 'Hi Quinn. Sensitive access requests and leaver alerts come to you here.';
  return `Hi ${name.split(' ')[0]}. Requests and approvals for you show up here. Type “help” to see what I can do.`;
}

/* ================================================================ Modern AP */
function poCard(p: AP.PO): TCard {
  const ap = AP.apStore.get(); const parent = ap.pos.find((x) => x.id === p.parent); const pr = parent ? AP.project(ap, parent) : null;
  return p.auto && parent && pr
    ? { tone: 'alert', title: `Budget alert: ${parent.id} runs out in ${pr.daysLeft} days`, sub: `${parent.vendor} · ${parent.desc}`, facts: [['Spent', `${money(pr.used, 0)} of ${money(parent.amount, 0)}`], ['Burn rate', `${money(pr.perDay * 30, 0)} a month`], ['Runs out', `${AP.fmtDate(pr.runOut)}, before ${AP.fmtDate(parent.end)}`], ['Follow-on drafted', `${p.id} · ${money(p.amount, 0)}`], ['Coded to', `${p.cc} ${AP.CC[p.cc] ?? ''}`]], actions: [{ label: 'Approve follow-on', act: 'po-approve', arg: p.id, style: 'primary' }, { label: 'Reject', act: 'po-reject', arg: p.id }] }
    : { tone: 'info', title: `Approval needed: ${p.id} · ${money(p.amount, 0)}`, sub: `${p.vendor} · requested by ${short(p.createdBy)}`, facts: [['For', p.desc], ['Cost center', `${p.cc} ${AP.CC[p.cc] ?? ''}`], ['Term', `${AP.fmtDate(p.start)} to ${AP.fmtDate(p.end)}`], ['Why you', p.note?.replace(/^Routed to .*? by rule: /, 'Rule: ') ?? '']], actions: [{ label: 'Approve', act: 'po-approve', arg: p.id, style: 'primary' }, { label: 'Reject', act: 'po-reject', arg: p.id }] };
}
function purchase(h: Hub, me: string, text: string) {
  const ap = AP.apStore.get(); const r = AP.parseRequest(text);
  if (!r.vendor && !r.amount) return false;
  const months = r.months || 1;
  const p: AP.PO = { id: AP.nextPo(ap), vendor: r.vendor || AP.VENDORS[0].name, desc: r.desc, cc: r.cc || 'OPS-400', category: r.category, amount: r.amount, start: ap.asOf, end: AP.addDays(ap.asOf, Math.round(months * 30.4)), invoices: [], status: 'Draft', createdBy: me, createdAt: ap.asOf };
  const prior = ap.pos.find((x) => x.vendor === p.vendor && x.status === 'Open'); if (prior) p.parent = prior.id;
  ap.pos.push(p); const rt = AP.route(ap, p);
  AP.apLog(ap, `${BOT} drafted ${p.id} in Teams for ${me}: “${text.slice(0, 80)}”.`, BOT); AP.apStore.set(ap);
  sayCard(h, me, { title: `Draft ${p.id} · ${money(p.amount, 0)}`, sub: p.vendor, facts: [['For', p.desc], ['Amount', `${money(p.amount, 0)}${r.months ? ` over ${months} month${months > 1 ? 's' : ''}` : ''}`], ['Cost center', `${p.cc} ${AP.CC[p.cc] ?? ''}`], ['Term', `${AP.fmtDate(p.start)} to ${AP.fmtDate(p.end)}`], ...(prior ? [['Linked to', `${prior.id} (open PO with this vendor)`] as [string, string]] : []), ['Approver', `${short(rt.reviewer)} (${rt.why})`]], actions: [{ label: 'Submit for approval', act: 'po-submit', arg: p.id, style: 'primary' }, { label: 'Discard', act: 'po-discard', arg: p.id }] }, 'Here’s the PO I drafted. Check it and submit.');
  return true;
}
function budgets(h: Hub, me: string) {
  const ap = AP.apStore.get();
  const rows = ap.pos.filter((p) => p.status === 'Open').map((p) => ({ p, pr: AP.project(ap, p) })).filter((x) => x.pr.short).sort((a, b) => a.pr.daysLeft - b.pr.daysLeft);
  sayCard(h, me, { tone: 'alert', title: `${rows.length} PO${rows.length === 1 ? '' : 's'} will run out before their end date`, facts: rows.map((x) => [x.p.id, `${x.p.vendor} · runs out ${AP.fmtDate(x.pr.runOut)} (${x.pr.daysLeft} days)`]) });
}

/* ================================================================ Access */
const SYS_RX: [string, RegExp][] = [['Salesforce', /sales ?force|\bsfdc\b|\bcrm\b/i], ['Microsoft Entra', /\bentra\b|azure|active directory|\bsso\b/i], ['ERP', /\berp\b|netsuite|acumatica/i], ['Jira', /\bjira\b/i], ['QMS', /\bqms\b|quality system/i], ['Banking portal', /\bbank/i]];
function accessRequest(h: Hub, me: string, text: string) {
  const sys = SYS_RX.find(([, rx]) => rx.test(text))?.[0];
  if (!sys) { say(h, me, 'Which system? I can request access to Salesforce, Microsoft Entra, the ERP, Jira, the QMS or the banking portal.'); return; }
  const ac = AC.accessStore.get();
  const cat = [...new Map([...ac.roles.flatMap((r) => r.perms), ...ac.grants.map((g) => ({ system: g.system, permission: g.permission, env: g.env }))].filter((p) => p.system === sys).map((p) => [`${p.permission}|${p.env}`, p])).values()];
  const words = text.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !['need', 'access', 'want', 'please', 'the', 'and', 'for', 'can', 'get'].includes(w));
  const scored = cat.map((p) => ({ p, s: words.filter((w) => p.permission.toLowerCase().includes(w)).length + (/sandbox/i.test(text) === (p.env === 'Sandbox') ? 0.1 : 0) })).sort((a, b) => b.s - a.s);
  if (scored[0]?.s >= 1 || cat.length === 1) return pickAccess(h, me, scored[0].p);
  sayCard(h, me, { title: `Which ${sys} access do you need?`, actions: scored.slice(0, 5).map(({ p }) => ({ label: `${p.permission}${p.env !== 'Production' ? ` (${p.env})` : ''}`, act: 'ac-pick', arg: `${p.system}|${p.permission}|${p.env}` })) });
}
function pickAccess(h: Hub, me: string, p: AC.Perm) {
  const ac = AC.accessStore.get(); const u = ac.users.find((x) => x.name === me && x.status === 'Active');
  if (!u) { say(h, me, 'I can’t find you in the access inventory, so I can’t raise this one.'); return; }
  if (ac.grants.some((g) => g.user === u.id && AC.same(g, p))) { say(h, me, `You already have ${p.system}: ${p.permission}.`); return; }
  const role = AC.roleOf(ac, u); const inRole = !!role?.perms.some((x) => AC.same(x, p)); const sensitive = AC.SENSITIVE.test(p.permission);
  if (inRole) {
    ac.grants.push({ user: u.id, ...p }); AC.accessStore.set(ac); AC.accessLog(`Granted ${p.system}: ${p.permission} to ${u.name} through ${BOT}: part of the ${role!.name} role.`, BOT);
    sayCard(h, me, { tone: 'ok', title: `Granted: ${p.system} · ${p.permission}`, text: `It’s part of your role (${role!.name}), so no approval was needed. It may take a few minutes to appear.` }); return;
  }
  const r: Req = { id: 'AR-' + (100 + h.reqs.length + 1), user: u.id, who: me, ...p, sensitive, stage: 'manager', manager: managerOf(u.dept) };
  h.reqs.push(r);
  sayCard(h, me, { title: `Request ${r.id}: ${p.system} · ${p.permission}`, sub: `${p.env}${role ? ` · not part of your role (${role.name})` : ''}`, facts: [['Approvals', sensitive ? `${r.manager}, then IT security` : r.manager]], done: `Sent to ${r.manager}` });
  sayCard(h, r.manager, reqCard(ac, r, 'manager'));
  hlog(h, `${me} requested ${p.system}: ${p.permission} (${r.id}).`, me);
}
function reqCard(ac: ReturnType<typeof AC.accessStore.get>, r: Req, stage: 'manager' | 'security'): TCard {
  const u = ac.users.find((x) => x.id === r.user)!; const role = AC.roleOf(ac, u);
  return { tone: r.sensitive ? 'alert' : 'info', title: `Access request ${r.id} from ${u.name}`, sub: `${u.title} · ${u.dept}${stage === 'security' ? ` · approved by ${r.manager}` : ''}`, facts: [['System', r.system], ['Access', `${r.permission} (${r.env})`], ['Role check', role ? `Outside the ${role.name} role` : 'No role defined'], ['Risk', r.sensitive ? 'Sensitive: needs IT security too' : 'Standard']], actions: [{ label: 'Approve', act: 'ac-approve', arg: r.id, style: 'primary' }, { label: 'Deny', act: 'ac-deny', arg: r.id }] };
}

/* ================================================================ Contracts */
function contractIntent(h: Hub, me: string, text: string) {
  const ct = CT.contractsStore.get();
  const add = text.match(/add (\d+)\s+(?:more\s+)?(.+?)\s+(?:to|for|on)\s+(.+)/i);
  if (add) {
    const target = add[3].toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ')[0];
    const c = CT.live(ct).find((x) => x.party.toLowerCase().includes(target) && x.licenses.length);
    if (!c) { say(h, me, `I couldn’t find an active contract for “${add[3]}”.`); return true; }
    const want = add[2].toLowerCase();
    const l = c.licenses.find((x) => want.split(/\s+/).some((w) => w.length > 2 && x.product.toLowerCase().includes(w.replace(/s$/, '')))) ?? c.licenses[0];
    const r = CT.addLicenses(ct, c, l.product, +add[1]); CT.contractsStore.set(ct);
    sayCard(h, me, { tone: r.preAgreed ? 'ok' : 'info', title: `Amendment ${r.a.id}: ${add[1]} × ${l.product}`, sub: `${c.id} ${c.party}`, facts: [['Price', `${money(l.unit, 0)} per unit a year (contracted)`], ['Prorated to', `${CT.shortDate(CT.endDate(c))}: ${money(r.prorated, 0)}`], ['Next', r.preAgreed ? 'Pricing is pre-agreed in the contract, so it goes straight to signature' : `Sent to ${c.party} to review`]], done: r.preAgreed ? undefined : 'Sent to the counterparty' });
    hlog(h, `${me} added ${add[1]} × ${l.product} to ${c.id} (${r.a.id}).`, me);
    return true;
  }
  const nw = text.match(/(?:new )?(?:contract|order form|agreement)\s+(?:for|with)\s+([^,]+?)(?:,|\s+for\s+|\s*$)/i);
  if (nw) {
    const lic = text.match(/(\d+)\s+(.+?)\s+at\s+\$?([\d,]+)/i);
    const party = nw[1].trim();
    const c = CT.mk({ id: CT.nextId(ct), kind: 'Customer', party, contact: `contracts@${party.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example`, stage: 'Draft', start: AP.addDays(ct.asOf, 20), licenses: lic ? [{ product: lic[2].replace(/\s+seats?$/i, ' seats').trim(), qty: +lic[1], unit: +lic[3].replace(/,/g, ''), used: 0 }] : [{ product: 'Platform seats', qty: 10, unit: 1200, used: 0 }], owner: me, created: ct.asOf });
    ct.contracts.push(c); CT.contractLog(ct, `${me} created ${c.id} for ${c.party} in Teams.`, me); CT.send(ct, c, BOT); ct.portalSel = c.id; CT.contractsStore.set(ct);
    sayCard(h, me, { tone: 'ok', title: `${c.id} sent to ${c.party}`, sub: `${c.template} · ${money(CT.annual(c.licenses), 0)} a year`, facts: [...c.licenses.map((l) => [l.product, `${fmt(l.qty)} × ${money(l.unit, 0)}/yr`] as [string, string]), ['Collecting', c.requested.join(', ')]], text: 'They get a portal link to fill in their details and suggest changes. Any redlines go to legal; I’ll tell you when it’s ready to sign.', actions: [{ label: 'See their portal', act: 'open', arg: '/products/automated-contracts/app/#portal' }] });
    return true;
  }
  if (/renew/i.test(text)) {
    const rows = CT.live(ct).sort((a, b) => CT.noticeDate(a).localeCompare(CT.noticeDate(b)));
    sayCard(h, me, { title: 'Upcoming renewals', facts: rows.map((c) => [`${c.id} ${c.party}`, `ends ${CT.shortDate(CT.endDate(c))} · notice by ${CT.shortDate(CT.noticeDate(c))}${CT.childOf(ct, c, 'Renewal').length ? ' · renewal drafted' : ''}`]) });
    return true;
  }
  return false;
}

/* ================================================================ 3-Day Close */
function closeModel() {
  const st = CL.closeStore.get(); const auto = { ...st, automated: true }; const sch = CL.schedule(auto);
  const human = (x: CL.Step) => !x.on || x.kind === 'Assisted' || x.kind === 'Review only';
  return { steps: st.steps, sch, human, days: Math.max(...st.steps.map((x) => sch.get(x.id) ?? 0)) };
}
function closeTotals() { const m = closeModel(); return { steps: m.steps.length, auto: m.steps.filter((x) => !m.human(x)).length, days: m.days }; }
function runDay(h: Hub) {
  const m = closeModel(); const d = h.close.day; const autoDone: string[] = [];
  for (const x of m.steps) {
    const day = m.sch.get(x.id) ?? 0; if (day > d || h.close.done[x.id]) continue;
    if (!m.human(x) || day === 0) { h.close.done[x.id] = 'Automated'; autoDone.push(x.id); continue; }
    if (!h.msgs.some((mm) => mm.card?.actions?.some((a) => a.arg === x.id && a.act.startsWith('cl-')))) {
      const review = x.kind === 'Review only';
      sayCard(h, CLOSE_OWNER(x.owner), { tone: review ? 'info' : undefined, title: `Close day ${d}: ${x.name}`, sub: `${x.id} · ${x.cat} · ${x.system}`, text: review ? 'Ready for your review and sign-off.' : `Prepared automatically: ${x.method.toLowerCase()}. Check it and mark it done.`, actions: [{ label: review ? 'Approve' : 'Mark done', act: review ? 'cl-approve' : 'cl-done', arg: x.id, style: 'primary' }, { label: 'Open the checklist', act: 'open', arg: '/products/three-day-close/app/#checklist' }] });
    }
  }
  closeStatus(h, 'Lee Chen', autoDone.length);
}
function closeStatus(h: Hub, to: string, justAuto = 0) {
  const m = closeModel(); const d = h.close.day;
  if (d === 0) { say(h, to, 'The December close hasn’t started yet.'); return; }
  const done = m.steps.filter((x) => h.close.done[x.id]).length;
  const waiting = m.steps.filter((x) => !h.close.done[x.id] && (m.sch.get(x.id) ?? 0) <= d);
  const all = done === m.steps.length;
  sayCard(h, to, { tone: all ? 'ok' : 'info', title: all ? `December is closed. Day ${d}.` : `December close · day ${d} of ${m.days}`, facts: [['Done', `${done} of ${m.steps.length} steps`], ...(justAuto ? [['Ran automatically today', String(justAuto)] as [string, string]] : []), ['Waiting on people', waiting.length ? waiting.map((x) => `${x.id} (${CLOSE_OWNER(x.owner)})`).join(', ') : 'Nothing']], actions: !all && d < m.days && to === 'Lee Chen' ? [{ label: `Start day ${d + 1}`, act: 'cl-next', style: 'primary' }] : undefined });
}

/* ================================================================ dispatch */
function onSend(text: string) {
  const h = H.get(); const me = h.persona; heard(h, me, text);
  if (/^(help|hi|hello|what can you do)\b/i.test(text)) say(h, me, 'I can: request access (“I need Jira access”), buy things (“Brightline Marketing campaign, $12,500 for two months”), set up or extend customer contracts (“Add 10 Platform seats to Harbor”, “New contract for Acme Labs, 20 Platform seats at $1,200”), show renewals, budgets and the close status (“close status”). Approvals come to the right person here.');
  else if (/\bclose\b/i.test(text) && !/contract/i.test(text)) closeStatus(h, me);
  else if (/approval|pending|waiting|my tasks/i.test(text)) { const n = h.msgs.filter((m) => m.chat === me && m.card?.actions?.length && !m.card.done).length; say(h, me, n ? `You have ${n} item${n > 1 ? 's' : ''} waiting above.` : 'Nothing is waiting for you.'); }
  else if (/budget|run(ning)? out|\bburn/i.test(text)) budgets(h, me);
  else if (/\baccess\b|permission|grant me|log ?in to|\bsso\b/i.test(text)) accessRequest(h, me, text);
  else if (contractIntent(h, me, text)) { /* handled */ }
  else if (!purchase(h, me, text)) say(h, me, 'I didn’t catch that. Type “help” for examples.');
  sync(h); H.set(h); refresh();
}
function onAction(act: string, arg: string, msgId: string) {
  const h = H.get(); const me = h.persona; const m = h.msgs.find((x) => x.id === msgId); const done = (t: string) => { if (m?.card) m.card.done = t; };
  if (act === 'open') { window.open(arg, '_blank', 'noopener'); return; }
  // Modern AP
  if (act.startsWith('po-')) {
    const ap = AP.apStore.get(); const p = ap.pos.find((x) => x.id === arg);
    if (!p) done('No longer available');
    else if (act === 'po-discard') { ap.pos = ap.pos.filter((x) => x.id !== p.id); done('Discarded'); }
    else if (act === 'po-submit') { AP.submit(ap, p, me); done(`Submitted to ${short(p.reviewer!)}`); say(h, me, `${p.id} is with ${short(p.reviewer!)}. I’ll message you here when it’s decided.`); }
    else if (p.status !== 'Pending approval') done(`Already ${p.status.toLowerCase()}`);
    else {
      const ok = act === 'po-approve'; p.status = ok ? 'Open' : 'Rejected';
      AP.apLog(ap, `${p.id} ${ok ? 'approved' : 'rejected'} by ${me} in Teams.`, me); if (ok) AP.apLog(ap, `${p.id} issued to ${p.vendor}.`, 'System');
      closeCards(h, (a) => a.arg === p.id && a.act.startsWith('po-'), ok ? `Approved by ${me}. ${p.id} issued to ${p.vendor}.` : `Rejected by ${me}`);
      const who = short(p.createdBy); if (has(h, who) && who !== me) say(h, who, `${p.id} (${p.vendor}, ${money(p.amount, 0)}) was ${ok ? `approved by ${me} and issued to the vendor` : `rejected by ${me}`}.`);
      if (ok && p.auto && p.parent) say(h, me, `Done. Invoices for ${p.parent} beyond its budget will match to ${p.id} instead of going on hold.`);
    }
    AP.apStore.set(ap);
  }
  // Access
  if (act === 'ac-pick') { const [system, permission, env] = arg.split('|'); done(`${system}: ${permission}`); pickAccess(h, me, { system, permission, env }); }
  if (act === 'ac-approve' || act === 'ac-deny') {
    const r = h.reqs.find((x) => x.id === arg); const ac = AC.accessStore.get();
    if (!r || r.stage === 'granted' || r.stage === 'denied') done('Already decided');
    else if (act === 'ac-deny') { r.stage = 'denied'; done(`Denied by ${me}`); say(h, r.who, `${r.id} (${r.system}: ${r.permission}) was denied by ${me}.`); AC.accessLog(`${r.id} denied by ${me} in Teams.`, me); }
    else if (r.stage === 'manager' && r.sensitive) { r.stage = 'security'; done(`Approved by ${me}. Sent to IT security.`); sayCard(h, 'Quinn Hart', reqCard(ac, r, 'security')); AC.accessLog(`${r.id} approved by ${me} (manager) in Teams; sent to IT security.`, me); }
    else {
      r.stage = 'granted'; const g = { user: r.user, system: r.system, permission: r.permission, env: r.env };
      ac.grants.push(g); ac.exceptions[AC.key(g)] = new Date().toISOString(); AC.accessStore.set(ac);
      AC.accessLog(`Granted ${r.system}: ${r.permission} to ${r.who} after approval by ${r.sensitive ? `${r.manager} and ${me}` : me} in Teams (${r.id}). Recorded as an approved exception.`, me);
      done(`Approved by ${me}. Access granted.`);
      sayCard(h, r.who, { tone: 'ok', title: `Granted: ${r.system} · ${r.permission}`, text: `Approved by ${r.sensitive ? `${r.manager} and ${me}` : me}. It’s recorded as an approved exception and will come up in the next access review.` });
    }
  }
  if (act === 'ar-keep' || act === 'ar-revoke') {
    const ac = AC.accessStore.get(); const g = ac.grants.find((x) => AC.key(x) === arg);
    if (!g) done('Already removed');
    else if (act === 'ar-keep') { ac.exceptions[arg] = new Date().toISOString(); AC.accessStore.set(ac); AC.accessLog(`Access review in Teams: ${me} kept ${AC.uname(ac, g.user)}’s ${g.system}: ${g.permission} as an exception.`, me); done(`Kept by ${me} as an approved exception`); }
    else { ac.grants = ac.grants.filter((x) => AC.key(x) !== arg); AC.accessStore.set(ac); AC.accessLog(`Access review in Teams: ${me} revoked ${AC.uname(ac, g.user)}’s ${g.system}: ${g.permission}.`, me); done(`Revoked by ${me}`); }
  }
  if (act === 'lv-remove') {
    const ac = AC.accessStore.get(); const u = ac.users.find((x) => x.id === arg)!; const gs = ac.grants.filter((g) => g.user === arg);
    ac.grants = ac.grants.filter((g) => g.user !== arg); AC.accessStore.set(ac);
    AC.accessLog(`Offboarded ${u.name} from Teams: ${gs.length} grants removed across ${new Set(gs.map((g) => g.system)).size} systems.`, me);
    done(`Removed ${gs.length} grants across ${new Set(gs.map((g) => g.system)).size} systems`);
  }
  // Contracts
  if (act === 'rl-accept' || act === 'rl-reject') {
    const ct = CT.contractsStore.get(); const [cid, round, i] = arg.split('|'); const c = CT.byId(ct, cid);
    const r = c && +round === c.round ? CT.openLines(c)[+i] : undefined;
    if (!c || !r || r.status !== 'Open') done('Already decided');
    else { r.status = act === 'rl-accept' ? 'Accepted' : 'Rejected'; CT.contractLog(ct, `${c.id} ${c.clauses.find((x) => x.id === r.clause)!.title}: ${r.status.toLowerCase()} by ${me} in Teams.`, me); done(`${r.status} by ${me}`); CT.contractsStore.set(ct); }
  }
  if (act === 'ct-finish') {
    const ct = CT.contractsStore.get(); const c = CT.byId(ct, arg);
    if (!c || c.stage !== 'Legal review') done('Already finished');
    else { CT.finishReview(ct, c); CT.contractsStore.set(ct); done((c.stage as string) === 'Ready to sign' ? 'Finished. Ready to sign.' : 'Finished. Counter-proposal sent.'); say(h, ownerOf(c), (c.stage as string) === 'Ready to sign' ? `Legal finished reviewing ${c.party}’s changes.` : `Legal sent a counter-proposal to ${c.party}.`); }
  }
  if (act === 'ct-sign') {
    const ct = CT.contractsStore.get(); const c = CT.byId(ct, arg);
    if (!c || c.stage !== 'Ready to sign') done('Already signed');
    else {
      CT.sign(ct, c); CT.contractsStore.set(ct); done('Sent for e-signature and signed');
      sayCard(h, me, { tone: 'ok', title: `${c.id} ${c.party} signed`, sub: 'Terms extracted from the signed contract', facts: c.type === 'Amendment' ? [['Added', c.licenses.map((l) => `${l.qty} × ${l.product}`).join(', ')], ['Ledger', `${c.parent} license ledger updated`]] : [['Term', `${CT.shortDate(c.start)} – ${CT.shortDate(CT.endDate(c))}`], ['Payment', `Net ${c.paymentDays}`], ['Liability cap', `${c.liabilityMonths} months of fees`], ['Renewal', c.autoRenew ? `Automatic, ${c.noticeDays} days’ notice, price cap ${c.upliftCap}%` : 'Manual'], ...c.licenses.map((l) => [l.product, `${fmt(l.qty)} × ${money(l.unit, 0)}/yr`] as [string, string])] });
    }
  }
  // Close
  if (act === 'cl-start' || act === 'cl-next') { const mm = closeModel(); if (act === 'cl-start' && h.close.day > 0) done('Already started'); else { h.close.day = Math.min(mm.days, h.close.day + 1); done(act === 'cl-start' ? 'Close started' : `Day ${h.close.day} started`); hlog(h, `Close day ${h.close.day} started by ${me}.`, me); runDay(h); } }
  if (act === 'cl-done' || act === 'cl-approve') {
    if (h.close.done[arg]) done('Already done');
    else {
      h.close.done[arg] = me; done(act === 'cl-approve' ? `Approved by ${me}` : `Done · ${me}`);
      hlog(h, `${arg} ${act === 'cl-approve' ? 'approved' : 'marked done'} by ${me} in Teams.`, me);
      const mm = closeModel();
      const left = mm.steps.filter((x) => !h.close.done[x.id] && (mm.sch.get(x.id) ?? 0) <= h.close.day);
      if (!left.length) {
        if (mm.steps.every((x) => h.close.done[x.id])) { if (once(h, 'closed')) { closeStatus(h, 'Lee Chen'); say(h, 'Avery Long', `December is closed, on day ${h.close.day}. The reporting package is ready.`); } }
        else if (once(h, `daydone:${h.close.day}`)) closeStatus(h, 'Lee Chen');
      }
    }
  }
  sync(h); H.set(h); refresh();
}

/* ================================================================ mount */
let slot: HTMLElement | null = null; let focus = '';
const SUGS: Record<string, string[]> = {
  'modern-ap': ['3 more months of Northwind contract engineering at $16k a month', 'Brightline Marketing campaign, $12,500 for two months', 'budgets'],
  'access-governance': ['I need Jira access', 'I need wire approver access to the banking portal', 'I need Salesforce reports access'],
  'automated-contracts': ['Add 10 Platform seats to Harbor', 'New contract for Acme Labs, 20 Platform seats at $1,200', 'renewals'],
  '': ['I need Jira access', 'Brightline Marketing campaign, $12,500 for two months', 'Add 10 Platform seats to Harbor', 'close status'],
};
function suggestions(me: string) {
  if (me === 'Taylor Reed') return SUGS[focus] ?? SUGS[''];
  if (['Lee Chen', 'Alex Kim', 'Avery Long'].includes(me)) return ['close status', 'approvals', 'budgets'];
  if (me === 'Morgan Lee') return ['approvals', 'renewals'];
  return ['approvals', 'help'];
}
function render() {
  const h = H.get(); sync(h); H.set(h);
  return renderTeams({ bot: BOT, botSub: 'Your operations assistant', personas: personas(h), t: h, placeholder: 'Ask for access, a PO, a contract change, or “help”', others: ['Finance team', 'Sales leadership', 'IT operations'], suggestions: suggestions(h.persona) });
}
function refresh() {
  if (!slot) return;
  slot.innerHTML = render();
  wireTeams({ onSend, onAction, onPersona: (name) => { const h = H.get(); h.persona = name; H.set(h); refresh(); } });
}
const START: Record<string, string> = { 'modern-ap': 'Priya Shah', 'access-governance': 'Quinn Hart' };
export function mountTeams(el: HTMLElement, f = '') { slot = el; focus = f; if (START[f]) { const h = H.get(); h.persona = START[f]; H.set(h); } refresh(); }
export function hubActivity() {
  const ap = AP.apStore.get().log.filter((x) => /Teams|BDS Assistant/.test(x.what + x.who)).map((x) => ({ ...x, module: 'Modern AP' }));
  const ac = AC.accessStore.get().audit.filter((x) => /Teams|BDS Assistant/.test(x.what + x.who)).map((x) => ({ ...x, module: 'Access Governance' }));
  const ct = CT.contractsStore.get().log.filter((x) => /Teams/.test(x.what + x.who)).map((x) => ({ ...x, module: 'Automated Contracts' }));
  const hb = H.get().log.map((x) => ({ ...x, module: /Close/.test(x.what) || /^[A-Z]\d\d /.test(x.what) ? '3-Day Close' : 'BDS Assistant' }));
  return [...ap, ...ac, ...ct, ...hb].sort((a: any, b: any) => String(b.at ?? '').localeCompare(String(a.at ?? '')));
}
export function hubCounts() {
  const h = H.get(); const ap = AP.apStore.get(); const ct = CT.contractsStore.get(); const ac = AC.accessStore.get();
  return {
    ap: ap.pos.filter((p) => p.status === 'Pending approval').length,
    access: h.reqs.filter((r) => r.stage === 'manager' || r.stage === 'security').length + AC.analyze(ac).excess.filter((g) => AC.SENSITIVE.test(g.permission)).length,
    contracts: ct.contracts.filter((c) => c.stage === 'Legal review' || c.stage === 'Ready to sign').length,
    close: h.close.day ? `${Object.keys(h.close.done).length} of ${CL.closeStore.get().steps.length} steps done, day ${h.close.day}` : 'Not started',
  };
}
export function resetAll() { H.reset(); AP.apStore.reset(); AC.accessStore.reset(); CT.contractsStore.reset(); CL.closeStore.reset(); }
void toast;

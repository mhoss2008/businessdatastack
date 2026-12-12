import { $, esc, mountApp, table, kpis, chip, download, toCSV } from './shared';
import { mountTeams, hubActivity, hubCounts, resetAll, BOT } from './hub';

const MODULES = [
  { name: 'Modern AP', slug: 'modern-ap', does: 'PO requests in plain language, approvals routed by rule, budget run-out alerts with drafted follow-on POs.', try: '“Brightline Marketing campaign, $12,500 for two months” as Taylor, then approve as Jo Bennett.' },
  { name: 'Access Governance', slug: 'access-governance', does: 'Access requests checked against the role, manager and IT security approvals, access review decisions, leaver clean-up.', try: '“I need wire approver access to the banking portal” as Taylor, then approve as Jo Bennett and Quinn Hart.' },
  { name: 'Automated Contracts', slug: 'automated-contracts', does: 'New contracts sent to the counterparty portal, redlines to legal clause by clause, e-signature, renewals and license additions.', try: 'Accept or reject Pinecrest Health’s redlines as Morgan Lee, then sign as Jo Bennett.' },
  { name: '3-Day Close', slug: 'three-day-close', does: 'Automated steps run on schedule; each person gets their close steps on the right day; the controller sees status and moves the close forward.', try: 'Start the close as Lee Chen, mark steps done as Alex Kim, approve as Lee and Avery Long.' },
];
const app = mountApp({
  product: 'teams-assistant',
  onReset: () => resetAll(),
  views: [
    { id: 'teams', label: 'Microsoft Teams', render: () => `<h2>${esc(BOT)} in Microsoft Teams</h2><p class="sub">One bot for requests, approvals and tasks across the business. Switch “Viewing Teams as” to work as each person: requests start with Taylor, and approvals land with whoever the rules pick.</p><div id="tslot"></div>`, after: () => mountTeams($('#tslot')) },
    { id: 'connected', label: 'What it connects to', render: () => {
      const c = hubCounts();
      return `<h2>What it connects to</h2><p class="sub">${esc(BOT)} works on the same records as each product. Anything approved in Teams shows up in the product, and anything raised in a product reaches the right person in Teams.</p>
      ${kpis([[String(c.ap), 'PO approvals open'], [String(c.access), 'access items to decide'], [String(c.contracts), 'contracts with legal or at signature'], [esc(c.close), 'December close']])}
      ${table([{ k: 'name', h: 'Product', r: (m) => `<b>${esc(m.name)}</b>` }, { k: 'does', h: 'In Teams' }, { k: 'try', h: 'Try it' }, { k: 'l', h: '', r: (m) => `<a class="linkbtn" href="/products/${m.slug}/app/" target="_blank" rel="noopener">Open the app ↗</a>` }], MODULES)}
      <div class="box" style="margin-top:14px"><h3 style="margin-top:0">Why Teams</h3><p style="margin:0">${chip('Compliance', 'ok')} every decision is recorded with who, when and why. ${chip('Speed', 'info')} approvals happen where people already are. ${chip('Quality', 'plain')} structured cards instead of free-text email.</p></div>`;
    } },
    { id: 'activity', label: 'Activity', render: () => `<h2>Activity</h2><p class="sub">Everything done through ${esc(BOT)}, across products.</p>${table([{ k: 'module', h: 'Product', r: (r) => chip(r.module, 'plain') }, { k: 'who', h: 'Who' }, { k: 'what', h: 'What' }], hubActivity(), 'Nothing yet. Try something in Teams.')}<button class="b g" id="dla" style="margin-top:12px">Download activity</button>`, after: () => $('#dla').addEventListener('click', () => download('teams-activity.csv', toCSV(hubActivity()))) },
  ],
});
void app;

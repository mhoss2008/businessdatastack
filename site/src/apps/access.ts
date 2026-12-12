import { esc, $, $$, store, mountApp, table, kpis, chip, toast, readFile, download, toCSV, parseCSV, bars, now, when, fmt } from './shared';

type User = { id: string; name: string; email: string; dept: string; title: string; status: 'Active' | 'Terminated' };
type Grant = { user: string; system: string; permission: string; env: string };
type Perm = { system: string; permission: string; env: string };
type Role = { id: string; name: string; description: string; titles: string[]; perms: Perm[] };
type Decision = { decision: 'keep' | 'revoke'; note: string; at: string };
type State = { users: User[]; grants: Grant[]; roles: Role[]; review: Record<string, Decision>; exceptions: Record<string, string>; audit: { at: string; who: string; what: string }[]; editRole: string };

const SYS = ['Salesforce', 'Microsoft Entra', 'ERP', 'Jira', 'QMS', 'Banking portal'];
const P = (system: string, permission: string, env = 'Production'): Perm => ({ system, permission, env });
const ROLES: Role[] = [
  { id: 'qm', name: 'Quality Manager', titles: ['Quality Manager'], description: 'Owns complaint handling, CAPA and document approval. Reads service data; approves in the QMS.',
    perms: [P('Salesforce', 'Complaint Manager'), P('Salesforce', 'Complaint Manager', 'Sandbox'), P('Microsoft Entra', 'Quality group'), P('ERP', 'Lot and serial trace (read)'), P('Jira', 'QA project approver'), P('QMS', 'Document approver')] },
  { id: 'qs', name: 'Quality Specialist', titles: ['Quality Specialist'], description: 'Investigates complaints and maintains quality records.',
    perms: [P('Salesforce', 'Complaint Investigator'), P('Microsoft Entra', 'Quality group'), P('QMS', 'Record author')] },
  { id: 'fc', name: 'Financial Controller', titles: ['Financial Controller'], description: 'Runs month-end close and approves payments. Must not edit vendor bank details (segregation of duties).',
    perms: [P('ERP', 'GL close'), P('ERP', 'AP approver'), P('ERP', 'Finance', 'Sandbox'), P('Microsoft Entra', 'Finance group'), P('Banking portal', 'Wire approver'), P('Salesforce', 'Reports (read)')] },
  { id: 'ap', name: 'Accounts Payable Specialist', titles: ['Accounts Payable Specialist', 'AP Specialist'], description: 'Enters and matches vendor bills. Sets up payments for approval; cannot approve them.',
    perms: [P('ERP', 'AP entry'), P('Microsoft Entra', 'Finance group'), P('Banking portal', 'Payment initiator')] },
  { id: 'fse', name: 'Field Service Engineer', titles: ['Field Service Engineer'], description: 'Completes service appointments on site with the mobile app. No financial access.',
    perms: [P('Salesforce', 'Field Service Technician'), P('Microsoft Entra', 'Field Service group'), P('ERP', 'Van stock (issue)')] },
  { id: 'sr', name: 'Sales Representative', titles: ['Sales Representative', 'Account Executive'], description: 'Manages opportunities and quotes. Read-only pricing.',
    perms: [P('Salesforce', 'Sales User'), P('Microsoft Entra', 'Sales group'), P('ERP', 'Price lists (read)')] },
  { id: 'sa', name: 'Salesforce Administrator', titles: ['Salesforce Administrator'], description: 'Administers Salesforce. Production admin changes follow change control.',
    perms: [P('Salesforce', 'System Administrator'), P('Salesforce', 'System Administrator', 'Sandbox'), P('Microsoft Entra', 'IT group'), P('Jira', 'Salesforce project admin')] },
];
const U = (id: string, name: string, title: string, dept: string, status: User['status'] = 'Active'): User => ({ id, name, email: name.toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com', title, dept, status });
const USERS: User[] = [
  U('u01', 'Dana Ortiz', 'Quality Manager', 'Quality'), U('u02', 'Sam Patel', 'Quality Specialist', 'Quality'), U('u03', 'Lee Chen', 'Financial Controller', 'Finance'),
  U('u04', 'Alex Kim', 'Accounts Payable Specialist', 'Finance'), U('u05', 'Jordan Rivera', 'Accounts Payable Specialist', 'Finance'), U('u06', 'Morgan Diaz', 'Field Service Engineer', 'Service'),
  U('u07', 'Casey Nguyen', 'Field Service Engineer', 'Service'), U('u08', 'Riley Brooks', 'Field Service Engineer', 'Service'), U('u09', 'Taylor Reed', 'Sales Representative', 'Sales'),
  U('u10', 'Jamie Fox', 'Sales Representative', 'Sales'), U('u11', 'Avery Long', 'Operations Coordinator', 'Operations'), U('u12', 'Quinn Hart', 'Salesforce Administrator', 'IT'),
  U('u13', 'Drew Park', 'Project Lead', 'Operations', 'Terminated'),
];
const G = (user: string, system: string, permission: string, env = 'Production'): Grant => ({ user, system, permission, env });
function sampleGrants(): Grant[] {
  const g: Grant[] = [];
  for (const u of USERS) { const r = ROLES.find((x) => x.titles.includes(u.title)); if (r) r.perms.forEach((p) => g.push(G(u.id, p.system, p.permission, p.env))); }
  // drift
  const rm = (user: string, perm: string) => { const i = g.findIndex((x) => x.user === user && x.permission === perm); if (i >= 0) g.splice(i, 1); };
  rm('u01', 'Document approver');                                   // QM missing QMS approver
  g.push(G('u05', 'Banking portal', 'Wire approver'));              // AP specialist can approve wires (SoD)
  g.push(G('u10', 'ERP', 'Vendor bank details (edit)'));            // Sales rep with vendor bank edit
  g.push(G('u11', 'Salesforce', 'Sales User'), G('u11', 'Microsoft Entra', 'Sales group'), G('u11', 'ERP', 'Price lists (read)')); // moved from sales, kept access
  g.push(G('u13', 'Salesforce', 'System Administrator'), G('u13', 'ERP', 'Projects (edit)'), G('u13', 'Microsoft Entra', 'Operations group')); // terminated, still active
  g.push(G('u07', 'Salesforce', 'System Administrator', 'Sandbox'));
  return g;
}

const S = store<State>('access_v1', () => ({ users: structuredClone(USERS), grants: sampleGrants(), roles: structuredClone(ROLES), review: {}, exceptions: {}, audit: [{ at: now(), who: 'System', what: 'Loaded sample inventory: 13 people, 6 systems.' }], editRole: 'qm' }));
const log = (what: string, who = 'You') => { const s = S.get(); s.audit.unshift({ at: now(), who, what }); S.set(s); };
const key = (g: Grant) => `${g.user}|${g.system}|${g.permission}|${g.env}`;
const roleOf = (s: State, u: User) => s.roles.find((r) => r.titles.some((t) => t.toLowerCase() === u.title.toLowerCase()));
const same = (a: Perm, b: Perm) => a.system === b.system && a.permission === b.permission && a.env === b.env;
const SENSITIVE = /(admin|approver|bank|wire|edit|close)/i;

function analyze(s: State) {
  const excess: (Grant & { why: string })[] = [], missing: (Perm & { user: string })[] = [], terminated: Grant[] = [], noRole: User[] = [];
  for (const u of s.users) {
    const gs = s.grants.filter((g) => g.user === u.id);
    if (u.status === 'Terminated') { terminated.push(...gs); continue; }
    const r = roleOf(s, u);
    if (!r) { noRole.push(u); continue; }
    for (const g of gs) if (!r.perms.some((p) => same(p, g)) && !s.exceptions[key(g)]) excess.push({ ...g, why: SENSITIVE.test(g.permission) ? 'Sensitive access outside role' : 'Not part of role' });
    for (const p of r.perms) if (!gs.some((g) => same(p, g))) missing.push({ ...p, user: u.id });
  }
  return { excess, missing, terminated, noRole };
}
const uname = (s: State, id: string) => s.users.find((u) => u.id === id)?.name ?? id;

/* ---------------------------------------------------------------- views */
function vOverview() {
  const s = S.get(), a = analyze(s);
  const active = s.users.filter((u) => u.status === 'Active');
  const bySys = SYS.map((x) => ({ label: x, value: s.grants.filter((g) => g.system === x).length, note: `${s.grants.filter((g) => g.system === x).length} grants` }));
  const issues = [
    ...a.terminated.map((g) => ({ sev: 'bad', text: `${uname(s, g.user)} has left but still has ${g.system}: ${g.permission}` })),
    ...a.excess.filter((g) => SENSITIVE.test(g.permission)).map((g) => ({ sev: 'bad', text: `${uname(s, g.user)} holds ${g.system}: ${g.permission}, outside the ${roleOf(s, s.users.find((u) => u.id === g.user)!)?.name ?? ''} role` })),
    ...a.noRole.map((u) => ({ sev: 'warn', text: `${u.name} (${u.title}) has no role defined, so their access can't be checked` })),
    ...a.missing.map((p) => ({ sev: 'warn', text: `${uname(s, p.user)} is missing ${p.system}: ${p.permission} (${p.env})` })),
  ];
  return `<h2>Overview</h2><p class="sub">Access for every person in every system, checked against the role they hold.</p>
  ${kpis([[String(active.length), 'active people'], [String(s.grants.length), 'access grants'], [String(a.terminated.length), 'grants held by leavers', a.terminated.length ? 'bad' : 'ok'], [String(a.excess.length), 'grants outside role', a.excess.length ? 'warn' : 'ok'], [String(a.missing.length), 'missing grants', a.missing.length ? 'warn' : 'ok']])}
  <div class="row"><div class="col box"><h3 style="margin-top:0">Grants by system</h3>${bars(bySys)}</div>
  <div class="col box"><h3 style="margin-top:0">Needs attention</h3>${issues.length ? `<ul>${issues.slice(0, 8).map((i) => `<li>${chip(i.sev === 'bad' ? 'High' : 'Medium', i.sev as any)} ${esc(i.text)}</li>`).join('')}</ul>${issues.length > 8 ? `<p class="hint">and ${issues.length - 8} more.</p>` : ''}<button class="b" data-go="drift">Review drift</button>` : '<p>No issues. Every person matches their role.</p>'}</div></div>`;
}

let filt = { sys: '', q: '' };
function vInventory() {
  const s = S.get(), a = analyze(s);
  const ex = new Set(a.excess.map(key)), term = new Set(a.terminated.map(key));
  const rows = s.grants.filter((g) => (!filt.sys || g.system === filt.sys) && (!filt.q || (uname(s, g.user) + ' ' + g.permission).toLowerCase().includes(filt.q.toLowerCase())))
    .map((g) => { const u = s.users.find((x) => x.id === g.user)!; return { ...g, name: u?.name, title: u?.title, k: key(g), flag: term.has(key(g)) ? 'Leaver' : ex.has(key(g)) ? 'Outside role' : s.exceptions[key(g)] ? 'Exception' : 'OK' }; });
  return `<h2>Access inventory</h2><p class="sub">One list of who has what, across every system. Import exports from your systems to check your own access.</p>
  <details class="help"><summary>Import your own access data (CSV)</summary><p>Columns: <code>name, email, department, title, status, system, permission, environment</code>. One row per person per permission. <code>status</code> is Active or Terminated; <code>environment</code> is Production or Sandbox. Most identity and admin tools can export this.</p><div class="flex"><span class="b file">Choose CSV<input type="file" accept=".csv,text/csv" id="imp"></span><label class="flex hint"><input type="checkbox" id="merge"> Merge with current data instead of replacing it</label></div></details>
  <div class="tools"><label>System<select id="fs"><option value="">All systems</option>${SYS.map((x) => `<option ${x === filt.sys ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Search<input id="fq" value="${esc(filt.q)}" placeholder="Name or permission"></label><span class="spacer"></span><button class="b g" id="exp">Download CSV</button></div>
  ${table([{ k: 'name', h: 'Person' }, { k: 'title', h: 'Title' }, { k: 'system', h: 'System' }, { k: 'permission', h: 'Permission' }, { k: 'env', h: 'Environment' }, { k: 'flag', h: 'Check', r: (r) => chip(r.flag, r.flag === 'OK' ? 'ok' : r.flag === 'Leaver' ? 'bad' : r.flag === 'Exception' ? 'info' : 'warn') }], rows, 'No grants match.')}`;
}
function afterInventory() {
  $<HTMLSelectElement>('#fs').addEventListener('change', (e) => { filt.sys = (e.target as HTMLSelectElement).value; app.refresh(); });
  $<HTMLInputElement>('#fq').addEventListener('change', (e) => { filt.q = (e.target as HTMLInputElement).value; app.refresh(); });
  $('#exp').addEventListener('click', () => { const s = S.get(); download('access-inventory.csv', toCSV(s.grants.map((g) => { const u = s.users.find((x) => x.id === g.user)!; return { name: u.name, email: u.email, department: u.dept, title: u.title, status: u.status, system: g.system, permission: g.permission, environment: g.env }; }))); });
  $<HTMLInputElement>('#imp').addEventListener('change', async (e) => {
    try {
      const rows = parseCSV(await readFile(e.target as HTMLInputElement));
      if (!rows.length || !('system' in rows[0]) || !('permission' in rows[0])) throw new Error('Expected columns including system and permission.');
      const s = S.get(); const merge = $<HTMLInputElement>('#merge').checked;
      if (!merge) { s.users = []; s.grants = []; s.review = {}; s.exceptions = {}; }
      for (const r of rows) {
        const email = (r.email || r.name || '').toLowerCase(); if (!email) continue;
        let u = s.users.find((x) => x.email.toLowerCase() === email || x.name.toLowerCase() === (r.name || '').toLowerCase());
        if (!u) { u = { id: 'u' + (s.users.length + 1) + Math.random().toString(36).slice(2, 5), name: r.name || r.email, email: r.email || '', dept: r.department || '', title: r.title || '', status: /term|inact|disab|left/i.test(r.status || '') ? 'Terminated' : 'Active' }; s.users.push(u); }
        const g: Grant = { user: u.id, system: r.system, permission: r.permission, env: /sand|uat|dev|test/i.test(r.environment || '') ? 'Sandbox' : 'Production' };
        if (!s.grants.some((x) => key(x) === key(g))) s.grants.push(g);
        if (r.system && !SYS.includes(r.system)) SYS.push(r.system);
      }
      S.set(s); log(`Imported ${rows.length} access rows${merge ? ' (merged)' : ''}.`); toast(`Imported ${rows.length} rows.`); app.refresh();
    } catch (err: any) { toast(err.message); }
  });
}

function vRoles() {
  const s = S.get(); const r = s.roles.find((x) => x.id === s.editRole) ?? s.roles[0];
  const holders = s.users.filter((u) => u.status === 'Active' && r && r.titles.some((t) => t.toLowerCase() === u.title.toLowerCase()));
  // Suggest from current holders: permissions held by at least 60% of people with these titles.
  const counts = new Map<string, number>();
  for (const u of holders) for (const g of s.grants.filter((g) => g.user === u.id)) counts.set(`${g.system}|${g.permission}|${g.env}`, (counts.get(`${g.system}|${g.permission}|${g.env}`) ?? 0) + 1);
  const sugg = [...counts].filter(([, n]) => holders.length && n / holders.length >= 0.6).map(([k, n]) => { const [system, permission, env] = k.split('|'); return { system, permission, env, n }; }).filter((p) => r && !r.perms.some((q) => same(q, p)));
  return `<h2>Roles</h2><p class="sub">Describe each role once in plain language, with the access it needs in every system. People are matched to roles by job title.</p>
  <div class="row"><div class="box" style="flex:0 1 260px"><b>Roles</b><div style="display:flex;flex-direction:column;gap:4px;margin-top:8px">${s.roles.map((x) => `<button class="b ${x.id === r?.id ? '' : 'g'}" data-role="${x.id}" style="text-align:left">${esc(x.name)}</button>`).join('')}</div>
  <div class="flex" style="margin-top:10px"><input id="newrole" placeholder="New role name" aria-label="New role name"><button class="b g" id="addrole">Add</button></div></div>
  ${r ? `<div class="col box"><label class="fld">Role name<input id="rn" value="${esc(r.name)}"></label>
  <label class="fld" style="margin-top:10px">Plain-language description<textarea class="prose-ta" id="rd" style="min-height:70px">${esc(r.description)}</textarea></label>
  <label class="fld" style="margin-top:10px">Job titles that get this role (comma separated)<input id="rt" value="${esc(r.titles.join(', '))}"></label>
  <p class="hint">${holders.length} active ${holders.length === 1 ? 'person holds' : 'people hold'} this role: ${esc(holders.map((h) => h.name).join(', ') || 'none')}</p>
  <h3>Access in each system</h3>${table([{ k: 'system', h: 'System' }, { k: 'permission', h: 'Permission' }, { k: 'env', h: 'Environment' }, { k: 'x', h: '', r: (p) => `<button class="linkbtn" data-rmperm="${esc(p.i)}">Remove</button>` }], r.perms.map((p, i) => ({ ...p, i })), 'No access defined yet.')}
  <div class="tools" style="margin-top:10px"><label>System<select id="ps">${SYS.map((x) => `<option>${x}</option>`).join('')}</select></label><label>Permission<input id="pp" placeholder="e.g. AP approver"></label><label>Environment<select id="pe"><option>Production</option><option>Sandbox</option></select></label><button class="b g" id="addperm">Add access</button></div>
  <h3>Suggested from current holders</h3>${sugg.length ? `<p class="hint">Access that most people with these titles already have, but the role doesn't list.</p><ul>${sugg.map((p, i) => `<li>${esc(p.system)}: ${esc(p.permission)} (${esc(p.env)}) · held by ${p.n} of ${holders.length} <button class="linkbtn" data-sugg="${i}">Add to role</button></li>`).join('')}</ul>` : '<p class="hint">No suggestions: the role already covers the access its holders share.</p>'}
  <div class="flex" style="margin-top:14px"><button class="b" id="saverole">Save role</button><button class="b r" id="delrole">Delete role</button></div></div>` : ''}</div>`;
  void sugg;
}
function afterRoles() {
  const s = S.get(); const r = s.roles.find((x) => x.id === s.editRole) ?? s.roles[0];
  $$('[data-role]').forEach((b) => b.addEventListener('click', () => { const st = S.get(); st.editRole = b.dataset.role!; S.set(st); app.refresh(); }));
  $('#addrole').addEventListener('click', () => { const n = $<HTMLInputElement>('#newrole').value.trim(); if (!n) return; const st = S.get(); const id = 'r' + Date.now().toString(36); st.roles.push({ id, name: n, description: '', titles: [n], perms: [] }); st.editRole = id; S.set(st); log(`Created role ${n}.`); app.refresh(); });
  if (!r) return;
  const holders = s.users.filter((u) => u.status === 'Active' && r.titles.some((t) => t.toLowerCase() === u.title.toLowerCase()));
  const counts = new Map<string, number>();
  for (const u of holders) for (const g of s.grants.filter((g) => g.user === u.id)) counts.set(`${g.system}|${g.permission}|${g.env}`, (counts.get(`${g.system}|${g.permission}|${g.env}`) ?? 0) + 1);
  const sugg = [...counts].filter(([, n]) => n / Math.max(1, holders.length) >= 0.6).map(([k]) => { const [system, permission, env] = k.split('|'); return { system, permission, env }; }).filter((p) => !r.perms.some((q) => same(q, p)));
  const upd = (msg: string) => { const st = S.get(); st.roles = st.roles.map((x) => (x.id === r.id ? r : x)); S.set(st); log(msg); app.refresh(); };
  $('#saverole').addEventListener('click', () => { r.name = $<HTMLInputElement>('#rn').value.trim() || r.name; r.description = $<HTMLTextAreaElement>('#rd').value.trim(); r.titles = $<HTMLInputElement>('#rt').value.split(',').map((t) => t.trim()).filter(Boolean); upd(`Updated role ${r.name}.`); toast('Role saved.'); });
  $('#addperm').addEventListener('click', () => { const p = { system: $<HTMLSelectElement>('#ps').value, permission: $<HTMLInputElement>('#pp').value.trim(), env: $<HTMLSelectElement>('#pe').value }; if (!p.permission) { toast('Name the permission.'); return; } r.perms.push(p); upd(`Added ${p.system}: ${p.permission} to role ${r.name}.`); });
  $$('[data-rmperm]').forEach((b) => b.addEventListener('click', () => { const [p] = r.perms.splice(+b.dataset.rmperm!, 1); upd(`Removed ${p.system}: ${p.permission} from role ${r.name}.`); }));
  $$('[data-sugg]').forEach((b) => b.addEventListener('click', () => { const p = sugg[+b.dataset.sugg!]; r.perms.push(p); upd(`Added suggested ${p.system}: ${p.permission} to role ${r.name}.`); }));
  $('#delrole').addEventListener('click', () => { const st = S.get(); st.roles = st.roles.filter((x) => x.id !== r.id); st.editRole = st.roles[0]?.id ?? ''; S.set(st); log(`Deleted role ${r.name}.`); app.refresh(); });
}

function vDrift() {
  const s = S.get(), a = analyze(s);
  const ex = a.excess.map((g) => ({ ...g, name: uname(s, g.user), k: key(g) }));
  const term = a.terminated.map((g) => ({ ...g, name: uname(s, g.user), k: key(g) }));
  const miss = a.missing.map((p, i) => ({ ...p, name: uname(s, p.user), i }));
  return `<h2>Permission drift</h2><p class="sub">Differences between what people hold and what their role allows. Fix each one, or record an approved exception.</p>
  ${kpis([[String(term.length), 'held by leavers', term.length ? 'bad' : 'ok'], [String(ex.length), 'outside role', ex.length ? 'warn' : 'ok'], [String(miss.length), 'missing', miss.length ? 'warn' : 'ok'], [String(a.noRole.length), 'people without a role']])}
  <h3>Leavers with access</h3>${table([{ k: 'name', h: 'Person' }, { k: 'system', h: 'System' }, { k: 'permission', h: 'Permission' }, { k: 'env', h: 'Env' }, { k: 'a', h: '', r: (g) => `<button class="b r" data-revoke="${esc(g.k)}">Revoke</button>` }], term, 'None. Every leaver has been fully removed.')}
  ${term.length ? '<div class="flex" style="margin-top:8px"><button class="b r" id="revokeall">Revoke all leaver access</button></div>' : ''}
  <h3>Access outside role</h3>${table([{ k: 'name', h: 'Person' }, { k: 'system', h: 'System' }, { k: 'permission', h: 'Permission' }, { k: 'why', h: 'Why flagged', r: (g) => chip(g.why, SENSITIVE.test(g.permission) ? 'bad' : 'warn') }, { k: 'a', h: '', r: (g) => `<span class="flex"><button class="b r" data-revoke="${esc(g.k)}">Revoke</button><button class="b g" data-except="${esc(g.k)}">Approve exception</button></span>` }], ex, 'None. Everyone is within their role.')}
  <h3>Missing access</h3>${table([{ k: 'name', h: 'Person' }, { k: 'system', h: 'System' }, { k: 'permission', h: 'Permission' }, { k: 'env', h: 'Env' }, { k: 'a', h: '', r: (p) => `<button class="b g" data-grant="${p.i}">Grant</button>` }], miss, 'None.')}
  ${a.noRole.length ? `<h3>People without a role</h3><p>${a.noRole.map((u) => `${esc(u.name)} (${esc(u.title)})`).join(', ')}. <button class="linkbtn" data-go="roles">Add their title to a role</button></p>` : ''}
  <div class="flex" style="margin-top:14px"><button class="b g" id="expdrift">Download drift report</button></div>`;
}
function afterDrift() {
  const revoke = (k: string) => { const s = S.get(); const g = s.grants.find((x) => key(x) === k); s.grants = s.grants.filter((x) => key(x) !== k); S.set(s); if (g) log(`Revoked ${g.system}: ${g.permission} from ${uname(s, g.user)}.`); };
  $$('[data-revoke]').forEach((b) => b.addEventListener('click', () => { revoke(b.dataset.revoke!); app.refresh(); }));
  $('#revokeall')?.addEventListener('click', () => { const s = S.get(); analyze(s).terminated.forEach((g) => revoke(key(g))); toast('Leaver access revoked.'); app.refresh(); });
  $$('[data-except]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); s.exceptions[b.dataset.except!] = now(); S.set(s); const [u, sys, p] = b.dataset.except!.split('|'); log(`Approved exception: ${uname(s, u)} keeps ${sys}: ${p}.`); app.refresh(); }));
  $$('[data-grant]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); const p = analyze(s).missing[+b.dataset.grant!]; s.grants.push({ user: p.user, system: p.system, permission: p.permission, env: p.env }); S.set(s); log(`Granted ${p.system}: ${p.permission} to ${uname(s, p.user)}.`); app.refresh(); }));
  $('#expdrift').addEventListener('click', () => { const s = S.get(), a = analyze(s); download('access-drift.csv', toCSV([...a.terminated.map((g) => ({ issue: 'Leaver', person: uname(s, g.user), system: g.system, permission: g.permission, environment: g.env })), ...a.excess.map((g) => ({ issue: g.why, person: uname(s, g.user), system: g.system, permission: g.permission, environment: g.env })), ...a.missing.map((p) => ({ issue: 'Missing', person: uname(s, p.user), system: p.system, permission: p.permission, environment: p.env }))])); });
}

function vReview() {
  const s = S.get(); const act = new Set(s.users.filter((u) => u.status === 'Active').map((u) => u.id));
  const items = s.grants.filter((g) => act.has(g.user) && SENSITIVE.test(g.permission)).map((g) => ({ ...g, name: uname(s, g.user), title: s.users.find((u) => u.id === g.user)!.title, k: key(g), d: s.review[key(g)] }));
  const done = items.filter((i) => i.d).length;
  return `<h2>Access review</h2><p class="sub">Quarterly certification of sensitive access: administrator rights, approvals, bank details and edit rights. Keep or revoke each one; revocations apply when you finish.</p>
  ${kpis([[`${done} / ${items.length}`, 'reviewed'], [String(items.filter((i) => i.d?.decision === 'revoke').length), 'marked to revoke', 'warn']])}
  <div class="bar" style="margin-bottom:14px"><i style="width:${items.length ? (done / items.length) * 100 : 0}%"></i></div>
  ${table([{ k: 'name', h: 'Person' }, { k: 'title', h: 'Title' }, { k: 'system', h: 'System' }, { k: 'permission', h: 'Permission' }, { k: 'env', h: 'Env' }, { k: 'd', h: 'Decision', r: (i) => `<span class="flex"><button class="b ${i.d?.decision === 'keep' ? '' : 'g'}" data-dec="keep" data-k="${esc(i.k)}">Keep</button><button class="b ${i.d?.decision === 'revoke' ? 'r' : 'g'}" data-dec="revoke" data-k="${esc(i.k)}">Revoke</button></span>` }], items, 'No sensitive access to review.')}
  <div class="flex" style="margin-top:14px"><button class="b" id="finish" ${done < items.length ? 'disabled' : ''}>Finish review and apply revocations</button><span class="hint">${done < items.length ? `${items.length - done} left to review.` : 'All reviewed.'}</span></div>`;
}
function afterReview() {
  $$('[data-dec]').forEach((b) => b.addEventListener('click', () => { const s = S.get(); s.review[b.dataset.k!] = { decision: b.dataset.dec as any, note: '', at: now() }; S.set(s); app.refresh(); }));
  $('#finish').addEventListener('click', () => {
    const s = S.get(); const rv = Object.entries(s.review).filter(([, d]) => d.decision === 'revoke').map(([k]) => k);
    s.grants = s.grants.filter((g) => !rv.includes(key(g))); const kept = Object.values(s.review).filter((d) => d.decision === 'keep').length; s.review = {}; S.set(s);
    log(`Access review completed: ${kept} kept, ${rv.length} revoked.`); toast(`Review complete. ${rv.length} revoked.`); app.refresh();
  });
}

let onb = { name: '', email: '', title: '', dept: '', approvals: [false, false] };
function vLifecycle() {
  const s = S.get();
  const r = s.roles.find((x) => x.titles.some((t) => t.toLowerCase() === onb.title.toLowerCase()));
  const active = s.users.filter((u) => u.status === 'Active');
  return `<h2>Onboarding and offboarding</h2><p class="sub">Joiners get exactly their role's access after approval. Leavers lose everything in every system, with a record.</p>
  <div class="grid2"><div class="box"><h3 style="margin-top:0">New joiner</h3>
    <div class="row"><label class="fld col">Full name<input id="on" value="${esc(onb.name)}"></label><label class="fld col">Email<input id="oe" type="email" value="${esc(onb.email)}"></label></div>
    <div class="row" style="margin-top:8px"><label class="fld col">Job title<select id="ot"><option value="">Choose</option>${[...new Set(s.roles.flatMap((x) => x.titles))].map((t) => `<option ${t === onb.title ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label><label class="fld col">Department<input id="od" value="${esc(onb.dept)}"></label></div>
    ${r ? `<p style="margin-top:12px"><b>Role: ${esc(r.name)}.</b> ${esc(r.description)}</p>${table([{ k: 'system', h: 'System' }, { k: 'permission', h: 'Access' }, { k: 'env', h: 'Env' }], r.perms)}
    <h3>Approvals</h3><div class="flex">${['Hiring manager', 'IT security'].map((n, i) => (onb.approvals[i] ? chip(n + ' approved', 'ok') : `<button class="b g" data-oapp="${i}">${n}: approve</button>`)).join('')}</div>
    <div class="flex" style="margin-top:12px"><button class="b" id="prov" ${onb.approvals.every(Boolean) && onb.name ? '' : 'disabled'}>Provision access</button></div>` : '<p class="hint" style="margin-top:12px">Pick a job title to see the access this person will get.</p>'}
  </div>
  <div class="box"><h3 style="margin-top:0">Leaver</h3>
    <label class="fld">Person<select id="leaver"><option value="">Choose</option>${active.map((u) => `<option value="${u.id}">${esc(u.name)} · ${esc(u.title)}</option>`).join('')}</select></label>
    <div id="leaverplan" style="margin-top:12px"></div></div></div>
  <div class="log2" id="plog" style="margin-top:14px" aria-live="polite"><div>Ready.</div></div>`;
}
function afterLifecycle() {
  const bind = (id: string, k: 'name' | 'email' | 'title' | 'dept', re = false) => $<HTMLInputElement>(id).addEventListener('change', (e) => { onb[k] = (e.target as HTMLInputElement).value; onb.approvals = [false, false]; if (re) app.refresh(); });
  bind('#on', 'name'); bind('#oe', 'email'); bind('#ot', 'title', true); bind('#od', 'dept');
  $$('[data-oapp]').forEach((b) => b.addEventListener('click', () => { onb.approvals[+b.dataset.oapp!] = true; app.refresh(); }));
  const plog = $('#plog');
  $('#prov')?.addEventListener('click', () => {
    const s = S.get(); const r = s.roles.find((x) => x.titles.some((t) => t.toLowerCase() === onb.title.toLowerCase()))!;
    const u: User = { id: 'u' + Date.now().toString(36), name: onb.name, email: onb.email || onb.name.toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com', title: onb.title, dept: onb.dept, status: 'Active' };
    s.users.push(u); r.perms.forEach((p) => s.grants.push({ user: u.id, ...p })); S.set(s);
    plog.innerHTML = r.perms.map((p) => `<div>✓ ${esc(p.system)}: ${esc(p.permission)} (${esc(p.env)})</div>`).join('') + `<div>✓ Access review scheduled in 90 days</div>`;
    log(`Onboarded ${u.name} as ${r.name}: ${r.perms.length} grants after manager and IT approval.`);
    toast(`${u.name} provisioned.`); onb = { name: '', email: '', title: '', dept: '', approvals: [false, false] };
  });
  $<HTMLSelectElement>('#leaver').addEventListener('change', (e) => {
    const s = S.get(); const id = (e.target as HTMLSelectElement).value; const u = s.users.find((x) => x.id === id);
    const plan = $('#leaverplan'); if (!u) { plan.innerHTML = ''; return; }
    const gs = s.grants.filter((g) => g.user === u.id);
    plan.innerHTML = `${table([{ k: 'system', h: 'System' }, { k: 'permission', h: 'Access to remove' }, { k: 'env', h: 'Env' }], gs)}<button class="b r" id="offb" style="margin-top:10px">Remove all access for ${esc(u.name)}</button>`;
    $('#offb').addEventListener('click', () => {
      const st = S.get(); const uu = st.users.find((x) => x.id === id)!; uu.status = 'Terminated'; st.grants = st.grants.filter((g) => g.user !== id); S.set(st);
      plog.innerHTML = gs.map((g) => `<div>✓ Removed ${esc(g.system)}: ${esc(g.permission)}</div>`).join('') + `<div>✓ ${new Set(gs.map((g) => g.system)).size} systems cleared · licenses released · record kept for audit</div>`;
      log(`Offboarded ${uu.name}: ${gs.length} grants removed across ${new Set(gs.map((g) => g.system)).size} systems.`); toast(`${uu.name} offboarded.`);
      setTimeout(() => app.refresh(), 1800);
    });
  });
}

function vAudit() {
  const s = S.get();
  return `<h2>Audit trail</h2><p class="sub">Every grant, revocation, exception, review and role change.</p><div class="tools"><button class="b g" id="expa">Download CSV</button></div>
  ${table([{ k: 'at', h: 'When', r: (a) => esc(when(a.at)) }, { k: 'who', h: 'Who' }, { k: 'what', h: 'Event' }], s.audit)}`;
}

const teamsSlot = () => `<h2>Microsoft Teams</h2><p class="sub">Access requests, manager and security approvals, access reviews and leaver alerts, all in Teams. Switch “Viewing Teams as” to act as the requester, their manager or IT security.</p><div id="tslot"></div>`;
export { S as accessStore, analyze, key, roleOf, uname, SENSITIVE, log as accessLog, same };
export type { Grant, User, Perm };
const app = mountApp({
  product: 'access-governance',
  onReset: () => { S.reset(); filt = { sys: '', q: '' }; },
  views: [
    { id: 'teams', label: 'Microsoft Teams', render: teamsSlot, after: () => { void import('./hub').then((h) => h.mountTeams($('#tslot'), 'access-governance')); } },
    { id: 'overview', label: 'Overview', render: vOverview },
    { id: 'inventory', label: 'Access inventory', render: vInventory, after: afterInventory },
    { id: 'roles', label: 'Roles', render: vRoles, after: afterRoles },
    { id: 'drift', label: 'Permission drift', render: vDrift, after: afterDrift },
    { id: 'review', label: 'Access review', render: vReview, after: afterReview },
    { id: 'lifecycle', label: 'Joiners and leavers', render: vLifecycle, after: afterLifecycle },
    { id: 'audit', label: 'Audit trail', render: vAudit, after: () => $('#expa').addEventListener('click', () => download('access-audit.csv', toCSV(S.get().audit))) },
  ],
});
void fmt;

import { esc, $, $$, store, mountApp, table, kpis, chip, toast, readFile, download, toCSV, parseCSV, bars, fmt, money, now } from './shared';

type Lead = Record<string, string>;
type Issue = { id: string; type: string; sev: 'Critical' | 'High' | 'Medium' | 'Low'; detail: string; email?: string };
type State = { urls: string; leads: Lead[]; forms: Lead[]; spend: Record<string, number>; source: string };

/* ------------------------------------------------------------ sample data */
const rnd = (() => { let x = 7; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); })();
function sampleLeads(): { leads: Lead[]; forms: Lead[] } {
  const leads: Lead[] = [], forms: Lead[] = [];
  const chans = [
    { src: 'linkedin', med: 'paid_social', ls: 'Paid Social', camp: 'q4-erp-modernization', click: 'li_fat_id', w: 0.3 },
    { src: 'google', med: 'cpc', ls: 'Paid Search', camp: 'brand-search', click: 'gclid', w: 0.3 },
    { src: 'google', med: 'organic', ls: 'Organic', camp: '', click: '', w: 0.25 },
    { src: 'newsletter', med: 'email', ls: 'Email', camp: 'dec-newsletter', click: '', w: 0.15 },
  ];
  const owners = ['Taylor Reed', 'Jamie Fox', 'Morgan Lee'];
  for (let i = 1; i <= 72; i++) {
    const r = rnd(); let acc = 0; const c = chans.find((x) => (acc += x.w) >= r) ?? chans[0];
    const email = `contact${i}@company${(i % 41) + 1}.com`;
    const day = 1 + Math.floor(rnd() * 28);
    const created = `2026-11-${String(day).padStart(2, '0')}`;
    const lead: Lead = { id: `00Q${String(1000 + i)}`, email, created_date: created, lead_source: c.ls, utm_source: c.src, utm_medium: c.med, utm_campaign: c.camp, gclid: c.click === 'gclid' ? 'Cj0K' + i : '', li_fat_id: c.click === 'li_fat_id' ? 'li' + i : '', owner: owners[i % 3], status: 'Working', converted: '', opportunity_amount: '', opportunity_campaign: '' };
    // LinkedIn campaign missing UTMs on some ads → lands as Organic with a click id
    if (c.src === 'linkedin' && rnd() < 0.42) { lead.utm_source = ''; lead.utm_medium = ''; lead.utm_campaign = ''; lead.lead_source = 'Organic'; }
    if (rnd() < 0.1) { lead.owner = 'Unassigned Queue'; lead.status = 'Open'; }
    if (rnd() < 0.3) { lead.converted = 'true'; lead.status = 'Converted'; lead.opportunity_amount = String(Math.round(18 + rnd() * 60) * 1000); lead.opportunity_campaign = rnd() < 0.3 ? '' : (lead.utm_campaign || ''); }
    leads.push(lead);
    forms.push({ email, submitted_at: created + 'T10:00:00', form: c.src === 'newsletter' ? 'Newsletter' : 'Demo request', page: '/demo' });
  }
  // duplicates
  leads.push({ ...leads[4], id: '00Q2001', email: leads[4].email.toUpperCase() }, { ...leads[11], id: '00Q2002', email: ' ' + leads[11].email });
  // forms that never reached the CRM (phone validation bug)
  for (let i = 1; i <= 9; i++) forms.push({ email: `lost${i}@prospect${i}.com`, submitted_at: `2026-11-${String(2 + i * 2).padStart(2, '0')}T15:30:00`, form: 'Demo request', page: '/demo' });
  return { leads, forms };
}
const SAMPLE_URLS = `https://example.com/demo?utm_source=linkedin&utm_medium=paid_social&utm_campaign=q4-erp-modernization&utm_content=video-a
https://example.com/demo?utm_source=linkedin&utm_medium=paid_social&utm_campaign=q4-erp-modernization&utm_content=carousel
https://example.com/demo?utm_content=single-image
https://example.com/review
https://example.com/demo?utm_source=LinkedIn&utm_medium=Paid Social&utm_campaign=Q4 ERP Modernization
https://example.com/pricing?utm_source=google&utm_medium=cpc&utm_campaign=brand-search
https://example.com/pricing?utm_source=google&utm_medium=ppc&utm_campaign=Brand-Search
https://example.com/blog/vendor-wire-fraud?utm_source=newsletter&utm_medium=email&utm_campaign=dec-newsletter
https://example.com/blog/vendor-wire-fraud?utm_source=newsletter&utm_campaign=dec-newsletter
https://example.com/products?utm_source=facebook&utm_medium=cpc&utm_campaign=retargeting-dec
https://example.com/demo?utm_source=partner-site&utm_medium=referral`;

const S = store<State>('funnel_v1', () => { const d = sampleLeads(); return { urls: SAMPLE_URLS, leads: d.leads, forms: d.forms, spend: { 'Paid Social': 12000, 'Paid Search': 9500, Email: 400, Organic: 0, Referral: 0, 'Paid Social (Meta)': 2500 }, source: 'Sample data' }; });

/* ------------------------------------------------------------ UTM checks */
const MEDIA = ['cpc', 'paid_social', 'email', 'organic', 'referral', 'display', 'social', 'affiliate', 'video'];
export function checkUrls(text: string) {
  const rows = text.split(/\n/).map((l) => l.trim()).filter(Boolean).map((raw, i) => {
    const issues: [string, 'bad' | 'warn'][] = [];
    let u: URL | null = null;
    try { u = new URL(raw.replace(/ /g, '%20')); } catch { issues.push(['Not a valid URL', 'bad']); }
    const p = (k: string) => (u ? u.searchParams.get(k) ?? '' : '');
    const src = p('utm_source'), med = p('utm_medium'), camp = p('utm_campaign');
    if (u) {
      if (!src) issues.push(['Missing utm_source', 'bad']);
      if (!med) issues.push(['Missing utm_medium', 'bad']);
      if (!camp) issues.push(['Missing utm_campaign', 'bad']);
      for (const [k, v] of [['utm_source', src], ['utm_medium', med], ['utm_campaign', camp]]) {
        if (v && v !== v.toLowerCase()) issues.push([`${k} has capitals (“${v}”)`, 'warn']);
        if (v && /\s/.test(v)) issues.push([`${k} contains spaces`, 'warn']);
      }
      if (med && !MEDIA.includes(med.toLowerCase())) issues.push([`Non-standard medium “${med}”`, 'warn']);
    }
    return { n: i + 1, url: raw, src, med, camp, issues };
  });
  // inconsistent naming for the same campaign
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const groups = new Map<string, Set<string>>();
  rows.forEach((r) => r.camp && (groups.get(norm(r.camp)) ?? groups.set(norm(r.camp), new Set()).get(norm(r.camp))!).add(r.camp));
  rows.forEach((r) => { const g = r.camp ? groups.get(norm(r.camp)) : null; if (g && g.size > 1) r.issues.push([`Same campaign written ${g.size} ways`, 'warn']); });
  return rows;
}

/* ------------------------------------------------------------ lead audit */
const PAID = /paid|cpc|ppc|social ads|display/i;
const channelOf = (l: Lead) => (l.lead_source || '').trim() || (l.utm_medium ? l.utm_medium : 'Unknown');
export function auditLeads(leads: Lead[], forms: Lead[]) {
  const issues: Issue[] = [];
  const normEmail = (e = '') => e.trim().toLowerCase();
  const seen = new Map<string, string>();
  const days = (d: string) => (Date.now() - new Date(d).getTime()) / 864e5;
  for (const l of leads) {
    const id = l.id || l.email;
    const hasClick = !!(l.gclid || l.li_fat_id || l.fbclid || l.msclkid);
    if (!l.utm_source && !l.lead_source) issues.push({ id, type: 'No source recorded', sev: 'High', detail: 'Neither lead source nor UTM source is set.', email: l.email });
    else if (!l.utm_source) issues.push({ id, type: 'Missing UTM parameters', sev: 'Medium', detail: `Lead source “${l.lead_source}” but no utm_source.`, email: l.email });
    if (hasClick && /organic|direct/i.test(l.lead_source || '')) issues.push({ id, type: 'Paid traffic classified as organic', sev: 'High', detail: `Has an ad click ID (${l.gclid ? 'gclid' : l.li_fat_id ? 'li_fat_id' : 'click id'}) but lead source is “${l.lead_source}”.`, email: l.email });
    if ((!l.owner || /queue|unassigned/i.test(l.owner)) && !/converted|closed/i.test(l.status || '') && days(l.created_date || '') > 1) issues.push({ id, type: 'Lead not assigned', sev: 'Medium', detail: `Owner “${l.owner || 'blank'}”, created ${l.created_date}.`, email: l.email });
    if (/true|yes|1/i.test(l.converted || '') && !l.opportunity_campaign) issues.push({ id, type: 'Opportunity missing campaign', sev: 'Medium', detail: `Converted${l.opportunity_amount ? ` (${money(+l.opportunity_amount, 0)})` : ''} with no campaign on the opportunity.`, email: l.email });
    const e = normEmail(l.email);
    if (e) { if (seen.has(e)) issues.push({ id, type: 'Duplicate lead', sev: 'Low', detail: `Same email as ${seen.get(e)}.`, email: l.email }); else seen.set(e, id); }
  }
  const inCrm = new Set(leads.map((l) => normEmail(l.email)));
  for (const f of forms) if (f.email && !inCrm.has(normEmail(f.email))) issues.push({ id: f.email, type: 'Form submission never reached CRM', sev: 'Critical', detail: `${f.form || 'Form'} on ${f.submitted_at || 'unknown date'} has no matching lead.`, email: f.email });
  return issues;
}
const FIX: Record<string, string> = {
  'Form submission never reached CRM': 'Check the form-to-CRM integration for rejected submissions (often a field validation rule) and add a daily reconciliation alert.',
  'Paid traffic classified as organic': 'Tag every paid campaign (account-level URL templates), then backfill lead source from click IDs.',
  'No source recorded': 'Make lead source required on every intake path and capture UTMs in hidden form fields.',
  'Missing UTM parameters': 'Capture UTM values in hidden form fields and map them to lead fields.',
  'Lead not assigned': 'Add a catch-all assignment rule and an alert for leads unassigned after 4 hours.',
  'Opportunity missing campaign': 'Copy the lead campaign to the opportunity on conversion and require a primary campaign.',
  'Duplicate lead': 'Normalize email (trim, lowercase) before matching and enable duplicate rules.',
};
const sevTone = (s: string) => (s === 'Critical' || s === 'High' ? 'bad' : s === 'Medium' ? 'warn' : 'plain');
const rank: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

/* ---------------------------------------------------------------- views */
function vReport() {
  const s = S.get(); const issues = auditLeads(s.leads, s.forms); const urls = checkUrls(s.urls);
  const byType = Object.entries(issues.reduce((m, i) => ((m[i.type] = (m[i.type] ?? 0) + 1), m), {} as Record<string, number>)).sort((a, b) => rank[issues.find((i) => i.type === a[0])!.sev] - rank[issues.find((i) => i.type === b[0])!.sev]);
  const lost = issues.filter((i) => i.type === 'Form submission never reached CRM').length;
  const misattr = issues.filter((i) => i.type === 'Paid traffic classified as organic').length;
  const badUrls = urls.filter((u) => u.issues.some((x) => x[1] === 'bad')).length;
  const wonAmt = s.leads.filter((l) => /true|yes|1/i.test(l.converted || '') && !l.opportunity_campaign).reduce((a, l) => a + (+l.opportunity_amount || 0), 0);
  return `<h2>Funnel assurance report</h2><p class="sub">Source: ${esc(s.source)} · ${fmt(s.leads.length)} leads, ${fmt(s.forms.length)} form submissions, ${urls.length} campaign URLs.</p>
  ${kpis([[fmt(lost), 'form submissions lost before the CRM', lost ? 'bad' : 'ok'], [fmt(misattr), 'paid leads counted as organic', misattr ? 'bad' : 'ok'], [`${badUrls} / ${urls.length}`, 'campaign URLs missing UTMs', badUrls ? 'warn' : 'ok'], [money(wonAmt, 0), 'pipeline with no campaign credit', wonAmt ? 'warn' : 'ok']])}
  <div class="row"><div class="col box"><h3 style="margin-top:0">Findings</h3>${byType.length ? byType.map(([t, n]) => { const sev = issues.find((i) => i.type === t)!.sev; return `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="flex">${chip(sev, sevTone(sev) as any)}<b>${esc(t)}</b><span class="spacer"></span><b>${fmt(n)}</b></div><p class="hint" style="margin:4px 0 0">${esc(FIX[t] ?? '')}</p></div>`; }).join('') : '<p>No issues found.</p>'}</div>
  <div class="col box"><h3 style="margin-top:0">Leads by recorded source</h3>${bars(Object.entries(s.leads.reduce((m, l) => ((m[channelOf(l)] = (m[channelOf(l)] ?? 0) + 1), m), {} as Record<string, number>)).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: k, value: v, tone: /organic/i.test(k) && misattr ? 'warn' : '' })))}
  ${misattr ? `<p class="hint" style="margin-top:10px">${fmt(misattr)} of the “Organic” leads carry paid ad click IDs.</p>` : ''}</div></div>
  <div class="flex" style="margin-top:14px"><button class="b" data-go="leads">See every issue</button><button class="b g" data-go="utm">Check campaign URLs</button><button class="b g" id="expsum">Download findings</button></div>`;
}

let leadFilter = '';
function vLeads() {
  const s = S.get(); const issues = auditLeads(s.leads, s.forms).sort((a, b) => rank[a.sev] - rank[b.sev]);
  const types = [...new Set(issues.map((i) => i.type))];
  const rows = issues.filter((i) => !leadFilter || i.type === leadFilter);
  return `<h2>Lead audit</h2><p class="sub">Load a lead export from your CRM and, if you have it, an export of website form submissions. The audit traces every lead and flags where tracking, routing or attribution broke.</p>
  <details class="help" open><summary>Load your own data (CSV)</summary>
  <p><b>Leads:</b> <code>id, email, created_date, lead_source, utm_source, utm_medium, utm_campaign, gclid, li_fat_id, owner, status, converted, opportunity_amount, opportunity_campaign</code>. Missing columns are fine; those checks are skipped.</p>
  <p><b>Form submissions (optional):</b> <code>email, submitted_at, form, page</code>. Used to find submissions that never became leads.</p>
  <div class="flex"><span class="b file">Load leads CSV<input type="file" accept=".csv,text/csv" id="fl"></span><span class="b g file">Load form submissions CSV<input type="file" accept=".csv,text/csv" id="ff"></span><button class="b g" id="tmpl">Download templates</button></div></details>
  <div class="tools"><label>Issue type<select id="lf"><option value="">All issues (${issues.length})</option>${types.map((t) => `<option ${t === leadFilter ? 'selected' : ''} value="${esc(t)}">${esc(t)} (${issues.filter((i) => i.type === t).length})</option>`).join('')}</select></label><span class="spacer"></span><button class="b g" id="expi">Download issues CSV</button></div>
  ${table([{ k: 'sev', h: 'Severity', r: (i) => chip(i.sev, sevTone(i.sev) as any) }, { k: 'type', h: 'Issue' }, { k: 'id', h: 'Record' }, { k: 'email', h: 'Email' }, { k: 'detail', h: 'Detail' }], rows.slice(0, 300), 'No issues found.')}
  ${rows.length > 300 ? `<p class="hint">Showing 300 of ${rows.length}. Download the CSV for all.</p>` : ''}`;
}
function afterLeads() {
  $<HTMLSelectElement>('#lf').addEventListener('change', (e) => { leadFilter = (e.target as HTMLSelectElement).value; app.refresh(); });
  $('#expi').addEventListener('click', () => { const s = S.get(); download('funnel-issues.csv', toCSV(auditLeads(s.leads, s.forms).map((i) => ({ ...i, fix: FIX[i.type] ?? '' })))); });
  $('#tmpl').addEventListener('click', () => { download('leads-template.csv', 'id,email,created_date,lead_source,utm_source,utm_medium,utm_campaign,gclid,li_fat_id,owner,status,converted,opportunity_amount,opportunity_campaign\n'); setTimeout(() => download('form-submissions-template.csv', 'email,submitted_at,form,page\n'), 400); });
  $<HTMLInputElement>('#fl').addEventListener('change', async (e) => { try { const rows = parseCSV(await readFile(e.target as HTMLInputElement)); if (!rows.length || !('email' in rows[0])) throw new Error('Expected a CSV with at least an email column.'); const s = S.get(); s.leads = rows; s.source = 'Your data'; if (!s.forms.every((f) => rows.some((r) => r.email === f.email))) s.forms = []; S.set(s); toast(`Loaded ${rows.length} leads.`); app.track('load_leads', { rows: rows.length }); app.refresh(); } catch (err: any) { toast(err.message); } });
  $<HTMLInputElement>('#ff').addEventListener('change', async (e) => { try { const rows = parseCSV(await readFile(e.target as HTMLInputElement)); if (!rows.length || !('email' in rows[0])) throw new Error('Expected a CSV with an email column.'); const s = S.get(); s.forms = rows; s.source = 'Your data'; S.set(s); toast(`Loaded ${rows.length} form submissions.`); app.refresh(); } catch (err: any) { toast(err.message); } });
}

function vUtm() {
  const s = S.get(); const rows = checkUrls(s.urls); const bad = rows.filter((r) => r.issues.length);
  return `<h2>UTM checker</h2><p class="sub">Paste the destination URLs from your ad platforms and emails, one per line. Each is checked for required tags, naming consistency and standard mediums.</p>
  <textarea id="urls" spellcheck="false" aria-label="Campaign URLs">${esc(s.urls)}</textarea>
  <div class="flex" style="margin:10px 0 16px"><button class="b" id="chk">Check URLs</button><button class="b g" id="expu">Download results</button></div>
  ${kpis([[String(rows.length), 'URLs checked'], [String(rows.length - bad.length), 'clean', 'ok'], [String(bad.length), 'with issues', bad.length ? 'warn' : 'ok']])}
  ${table([{ k: 'n', h: '#', num: true }, { k: 'url', h: 'URL', r: (r) => `<span style="word-break:break-all">${esc(r.url)}</span>` }, { k: 'issues', h: 'Result', r: (r) => (r.issues.length ? r.issues.map(([t, tone]: any) => chip(t, tone)).join(' ') : chip('OK', 'ok')) }], rows)}`;
}
function afterUtm() {
  $('#chk').addEventListener('click', () => { const s = S.get(); s.urls = $<HTMLTextAreaElement>('#urls').value; S.set(s); app.track('check_urls'); app.refresh(); });
  $('#expu').addEventListener('click', () => download('utm-check.csv', toCSV(checkUrls(S.get().urls).map((r) => ({ url: r.url, utm_source: r.src, utm_medium: r.med, utm_campaign: r.camp, issues: r.issues.map((x) => x[0]).join('; ') || 'OK' })))));
}

function vBuilder() {
  return `<h2>Campaign URL builder</h2><p class="sub">Build tagged links that follow one naming convention: lowercase, hyphens, standard mediums.</p>
  <div class="box"><div class="row"><label class="fld col">Destination URL<input id="bu" value="https://businessdatastack.com/review/"></label></div>
  <div class="row" style="margin-top:10px"><label class="fld col">Source<input id="bs" placeholder="linkedin, google, newsletter" value="linkedin"></label><label class="fld col">Medium<select id="bm">${MEDIA.map((m) => `<option ${m === 'paid_social' ? 'selected' : ''}>${m}</option>`).join('')}</select></label><label class="fld col">Campaign<input id="bc" value="Q1 Architecture Review"></label></div>
  <div class="row" style="margin-top:10px"><label class="fld col">Content (optional)<input id="bco" placeholder="ad variant"></label><label class="fld col">Term (optional)<input id="bt" placeholder="keyword"></label></div>
  <label class="fld" style="margin-top:12px">Tagged URL<textarea id="bo" readonly style="min-height:70px"></textarea></label>
  <div class="flex" style="margin-top:8px"><button class="b" id="bcopy">Copy URL</button><button class="b g" id="badd">Add to UTM checker</button></div></div>`;
}
function afterBuilder() {
  const slug = (v: string) => v.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const build = () => {
    try {
      const u = new URL($<HTMLInputElement>('#bu').value.trim());
      const set = (k: string, v: string) => { if (v) u.searchParams.set(k, v); else u.searchParams.delete(k); };
      set('utm_source', slug($<HTMLInputElement>('#bs').value)); set('utm_medium', $<HTMLSelectElement>('#bm').value); set('utm_campaign', slug($<HTMLInputElement>('#bc').value));
      set('utm_content', slug($<HTMLInputElement>('#bco').value)); set('utm_term', slug($<HTMLInputElement>('#bt').value));
      $<HTMLTextAreaElement>('#bo').value = u.toString();
    } catch { $<HTMLTextAreaElement>('#bo').value = 'Enter a full destination URL, starting with https://'; }
  };
  $$('#app-main input, #app-main select').forEach((el) => el.addEventListener('input', build)); build();
  $('#bcopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($<HTMLTextAreaElement>('#bo').value); toast('Copied.'); } catch { $<HTMLTextAreaElement>('#bo').select(); toast('Select and copy the URL.'); } });
  $('#badd').addEventListener('click', () => { const s = S.get(); s.urls = s.urls.trim() + '\n' + $<HTMLTextAreaElement>('#bo').value; S.set(s); toast('Added to the UTM checker.'); });
}

function vSpend() {
  const s = S.get();
  const chans = [...new Set([...Object.keys(s.spend), ...s.leads.map(channelOf)])];
  const rows = chans.map((c) => {
    const ls = s.leads.filter((l) => channelOf(l) === c);
    const opps = ls.filter((l) => /true|yes|1/i.test(l.converted || ''));
    const pipe = opps.reduce((a, l) => a + (+l.opportunity_amount || 0), 0);
    const sp = s.spend[c] ?? 0;
    return { c, sp, leads: ls.length, opps: opps.length, pipe, cpl: ls.length ? sp / ls.length : NaN, cpo: opps.length ? sp / opps.length : NaN, flag: sp > 0 && !ls.length ? 'Spend with no leads' : /organic/i.test(c) && ls.some((l) => l.gclid || l.li_fat_id) ? 'Includes paid clicks' : '' };
  });
  const tot = rows.reduce((a, r) => ({ sp: a.sp + r.sp, leads: a.leads + r.leads, pipe: a.pipe + r.pipe }), { sp: 0, leads: 0, pipe: 0 });
  return `<h2>Spend reconciliation</h2><p class="sub">Enter last month's spend per channel. Cost per lead and per opportunity use the lead data, so channels with broken tracking show up as expensive or empty.</p>
  ${kpis([[money(tot.sp, 0), 'total spend'], [fmt(tot.leads), 'leads'], [money(tot.sp / Math.max(1, tot.leads), 0), 'blended cost per lead'], [money(tot.pipe, 0), 'pipeline']])}
  ${table([{ k: 'c', h: 'Channel (lead source)' }, { k: 'sp', h: 'Spend', r: (r) => `<input type="number" min="0" step="100" value="${r.sp}" data-sp="${esc(r.c)}" aria-label="Spend for ${esc(r.c)}" style="width:120px">` }, { k: 'leads', h: 'Leads', num: true }, { k: 'opps', h: 'Opportunities', num: true }, { k: 'pipe', h: 'Pipeline', num: true, r: (r) => money(r.pipe, 0) }, { k: 'cpl', h: 'Cost per lead', num: true, r: (r) => money(r.cpl, 0) }, { k: 'cpo', h: 'Cost per opp', num: true, r: (r) => money(r.cpo, 0) }, { k: 'flag', h: 'Check', r: (r) => (r.flag ? chip(r.flag, 'warn') : '') }], rows)}`;
}
function afterSpend() { $$<HTMLInputElement>('[data-sp]').forEach((i) => i.addEventListener('change', () => { const s = S.get(); s.spend[i.dataset.sp!] = +i.value || 0; S.set(s); app.refresh(); })); }

const app = mountApp({
  product: 'revenue-assurance',
  onReset: () => { S.reset(); leadFilter = ''; },
  views: [
    { id: 'report', label: 'Assurance report', render: vReport, after: () => $('#expsum').addEventListener('click', () => { const s = S.get(); download('funnel-findings.csv', toCSV(auditLeads(s.leads, s.forms).map((i) => ({ ...i, fix: FIX[i.type] ?? '' })))); }) },
    { id: 'leads', label: 'Lead audit', render: vLeads, after: afterLeads },
    { id: 'utm', label: 'UTM checker', render: vUtm, after: afterUtm },
    { id: 'builder', label: 'URL builder', render: vBuilder, after: afterBuilder },
    { id: 'spend', label: 'Spend reconciliation', render: vSpend, after: afterSpend },
  ],
});
void now;

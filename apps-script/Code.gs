/**
 * Business Data Stack — lead capture endpoint.
 * Receives website form posts, appends them to the "Leads" sheet, and emails a notification.
 * Setup: see apps-script/README.md.
 */
const NOTIFY = 'info@businessdatastack.com';
const SHEET = 'Leads';
const COLUMNS = [
  'received_at', 'form', 'request', 'product', 'first_name', 'last_name', 'email', 'company', 'job_title',
  'company_size', 'systems', 'topic', 'challenge', 'pilot', 'page',
  'ft_source', 'ft_medium', 'ft_campaign', 'ft_term', 'ft_content', 'ft_click_id', 'ft_referrer', 'ft_landing', 'ft_at',
  'lt_source', 'lt_medium', 'lt_campaign', 'lt_click_id', 'lt_referrer', 'lt_landing',
  'pages_this_visit', 'seconds_on_form', 'status', 'location',
];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents || '{}');
    if (d.website) return ok_();                       // honeypot field filled: bot
    if ((+d.seconds_on_form || 0) < 3) return ok_();    // submitted too fast: bot
    if (!/^\S+@\S+\.\S+$/.test(d.email || '')) return ok_();
    const cache = CacheService.getScriptCache();
    const key = 'rate_' + String(d.email).toLowerCase();
    if (cache.get(key)) return ok_();                   // one submission per email per minute
    cache.put(key, '1', 60);

    const ft = d.first_touch || {}, lt = d.last_touch || {};
    const fp = ft.params || {}, lp = lt.params || {};
    const click = (p) => p.gclid || p.li_fat_id || p.fbclid || p.msclkid || '';
    const row = {
      received_at: new Date(), form: d.form, request: d.request, product: d.product,
      first_name: d.first_name, last_name: d.last_name, email: d.email, company: d.company, job_title: d.job_title,
      company_size: d.company_size, systems: d.systems, topic: d.topic, challenge: d.challenge, pilot: d.pilot, page: d.page,
      ft_source: fp.utm_source, ft_medium: fp.utm_medium, ft_campaign: fp.utm_campaign, ft_term: fp.utm_term, ft_content: fp.utm_content,
      ft_click_id: click(fp), ft_referrer: ft.referrer, ft_landing: ft.landing, ft_at: ft.at,
      lt_source: lp.utm_source, lt_medium: lp.utm_medium, lt_campaign: lp.utm_campaign, lt_click_id: click(lp), lt_referrer: lt.referrer, lt_landing: lt.landing,
      pages_this_visit: (d.pages_this_visit || []).join(' > '), seconds_on_form: d.seconds_on_form, status: 'New', location: d.location,
    };
    const sh = sheet_();
    sh.appendRow(COLUMNS.map((c) => clean_(row[c])));

    const lines = COLUMNS.filter((c) => row[c]).map((c) => c + ': ' + row[c]);
    MailApp.sendEmail({
      to: NOTIFY,
      replyTo: d.email,
      subject: `New ${d.form} lead: ${d.company || d.email}${d.product ? ' · ' + d.product : ''}`,
      body: lines.join('\n'),
    });
    return ok_();
  } catch (err) {
    console.error(err);
    return ok_();
  }
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); }
  if (sh.getLastRow() === 0) { sh.appendRow(COLUMNS); sh.setFrozenRows(1); }
  return sh;
}

// Stop spreadsheet formula injection from form text.
function clean_(v) {
  if (v === undefined || v === null) return '';
  if (v instanceof Date) return v;
  const s = String(v).slice(0, 4000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function ok_() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}

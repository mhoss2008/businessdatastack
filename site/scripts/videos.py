"""Render a short looping marketing video for each product (1280x720, 30 fps, silent, ~19 s).

Usage (from site/):  npm run build && python3 scripts/videos.py [slug ...]
Needs: pip install playwright pillow && playwright install chromium, and ffmpeg on PATH.
Each video: title card in the product's colors -> three real app moments with captions -> end card.
Rules: BRAND.md.
"""
import base64, functools, http.server, json, os, pathlib, re, socketserver, subprocess, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = (ROOT / 'src/data/products.ts').read_text()
GLYPHS = dict(re.findall(r"^\s+(\w+): '([^']+)',$", SRC[SRC.index('export const GLYPHS'):SRC.index('};', SRC.index('export const GLYPHS'))], re.M))

def product(slug):
    i = SRC.index(f"slug: '{slug}'")
    block = SRC[i:SRC.index("\n  },\n", i)]
    m = re.search(r"brand: \{ accent: '([^']+)', deep: '([^']+)', tint: '([^']+)', glyph: GLYPHS\.(\w+) \}", block)
    name = re.search(r"name: '([^']+)'", block).group(1)
    head = re.search(r"headline: '((?:[^'\\]|\\.)+)'", block).group(1)
    return dict(slug=slug, name=name, headline=head, pa=m.group(1), pd=m.group(2), pt=m.group(3), glyph=GLYPHS[m.group(4)])

# Each beat: app view, JS to run first (sets up the moment), element to ring (CSS selector), caption.
SIGN = "for (const n of ['Dana Ortiz','Quinn Hart','Lee Chen']) { const i=document.querySelector('[data-signname]'); const b=document.querySelector('[data-sign]'); if(!i||!b) break; i.value=n; b.click(); }"
BEATS = {
    'continuous-controls-monitoring': [
        ('controls', '', '#app-main .tw', 'One control library, mapped to SOX and ISO.'),
        ('tests', '', '#app-main .tw', 'Every journal entry and vendor change tested. Not a sample.'),
        ('review', '', '#app-main .box:has(table)', 'A dbt model changes. Validation re-runs on its own.'),
        ('review', "const t=document.querySelector('#devnote'); t.value='Severity mapping restored for Medium.'; document.querySelector('#fix').click();", None, None),
    ],
    'access-governance': [
        ('teams', "const s=document.querySelector('#tm-persona'); s.value='Taylor Reed'; s.dispatchEvent(new Event('change')); document.querySelector('#tm-q').value='I need wire approver access to the banking portal'; document.querySelector('#tm-form').requestSubmit();", '#tm-msgs .tm-row:last-child .tm-card', 'Request access in Teams. It is checked against your role.'),
        ('teams', "const s=document.querySelector('#tm-persona'); s.value='Jo Bennett'; s.dispatchEvent(new Event('change'));", '#tm-msgs .tm-row:last-child .tm-card', 'Managers and IT security approve in the chat.'),
        ('drift', '', '#app-main .tw', 'Leavers and excess access, found and fixed.'),
    ],
    'revenue-assurance': [
        ('report', '', '#app-main .kpis', 'Find the leads and credit your funnel is losing.'),
        ('leads', "document.querySelector('details.help')?.removeAttribute('open');", '#app-main .tw', 'Trace every lead from ad click to the CRM.'),
        ('utm', '', '#app-main .tw', 'Check every campaign link before you spend.'),
    ],
    'workforce-analytics': [
        ('dashboard', '', '#app-main .kpis', 'Payroll hours meet the work people actually complete.'),
        ('dashboard', '', '#app-main .tw', 'Targets adjust for time off and shorter schedules.'),
        ('capacity', '', '#app-main .tw', 'Plan capacity before the week starts.'),
    ],
    'three-day-close': [
        ('checklist', '', '#app-main .kpis', 'Every step of your close, documented. Today: day 9.'),
        ('checklist', "document.querySelector('#sw').click();", '#app-main .kpis', 'Flip the switch: every step automated. Closed on day 3.'),
        ('timeline', '', '#app-main .gantt', 'Steps run in parallel instead of waiting in line.'),
    ],
    'modern-ap': [
        ('teams', '', '#tm-msgs .tm-row:last-child .tm-card', 'Budgets about to run out raise an alert in Teams.'),
        ('teams', "const s=document.querySelector('#tm-persona'); s.value='Taylor Reed'; s.dispatchEvent(new Event('change')); document.querySelector('#tm-q').value='Brightline Marketing campaign, $12,500 for two months'; document.querySelector('#tm-form').requestSubmit();", '#tm-msgs .tm-row:last-child .tm-card', 'Ask for a PO in plain language. It is drafted and coded.'),
        ('budgets', '', '#app-main .tw', 'Every PO’s burn rate and run-out date, in the app.'),
    ],
    'teams-assistant': [
        ('teams', "const s=document.querySelector('#tm-persona'); s.value='Taylor Reed'; s.dispatchEvent(new Event('change')); document.querySelector('#tm-q').value='I need wire approver access to the banking portal'; document.querySelector('#tm-form').requestSubmit();", '#app-main .tm-main', 'Ask in Teams. Requests are checked against your role.'),
        ('teams', "const s=document.querySelector('#tm-persona'); s.value='Jo Bennett'; s.dispatchEvent(new Event('change'));", '#tm-msgs .tm-row:last-child .tm-card', 'Approvals reach the right person as cards, in the chat.'),
        ('teams', "const s=document.querySelector('#tm-persona'); s.value='Morgan Lee'; s.dispatchEvent(new Event('change'));", '#tm-msgs .tm-row:last-child .tm-card', 'Legal redlines, purchasing and the close run from one bot.'),
    ],
    'automated-contracts': [
        ('portal', "document.querySelector('[data-redline=\"payment\"]').click(); const t=document.querySelector('[data-edit=\"payment\"]'); t.value='Customer pays each invoice within 45 days of the invoice date. Fees are billed annually in advance.'; t.dispatchEvent(new Event('input'));", '#app-main .clause.changed', 'Customers and vendors fill in details and redline in a portal.'),
        ('legal', '', '#app-main .redline', 'Every change reaches legal as a redline: accept, reject or counter.'),
        ('licenses', '', '#app-main .tw', 'Licenses and prices are extracted from the signed contract.'),
    ],
    'training-assurance': [
        ('matrix', '', '#app-main .tw', 'Every person against every SOP their job and access require.'),
        ('overview', "document.querySelector('[data-drift=\"0\"]').click();", '#app-main .kpis', 'A new SOP revision is published. Retraining is flagged at once.'),
        ('exceptions', "document.querySelector('[data-fix]').click();", '#app-main .tw', 'Completion comes from the LMS. A re-check closes the gap.'),
    ],
    'vendor-assurance': [
        ('vendors', '', '#app-main .tw', 'What every vendor holds, ranked by exposure.'),
        ('datamap', '', '#app-main .tw', 'See where each kind of data goes, and what isn’t needed.'),
        ('exceptions', "document.querySelector('[data-fix]').click();", '#app-main .tw', 'Expired or out-of-scope evidence, fixed and re-checked.'),
    ],
    'continuity-assurance': [
        ('map', '', '#app-main .tw', 'The systems each revenue process cannot run without.'),
        ('risk', '', '#app-main .kpis', 'What a three-day ERP outage puts at risk.'),
        ('exceptions', "document.querySelector('[data-fix]').click();", '#app-main .tw', 'Backups and restore tests checked against targets.'),
    ],
}

def capture(pg, base, slug):
    out = []
    pg.goto(f'{base}/products/{slug}/app/?embed=1#{BEATS[slug][0][0]}')
    pg.evaluate('localStorage.clear()')
    for view, setup, ring, cap in BEATS[slug]:
        pg.goto(f'{base}/products/{slug}/app/?embed=1#{view}'); pg.reload(); pg.wait_for_timeout(500)
        pg.add_style_tag(content='.banner{display:none!important}')
        if slug == 'continuous-controls-monitoring' and cap is None:
            pg.evaluate(setup); pg.wait_for_timeout(200); pg.evaluate(SIGN); pg.wait_for_timeout(200)
            pg.evaluate("document.querySelector('.grid2').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
            ring, cap = '#app-main .grid2', 'Fix, retest and sign off, with a full audit trail.'
        elif slug == 'access-governance' and setup is None:
            pg.fill('#on', 'Riley Chen'); pg.dispatch_event('#on', 'change')
            pg.select_option('#ot', 'Financial Controller'); pg.wait_for_timeout(200)
            pg.click('[data-oapp="0"]'); pg.wait_for_timeout(100); pg.click('[data-oapp="1"]'); pg.wait_for_timeout(100)
            pg.click('#prov'); pg.wait_for_timeout(300)
        else:
            if setup: pg.evaluate(setup); pg.wait_for_timeout(250)
        if ring: pg.evaluate(f"document.querySelector({json.dumps(ring)}).scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(200)
        box = pg.locator(ring).first.bounding_box() if ring else None
        jpg = pg.screenshot(type='jpeg', quality=92)
        r = [round(box['x']), round(max(0, box['y'])), round(min(box['width'], 1280 - box['x'] - 8)), round(min(box['height'], 700 - max(0, box['y'])))] if box else None
        out.append(dict(src='data:image/jpeg;base64,' + base64.b64encode(jpg).decode(), cap=cap, ring=r,
                        fx=(r[0] + r[2] / 2) if r else 640, fy=(r[1] + r[3] / 2) if r else 360))
    return out

def render(pg, cfg, dest, preview=None):
    pg.add_init_script(f'window.CFG = {json.dumps(cfg)};')
    pg.goto((ROOT / 'scripts/video-template.html').as_uri()); pg.wait_for_timeout(600)
    dur = pg.evaluate('window.DURATION'); n = int(round(dur * 30))
    if preview:
        for t in preview:
            pg.evaluate(f'window.seek({t})'); pg.screenshot(path=f'{preview_dir}/{cfg["slug"]}_{t:05.2f}.jpg', type='jpeg', quality=85)
        return dur
    tmp = str(dest) + '.part.mp4'
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
                           '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', tmp], stdin=subprocess.PIPE)
    for i in range(n):
        pg.evaluate(f'window.seek({i / 30})')
        ff.stdin.write(pg.screenshot(type='jpeg', quality=92))
    ff.stdin.close()
    if ff.wait() == 0: os.replace(tmp, dest)
    else: raise SystemExit('ffmpeg failed')
    return dur

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

if __name__ == '__main__':
    args = sys.argv[1:]
    preview = [1.5, 4.4, 6.9, 9.0, 15.5, 18.0] if '--preview' in args else None
    preview_dir = os.environ.get('PREVIEW_DIR', '/tmp')
    slugs = [a for a in args if not a.startswith('--')] or list(BEATS)
    httpd = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'dist')))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{httpd.server_address[1]}'
    (ROOT / 'public/video').mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for slug in slugs:
            cap_pg = b.new_page(viewport={'width': 1280, 'height': 720})
            beats = capture(cap_pg, base, slug); cap_pg.close()
            cfg = product(slug); cfg['beats'] = beats
            vid_pg = b.new_page(viewport={'width': 1280, 'height': 720})
            dur = render(vid_pg, cfg, ROOT / f'public/video/{slug}.mp4', preview); vid_pg.close()
            print(f'{slug}: {dur:.1f}s')
        b.close()
    httpd.shutdown()

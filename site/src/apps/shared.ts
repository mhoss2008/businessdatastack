// Shared helpers for the in-browser product apps. Everything runs locally; nothing is uploaded.

export const esc = (v: unknown): string =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
export const $$ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

export const fmt = (n: number, d = 0) =>
  Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '—';
export const money = (n: number, d = 2) => (Number.isFinite(n) ? '$' + fmt(n, d) : '—');
export const now = () => new Date().toISOString();
export const when = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const uid = (p = 'id') => p + '-' + Math.random().toString(36).slice(2, 8);

/* ------------------------------------------------------------------ CSV */
export function parseCSV(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

export function toCSV(rows: Record<string, unknown>[], cols?: string[]): string {
  if (!rows.length) return '';
  const c = cols ?? Object.keys(rows[0]);
  const q = (v: unknown) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s; // spreadsheet formula injection guard
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return [c.join(','), ...rows.map((r) => c.map((k) => q(r[k])).join(','))].join('\n');
}

export function download(name: string, text: string, type = 'text/csv') {
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } catch { toast('Download is blocked here. Open the app in its own tab.'); }
}

export function readFile(input: HTMLInputElement): Promise<string> {
  return new Promise((res, rej) => {
    const f = input.files?.[0];
    if (!f) return rej(new Error('No file'));
    if (f.size > 20 * 1024 * 1024) return rej(new Error('File is over 20 MB'));
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsText(f);
  });
}

/* --------------------------------------------------------------- storage */
export function store<T>(key: string, fallback: () => T) {
  const k = 'bds_app_' + key;
  let state: T;
  try { const raw = localStorage.getItem(k); state = raw ? JSON.parse(raw) : fallback(); } catch { state = fallback(); }
  return {
    get: () => state,
    set: (s: T) => { state = s; try { localStorage.setItem(k, JSON.stringify(s)); } catch {} },
    reset: () => { state = fallback(); try { localStorage.removeItem(k); } catch {} return state; },
  };
}

/* --------------------------------------------------------------- UI bits */
export function toast(msg: string) {
  let t = document.getElementById('app-toast');
  if (!t) { t = document.createElement('div'); t.id = 'app-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout((t as any)._h); (t as any)._h = setTimeout(() => t!.classList.remove('on'), 2600);
}

export const chip = (text: string, tone: 'bad' | 'warn' | 'ok' | 'info' | 'plain' = 'plain') => `<span class="pill ${tone}">${esc(text)}</span>`;

export function table(cols: { k: string; h: string; r?: (row: any) => string; num?: boolean }[], rows: any[], empty = 'Nothing to show yet.') {
  if (!rows.length) return `<p class="empty">${esc(empty)}</p>`;
  return `<div class="tw"><table><thead><tr>${cols.map((c) => `<th scope="col"${c.num ? ' class="num"' : ''}>${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${cols.map((c) => `<td${c.num ? ' class="num"' : ''}>${c.r ? c.r(r) : esc(r[c.k])}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

export const kpis = (items: [string, string, string?][]) =>
  `<div class="kpis">${items.map(([v, l, tone]) => `<div><b class="${tone ?? ''}">${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;

export const bars = (items: { label: string; value: number; max?: number; tone?: string; note?: string }[]) => {
  const max = Math.max(1, ...items.map((i) => i.max ?? i.value));
  return `<div class="hbars">${items
    .map((i) => `<div class="hb"><span class="hl">${esc(i.label)}</span><span class="track"><i class="${i.tone ?? ''}" style="width:${Math.max(0, Math.min(100, (i.value / max) * 100))}%"></i></span><span class="hv">${esc(i.note ?? fmt(i.value))}</span></div>`)
    .join('')}</div>`;
};

/* --------------------------------------------------------------- the shell */
export type View = { id: string; label: string; render: () => string; after?: () => void };

export function mountApp(opts: { product: string; views: View[]; onReset: () => void }) {
  // Engines are shared between apps (the Teams bot drives several); only the page's own app mounts.
  const page = document.body.dataset.app;
  if (page && page !== opts.product) return { go: (_id: string) => {}, refresh: () => {}, track: (_a: string, _x: any = {}) => {} };
  const nav = $('#app-nav'), main = $('#app-main');
  const track = (a: string, x: any = {}) => (window as any).bdsTrack?.('app_interaction', { product: opts.product, action: a, ...x });
  let current = opts.views[0].id;
  const go = (id: string, push = true) => {
    const v = opts.views.find((x) => x.id === id) ?? opts.views[0];
    current = v.id;
    nav.innerHTML = opts.views.map((x) => `<button type="button" data-view="${x.id}" ${x.id === v.id ? 'aria-current="page"' : ''}>${esc(x.label)}</button>`).join('');
    main.innerHTML = v.render();
    v.after?.();
    if (push) { try { history.replaceState(null, '', '#' + v.id); } catch {} track('view', { view: v.id }); }
    main.focus({ preventScroll: true });
  };
  nav.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-view]'); if (b) go(b.dataset.view!); });
  document.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-go]'); if (b) { e.preventDefault(); go(b.dataset.go!); } });
  $('#app-reset')?.addEventListener('click', () => { opts.onReset(); toast('Sample data restored.'); go(current); track('reset'); });
  const fromHash = location.hash.slice(1);
  go(opts.views.some((v) => v.id === fromHash) ? fromHash : opts.views[0].id, false);
  return { go, refresh: () => go(current, false), track };
}

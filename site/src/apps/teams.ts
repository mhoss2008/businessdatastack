// A simulated Microsoft Teams chat with a bot, used to demo running requests and approvals from Teams.
// In production the bot is a Teams app and the cards are Adaptive Cards; here everything runs in the browser.
import { esc, $, $$ } from './shared';

export type TAction = { label: string; act: string; arg?: string; style?: 'primary' | 'danger' };
export type TCard = { title: string; sub?: string; text?: string; html?: string; facts?: [string, string][]; actions?: TAction[]; done?: string; tone?: 'alert' | 'ok' | 'info' };
export type TMsg = { id: string; chat: string; from: 'bot' | 'user'; at: string; text?: string; card?: TCard };
export type TeamsState = { persona: string; msgs: TMsg[] };
export type Persona = { name: string; role: string };

let n = 0;
const mid = () => 'm' + Date.now().toString(36) + (n++).toString(36);
const stamp = () => new Date().toISOString();
export const say = (t: TeamsState, chat: string, text: string) => { t.msgs.push({ id: mid(), chat, from: 'bot', at: stamp(), text }); };
export const sayCard = (t: TeamsState, chat: string, card: TCard, text?: string) => { const m: TMsg = { id: mid(), chat, from: 'bot', at: stamp(), card, text }; t.msgs.push(m); return m; };
export const heard = (t: TeamsState, chat: string, text: string) => { t.msgs.push({ id: mid(), chat, from: 'user', at: stamp(), text }); };
export const pending = (t: TeamsState, chat: string) => t.msgs.filter((m) => m.chat === chat && m.card?.actions?.length && !m.card.done).length;
export const closeCards = (t: TeamsState, match: (a: TAction) => boolean, done: string) => {
  for (const m of t.msgs) if (m.card && !m.card.done && m.card.actions?.some(match)) m.card.done = done;
};

const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const ICONS = {
  activity: 'M12 4a5 5 0 0 0-5 5v3l-2 3h14l-2-3V9a5 5 0 0 0-5-5zM10 18a2 2 0 0 0 4 0',
  chat: 'M4 5h16v11H9l-5 4z',
  teams: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 19c0-3 3-5 6-5s6 2 6 5M16 10a2.5 2.5 0 1 0 0-5M17 14c3 0 5 2 5 4',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  apps: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
};
const icon = (d: string) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;

function card(m: TMsg) {
  const c = m.card!;
  return `<div class="tm-card ${c.tone ?? ''}">
    <div class="tm-ct">${esc(c.title)}</div>${c.sub ? `<div class="tm-cs">${esc(c.sub)}</div>` : ''}
    ${c.html ? `<p class="tm-html">${c.html}</p>` : ''}${c.text ? `<p>${esc(c.text)}</p>` : ''}
    ${c.facts?.length ? `<dl>${c.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
    ${c.done ? `<div class="tm-done">✓ ${esc(c.done)}</div>` : c.actions?.length ? `<div class="tm-acts">${c.actions.map((a) => `<button type="button" class="tm-btn ${a.style ?? ''}" data-tact="${esc(a.act)}" data-targ="${esc(a.arg ?? '')}" data-tmsg="${m.id}">${esc(a.label)}</button>`).join('')}</div>` : ''}
  </div>`;
}

export function renderTeams(o: { bot: string; botSub: string; personas: Persona[]; t: TeamsState; suggestions: string[]; placeholder: string; others?: string[] }) {
  const me = o.t.persona;
  const mine = o.t.msgs.filter((m) => m.chat === me);
  const p = o.personas.find((x) => x.name === me)!;
  return `<div class="teams" aria-label="Simulated Microsoft Teams">
    <div class="tm-top"><span class="tm-brand">Teams</span><span class="tm-search">Search</span><span class="spacer"></span>
      <label class="tm-as">Viewing Teams as <select id="tm-persona" aria-label="Viewing Teams as">${o.personas.map((x) => { const c = pending(o.t, x.name); return `<option value="${esc(x.name)}" ${x.name === me ? 'selected' : ''}>${esc(x.name)} · ${esc(x.role)}${c ? ` (${c})` : ''}</option>`; }).join('')}</select></label>
      <span class="tm-me" title="${esc(p.name)}">${esc(initials(p.name))}</span></div>
    <div class="tm-body">
      <nav class="tm-rail" aria-hidden="true">${[['activity', 'Activity'], ['chat', 'Chat'], ['teams', 'Teams'], ['calendar', 'Calendar'], ['apps', 'Apps']].map(([k, l]) => `<span class="${k === 'chat' ? 'on' : ''}">${icon((ICONS as any)[k])}<small>${l}</small></span>`).join('')}</nav>
      <aside class="tm-list"><div class="tm-lh">Chat</div>
        <div class="tm-li on"><span class="tm-av bot">${esc(initials(o.bot))}</span><span><b>${esc(o.bot)}</b><small>${esc(mine.at(-1)?.card?.title ?? mine.at(-1)?.text ?? o.botSub).slice(0, 38)}</small></span>${pending(o.t, me) ? `<i>${pending(o.t, me)}</i>` : ''}</div>
        ${(o.others ?? []).map((x) => `<div class="tm-li"><span class="tm-av">${esc(initials(x))}</span><span><b>${esc(x)}</b><small>…</small></span></div>`).join('')}
      </aside>
      <section class="tm-main">
        <div class="tm-head"><span class="tm-av bot">${esc(initials(o.bot))}</span><b>${esc(o.bot)}</b><span class="tm-tag">App</span><span class="tm-tabs"><span class="on">Chat</span><span>About</span></span></div>
        <div class="tm-msgs" id="tm-msgs">${mine.length ? mine.map((m) => m.from === 'user'
          ? `<div class="tm-row you"><div class="tm-meta">${time(m.at)}</div><div class="tm-bub">${esc(m.text)}</div></div>`
          : `<div class="tm-row"><span class="tm-av bot">${esc(initials(o.bot))}</span><div><div class="tm-meta"><b>${esc(o.bot)}</b> ${time(m.at)}</div>${m.text ? `<div class="tm-bub bot">${esc(m.text)}</div>` : ''}${m.card ? card(m) : ''}</div></div>`).join('') : `<p class="tm-empty">No messages yet.</p>`}</div>
        <div class="tm-sugs">${o.suggestions.map((s) => `<button type="button" data-tsug="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <form class="tm-compose" id="tm-form"><input id="tm-q" placeholder="${esc(o.placeholder)}" aria-label="Message ${esc(o.bot)}" autocomplete="off"><button type="submit" aria-label="Send">${icon('M4 12l16-8-6 16-3-6z')}</button></form>
      </section>
    </div>
  </div>
  <p class="hint" style="margin-top:10px">A simulation of Microsoft Teams in your browser. In production, ${esc(o.bot)} is a Teams app your IT team installs; each card is an Adaptive Card, and every action is written to the same records as the web app.</p>`;
}

export function wireTeams(o: { onSend: (text: string) => void; onAction: (act: string, arg: string, msgId: string) => void; onPersona: (name: string) => void }) {
  const f = document.getElementById('tm-form'); if (!f) return;
  f.addEventListener('submit', (e) => { e.preventDefault(); const q = $<HTMLInputElement>('#tm-q'); const v = q.value.trim(); if (v) { q.value = ''; o.onSend(v); } });
  $$('[data-tsug]').forEach((b) => b.addEventListener('click', () => o.onSend(b.dataset.tsug!)));
  $$('[data-tact]').forEach((b) => b.addEventListener('click', () => o.onAction(b.dataset.tact!, b.dataset.targ!, b.dataset.tmsg!)));
  $<HTMLSelectElement>('#tm-persona').addEventListener('change', (e) => o.onPersona((e.target as HTMLSelectElement).value));
  const m = $('#tm-msgs'); m.scrollTop = m.scrollHeight;
}

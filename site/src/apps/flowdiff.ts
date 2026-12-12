export type El = { name: string; kind: string; label: string; sig: string; detail: string[]; next: string[] };
export type DiffItem = { type: 'add' | 'del' | 'chg'; kind: string; name: string; label: string; notes: string[] };

/* --------------------------------------------------------- flow parsing */
const KINDS: Record<string, string> = {
  screens: 'Screen', decisions: 'Decision', assignments: 'Assignment', recordCreates: 'Create records', recordUpdates: 'Update records',
  recordLookups: 'Get records', recordDeletes: 'Delete records', actionCalls: 'Action', subflows: 'Subflow', loops: 'Loop', waits: 'Wait',
};
const txt = (n: Element | null | undefined, sel: string) => n?.querySelector(sel)?.textContent?.trim() ?? '';
const kids = (n: Element, tag: string) => [...n.children].filter((c) => c.localName === tag);

export function parseFlow(xml: string): { label: string; els: Map<string, El> } {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('That is not valid Flow XML.');
  const root = doc.documentElement;
  if (root.localName !== 'Flow') throw new Error('Expected a Salesforce Flow metadata file (<Flow> root).');
  const els = new Map<string, El>();
  for (const [tag, kind] of Object.entries(KINDS)) {
    for (const n of kids(root, tag)) {
      const name = txt(n, ':scope > name');
      const label = txt(n, ':scope > label') || name;
      const detail: string[] = [];
      const next = [...n.querySelectorAll('connector > targetReference, defaultConnector > targetReference, nextValueConnector > targetReference, noMoreValuesConnector > targetReference')].map((x) => x.textContent!.trim());
      const obj = txt(n, ':scope > object'); if (obj) detail.push(`object ${obj}`);
      for (const r of kids(n, 'rules')) {
        const conds = [...r.querySelectorAll('conditions')].map((c) => `${txt(c, 'leftValueReference')} ${txt(c, 'operator')} ${c.querySelector('rightValue')?.textContent?.trim() ?? ''}`);
        detail.push(`rule “${txt(r, ':scope > label') || txt(r, ':scope > name')}”: ${conds.join(' AND ')} → ${txt(r, 'connector > targetReference')}`);
      }
      for (const a of n.querySelectorAll('inputAssignments, assignmentItems')) detail.push(`${txt(a, 'field') || txt(a, 'assignToReference')} = ${a.querySelector('value')?.textContent?.trim() ?? ''}`);
      for (const p of n.querySelectorAll('inputParameters')) detail.push(`${txt(p, 'name')} = ${p.querySelector('value')?.textContent?.trim() ?? ''}`);
      for (const f of kids(n, 'fields')) detail.push(`field ${txt(f, 'fieldText') || txt(f, 'name')}`);
      const an = txt(n, ':scope > actionName'); if (an) detail.push(`action ${an}`);
      const def = txt(n, 'defaultConnector > targetReference'); if (def) detail.push(`default → ${def}`);
      const sig = JSON.stringify([label, detail, next]);
      els.set(name, { name, kind, label, sig, detail, next });
    }
  }
  return { label: txt(root, ':scope > label') || 'Flow', els };
}

export function diffFlows(a: Map<string, El>, b: Map<string, El>): DiffItem[] {
  const out: DiffItem[] = [];
  for (const [n, e] of b) if (!a.has(n)) out.push({ type: 'add', kind: e.kind, name: n, label: e.label, notes: e.detail });
  for (const [n, e] of a) if (!b.has(n)) out.push({ type: 'del', kind: e.kind, name: n, label: e.label, notes: e.detail });
  for (const [n, e] of b) {
    const o = a.get(n); if (!o || o.sig === e.sig) continue;
    const notes: string[] = [];
    if (o.label !== e.label) notes.push(`label “${o.label}” → “${e.label}”`);
    const rem = o.detail.filter((d) => !e.detail.includes(d)), add = e.detail.filter((d) => !o.detail.includes(d));
    rem.forEach((d) => notes.push(`removed: ${d}`)); add.forEach((d) => notes.push(`added: ${d}`));
    if (JSON.stringify(o.next) !== JSON.stringify(e.next)) notes.push(`next step ${o.next.join(', ') || 'end'} → ${e.next.join(', ') || 'end'}`);
    out.push({ type: 'chg', kind: e.kind, name: n, label: e.label, notes });
  }
  return out;
}


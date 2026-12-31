// Everything lives in this browser's IndexedDB. Nothing is sent anywhere.
export const S = { biz: [], docs: [], parties: [], items: [], meta: {} };
const KINDS = ['biz', 'docs', 'parties', 'items']; let db; const bc = 'BroadcastChannel' in window ? new BroadcastChannel('billshelf') : null;
const open = () => new Promise((ok, no) => { const r = indexedDB.open('billshelf', 1); r.onupgradeneeded = () => { for (const k of [...KINDS, 'meta']) r.result.createObjectStore(k, { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = (kinds, fn) => new Promise((ok, no) => { const t = db.transaction(kinds, 'readwrite'); fn(t); t.oncomplete = () => { bc?.postMessage(1); ok(); }; t.onerror = t.onabort = () => no(t.error || new Error('Could not save')); });
export let onError = { fn: null };
const guard = p => p.catch(e => { onError.fn?.(e); throw e; });
export async function load(onOther) {
  db ||= await open();
  for (const k of [...KINDS, 'meta']) { const rows = await new Promise((ok, no) => { const r = db.transaction(k).objectStore(k).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); if (k === 'meta') S.meta = Object.fromEntries(rows.map(r => [r.id, r.v])); else S[k] = rows; }
  S.biz.sort((a, b) => (a.order || 0) - (b.order || 0)); if (bc && onOther) bc.onmessage = onOther;
}
export const put = (k, o) => { const i = S[k].findIndex(x => x.id === o.id); if (i < 0) S[k].push(o); else S[k][i] = o; return guard(run([k], t => t.objectStore(k).put(structuredClone(o)))); };
export const del = (k, id) => { S[k] = S[k].filter(x => x.id !== id); return guard(run([k], t => t.objectStore(k).delete(id))); };
export const setMeta = (id, v) => { S.meta[id] = v; return guard(run(['meta'], t => t.objectStore('meta').put({ id, v }))); };
export const putAll = data => guard(run(KINDS, t => { for (const k of KINDS) for (const o of data[k] || []) t.objectStore(k).put(o); })).then(() => { for (const k of KINDS) for (const o of data[k] || []) { const i = S[k].findIndex(x => x.id === o.id); i < 0 ? S[k].push(o) : S[k][i] = o; } });
export const removeWhere = async test => { const gone = {}; for (const k of KINDS) { gone[k] = S[k].filter(o => test(k, o)); S[k] = S[k].filter(o => !test(k, o)); } await guard(run(KINDS, t => { for (const k of KINDS) for (const o of gone[k]) t.objectStore(k).delete(o.id); })); };
export const dump = () => ({ app: 'billshelf', version: 1, at: new Date().toISOString(), ...Object.fromEntries(KINDS.map(k => [k, S[k]])) });
export function checkBackup(d) { if (d?.app !== 'billshelf' || !KINDS.every(k => Array.isArray(d[k]) && d[k].every(o => o && typeof o.id === 'string' && /^[\w-]+$/.test(o.id)))) throw new Error('This file is not a BillShelf backup.'); return d; }
export const uid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

// Reads a plain sentence into bill data without AI, and puts bill data (from here or from the AI) into a draft.
import { num, addDays, DOC_TYPES, STATES, iso } from './core.js';
const UN = 'kgs?|kilos?|g|gms?|grams?|ltrs?|litres?|liters?|ml|pcs|pieces?|nos|boxe?s?|bags?|packets?|dozens?|sets?|pairs?|hrs?|hours?|days?|months?|trips?|kms?|tons?|tonnes?|mtrs?|metres?|meters?|sq ?ft|sq ?mtr|plates?|sessions?|bottles?';
const UMAP = { kilo: 'kg', kgs: 'kg', kilos: 'kg', gm: 'g', gms: 'g', gram: 'g', grams: 'g', hour: 'hrs', hours: 'hrs', hr: 'hrs', piece: 'pcs', pieces: 'pcs', litre: 'ltr', litres: 'ltr', liter: 'ltr', liters: 'ltr', ltrs: 'ltr', boxes: 'box', bags: 'bag', day: 'days', month: 'months', trips: 'trip', kms: 'km', tons: 'ton', tonne: 'ton', tonnes: 'ton', plates: 'plate', sessions: 'session', dozens: 'dozen', sets: 'set', pairs: 'pair', sqft: 'sq ft' };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s, unit = u => u ? UMAP[u.toLowerCase()] || u.toLowerCase() : '';
const N = '(\\d+(?:\\.\\d+)?)';
// Hindi number words in Latin letters become digits, because AI often mixes up saat (7) and saath (60).
const HN = { ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, chhah: 6, saat: 7, aath: 8, nau: 9, das: 10, dus: 10, gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19, bees: 20, bis: 20, pachees: 25, pachis: 25, tees: 30, tis: 30, paintees: 35, chalees: 40, chalis: 40, paintalis: 45, pachaas: 50, pachas: 50, pachpan: 55, saath: 60, sath: 60, sattar: 70, pachhattar: 75, assi: 80, nabbe: 90, dedh: 1.5, dhai: 2.5, sau: 100, hazaar: 1000, hazar: 1000 };
export function hindiNumbers(t) {
  const W = Object.keys(HN).sort((a, b) => b.length - a.length).join('|'), big = 'sau|hazaar|hazar|lakh';
  return String(t).replace(new RegExp(`\\b(?:(saadhe|sadhe|sava|paune)\\s+)?(${W}|\\d+(?:\\.\\d+)?)\\s+(${big})\\b(?:\\s+(${W})\\b(?=\\s+(?:rup|rs|ka\\b|ki\\b|ke\\b)))?`, 'gi'), (_, h, n, m, r) => { const v = (HN[n.toLowerCase()] ?? +n) + ({ saadhe: .5, sadhe: .5, sava: .25, paune: -.25 }[(h || '').toLowerCase()] || 0); return String(Math.round(v * (/lakh/i.test(m) ? 1e5 : HN[m.toLowerCase()])) + (r ? HN[r.toLowerCase()] : 0)); })
    .replace(new RegExp(`\\b(${W})(?=\\s+(?:rup[aei]|rs\\b))`, 'gi'), (_, n) => HN[n.toLowerCase()]);
}
export function readText(input) {
  input = hindiNumbers(input);
  const out = { type: 'inv', customer: {}, lines: [], charges: [], discount: null, notes: '' };
  let t = ' ' + String(input).replace(/[\u20b9]|\b(?:rs|inr)\b\.?|\brupees?\b|\/-/gi, ' ').replace(/(\d),(?=\d{2,3}(?:\D|$))/g, '$1') + ' ';
  t = t.replace(/(\d+(?:\.\d+)?)\s*(k|lakhs?|lacs?)\b/gi, (_, n, k) => String(Math.round(n * (/^k$/i.test(k) ? 1e3 : 1e5))));
  const take = (re, fn) => { t = t.replace(re, (...m) => { fn(...m); return ', '; }); };
  take(/[\w.+-]+@[\w-]+\.[\w.]+/, m => out.customer.email = m);
  take(/\b\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]\b/i, m => out.customer.taxId = m.toUpperCase());
  take(/(?:\b(?:phone|mobile|ph|no|number)\b\.?\s*:?\s*)?(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/i, m => out.customer.phone = m.replace(/[^\d+]/g, ''));
  take(new RegExp(`\\bdue\\s*(?:in|within|after)?\\s*(\\d+)\\s*days?`, 'i'), (_, n) => out.dueDays = +n);
  take(new RegExp(`${N}\\s*%\\s*(?:discount|off)\\b|\\b(?:discount|less)\\s*(?:of|at)?\\s*${N}\\s*(%|percent)?`, 'i'), (_, a, b, p) => out.discount = a || p ? { value: +(a || b), type: '%' } : { value: +b, type: 'amt' });
  let tax = null; take(new RegExp(`(?:\\b(?:plus|with|add)\\s+)?(?:${N}\\s*(?:%|percent)\\s*(?:gst|tax|vat|igst)\\b|\\b(?:gst|tax|vat|igst)\\s*(?:at|@|of)?\\s*${N}\\s*(?:%|percent)?)`, 'i'), (_, a, b) => tax = +(a || b));
  take(new RegExp(`\\b(?:advance|already paid|paid|received)\\s*(?:of|is)?\\s*${N}|${N}\\s*(?:advance|paid|received)\\b(?:\\s+already)?`, 'i'), (_, a, b) => out.paid = +(a || b));
  for (let i = 0; i < 3; i++) take(new RegExp(`\\b((?:home )?delivery|freight|shipping|transport|packing|courier)\\s*(?:charges?|cost)?\\s*(?:of|at|is|for|:)?\\s*${N}(?!\\s*(?:x|\\*|@))`, 'i'), (_, l, a) => out.charges.push({ label: cap(l), amount: +a }));
  const ty = { quotation: 'quote', quote: 'quote', estimate: 'quote', proforma: 'pro', challan: 'challan', 'purchase order': 'po', 'credit note': 'credit' }, tm = t.match(/\b(quotation|quote|estimate|proforma|challan|purchase order|credit note)\b/i); if (tm) out.type = ty[tm[1].toLowerCase()];
  const who = s => out.customer.name = s.trim().split(/\s+/).map(cap).join(' ');
  let hit = false;
  t = t.replace(/^[\s,]*(?:please\s+)?(?:make|create|generate|prepare|raise|write)?\s*(?:me\s+)?(?:an?|the)?\s*(?:(?:tax\s+)?(?:bill|invoice|quotation|quote|estimate|proforma(?:\s+invoice)?|(?:delivery\s+)?challan|purchase order|credit note)\b)?\s*(?:for|to)?\s*(?::|,)?\s*/i, m => { hit = /\b(for|to)\s*$/i.test(m.trim()) || /\b(bill|invoice|quotation|quote|estimate|proforma|challan)\b/i.test(m); return ''; });
  if (hit) t = t.replace(/^([^\d,:;\n]+?)(?=\s*(?:[,:;\n]|\bfor\b|\d))/i, (m, n) => { const rest = t.slice(m.length); if (n.trim().split(/\s+/).length > 6 || !/\d/.test(rest)) return m; who(n.replace(/\s+(?:for|of)\s*$/i, '')); return ','; }).replace(/^,\s*for\b/i, ',');
  if (!out.customer.name) t = t.replace(/\b(?:to|customer(?: name)?(?: is)?:?)\s+([^\d,:;\n]+?)(?=\s+(?:at|for|@)\s|\s*[,;\n]|\s*$)/i, (_, n) => { who(n); return ' '; });
  if (!out.customer.name) t = t.replace(/\bfor\s+([A-Z][^\d,:;\n]*?)(?=\s*[,;\n]|\s*$)/, (_, n) => { who(n); return ' '; });
  for (let p of t.split(/[,;\n+]|\band\b|\baur\b/i)) {
    p = p.replace(/\b(?:sold|bill|add|also|i|we)\b/gi, m => /^(sold|also)$/i.test(m) ? ' ' : m).replace(/\s+/g, ' ').replace(/^[\s:.*•-]+|[\s.:-]+$/g, ''); if (!/[a-z\u0900-\u0dff]/i.test(p)) continue;
    let m, l; const E = '(?:\\s*(?:each|per\\s+[a-z ]+|\\/\\s*[a-z]+|only|ka|ke))?$';
    if (m = p.match(new RegExp(`^${N}\\s*(${UN})?\\b\\s*(?:x\\b|of\\b)?\\s*(.+?)\\s*(@|\\bat\\b|\\bfor\\b|\\bx\\b|\\*|-|:|=|\\s)\\s*${N}(${E.slice(0, -1)})$`, 'i'))) { const q = +m[1], tot = /for|=/i.test(m[4]) && !m[6].trim(); l = { name: m[3], qty: q, unit: unit(m[2]), rate: tot && q ? +(m[5] / q).toFixed(4) : +m[5] }; }
    else if (m = p.match(new RegExp(`^(.+?)\\s*[-:]?\\s*${N}\\s*(${UN})?\\s*(?:@|\\bat\\b|\\bx\\b|\\*)\\s*${N}${E}`, 'i'))) l = { name: m[1], qty: +m[2], unit: unit(m[3]), rate: +m[4] };
    else if (m = p.match(new RegExp(`^(.+?)\\s*(?:@|\\bat\\b|\\bfor\\b|-|:|=)?\\s*${N}${E}`, 'i'))) l = { name: m[1], qty: 1, unit: '', rate: +m[2] };
    else if (m = p.match(new RegExp(`^${N}\\s*(${UN})?\\b\\s*(?:x\\b|of\\b)?\\s*(.+)$`, 'i'))) l = { name: m[3], qty: +m[1], unit: unit(m[2]), rate: null };
    else l = { name: p, qty: 1, unit: '', rate: null };
    l.name = cap(l.name.replace(/^(?:for|of|a|an|the)\s+/i, '').replace(/\s+(?:for|at|of)$/i, '').trim()); if (tax !== null) l.tax = tax; if (l.name) out.lines.push(l);
  }
  return out;
}
const str = (v, n = 200) => typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, n) : '';
const pos = v => { if (v === null || v === undefined || v === '') return null; const n = num(v); return n >= 0 && n < 1e12 ? n : null; };
const key = s => s.toLowerCase().replace(/[^a-z0-9\u0900-\u0dff]+/g, ' ').trim().replace(/(\w{3,}?)s\b/g, '$1');
const match = (name, list) => { const k = key(name); return k && (list.find(x => x.name === name) || list.find(x => key(x.name) === k) || (l => l.length === 1 ? l[0] : null)(list.filter(x => k.length > 3 && ` ${key(x.name)} `.includes(` ${k} `)))); };
export function toBill(d) { const n = v => v === '' || v == null ? null : num(v); return { type: d.type, customer: { name: d.party.name, phone: d.party.phone, email: d.party.email, address: d.party.addr, taxId: d.party.taxId }, lines: d.lines.filter(l => l.name || l.rate).map(l => ({ name: l.name, desc: l.desc, qty: n(l.qty), unit: l.unit, rate: n(l.rate), disc: n(l.disc), tax: n(l.tax), hsn: l.hsn, x: l.x })), discount: { value: n(d.disc), type: d.discType }, charges: (d.charges || []).map(c => ({ label: c.label, amount: n(c.amount) })), notes: d.notes }; }
// Everything from outside is checked field by field before it touches the draft.
export function applyBill(b, d, biz, items = [], parties = [], change = false) {
  const c = b?.customer || {}, p = d.party, name = str(c.name, 120), saved = name && match(name, parties);
  if (saved && (!change || saved.name !== p.name)) { const { id, bizId, ...r } = saved; Object.assign(p, r); if (r.state) d.pos = r.state; } else if (name) p.name = name;
  for (const [f, k, n] of [['phone', 'phone', 30], ['email', 'email', 120], ['addr', 'address', 400], ['taxId', 'taxId', 30]]) if (str(c[k], n)) p[f] = str(c[k], n);
  if (biz.taxMode === 'gst' && /^\d{2}[A-Z]{5}/i.test(p.taxId || '') && STATES[p.taxId.slice(0, 2)]) p.state = d.pos = p.taxId.slice(0, 2);
  const old = d.lines, lines = (Array.isArray(b?.lines) ? b.lines : []).slice(0, 200).map(l => {
    const nm = str(l?.name, 200); if (!nm && pos(l?.rate) === null) return null; const s = match(nm, items), was = change && old.find(o => o.name === nm), q = pos(l.qty), rate = pos(l.rate), tax = pos(l.tax), x = {};
    for (const cu of biz.custom || []) { const v = str(l.x?.[cu.id] ?? l.x?.[cu.label], 60); if (v && (cu.kind !== 'multiply' || pos(v) !== null)) x[cu.id] = v; }
    return { name: s && key(s.name) === key(nm) ? s.name : cap(nm), desc: str(l.desc, 500) || s?.desc || '', hsn: str(l.hsn, 12) || s?.hsn || '', qty: String(q === null ? 1 : q), unit: (u => UMAP[u.toLowerCase()] || u)(str(l.unit, 15)) || s?.unit || '', rate: rate !== null ? String(rate) : s && s.rate !== '' && s.rate != null ? String(s.rate) : '', disc: pos(l.disc) ? String(Math.min(100, pos(l.disc))) : '', tax: String(tax !== null && tax <= 100 ? tax : s?.tax ?? was?.tax ?? biz.defaultTax ?? 0), x };
  }).filter(Boolean);
  if (lines.length) d.lines = lines; if (lines.some(l => l.disc) && !biz.cols.disc) biz.cols.disc = true;
  const dv = pos(b?.discount?.value); if (dv !== null || change) { d.disc = dv ? String(dv) : ''; d.discType = b?.discount?.type === 'amt' ? 'amt' : '%'; }
  if (Array.isArray(b?.charges)) d.charges = b.charges.filter(x => pos(x?.amount)).slice(0, 10).map(x => ({ label: str(x.label, 60) || 'Extra charge', amount: String(pos(x.amount)), tax: String((d.charges || []).find(o => o.label === x.label)?.tax ?? biz.defaultTax ?? 0) }));
  if (typeof b?.taxIncluded === 'boolean' && biz.taxMode !== 'none') d.inclusive = b.taxIncluded;
  if (!change && /^\d{4}-\d{2}-\d{2}$/.test(b?.date || '') && iso(new Date(b.date + 'T12:00')) === b.date) d.date = b.date;
  if ((biz.credit || d.type === 'quote') && pos(b?.dueDays) !== null && pos(b.dueDays) < 3650) d.due = addDays(d.date, Math.round(pos(b.dueDays)));
  if (str(b?.notes, 1000)) d.notes = str(b.notes, 1000);
  if (biz.credit && pos(b?.paid) && d.type === 'inv') d.payments = [{ id: 'adv' + Date.now(), date: d.date, amount: pos(b.paid), mode: 'Cash', ref: 'Advance' }];
  const unsure = (Array.isArray(b?.unsure) ? b.unsure : []).map(u => str(u, 80)).filter(Boolean).slice(0, 5);
  return { found: lines.length, unsure, left: !biz.credit && !change && d.type === 'inv' ? pos(b?.paid) || 0 : 0, check: [...(p.name ? [] : ['the customer’s name']), ...d.lines.filter(l => l.name && l.rate === '').map(l => `the price of ${l.name}`)] };
}
export const docType = b => DOC_TYPES[b?.type] ? b.type : 'inv';

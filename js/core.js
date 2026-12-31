// Pure logic: money, tax, numbering, words. No DOM, so it runs in tests too.
export const num = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : 0; };
export function round(x, d = 2) {
  if (!Number.isFinite(x) || x === 0) return 0;
  const s = Math.sign(x), a = Number(Math.abs(x).toPrecision(13));
  if (a < 1e-6 || a > 1e20) return a < 1e-6 ? 0 : x;
  return s * Number(Math.round(Number(a + 'e' + d)) + 'e-' + d);
}
const digitCache = {};
export function digits(cur) {
  if (cur in digitCache) return digitCache[cur];
  try { return digitCache[cur] = new Intl.NumberFormat('en', { style: 'currency', currency: cur }).resolvedOptions().maximumFractionDigits; } catch { return 2; }
}
export function money(n, cur = 'INR', symbol = true) {
  const d = digits(cur), loc = cur === 'INR' ? 'en-IN' : 'en-US';
  const o = { minimumFractionDigits: d, maximumFractionDigits: d };
  if (symbol) Object.assign(o, { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol' });
  try { return new Intl.NumberFormat(loc, o).format(n || 0).replace(/^-(\D+)/, '-$1'); } catch { return (n || 0).toFixed(d); }
}
export const qtyFmt = n => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 }).format(n);

export const CURRENCIES = { INR: ['Rupees', 'Paise'], USD: ['Dollars', 'Cents'], EUR: ['Euros', 'Cents'], GBP: ['Pounds', 'Pence'], AED: ['Dirhams', 'Fils'], SAR: ['Riyals', 'Halalas'], SGD: ['Singapore Dollars', 'Cents'], AUD: ['Australian Dollars', 'Cents'], CAD: ['Canadian Dollars', 'Cents'], NZD: ['New Zealand Dollars', 'Cents'], JPY: ['Yen', ''], NPR: ['Nepalese Rupees', 'Paisa'], BDT: ['Taka', 'Poisha'], LKR: ['Sri Lankan Rupees', 'Cents'], KWD: ['Kuwaiti Dinars', 'Fils'], BHD: ['Bahraini Dinars', 'Fils'], OMR: ['Omani Rials', 'Baisa'], QAR: ['Qatari Riyals', 'Dirhams'], MYR: ['Ringgit', 'Sen'], THB: ['Baht', 'Satang'], IDR: ['Rupiah', 'Sen'], PHP: ['Pesos', 'Centavos'], ZAR: ['Rand', 'Cents'], KES: ['Kenyan Shillings', 'Cents'], NGN: ['Naira', 'Kobo'], CHF: ['Swiss Francs', 'Centimes'], HKD: ['Hong Kong Dollars', 'Cents'] };

const ONES = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' ');
const TENS = ', , Twenty, Thirty, Forty, Fifty, Sixty, Seventy, Eighty, Ninety'.split(',').map(s => s.trim());
const below1000 = n => {
  const out = [];
  if (n >= 100) { out.push(ONES[Math.floor(n / 100)], 'Hundred'); n %= 100; }
  if (n >= 20) { out.push(TENS[Math.floor(n / 10)]); n %= 10; if (n) out.push(ONES[n]); } else if (n) out.push(ONES[n]);
  return out.join(' ');
};
export function intWords(n, indian) {
  if (n === 0) return 'Zero';
  const out = [];
  if (indian) {
    if (n >= 1e7) { out.push(intWords(Math.floor(n / 1e7), true), 'Crore'); n %= 1e7; }
    if (n >= 1e5) { out.push(below1000(Math.floor(n / 1e5)), 'Lakh'); n %= 1e5; }
    if (n >= 1e3) { out.push(below1000(Math.floor(n / 1e3)), 'Thousand'); n %= 1e3; }
  } else for (const [v, w] of [[1e12, 'Trillion'], [1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']])
    if (n >= v) { out.push(intWords(Math.floor(n / v), false), w); n %= v; }
  if (n) out.push(below1000(n));
  return out.join(' ');
}
export function amountWords(x, cur = 'INR') {
  const d = digits(cur), a = Math.abs(round(x, d)), [big, small] = CURRENCIES[cur] || [cur, ''];
  let whole = Math.floor(a), frac = Math.round((a - whole) * 10 ** d);
  const ind = ['INR', 'NPR', 'BDT', 'LKR'].includes(cur);
  return `${big} ${intWords(whole, ind)}${frac ? ` and ${intWords(frac, ind)} ${small || 'Hundredths'}` : ''} Only`;
}

export const STATES = { '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh', '97': 'Other Territory', '96': 'Outside India (export)' };
const UT = ['04', '26', '31', '35', '38'];

export function gstinCheck(g) {
  g = String(g || '').trim().toUpperCase();
  if (!g) return '';
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(g)) return 'A GSTIN has 15 characters, like 29ABCDE1234F1Z5. Check this one.';
  const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'; let s = 0;
  for (let i = 0; i < 14; i++) { const p = A.indexOf(g[i]) * (i % 2 ? 2 : 1); s += Math.floor(p / 36) + p % 36; }
  if (A[(36 - s % 36) % 36] !== g[14]) return 'The last character does not match the rest of this GSTIN. Check for a typing mistake.';
  if (!STATES[g.slice(0, 2)]) return 'This GSTIN starts with an unknown state code.';
  return '';
}

export const DOC_TYPES = {
  inv: { name: 'Invoice', plural: 'Invoices', prefix: 'INV', sale: 1, pay: true },
  quote: { name: 'Quotation', plural: 'Quotations', prefix: 'QTN' },
  pro: { name: 'Proforma invoice', plural: 'Proforma invoices', prefix: 'PI' },
  challan: { name: 'Delivery challan', plural: 'Delivery challans', prefix: 'DC' },
  po: { name: 'Purchase order', plural: 'Purchase orders', prefix: 'PO' },
  credit: { name: 'Credit note', plural: 'Credit notes', prefix: 'CN', sale: -1 },
};
export function docTitle(doc, biz) {
  const own = biz.titles?.[doc.type];
  if (own) return own;
  if (doc.type === 'inv' && biz.taxMode === 'gst') {
    if (biz.composition) return 'Bill of supply';
    return 'Tax invoice';
  }
  return DOC_TYPES[doc.type].name;
}

export function calc(doc, biz) {
  const cur = doc.currency || biz.currency || 'INR', d = digits(cur), r = x => round(x, d);
  const gst = biz.taxMode === 'gst', lut = gst && doc.supply === 'lut';
  const taxed = biz.taxMode !== 'none' && !(gst && biz.composition) && !lut;
  const rcm = gst && taxed && !!doc.rcm, incl = taxed && !!doc.inclusive && !rcm;
  const inter = gst && !!doc.pos && !!biz.state && doc.pos !== biz.state;
  const mults = (biz.custom || []).filter(c => c.kind === 'multiply');
  const lines = (doc.lines || []).map(l => {
    const qty = biz.cols?.qty === false ? 1 : num(l.qty);
    let q = qty; for (const m of mults) { const v = l.x?.[m.id]; if (v !== undefined && v !== '') q *= num(v); }
    const gross = r(q * num(l.rate)), disc = biz.cols?.disc ? r(gross * Math.min(100, Math.max(0, num(l.disc))) / 100) : 0;
    return { qty, gross, disc, net: r(gross - disc), rate: taxed ? num(l.tax) : 0, hsn: l.hsn || '' };
  });
  const sub = r(lines.reduce((s, l) => s + l.net, 0));
  let discount = doc.discType === 'amt' ? r(num(doc.disc)) : r(sub * num(doc.disc) / 100);
  discount = Math.max(0, Math.min(discount, Math.max(0, sub)));
  let left = discount; const live = lines.filter(l => l.net > 0);
  live.forEach((l, i) => { const share = i === live.length - 1 ? left : Math.min(left, r(discount * l.net / sub)); l.share = share; left = r(left - share); });
  const charges = (doc.charges || []).map(c => ({ label: c.label, net: r(num(c.amount)), rate: taxed ? num(c.tax) : 0, hsn: c.hsn || '', charge: true }));
  const T = { cgst: 0, sgst: 0, igst: 0, tax: 0, taxable: 0 }, rates = {}, hsn = {};
  for (const l of [...lines, ...charges]) {
    const base = r(l.net - (l.share || 0)), p = l.rate;
    let c = 0, s = 0, i = 0, tx = 0, taxable = base;
    if (p) {
      const raw = incl ? base * p / (100 + p) : base * p / 100;
      if (gst && !inter) { c = s = r(raw / 2); tx = r(c + s); } else { tx = r(raw); if (gst) i = tx; }
      if (incl) taxable = r(base - tx);
    }
    Object.assign(l, { taxable, cgst: c, sgst: s, igst: i, tax: tx, amount: incl ? base : r(taxable) });
    const add = (o, k, init) => { const t = o[k] ||= { taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0, qty: 0, ...init }; for (const f of ['taxable', 'cgst', 'sgst', 'igst', 'tax']) t[f] = r(t[f] + l[f]); if (l.qty) t.qty += l.qty; };
    add(rates, p, { rate: p }); if (l.net) add(hsn, l.hsn + '|' + p, { hsn: l.hsn, rate: p });
    for (const f in T) T[f] = r(T[f] + l[f]);
  }
  const exact = r(T.taxable + (rcm ? 0 : T.tax));
  const total = doc.round && d > 0 ? Math.round(Number(exact.toPrecision(13))) : exact;
  const paid = r((doc.payments || []).reduce((s, p) => s + num(p.amount), 0));
  return { cur, gst, taxed, rcm, incl, inter, lut, lines, charges, sub, discount, ...T, rates: Object.values(rates).sort((a, b) => a.rate - b.rate), hsn: Object.values(hsn), roundOff: r(total - exact), total, paid, sgstLabel: UT.includes(biz.state) ? 'UTGST' : 'SGST' };
}

export const iso = (dt = new Date()) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export function addPeriod(s, every) {
  if (every === 'weekly') return addDays(s, 7);
  const n = { monthly: 1, quarterly: 3, yearly: 12 }[every], [y, m, d] = s.split('-').map(Number);
  const last = new Date(y, m - 1 + n + 1, 0).getDate(), t = new Date(y, m - 1 + n, Math.min(d, last)); return iso(t);
}
export function fmtDate(s, f = 'dmy') {
  if (!s) return ''; const [y, m, d] = s.split('-'); const M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m - 1];
  return f === 'num' ? `${d}/${m}/${y}` : f === 'mdy' ? `${M} ${+d}, ${y}` : f === 'iso' ? s : `${d} ${M} ${y}`;
}
export function fyOf(date, start = 4) { let [y, m] = date.split('-').map(Number); if (m < start) y--; return start === 1 ? String(y) : `${String(y).slice(2)}-${String(y + 1).slice(2)}`; }
export function fyRange(date, start = 4) { let [y, m] = date.split('-').map(Number); if (m < start) y--; const a = `${y}-${String(start).padStart(2, '0')}-01`; return [a, addDays(addPeriod(a, 'yearly'), -1)]; }

// Number formats: {FY} {YYYY} {YY} {MM} and a run of zeros ending in 1, e.g. {0001}
export function nextNumber(biz, type, date, docs) {
  const f = biz.formats?.[type] || `${DOC_TYPES[type].prefix}/{FY}/{001}`;
  const [y, m] = date.split('-');
  const filled = f.replace(/{FY}/g, fyOf(date, biz.fyStart || 4)).replace(/{YYYY}/g, y).replace(/{YY}/g, y.slice(2)).replace(/{MM}/g, m);
  const mt = filled.match(/{(0*)(\d+)}/) || ['', '', '1'], hasSeq = !!mt[0];
  const [a, b = ''] = hasSeq ? filled.split(mt[0]) : [filled + '-', ''], pad = hasSeq ? mt[1].length + mt[2].length : 1;
  let max = num(mt[2]) - 1;
  for (const x of docs) if (x.bizId === biz.id && x.type === type && x.no?.startsWith(a) && x.no.endsWith(b)) {
    const mid = x.no.slice(a.length, x.no.length - b.length); if (/^\d+$/.test(mid)) max = Math.max(max, +mid);
  }
  return a + String(max + 1).padStart(pad, '0') + b;
}

export function upiLink(biz, amount, note) {
  const q = Object.entries({ pa: biz.upi, pn: biz.name, am: amount.toFixed(2), cu: 'INR', tn: note }).map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, '@')}`);
  return 'upi://pay?' + q.join('&');
}
export function statusOf(doc, biz, all = [], today = iso()) {
  if (doc.status !== 'issued') return { key: doc.status || 'draft', balance: 0, total: calc(doc, biz).total };
  const c = calc(doc, biz);
  // Without credit a finished bill is simply finished: no balance, nothing overdue.
  if (!DOC_TYPES[doc.type].pay || !biz.credit) return { key: 'issued', balance: 0, total: c.total, calc: c };
  const credited = all.filter(x => x.type === 'credit' && x.fromId === doc.id && x.status === 'issued').reduce((s, x) => s + calc(x, x.seller || biz).total, 0);
  const balance = round(c.total - c.paid - credited, digits(c.cur));
  const key = balance <= 0 ? 'paid' : doc.due && doc.due < today ? 'overdue' : c.paid + credited > 0 ? 'part' : 'unpaid';
  return { key, balance, total: c.total, paid: c.paid, credited, calc: c };
}
export const csv = rows => '\ufeff' + rows.map(r => r.map(v => { if (typeof v === 'number') return v; let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
export function parseCsv(t) {
  const rows = [[]]; let q = false, c = ''; t = t.replace(/^\ufeff/, '');
  for (let i = 0; i < t.length; i++) { const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { rows.at(-1).push(c); c = ''; }
    else if (ch === '\n') { rows.at(-1).push(c); c = ''; rows.push([]); } else if (ch !== '\r') c += ch; }
  rows.at(-1).push(c); return rows.filter(r => r.some(x => x.trim()));
}

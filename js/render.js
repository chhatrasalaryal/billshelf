import { calc, money, amountWords, qtyFmt, fmtDate, docTitle, DOC_TYPES, STATES, upiLink, statusOf, digits } from './core.js';
import { LABELS, OLD_TERMS } from './presets.js';
import qrcode from './vendor/qrcode.mjs';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
export const safeColor = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#3E4A5C';
export const safeImg = s => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s || '') ? s : '';
export const PAPER = { A4: [794, 1123], Letter: [816, 1056], A5: [559, 794], '80mm': [302, 0], '58mm': [219, 0] };
export function qrMatrix(text) { const q = qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(text)), 'Byte'); q.make(); return q; }
function qrSvg(text) {
  const q = qrMatrix(text), n = q.getModuleCount(); let p = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`;
  return `<svg class="qr" data-qr="${esc(text)}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="UPI payment QR code"><path d="${p}"/></svg>`;
}
// Issued documents keep the seller details they were issued with.
export const SNAP = ['name', 'address', 'state', 'taxId', 'taxMode', 'taxLabel', 'composition', 'custom', 'cols', 'currency', 'titles'];
export const snapshot = b => structuredClone(Object.fromEntries(SNAP.map(k => [k, b[k]])));
export const sellerOf = (doc, biz) => doc.seller ? { ...biz, ...doc.seller } : biz;

export function docHTML(doc, biz0, all = []) {
  const b = sellerOf(doc, biz0), c = calc(doc, b), cur = c.cur, m = n => money(n, cur), mn = n => money(n, cur, false);
  const lab = k => esc(b.labels?.[k] || LABELS[k]), show = b.show || {}, type = DOC_TYPES[doc.type], p = doc.party || {};
  const thermal = b.template === 'thermal' || PAPER[b.paper]?.[1] === 0;
  const cols = { ...b.cols }, custom = b.custom || [], gst = b.taxMode === 'gst', st = statusOf(doc, b, all);
  if (!c.lines.some(l => l.disc)) cols.disc = false;  if (!c.lines.some(l => l.hsn)) cols.hsn = false;
  const showTax = c.taxed && cols.tax !== false, taxIdName = gst ? 'GSTIN' : b.taxMode === 'single' ? `${b.taxLabel || 'Tax'} no.` : 'Tax ID';
  const pl = s => s ? `<div class="pre">${esc(s)}</div>` : '';
  const logo = show.logo !== false && safeImg(b.logo);
  const stamp = doc.status === 'cancelled' ? 'Cancelled' : doc.type === 'inv' && b.credit && st.key === 'paid' && show.paid !== false ? 'Paid' : doc.status === 'draft' && !doc.sample ? 'Draft' : '';
  const kv = (k, v) => v ? `<div class="kv"><span>${k}</span><b>${esc(v)}</b></div>` : '';
  const D = s => fmtDate(s, b.dateFormat);
  const meta = kv(lab('no'), doc.no) + kv(lab('date'), D(doc.date)) + (doc.due && (b.credit || doc.type === 'quote') ? kv(doc.type === 'quote' ? lab('valid') : lab('due'), D(doc.due)) : '') + (doc.ref ? kv('Against', doc.ref) : '') +
    (gst && doc.pos ? kv(lab('pos'), `${doc.pos}-${STATES[doc.pos]}`) : '') + (c.rcm ? kv('Reverse charge', 'Yes') : '') + (doc.fields || []).filter(f => f.label && f.value).map(f => kv(esc(f.label), f.value)).join('');
  const top = `<section class="b top"><div class="brand">${logo ? `<img class="logo" src="${logo}" alt="">` : ''}<div><div class="bname">${esc(b.name || 'Your business')}</div>${pl(b.address)}${b.taxId ? `<div>${esc(taxIdName)}: ${esc(b.taxId)}</div>` : ''}${show.email !== false ? [b.phone, b.email, b.web].filter(Boolean).map(x => `<div>${esc(x)}</div>`).join('') : ''}</div></div><div class="title"><div class="tname">${esc(docTitle(doc, b))}</div>${stamp ? `<div class="stamp s-${stamp}">${stamp}</div>` : ''}<div class="tmeta">${meta}</div></div></section>`;
  const ship = p.ship && p.ship.trim() ? `<div><div class="h">${lab('shipTo')}</div>${pl(p.ship)}</div>` : '';
  const parties = `<section class="b parties"><div><div class="h">${doc.type === 'po' && !b.labels?.billTo ? 'Supplier' : lab('billTo')}</div><div class="pname">${esc(p.name || (thermal ? 'Walk-in customer' : 'Customer name'))}</div>${pl(p.addr)}${p.taxId ? `<div>${gst ? 'GSTIN' : 'Tax ID'}: ${esc(p.taxId)}</div>` : ''}${[p.phone, p.email].filter(Boolean).map(x => `<div>${esc(x)}</div>`).join('')}</div>${ship}</section>`;
  const heads = [['sno', lab('sno')], ['item', lab('item')], ...(cols.hsn ? [['hsn', lab('hsn')]] : []), ...custom.map(x => [x.kind === 'multiply' ? 'n' : 'x', esc(x.label)]), ...(cols.qty !== false ? [['n', lab('qty')]] : []), ...(cols.rate !== false ? [['n', lab('rate')]] : []), ...(cols.disc ? [['n', lab('disc')]] : []), ...(showTax ? [['n', lab('tax')]] : []), ['n amt', lab('amount')]];
  const rows = (doc.lines || []).map((l, i) => {
    const k = c.lines[i], name = `<div class="iname">${esc(l.name || (doc.status === 'draft' ? 'New item' : ''))}</div>${l.desc ? `<div class="idesc">${esc(l.desc)}</div>` : ''}`;
    const extra = custom.map(x => l.x?.[x.id] ? `${esc(x.label)} ${esc(l.x[x.id])}` : '').filter(Boolean).join(', ');
    if (thermal) return `<tr><td class="item">${name}${extra ? `<div class="idesc">${extra}</div>` : ''}<div class="idesc">${cols.qty !== false ? qtyFmt(k.qty) + (l.unit ? ' ' + esc(l.unit) : '') + ' × ' : ''}${mn(+String(l.rate).replace(/,/g, '') || 0)}${k.disc ? `, less ${esc(l.disc)}%` : ''}${showTax && k.rate ? `, tax ${k.rate}%` : ''}</div></td><td class="n amt">${mn(k.net)}</td></tr>`;
    return '<tr>' + [['sno', i + 1], ['item', name], ...(cols.hsn ? [['hsn', esc(l.hsn)]] : []), ...custom.map(x => [x.kind === 'multiply' ? 'n' : String(l.x?.[x.id] || '').length < 15 ? 'x nw' : 'x', esc(l.x?.[x.id])]), ...(cols.qty !== false ? [['n', qtyFmt(k.qty) + (l.unit ? ` ${esc(l.unit)}` : '')]] : []), ...(cols.rate !== false ? [['n', mn(+String(l.rate ?? 0).replace(/,/g, '') || 0)]] : []), ...(cols.disc ? [['n', l.disc ? esc(l.disc) + '%' : '']] : []), ...(showTax ? [['n', k.rate + '%']] : []), ['n amt', mn(k.net)]].map(([cl, v]) => `<td class="${cl}">${v}</td>`).join('') + '</tr>';
  }).join('');
  const table = thermal ? `<table class="items"><thead><tr><th class="item">${lab('item')}</th><th class="n">${lab('amount')}</th></tr></thead><tbody>${rows}</tbody></table>` : `<table class="items"><thead><tr>${heads.map(([cl, h]) => `<th class="${cl}">${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  const t = (k, v, cl = '') => `<div class="t ${cl}"><span>${k}</span><span>${v}</span></div>`;
  const taxRows = c.rates.filter(r => r.rate && r.tax).map(r => gst ? (c.inter ? t(`IGST ${r.rate}%`, m(r.igst)) : t(`CGST ${r.rate / 2}%`, m(r.cgst)) + t(`${c.sgstLabel} ${r.rate / 2}%`, m(r.sgst))) : t(`${esc(b.taxLabel || 'Tax')} ${r.rate}%`, m(r.tax))).join('');
  const simple = !taxRows && !c.discount && !c.charges.length && !c.roundOff;
  const totals = `<div class="totals">${simple ? '' : t(lab('subtotal') + (c.incl ? ' (tax included)' : ''), m(c.sub))}${c.discount ? t(lab('discount') + (doc.discType !== 'amt' ? ` ${esc(doc.disc)}%` : ''), '-' + m(c.discount)) : ''}${c.charges.filter(x => x.net).map(x => t(esc(x.label || 'Extra charge'), m(x.net))).join('')}${taxRows && (c.incl || c.discount || c.charges.length) ? t(lab('taxable'), m(c.taxable)) : ''}${taxRows}${c.rcm && c.tax ? t('Tax payable by recipient', '-' + m(c.tax)) : ''}${c.roundOff ? t(lab('roundOff'), m(c.roundOff)) : ''}${t(lab('total'), m(c.total), 'grand')}${b.credit && type.pay && doc.status === 'issued' && show.paid !== false ? (c.paid ? t(lab('paid'), m(c.paid)) : '') + (st.credited ? t(lab('credited'), m(st.credited)) : '') + (c.paid || st.credited ? t(lab('balance'), m(Math.max(0, st.balance)), 'bal') : '') : ''}</div>`;
  const legal = [c.lut ? 'Supply meant for export or SEZ under LUT without payment of integrated tax.' : '', gst && b.composition && ['inv', 'credit'].includes(doc.type) ? 'Composition taxable person, not eligible to collect tax on supplies.' : ''].filter(Boolean).map(x => `<div class="legal">${x}</div>`).join('');
  const sum = `<section class="b sum"><div class="left">${show.words !== false ? `<div class="h">${lab('words')}</div><div>${esc(amountWords(c.total, cur))}</div>` : ''}${legal}${doc.notes ? `<div class="h">${lab('notes')}</div>${pl(doc.notes)}` : ''}</div>${totals}</section>`;
  const hs = show.hsnSummary && c.taxed && !thermal ? `<section class="b hsnsum"><table><thead><tr><th>${lab('hsn')}</th><th class="n">${lab('taxable')}</th><th class="n">${gst ? 'GST' : esc(b.taxLabel)} %</th>${gst ? (c.inter ? '<th class="n">IGST</th>' : `<th class="n">CGST</th><th class="n">${c.sgstLabel}</th>`) : ''}<th class="n">Total tax</th></tr></thead><tbody>${c.hsn.map(h => `<tr><td>${esc(h.hsn || 'None')}</td><td class="n">${mn(h.taxable)}</td><td class="n">${h.rate}%</td>${gst ? (c.inter ? `<td class="n">${mn(h.igst)}</td>` : `<td class="n">${mn(h.cgst)}</td><td class="n">${mn(h.sgst)}</td>`) : ''}<td class="n">${mn(h.tax)}</td></tr>`).join('')}</tbody></table></section>` : '';
  const asks = ['inv', 'pro', 'quote'].includes(doc.type), due = b.credit && doc.type === 'inv' && doc.status === 'issued' ? st.balance : c.total;
  const bk = b.bank || {}, bank = asks && show.bank !== false && (bk.acc || bk.name) ? `<div class="bank"><div class="h">${lab('bank')}</div>${kv('Bank', bk.name) + kv('Account no.', bk.acc) + kv(cur === 'INR' ? 'IFSC' : 'Code', bk.ifsc) + kv('Branch', bk.branch)}</div>` : '';
  const qr = asks && doc.type !== 'quote' && show.qr !== false && b.upi && cur === 'INR' && due > 0 && doc.status !== 'cancelled' ? `<div class="qrbox">${qrSvg(upiLink(b, due, doc.no || 'Invoice'))}<div>${lab('scan')}<br>${esc(b.upi)}</div></div>` : '';
  const sg = safeImg(b.signature), sign = show.sign !== false && !thermal ? `<div class="sign"><div>For ${esc(b.name || 'Your business')}</div>${sg ? `<img src="${sg}" alt="">` : '<div class="gap"></div>'}<div>${esc(b.signName || '')}</div><div class="line">${lab('sign')}</div></div>` : '';
  const foot = bank || qr || sign ? `<section class="b foot">${bank}${qr}${sign}</section>` : '';
  const terms = show.terms !== false && doc.terms && (b.credit || doc.terms !== OLD_TERMS) ? `<section class="b terms"><div class="h">${lab('terms')}</div>${pl(doc.terms)}</section>` : '';
  return `<div class="sheet t-${esc(thermal ? 'thermal' : b.template || 'clean')} p-${esc(b.paper || 'A4')}" style="--c:${safeColor(b.color)};--f:'${esc(b.font || 'IBM Plex Sans')}'">${top}${parties}${table}${sum}${hs}${foot}${terms}</div>`;
}

// Lays a document out as real pages, so the preview, the print and the PDF match.
export function layout(host, doc, biz, all) {
  host.innerHTML = docHTML(doc, biz, all);
  const src = host.firstElementChild, paper = biz.template === 'thermal' && PAPER[biz.paper]?.[1] !== 0 ? '80mm' : biz.paper;
  const [W, H] = PAPER[paper] || PAPER.A4; src.style.width = W + 'px';
  if (!H || src.offsetHeight <= H) { if (H) src.style.height = H + 'px'; return [src]; }
  const blocks = [...src.children], pages = [];
  const page = () => { const s = src.cloneNode(false); if (pages.length) s.classList.add('cont'); host.append(s); pages.push(s); return s; };
  src.replaceChildren(); let cur = page(); src.remove();
  const over = () => cur.offsetHeight > H;
  for (const bl of blocks) {
    if (!bl.matches('table.items')) { cur.append(bl); if (over() && cur.children.length > 1) { cur = page(); cur.append(bl); } continue; }
    const rows = [...bl.tBodies[0].rows], start = () => { const t = bl.cloneNode(false); t.append(bl.tHead.cloneNode(true), document.createElement('tbody')); cur.append(t); return t; };
    let t = start();
    for (const r of rows) { t.tBodies[0].append(r); if (over() && (t.rows.length > 2 || pages.length === 1 && cur.children.length > 1 && t.rows.length > 2)) { cur = page(); t = start(); t.tBodies[0].append(r); } }
  }
  pages.forEach((s, i) => { s.style.height = H + 'px'; const n = document.createElement('div'); n.className = 'pageno'; n.textContent = `${doc.no || ''}  Page ${i + 1} of ${pages.length}`; s.append(n); });
  return pages;
}

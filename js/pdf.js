// Turns the laid-out pages into a real PDF: selectable text, vector lines, embedded fonts.
import { layout, qrMatrix } from './render.js';
const FILES = { 'IBM Plex Sans': 'plex', Mukta: 'mukta', Martel: 'martel' }, cache = {};
const rgb = s => { const m = s.match(/[\d.]+/g)?.map(Number); return !m || m[3] === 0 ? null : m.slice(0, 3); };
const has = ch => { const c = ch.codePointAt(0); return c >= 0x20 && c <= 0x7e || c >= 0xa0 && c <= 0x24f || c >= 0x2010 && c <= 0x2015 || c >= 0x2018 && c <= 0x201e || [0x20ac, 0x20b9, 0x2022, 0x2026, 0x2122, 0x2212].includes(c); };
const lib = () => window.jspdf ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('./vendor/jspdf.umd.min.js', import.meta.url); s.onload = ok; s.onerror = () => no(new Error('The PDF maker did not load. Check your connection and try again.')); document.head.append(s); });
const font = async f => cache[f] ||= await fetch(new URL(`../fonts/${f}.ttf`, import.meta.url)).then(r => { if (!r.ok) throw new Error('A font did not load. Try again.'); return r.arrayBuffer(); }).then(b => { let s = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); });
const ctx = document.createElement('canvas').getContext('2d');

export async function makePdf(doc, biz, all) {
  await lib();
  const fam = FILES[biz.font] ? biz.font : 'IBM Plex Sans', key = FILES[fam];
  const [reg, bold] = await Promise.all([font(key + '-400'), font(key + '-700')]);
  await Promise.all([document.fonts.load(`16px "${fam}"`), document.fonts.load(`700 16px "${fam}"`)]);
  const host = document.createElement('div'); host.className = 'offpage'; document.body.append(host);
  try {
    const pages = layout(host, doc, biz, all); await Promise.all([...host.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
    let pdf; const K = .75;
    for (const pg of pages) {
      const R = pg.getBoundingClientRect(), size = [R.width * K, R.height * K], o = size[0] > size[1] ? 'l' : 'p';
      if (!pdf) { pdf = new window.jspdf.jsPDF({ unit: 'pt', format: size, orientation: o, compress: true, putOnlyUsedFonts: true });
        for (const [st, d] of [['normal', reg], ['bold', bold]]) { pdf.addFileToVFS(`${key}-${st}.ttf`, d); pdf.addFont(`${key}-${st}.ttf`, key, st); }
        pdf.setProperties({ title: doc.no || 'Invoice', author: biz.name, creator: 'BillShelf' });
      } else pdf.addPage(size, o);
      paint(pdf, pg, R, K, key);
    }
    return pdf.output('blob');
  } finally { host.remove(); }
}
function paint(pdf, root, R, K, key) {
  const X = x => (x - R.left) * K, Y = y => (y - R.top) * K;
  const walk = el => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect(); if (s.display === 'none') return;
    const bg = rgb(s.backgroundColor); if (bg && r.width && r.height) { pdf.setFillColor(...bg); pdf.rect(X(r.left), Y(r.top), r.width * K, r.height * K, 'F'); }
    if (el.matches('svg.qr')) { const q = qrMatrix(el.dataset.qr), n = q.getModuleCount(), u = r.width * K / n; pdf.setFillColor(0, 0, 0);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; pdf.rect(X(r.left) + x * u, Y(r.top) + y * u, w * u, u + .05, 'F'); x += w; } return; }
    if (el.tagName === 'IMG') { if (el.naturalWidth) { const f = Math.min(r.width / el.naturalWidth, r.height / el.naturalHeight), w = el.naturalWidth * f, h = el.naturalHeight * f, right = s.objectPosition.startsWith('100%'); pdf.addImage(el.src, X(right ? r.right - w : r.left), Y(r.top + (r.height - h) / 2), w * K, h * K, undefined, 'FAST'); } return; }
    for (const [side, x1, y1, x2, y2] of [['Top', r.left, r.top, r.right, r.top], ['Bottom', r.left, r.bottom, r.right, r.bottom], ['Left', r.left, r.top, r.left, r.bottom], ['Right', r.right, r.top, r.right, r.bottom]]) {
      const w = parseFloat(s[`border${side}Width`]), c = rgb(s[`border${side}Color`]), st = s[`border${side}Style`]; if (!w || !c || st === 'none') continue;
      const h = w / 2 * (side === 'Top' || side === 'Left' ? 1 : -1), v = side === 'Top' || side === 'Bottom';
      pdf.setDrawColor(...c); pdf.setLineWidth(w * K); pdf.setLineDashPattern(st === 'dashed' ? [3, 2] : [], 0); pdf.line(X(x1 + (v ? 0 : h)), Y(y1 + (v ? h : 0)), X(x2 + (v ? 0 : h)), Y(y2 + (v ? h : 0)));
    }
    for (const n of el.childNodes) if (n.nodeType === 1) walk(n); else if (n.nodeType === 3 && n.data.trim()) text(n, s);
  };
  const text = (n, s) => {
    const px = parseFloat(s.fontSize), b = +s.fontWeight >= 600, col = rgb(s.color) || [0, 0, 0], rg = document.createRange();
    ctx.font = `${b ? 700 : 400} ${px}px ${s.fontFamily}`; const asc = ctx.measureText('Hg').fontBoundingBoxAscent;
    const put = (t, r) => {
      if ([...t].every(has)) { pdf.setFont(key, b ? 'bold' : 'normal'); pdf.setFontSize(px * K); pdf.setTextColor(...col); pdf.text(t, X(r.left), Y(r.top + asc)); return; }
      const c = document.createElement('canvas'), z = 5; c.width = Math.ceil((r.width + 4) * z); c.height = Math.ceil((r.height + 6) * z); const g = c.getContext('2d');
      g.scale(z, z); g.font = ctx.font; g.fillStyle = s.color; g.fillText(t, 2, asc + 3); pdf.addImage(c.toDataURL(), 'PNG', X(r.left - 2), Y(r.top - 3), (r.width + 4) * K, (r.height + 6) * K, undefined, 'FAST');
    };
    for (const m of n.data.matchAll(/\S+/g)) {
      rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const rs = [...rg.getClientRects()].filter(r => r.width);
      if (rs.length <= 1) { if (rs[0]) put(m[0], rs[0]); continue; }
      let run = '', at = null; // a long word that wrapped: draw it line by line
      const flush = () => { if (run) put(run, at); run = ''; at = null; };
      let i = m.index; for (const ch of m[0]) { rg.setStart(n, i); rg.setEnd(n, i += ch.length); const r = rg.getBoundingClientRect(); if (at && Math.abs(r.top - at.top) > 2) flush(); if (!at) at = { left: r.left, top: r.top, width: 0, height: r.height }; at.width = r.right - at.left; run += ch; } flush();
    }
  };
  walk(root);
}

import { samples } from './samples.js'; import { layout, esc, safeColor } from './render.js';
const s = samples(), shelf = document.getElementById('hshelf'), box = document.getElementById('hpaper'), stage = document.getElementById('hstage'); let at = 0;
const doc = i => s.docs.find(d => d.bizId === s.biz[i].id);
function show() { const b = s.biz[at], pg = layout(box, doc(at), b, s.docs), k = Math.min(b.paper === '80mm' ? 1.15 : 1, stage.clientWidth / pg[0].offsetWidth); box.style.width = pg[0].offsetWidth + 'px'; box.style.transform = `scale(${k})`; box.style.marginLeft = Math.max(0, (stage.clientWidth - pg[0].offsetWidth * k) / 2) + 'px'; [...shelf.children].forEach((e, i) => e.setAttribute('aria-pressed', i === at)); }
shelf.innerHTML = s.biz.map((b, i) => `<button type="button" class="spine" style="--s:${safeColor(b.color)}" data-i="${i}"><span>${esc(b.name)}</span></button>`).join('');
shelf.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { at = +b.dataset.i; show(); } }; addEventListener('resize', show); document.fonts.ready.then(show); show();

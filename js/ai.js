import { AI_URL } from './config.js'; import { readText, hindiNumbers } from './reader.js';
export const hasAI = !!AI_URL;
const WHY = { quota: 'Today’s free AI limit is used up. It starts again tomorrow.', slow: 'That was many requests in a minute. Wait a little.', big: 'That photo is too large.' };
export async function photo(file) { const i = new Image(); i.src = URL.createObjectURL(file); await i.decode(); const z = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = i.naturalWidth * z; c.height = i.naturalHeight * z; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82); }
// Returns { bill, by: 'ai' | 'app', why }
export async function understand(q, useAI) {
  let why = ''; q = { ...q, text: hindiNumbers(q.text || '') };
  if (hasAI && useAI) try {
    const r = await fetch(AI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q), signal: AbortSignal.timeout(45000) }), j = await r.json().catch(() => ({}));
    if (r.ok && j.bill) return { bill: j.bill, by: 'ai' }; why = WHY[j.error] || 'The AI could not read that just now.';
  } catch { why = navigator.onLine ? 'The AI did not answer.' : 'You are offline, so the AI is not available.'; }
  if (q.image || q.bill) throw new Error(why || 'This needs the AI, which is turned off.');
  return { bill: readText(q.text), by: 'app', why };
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; export const canSpeak = !!SR;
export const VOICES = { 'en-IN': 'English', 'hi-IN': 'हिन्दी', 'kn-IN': 'ಕನ್ನಡ', 'ta-IN': 'தமிழ்', 'te-IN': 'తెలుగు', 'mr-IN': 'मराठी', 'bn-IN': 'বাংলা', 'gu-IN': 'ગુજરાતી' };
let rec; export function listen(lang, onText, onEnd) { if (rec) { rec.stop(); return; } rec = new SR(); rec.lang = lang; rec.interimResults = true; rec.continuous = true; let err = ''; rec.onresult = e => onText([...e.results].map(r => r[0].transcript).join(' ')); rec.onerror = e => err = { 'not-allowed': 'Allow the microphone for this site, then try again.', network: 'Speech needs an internet connection.', 'no-speech': 'I did not hear anything. Try again.' }[e.error] || ''; rec.onend = () => { rec = null; onEnd(err); }; rec.start(); }

// Hoca karşılaştırması ve videodaki bilgi düzeltmeleri (data/hocalar.json, araclar/hocalar.py üretir)
import { esc } from './util.js';
let H = null, p = null;
export const hocalarYukle = () => p ||= fetch('data/hocalar.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : Promise.reject())).then(d => (H = d)).catch(() => { p = null; return null; });
const GRUP = { geo: 'mat', tr: 'tde' };
export const hoca = (kanal, ders) => { const k = (kanal || '').trim(), l = H?.dersler.filter(d => !ders || d.key === (GRUP[ders] || ders)) || []; for (const d of l) { const h = d.hocalar.find(x => x.kanal === k); if (h) return h; } return null; };
export const puan = (x) => x.toFixed(1).replace('.', ',');
export const hocaNot = (kanal, ders) => { const h = hoca(kanal, ders); return h ? `<span class="ho-k">Anlatım ${puan(h.anlatim)}${h.n < 2 ? ' · tek video' : ''}</span>` : ''; };
export const hocaKime = (kanal, ders) => { const h = hoca(kanal, ders); return h ? `<p class="src ho-kime">${esc(h.kime)} <a href="#hocalar">Hocaları karşılaştır</a></p>` : ''; };
// Konuyu kısmen kapsayan videoda neyin atlanacağı (araclar/video_genislet.py)
export const atlaHtml = (v) => (v?.atla ? `<p class="ho-a"><b>Atlayabilirsin:</b> ${esc(v.atla)}</p>` : '');
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const duzeltmeHtml = (vid) => { const l = H?.duzeltme[vid]; return l ? `<div class="ho-d"><b>Videoda düzeltme</b>${l.map(([s, t]) => `<p><span class="mono">${mmss(s)}</span> ${esc(t)}</p>`).join('')}</div>` : ''; };

// Sepet: çalışmak için ayrılan parçalar. Kayıt hints '11:s:<anahtar>' { t }; buluta öteki kayıtlarla gider.
// Anahtar: q:<soru> · y:<konu>#<n> yazılı sorusu · d:<konu>[.<adım>] ders · o:<konu> özet ve formül · g:<konu>/<dosya> şekil · n:<nokta>@<konu> · c:<konu> kartlar
import { $, toast } from './util.js';
import { Store } from './store.js';

const ON = '11:s:';
export const sepet = () => Store.all('hints').filter(([k]) => k.startsWith(ON)).map(([k, v]) => ({ a: k.slice(ON.length), t: v.t || 0 })).sort((x, y) => x.t - y.t);
export const icinde = (a) => !!Store.get('hints', ON + a);
const koy = (a, t) => Store.put('hints', ON + a, { t }, { silent: true });
export function sepetle(a) { const v = icinde(a); v ? Store.del('hints', ON + a) : koy(a, Date.now()); rozet(); return !v; }
export function sepeteKoy(L) { const y = L.filter((a) => !icinde(a)), t = Date.now(); y.forEach((a, i) => koy(a, t + i)); rozet(); return y.length; }
export function sepetBosalt() { for (const { a } of sepet()) Store.del('hints', ON + a); rozet(); }

export const konusu = (a) => { const [t, x] = [a.slice(0, 1), a.slice(2)]; return t === 'n' ? x.split('@')[1] : t === 'g' ? x.split('/')[0] : t === 'd' ? x.split('.')[0] : x.split(/[~#]/)[0]; };
// Karışık eklenen parçaları PDF bölümlerine ayırır. K: { sira(konu) → sıra ya da -1, tur(soru) → 'test' | 'acik' }
export function duzenle(L, K) {
  const o = { oku: [], formul: [], test: [], acik: [], yazili: [], kart: [] }, oku = new Map();
  const bol = (k) => oku.get(k) || oku.set(k, { k, ozet: false, ders: [], nokta: [], sekil: [] }).get(k);
  const S = L.map((x, i) => ({ ...x, i, k: konusu(x.a) })).filter((x) => K.sira(x.k) >= 0).sort((x, y) => K.sira(x.k) - K.sira(y.k) || x.t - y.t || x.i - y.i);
  for (const { a, k } of S) {
    const x = a.slice(2);
    if (a[0] === 'q') o[K.tur(x)].push(x);
    else if (a[0] === 'y') o.yazili.push(x);
    else if (a[0] === 'c') o.kart.push(k);
    else if (a[0] === 'o') { bol(k).ozet = true; o.formul.push(k); }
    else if (a[0] === 'g') bol(k).sekil.push(x.split('/')[1]);
    else if (a[0] === 'n') bol(k).nokta.push(x.split('@')[0]);
    else if (a[0] === 'd') { const b = bol(k), n = +x.split('.')[1]; if (!n) b.ders = true; else if (b.ders !== true) b.ders = [...b.ders, n].sort((p, q) => p - q); }
  }
  o.oku = [...oku.values()]; return o;
}

// ── düğme ve üst çubuktaki rozet ──
const IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 9.500h15l-1.300 8.700a2.200 2.200 0 0 1-2.200 1.800H8a2.200 2.200 0 0 1-2.200-1.800z"/><path d="M8.300 9.500 10.800 4M15.700 9.500 13.200 4"/><path class="art" d="M12 12.300v4.800M9.600 14.700h4.800"/><path class="ok" d="m9.500 14.800 1.900 1.900 3.300-3.600"/></svg>';
export const sepBtn = (a, ad = 'Sepete ekle') => `<button type="button" class="sp-b" data-sep="${a}" aria-pressed="${icinde(a)}" title="${ad}">${IC}<span>${ad}</span></button>`;
export function rozet() { const e = $('#sepetBtn'); if (!e) return; const n = sepet().length; e.dataset.n = n || ''; e.setAttribute('aria-label', n ? `Sepet, ${n} parça` : 'Sepet, boş'); }
export function sepetKur() {
  const e = document.createElement('a'); e.id = 'sepetBtn'; e.className = 'sp-u'; e.href = '#sepet'; e.innerHTML = IC; $('.top-actions').before(e); rozet();
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('[data-sep]'); if (!b) return; ev.preventDefault();
    const L = b.dataset.sep.split('|'), n = L.length;                       // birden çok anahtar: hepsi birden eklenir, çıkarılmaz
    if (n > 1) { const y = sepeteKoy(L); toast(y ? `${y} parça sepete eklendi` : 'Hepsi zaten sepette'); b.setAttribute('aria-pressed', 'true'); return; }
    const v = sepetle(L[0]); b.setAttribute('aria-pressed', String(v)); toast(v ? `Sepete eklendi, toplam ${sepet().length} parça` : 'Sepetten çıkarıldı');
  });
}

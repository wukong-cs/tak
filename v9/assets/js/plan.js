// Yıl planı masası: 11. sınıf konuları haftalarına göre. Kokpit'te eğik durur, açılınca düzleşir ve konulara tıklanır.
// Sarı: açık yanlışın olan konu. Beyaz çizgi: bu hafta. Sarı çizgi: yazılı.
import { esc } from './util.js';

const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], DONEM = { 1: [1, 18], 2: [19, 37] };
// MEB 2026–2027: 14 Eylül; ara tatiller 16 Kasım ve 8 Mart, yarıyıl 25 Ocak (hafta sayısına girmezler)
const pzt = (h) => new Date(Date.UTC(2026, 8, 14) + (h - 1 + (h > 9 ? 1 : 0) + (h > 18 ? 2 : 0) + (h > 22 ? 1 : 0)) * 6048e5);
const TEK = ['tar', 'cog', 'fel', 'tde'], SIRA = ['mat', 'fiz', 'kim', 'bio', ...TEK];
const haftaYeri = (t) => { const d = Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8)); for (let h = 37; h; h--) if (d >= pzt(h).getTime()) return h + Math.min(6, (d - pzt(h)) / 864e5) / 7; return 1; };

export function planHtml({ konular, H, dik, yazili, DERS }) {
  const serit = new Map();   // üst üste binen konular iki sıraya dönüşümlü dizilir
  for (const d of SIRA) { const son = [0, 0]; let r = 1; for (const k of konular.filter((z) => z.ders === d)) { r = TEK.includes(d) ? 0 : son[0] === son[1] ? 1 - r : son[0] < son[1] ? 0 : 1; son[r] = k.hafta[1]; serit.set(k.id, r); } }
  const alan = (n) => {
    const [b, s] = DONEM[n], w = 100 / (s - b + 1), x = (h) => (h - b) * w; let a = '';
    for (let h = b; h <= s; h++) {
      const g = pzt(h), tatil = h === 10 || h === 23;
      if (h > b) a += `<i class="hf" style="left:${x(h)}%"></i>`;
      if (h === b || g.getUTCMonth() !== pzt(h - 1).getUTCMonth()) a += `<span class="ayad" style="left:${x(h)}%">${AY[g.getUTCMonth()]}</span>`; else if (tatil) a += `<span class="ayad t" style="left:${x(h)}%">ara tatil</span>`;
      a += `<span class="gun${h === H ? ' bu' : ''}" style="left:${x(h)}%">${g.getUTCDate()}</span>`;
    }
    if (H >= b && H <= s) a += `<i class="bugun" style="left:${x(H)}%"></i>`;
    SIRA.forEach((d, i) => {
      const l = konular.filter((k) => k.ders === d && k.hafta[0] <= s && k.hafta[1] >= b);
      a += `<div class="sat${TEK.includes(d) ? ' tek' : ''}" style="grid-row:${i + 2}">${yazili.filter((y) => y[1].includes(d)).map((y) => haftaYeri(y[0])).filter((h) => h >= b && h < s + 1).map((h) => `<i class="sinav" style="left:${x(h)}%"></i>`).join('')}`;
      for (const k of l) {
        const p = Math.max(b, k.hafta[0]), q = Math.min(s, k.hafta[1]);
        a += `<a class="kn r${serit.get(k.id)}${dik.has(k.id) ? ' dik' : ''}${k.hafta[0] > H ? ' sonra' : ''}" href="#11/${k.id}" title="${esc(k.ad)}" style="left:calc(${x(p)}% + 3px);width:calc(${(q - p + 1) * w}% - 5px)"><span>${esc(k.ad)}</span></a>`;
      }
      a += '</div>';
    });
    return `<div class="alan" data-alan="${n}">${a}</div>`;
  };
  const d = H > 18 ? 2 : 1;
  return `<section class="pm" data-duz="0" data-donem="${d}" aria-label="Yıl planı">
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="yum" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation=".45 .8"/></filter></svg>
    <div class="pm-b"><h2>Yıl planı</h2><p class="pm-a"><span><i class="v"></i>açık yanlışın var</span><span><i class="b"></i>bu hafta</span><span><i class="s"></i>yazılı</span></p>
      <div class="seg pm-d">${[1, 2].map((n) => `<button type="button" data-donem-sec="${n}" aria-pressed="${n === d}">${n}. dönem</button>`).join('')}</div><button class="btn btn-s" type="button" data-pm>Yatır</button></div>
    <button class="pm-ac" type="button" data-pm><span>Yıl planını aç</span></button>
    <div class="masa"><div class="tabla"><div class="serler">${SIRA.map((x, i) => `<div class="serit" style="grid-row:${i + 2}"><span>${DERS[x][0]}</span></div>`).join('')}</div>${alan(1)}${alan(2)}</div></div></section>`;
}
export function planTik(e, kok) {
  const pm = kok.querySelector('.pm'); if (!pm) return false;
  const s = e.target.closest('[data-donem-sec]');
  if (s) { pm.dataset.donem = s.dataset.donemSec; pm.querySelectorAll('[data-donem-sec]').forEach((b) => b.setAttribute('aria-pressed', String(b === s))); return true; }
  if (!e.target.closest('[data-pm]')) return false;
  const duz = pm.dataset.duz !== '1'; pm.dataset.duz = duz ? '1' : '0';
  if (duz) setTimeout(() => pm.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 60);
  return true;
}

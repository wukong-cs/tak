// Yazılı soru havuzu: öğrenme çıktısına göre bütün açık uçlu sorular, tek tek kendini puanlama (#11/yazili/<ders>-havuz).
// Sorular data/anla/<konu>.json içindeki yazili listesinden: ders sonundakiler ve icerik/yazili/ havuzu (derle.py birleştirir, h: ile sıralı; dersi olmayan konuda K.yh = 1).
// Kayıt: '11:z:<ders>'.h { soru kimliği: yüzde }. ort: yazili.js'in ders, senaryo ve kayıt işlevleri.
import { $, $$, esc, I } from '../util.js';
import { dersAl } from './anla.js';

const GUC = { 1: 'kolay', 2: 'orta', 3: 'zor' };
export const yaziliSorulari = async (X, D) => {
  const H = [], K = [...new Set(D.cikti.flatMap((c) => c.k || []))].filter((k) => X.konu(k)?.anla || X.konu(k)?.yh);
  await Promise.all(K.map((k) => dersAl(k).then((A) => (A.yazili || []).forEach((y) => H.push({ id: y.id, kod: y.kod, k, y }))).catch(() => null)));
  return H;
};

export function havuz(app, d, X, { D, sen, ad, senaryo, oku }) {
  let dead = false, H = [];
  const notlar = () => oku().h || {}, renk = (y) => (y == null ? '' : y >= 85 ? 'iyi' : y >= 50 ? 'orta' : 'az');
  const ciktilar = () => D.cikti.map((c) => ({ c, n: sen == null ? c.s.filter(Boolean).length : c.s[sen], L: H.filter((q) => (q.kod || D.cikti.find((x) => x.k?.includes(q.k))?.kod) === c.kod) })).filter((x) => x.L.length).sort((a, b) => b.n - a.n);
  const satir = (q, i) => {
    const y = notlar()[q.id];
    return `<details class="yp-d" data-h="${esc(q.id)}"><summary><b>${i + 1}. soru</b><span>${q.y.zr ? GUC[q.y.zr] + ', ' : ''}${q.y.puan} puan</span><em class="${renk(y)}">${y == null ? '' : '%' + y}</em></summary><div class="yh"></div></details>`;
  };
  const ic = (q) => `<div class="md yz-q">${X.md(q.y.s)}</div><button type="button" class="btn" data-ac>Kâğıda çözdüm, puanla</button>
    <div class="yh-p" hidden><ul class="al-ol yz-o">${q.y.olcut.map(([p, t]) => `<li><label><input type="checkbox" value="${p}"><b class="mono">${p}</b><span class="md">${X.mdi(t)}</span></label></li>`).join('')}</ul>
    <p class="yz-top">Puanın: <b><i class="yh-t">0</i> / ${q.y.puan}</b></p>${q.y.kacan ? `<p class="yh-k md"><b>Puan burada kaçar:</b> ${X.mdi(q.y.kacan)}</p>` : ''}<details class="yz-or"><summary>Tam puanlık cevap</summary><blockquote class="md">${X.md(q.y.ornek)}</blockquote></details></div>`;
  function ciz() {
    const C = ciktilar(), N = notlar(), bak = sen == null ? H : C.filter((x) => x.n).flatMap((x) => x.L), bit = bak.filter((q) => N[q.id] != null).length;
    const etiket = (n, L) => (sen == null ? `${L.length} soru` : n ? `sınavda ${n} soru, burada ${L.length}` : 'senaryonda yok');
    app.innerHTML = `<div class="page-head"><div><h1>${ad} soru havuzu</h1><p>${sen == null ? `${H.length} açık uçlu soru. Senaryonu seçersen sana çıkacak konular üste gelir.` : `${senaryo} için ${bak.length} soru, ${bit} tanesini puanladın.`}</p></div><a class="btn" href="#11/yazili/${d}">${ad} yazılısı</a></div>
      ${C.length ? C.map(({ c, n, L }) => `<section class="card yr"><div class="card-h"><h2>${esc(c.ad)}</h2><span class="label">${etiket(n, L)}</span></div>${L.map(satir).join('')}</section>`).join('') : '<section class="card empty"><h3>Bu dersin havuzu henüz boş</h3></section>'}
      <p class="src">Sorular ve puanlama bu sitenin; MEB'in örnek yazılısının biçimine göre hazırlandı. Yazılıda çıkacak soruların kendisi değildir.</p>`;
  }
  const bul = (e) => H.find((q) => q.id === e.closest('[data-h]').dataset.h);
  const acilinca = ({ target: x }) => { if (!x.matches?.('[data-h]') || !x.open) return; const y = $('.yh', x); if (!y.innerHTML) y.innerHTML = ic(bul(x)); };
  const click = (e) => { const b = e.target.closest('[data-ac]'); if (b) { $('.yh-p', b.parentElement).hidden = false; b.hidden = true; } };
  const degisince = ({ target: t }) => {
    if (!t.matches('.yz-o input')) return;
    const x = t.closest('[data-h]'), q = bul(x), p = $$('.yz-o input:checked', x).reduce((a, i) => a + +i.value, 0), y = Math.round((100 * p) / q.y.puan), m = $('summary em', x), r = oku();
    $('.yh-t', x).textContent = p; m.textContent = '%' + y; m.className = renk(y); X.yz.yaz(d, { ...r, h: { ...r.h, [q.id]: y } });
  };
  yaziliSorulari(X, D).then((L) => { if (!dead) { H = L; ciz(); } });
  app.addEventListener('toggle', acilinca, true); app.addEventListener('click', click); app.addEventListener('change', degisince);
  return () => { dead = true; app.removeEventListener('toggle', acilinca, true); app.removeEventListener('click', click); app.removeEventListener('change', degisince); };
}
export const havuzKarti = (d) => `<section class="card"><h2>Tek tek çalış</h2><p class="muted">Yazılıdaki gibi açık uçlu sorular, konu konu. Çöz, ölçüte göre kendini puanla, puanın nereden kaçtığını gör.</p><a class="btn" href="#11/yazili/${d}-havuz">Soru havuzunu aç${I.arrow}</a></section>`;

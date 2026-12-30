// Konu anlatımı: her ekranda bir fikir. Metin, ders kitabı şekli, çözülmüş örnek, sık yapılan hata, tek kontrol sorusu.
// Veri data/anla/<konu>.json (araclar/derin/*.py üretir). Kayıt hints '11:a:<konu>': { g: biten adımlar, t }.
// Kitap şekilleri MEB paketinden gelir (meb.js), yayımlanamaz. Paket yoksa açık lisanslı görsel ya da kitaptaki yeri gösterilir.
import { $, $$, esc, I, mdReady, mdToHtml, kaydir } from '../util.js';
import { Store } from '../store.js';
import { oynat, mmss } from '../oynatici.js';
import { mebJson, mebUrl } from '../meb.js';
import { sepBtn } from '../sepet.js';
import { sahneHtml, sahneKur } from './sahne.js';

const md = (t) => (window.katex ? mdToHtml(t) : `<p>${esc(t)}</p>`);
const mdi = (t) => md(t).replace(/^\s*<p>([\s\S]*)<\/p>\s*$/, '$1');
const anahtar = (k) => '11:a:' + k;
export const anlaKayit = (k) => Store.get('hints', anahtar(k)) || { g: [] };
const al = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));
const veri = new Map(); let sekiller = null;
export const kitapSekilleri = () => sekiller ||= mebJson('konular.json').then((x) => { if (!x) sekiller = null; return x || {}; });
const yukle = (k) => {
  if (!veri.has(k)) veri.set(k, Promise.all([al(`data/anla/${k}.json`), Promise.all([mebJson('liste.json'), kitapSekilleri()]).then(([l, s]) => ({ ...l, ...Object.fromEntries((s[k] || []).map((g) => [g.s, { ...g, yol: 'k/' + g.s }])) })), mdReady().catch(() => null)]).catch((e) => { veri.delete(k); throw e; }));
  return veri.get(k);
};

// Yazılı sorusunun kimliği: ders sorusu <konu>#<sıra>, havuz sorusu <konu>#h<havuzdaki sıra>. Derse soru eklenince havuz kayıtları kaymaz.
export const dersAl = (k) => yukle(k).then(([D]) => { (D.yazili || []).forEach((y, i) => { y.id ||= `${k}#${y.h ? 'h' + y.h : i}`; }); return D; });

// ── görsel ──
const sekil = (src, w, h, alt, y, kaynak, sinif = '', dur = '') => `<figure class="al-gr ${sinif}"><div>${dur ? `<picture><source media="(prefers-reduced-motion:reduce)" srcset="${dur}">` : ''}<img src="${src}" width="${w}" height="${h}" loading="lazy" alt="${esc(alt.replace(/[*$\\]/g, ''))}">${dur ? '</picture>' : ''}</div><figcaption class="md">${mdi(y)}<small>${kaynak}</small></figcaption></figure>`;
function gorselHtml(b, M) {
  const k = M[b.sekil || b.meb];
  if (k) return sekil(mebUrl(k.yol || `${b.meb}.webp`), k.w, k.h, b.ym, b.ym, esc(k.k));
  if (b.g) { const g = b.g; return sekil(`assets/gorsel/${g.dosya}`, g.w, g.h, b.y, b.y, g.hesap ? 'Formülden hesaplanarak çizildi.' : `${esc(g.yapan)}, <a href="${esc(g.sayfa)}" target="_blank" rel="noopener">Wikimedia Commons</a>, ${esc(g.lisans)}${g.degisti ? ', ' + esc(g.degisti) : ''}`, g.foto ? 'foto' : '', g.dur ? `assets/gorsel/${g.dur}` : ''); }
  return b.mebk ? `<p class="al-kit">Kitabında: ${esc(b.mebk)}. ${mdi(b.ym)}</p>` : '';
}
const tabloHtml = (t) => `<div class="al-tk"><table class="al-tb"><thead><tr>${t[0].map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map((r) => `<tr>${r.map((h, i) => (i ? `<td>${esc(h)}</td>` : `<th scope="row">${esc(h)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const ornekHtml = (o) => `<section class="al-kart"><h2>Örnek</h2><div class="md al-s">${md(o.s)}</div><ol class="md">${o.yol.map((y) => `<li>${mdi(y)}</li>`).join('')}</ol><p class="md al-c">${mdi(o.c)}</p></section>`;
const blok = (b, M) => (typeof b === 'string' ? `<div class="md al-m">${md(b)}</div>` : b.t ? tabloHtml(b.t) : b.o ? ornekHtml(b.o) : gorselHtml(b, M));

// ── video: bir fikri en iyi anlatan bölüm (araclar/izle ile izlenip puanlandı) ──
export const anHtml = (a) => `<div class="an" data-an="${esc(a.id)}@${a.bas}-${a.son}"><button type="button" class="an-k" aria-label="Oynat: ${esc(a.kanal)}, ${mmss(a.bas)} ile ${mmss(a.son)} arası" style="background-image:url('https://i.ytimg.com/vi/${esc(a.id)}/mqdefault.jpg')"><i></i></button>
  <div><b>${esc(a.kanal)}</b><span class="src">${mmss(a.bas)} – ${mmss(a.son)}, ${mmss(a.son - a.bas)} sürer</span><p>${esc(a.neden)}</p></div></div>`;
export function anTik(e, bitti) {
  const k = e.target.closest('.an-k'); if (!k) return false;
  const el = k.closest('.an'), [id, ar] = el.dataset.an.split('@'), [bas, son] = ar.split('-').map(Number), ad = $('b', el).textContent;
  el.classList.add('acik'); const kap = document.createElement('div'); kap.className = 'an-v'; k.replaceWith(kap);
  oynat(kap, { id, baslik: ad }, { bas, son, bitti }); return true;
}
export function anlarHtml(k) {
  if (!k.anlar?.length) return '';
  return `<div class="fk">${k.anlar.map((f) => `<details><summary><span>${esc(f.ad)}</span><span class="src">${f.an.length ? mmss(f.an[0].son - f.an[0].bas) : 'video yok'}</span></summary>
    ${f.not ? `<p class="fk-n">${esc(f.not)}</p>` : ''}${f.an.map(anHtml).join('')}${f.adim ? `<a class="btn btn-s" href="#11/${k.id}/anla-${f.adim}">Bu fikri yazılı oku</a>` : ''}</details>`).join('')}</div>`;
}

// ── kitaptaki şekiller: 11. sınıf konusu ve 9–10 bölümü aynı kartı kullanır. Şekli olmayan konuda ya da paket yokken gizli kalır. ──
export async function sekilKarti(el, id) {
  const L = (await kitapSekilleri())[id]; if (!el?.isConnected || !L?.length) return false;
  const kart = (g) => `<button type="button" data-kt="${esc(g.s)}"><span class="kt-i"><img loading="lazy" src="${esc(mebUrl('k/' + g.s))}" width="${g.w}" height="${g.h}" alt="${esc(g.b)}"></span><b>${esc(g.b)}</b><small>${esc(g.k)}</small></button>`;
  el.hidden = false; el.innerHTML = `<div class="card-h"><h2>Kitaptaki şekiller</h2><span class="label">dokun, büyüt</span></div><div class="kt-g">${L.map(kart).join('')}</div><dialog class="zoom"><form method="dialog"><span class="sp-z"></span><button class="btn btn-s">Kapat</button></form><img alt=""><p></p></dialog>`;
  el.onclick = (e) => {
    const k = e.target.closest('[data-kt]'), d = $('dialog', el); if (e.target === d) return d.close(); if (!k) return;
    const g = $('img', k); $('img', d).src = g.src; $('img', d).alt = g.alt; $('p', d).textContent = g.alt; $('.sp-z', d).innerHTML = sepBtn(`g:${id}/${k.dataset.kt}`, 'Şekli sepete ekle'); d.showModal();
  };
  return true;
}

// ── kontrol sorusu ──
const soruHtml = (q, harf) => `<div class="${harf ? 'on-o' + (q.g ? ' harf' : '') : 'al-o'}" role="group" aria-label="Şıklar">${q.o.map(([t], i) => `<button type="button" data-al="${i}">${harf ? `<b>${'ABCDE'[i]}</b>` : ''}${q.g ? '' : `<span class="md">${mdi(t)}</span>`}</button>`).join('')}</div><div class="al-f md" aria-live="polite"></div>`;
// Sahnenin noktasında resimli test sorusu varsa (MEB paketi yüklüyken) yazılı sorunun yerine o gelir
function resimliSoru(S, M, k) {
  const q = (M?.soru || []).find((x) => x.k === k && x.t && S.nokta.includes(x.b)); if (!q) return S.yokla;
  const dogru = `${q.yol.map((y) => `<p>${mdi(y)}</p>`).join('')}<p><b>Kontrol:</b> ${mdi(q.kt)}</p>`;
  return { g: q, c: 'ABCDE'.indexOf(q.c), o: [...'ABCDE'].map((L) => [L, L === q.c ? dogru : mdi(q.n?.[L] || 'Bu değil. Soruya dönüp bir daha dene.')]) };
}
function isaretle(kutu, q, i) {
  const L = $$('[data-al]', kutu), dogru = i === q.c;
  L.forEach((b, n) => { if (n === i) b.classList.add(dogru ? 'ok' : 'no'); if (dogru || n === i) b.disabled = true; });
  $('.al-f', kutu).innerHTML = q.g ? q.o[i][1] : md(q.o[i][1]);
}

// k: { id, ad, geri: '#…', yol: (n) => '#…', anlar?, sahne? }. Sahnesi olan konuda adımların yerini sahneler alır, son sayfa aynı kalır.
export function anla(app, k, no, renk) {
  let dead = false, kapat = null; no = Math.max(1, no || 1);
  app.innerHTML = '<div class="skeleton" style="height:320px"></div>';
  Promise.all([yukle(k.id), k.sahne ? al(`data/sahne/${k.id}.json`) : null, k.sahne ? mebJson('sorular.json') : null]).then(([[D, M], SH, SM]) => {
    if (dead) return;
    const L = SH ? SH.sahne : D.adim, N = L.length, sonAdim = D.anlatsana?.length || D.yazili?.length, son = no > N && sonAdim, A = L[Math.min(no, N) - 1], kay = anlaKayit(k.id), T = [...L, ...(sonAdim ? [{ ad: 'Şimdi sen anlat' }] : [])];
    const an = (k.anlar || D.anlar)?.find((f) => f.adim === no && f.an.length)?.an[0];
    const Y = SH && !son ? resimliSoru(A, SM, k.id) : A.kontrol;
    app.innerHTML = `<div class="al ${SH && !son ? 'al-sh' : ''}" style="--acc:${renk || 'var(--v-yz)'}">
      <nav class="al-n" aria-label="Dersin adımları">${T.map((a, i) => `<a href="${k.yol(i + 1)}" ${i + 1 === Math.min(no, T.length) ? 'aria-current="step"' : ''} class="${a.no && kay.g.includes(a.no) ? 'bitti' : ''}" title="${esc(a.ad)}" aria-label="${i + 1}. ${esc(a.ad)}"></a>`).join('')}</nav>
      <header class="al-b"><p class="al-ust"><span class="al-no">${Math.min(no, T.length)} / ${T.length}</span><a href="${k.geri}">${esc(k.ad)}</a>${son || SH ? '' : sepBtn(`d:${k.id}.${no}`, 'Bu adımı sepete ekle')}</p><h1>${son ? 'Şimdi sen anlat' : esc(A.ad)}</h1></header>
      ${son ? sonHtml(D, k) : SH ? sahneHtml(A, soruHtml(Y, true), Y.g) : `${A.govde.map((b) => blok(b, M)).join('')}
      <dl class="al-uy"><dt>Yanlış</dt><dd class="md">${mdi(A.yanlis)}</dd><dt>Doğrusu</dt><dd class="md">${mdi(A.dogru)}</dd></dl>
      ${an ? `<section class="al-kart al-vid"><h2>Hocadan dinle</h2>${anHtml(an)}</section>` : ''}
      <section class="al-kart al-kon"><h2>Anladın mı?</h2><div class="md al-s">${md(A.kontrol.s)}</div>${soruHtml(A.kontrol)}</section>`}
      <div class="row al-alt">${no > 1 ? `<a class="btn" href="${k.yol(no - 1)}">Önceki</a>` : ''}<span class="spacer"></span>${no >= T.length ? `<a class="btn btn-p" href="${k.geri}">${k.id.startsWith('b') ? 'Bölüme dön' : 'Sorulara geç'}${I.arrow}</a>` : `<a class="btn btn-p" href="${k.yol(no + 1)}">${no === N ? 'Kendin anlat' : esc(T[no].ad)}${I.arrow}</a>`}</div></div>`;
    const bitir = () => { if (!kay.g.includes(A.no)) { kay.g = [...kay.g, A.no]; Store.put('hints', anahtar(k.id), { g: kay.g, t: Date.now() }, { silent: true }); $(`.al-n a:nth-child(${no})`, app)?.classList.add('bitti'); } };
    if (SH && !son) kapat = sahneKur(app, A, (y) => { if (no + y >= 1 && no + y <= T.length) location.hash = k.yol(no + y); });
    app.onclick = (e) => {
      if (anTik(e, ({ bolum }) => { if (bolum) $('.al-kon', app)?.scrollIntoView({ behavior: kaydir(), block: 'center' }); })) return;
      const b = e.target.closest('[data-al]');
      if (b) {
        isaretle(b.closest('.al-kon'), Y, +b.dataset.al);
        if (+b.dataset.al === Y.c) bitir();
        return;
      }
      const by = e.target.closest('[data-buyut]'); if (by) { by.setAttribute('aria-pressed', String(by.getAttribute('aria-pressed') !== 'true')); return; }
      const g = e.target.closest('[data-gor]'); if (g) { $('.al-orn', g.closest('.al-kart')).hidden = false; g.remove(); return; }
      const c = e.target.closest('.yz-o input'); if (c) { const y = c.closest('.yz'); $('.yz-t', y).textContent = $$('.yz-o input:checked', y).reduce((a, x) => a + +x.value, 0); }
    };
  }).catch((e) => { console.error(e); if (!dead) app.innerHTML = `<div class="card empty"><h3>Ders yüklenemedi</h3><p>İnternetini kontrol edip sayfayı yenile.</p><p style="margin-top:12px"><a class="btn" href="${k.geri}">Konuya dön</a></p></div>`; });
  return () => { dead = true; app.onclick = null; kapat?.(); };
}
function sonHtml(D, k) {
  const Y = (D.yazili || []).filter((y) => !y.h), n = (D.yazili || []).length - Y.length;   // h: havuz sorusu, yazılı sayfasında çözülür
  return `<p class="al-gir">Bir konuyu gerçekten anlayıp anlamadığını, kitaba bakmadan anlatırken görürsün. Yaz ya da sesli söyle, sonra örnekle karşılaştır. Yazdığın kaydedilmez.</p>
  ${(D.anlatsana || []).map((a) => `<section class="al-kart"><div class="md al-s">${md(a.s)}</div><textarea rows="4" aria-label="Senin anlatımın"></textarea>
    <button type="button" class="btn al-gb" data-gor>Karşılaştır</button><div class="al-orn" hidden><ul class="al-ol">${a.olcut.map((o) => `<li><label><input type="checkbox"><span class="md">${mdi(o)}</span></label></li>`).join('')}</ul><blockquote class="md">${md(a.ornek)}</blockquote></div></section>`).join('')}
  ${Y.length ? `<h2 class="al-yb">Yazılıda böyle sorulur</h2>${Y.map((y, i) => `<section class="al-kart yz"><h2>${i + 1}. soru, ${y.puan} puan</h2><div class="md al-s">${md(y.s)}</div>
    <button type="button" class="btn al-gb" data-gor>Cevabı ve puanlamayı gör</button><div class="al-orn" hidden><ul class="al-ol yz-o">${y.olcut.map(([p, t]) => `<li><label><input type="checkbox" value="${p}"><b class="mono">${p}</b><span class="md">${mdi(t)}</span></label></li>`).join('')}</ul><p class="yz-top">Kendine verdiğin puan: <b><span class="yz-t">0</span> / ${y.puan}</b></p><blockquote class="md">${md(y.ornek)}</blockquote></div></section>`).join('')}` : ''}${n ? `<p class="row"><a class="btn" href="#11/yazili/${k.id.split('-')[0]}-havuz">Havuzda bu konudan ${n} soru daha${I.arrow}</a></p>` : ''}`;
}

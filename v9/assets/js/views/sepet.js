// Sepet sayfası ve kâğıdı. Kâğıt ekranda ne ise PDF'te odur: yazdırırken kabuk gizlenir, yalnız .kg kalır (us.css, @media print).
// Sıra: okunacaklar, formüller, sorular (testler iki sütun, açık uçlular yazma yeriyle), yazılı soruları, kartlar; en sonda cevaplar.
import { $, esc, I, fmtDate, toast } from '../util.js';
import { Local } from '../store.js';
import { sepet, sepetle, sepetBosalt, duzenle, konusu, rozet } from '../sepet.js';
import { mebUrl, mebVar } from '../meb.js';
import { kitapSekilleri, dersAl } from './anla.js';
import { D } from '../data.js';

const TUR = { q: 'Soru', y: 'Yazılı sorusu', d: 'Ders', o: 'Özet ve formül', g: 'Şekil', n: 'Nokta notu', c: 'Kartlar' };

export function sepetSayfa(app, X) {
  let dead = false; const st = Object.assign({ cevap: true, yer: true }, Local.get('sepet', {}));
  const sira = X.konuSirasi(), konu = (k) => X.konu(k) || (D.ch.has(+k.slice(1)) ? { id: k, ad: D.ch.get(+k.slice(1)).ad, ders: D.ch.get(+k.slice(1)).grup, bolum: +k.slice(1), kart: [], ozet: [], formul: [], tuzak: [] } : null);
  const K = { sira: (k) => { const i = sira.indexOf(k); return i >= 0 ? i : konu(k) ? 1000 + +k.slice(1) : -1; }, tur: (id) => { const q = X.QM.get(id)?.q; return q?.meb && !q.t ? 'acik' : 'test'; } };
  const dersAd = (k) => X.DERS[konu(k)?.ders]?.[0] || '';
  async function topla() {
    const L = sepet().filter(({ a }) => (a[0] !== 'q' || X.QM.has(a.slice(2))) && K.sira(konusu(a)) >= 0), S = duzenle(L, K), dk = new Set([...S.oku.filter((b) => b.ders === true || b.ders.length).map((b) => b.k), ...S.yazili.map((x) => x.split('#')[0])]);
    const A = new Map(await Promise.all([...dk].map((k) => dersAl(k).then((d) => [k, d]).catch(() => [k, null])))), SK = await kitapSekilleri();
    return { L, S, A, SK };
  }
  // Listedeki adı
  function ad({ a }, { A }) {
    const x = a.slice(2), k = konusu(a), t = a[0];
    if (t === 'q') { const q = X.QM.get(x).q; return q.meb ? esc(q.kay) : X.mdi(q.s.split('\n')[0]); }
    if (t === 'y') return X.mdi((A.get(k)?.yazili?.[+x.split('#')[1]]?.s || konu(k).ad).split('\n')[0]);
    if (t === 'd') { const n = +x.split('.')[1]; return esc(n ? A.get(k)?.adim?.[n - 1]?.ad || konu(k).ad : `${konu(k).ad}, bütün ders`); }
    return esc((t === 'n' && X.ad(x.split('@')[0])) || konu(k).ad);
  }

  // ── kâğıt ──
  const fig = (k, dosya, SK, y) => { const g = (SK[k] || []).find((z) => z.s === dosya); return g && mebVar() ? `<figure class="kg-f" style="--en:${Math.min(1, g.w / g.h / 1.1).toFixed(2)}"><img src="${esc(mebUrl('k/' + g.s))}" width="${g.w}" height="${g.h}" alt="${esc(g.b)}"><figcaption>${X.mdi(y || g.b)}</figcaption></figure>` : ''; };
  const tablo = (t) => `<table><thead><tr>${t[0].map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map((r) => `<tr>${r.map((h) => `<td>${esc(h)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const blok = (b, k, SK) => (typeof b === 'string' ? X.md(b) : b.t ? tablo(b.t) : b.o ? `<div class="kg-o"><b>Örnek</b>${X.md(b.o.s)}<ol>${b.o.yol.map((y) => `<li>${X.mdi(y)}</li>`).join('')}</ol><p><b>${X.mdi(b.o.c)}</b></p></div>` : b.sekil ? fig(k, b.sekil, SK, b.ym) : '');
  function okuHtml(b, { A, SK }) {
    const k = konu(b.k), dv = A.get(b.k), adim = dv ? (b.ders === true ? dv.adim.map((_, i) => i + 1) : b.ders) : [], derste = new Set(adim.flatMap((n) => (dv.adim[n - 1]?.govde || []).filter((x) => x.sekil).map((x) => x.sekil)));
    const oz = k.bolum ? D.ozet?.bolumler?.[k.bolum] : k;
    return `<section class="kg-k"><h3><span>${esc(dersAd(b.k))}</span>${esc(k.ad)}</h3>
      ${b.ozet && oz?.tam ? `<p>${X.mdi(oz.tam.ana)}</p>${oz.tam.bolum.map(([g, L]) => `<h4>${esc(g)}</h4>${L.map(([a, x, n, t]) => `<p class="kg-z"><b>${X.mdi(a)}:</b> ${X.mdi(x)}<br><span>${X.mdi(n)}${t ? ` <b>Tuzak:</b> ${X.mdi(t)}` : ''}</span></p>`).join('')}`).join('')}` : b.ozet && oz ? `${oz.ozet?.length ? `<ul>${oz.ozet.map((x) => `<li>${X.mdi(x)}</li>`).join('')}</ul>` : ''}${oz.tuzak?.length ? `<div class="kg-t"><b>Karıştırılanlar</b><ul>${oz.tuzak.map((x) => `<li>${X.mdi(x)}</li>`).join('')}</ul></div>` : ''}` : ''}
      ${adim.map((n) => { const a = dv.adim[n - 1]; return a ? `<h4>${esc(a.ad)}</h4>${a.govde.map((x) => blok(x, b.k, SK)).join('')}${a.yanlis ? `<p class="kg-y"><b>Yanlış:</b> ${X.mdi(a.yanlis)} <b>Doğrusu:</b> ${X.mdi(a.dogru)}</p>` : ''}` : ''; }).join('')}
      ${b.nokta.map((n) => { const m = X.not(n); return m ? `<h4>${esc(X.ad(n))}</h4><p>${X.mdi(m[0])}</p><p class="kg-y"><b>Sık yanlış:</b> ${X.mdi(m[1])}</p>` : ''; }).join('')}
      ${b.sekil.filter((s) => !derste.has(s)).map((s) => fig(b.k, s, SK)).join('')}</section>`;
  }
  const basla = (ad, sinif = '') => `<h2 class="${sinif}">${ad}</h2>`;
  // Sorular ders ve konu başlığı altında toplanır, numara baştan sona sürer
  function sorular(ids, no, ic) {
    const g = []; for (const id of ids) { const k = konusu('q:' + id); if (g.at(-1)?.k !== k) g.push({ k, L: [] }); g.at(-1).L.push(id); }
    return g.map(({ k, L }) => `<h3 class="kg-sk"><span>${esc(dersAd(k))}</span>${esc(konu(k).ad)}</h3>${L.map((id) => ic(id, no.n++)).join('')}`).join('');
  }
  const HARF = 'ABCDE', mebRes = (q) => `<img src="${esc(mebUrl(q.g))}" width="${q.w}" height="${q.h}" alt="Kitap sorusu"><small>${esc(q.kay)}</small>`;
  const testHtml = (id, n) => { const { q } = X.QM.get(id); return `<article class="kg-s"><b class="kg-n">${n}</b><div>${q.meb ? mebRes(q) : `${X.md(q.s)}${q.sek ? `<figure class="sk">${q.sek}</figure>` : ''}<ol class="kg-si ${q.o.every((x) => x.length < 26) ? 'kisa' : ''}">${q.o.map((x, i) => `<li><b>${HARF[i]}</b>${X.mdi(x)}</li>`).join('')}</ol>`}</div></article>`; };
  const cizgi = (n) => (st.yer ? `<div class="kg-c">${'<i></i>'.repeat(n)}</div>` : '');
  const acikHtml = (id, n) => { const { q } = X.QM.get(id); return `<article class="kg-s"><b class="kg-n">${n}</b><div>${mebRes(q)}${cizgi(Math.min(8, 3 + (q.c.match(/[b-hçğ]\) /g) || []).length))}</div></article>`; };
  const yaziliHtml = (id, n, A) => { const [k, i] = id.split('#'), y = A.get(k)?.yazili?.[+i]; return y ? `<article class="kg-s"><b class="kg-n">${n}</b><div>${X.md(y.s)}<small>${y.puan} puan</small>${cizgi(Math.min(12, 4 + 2 * y.olcut.length))}</div></article>` : ''; };
  const cevapHtml = (id, n) => { const { q } = X.QM.get(id); return `<article class="kg-v"><b class="kg-n">${n}</b><div><p><b>${q.meb && !q.t ? '' : 'Cevap '}${X.mdi(q.c)}</b></p>${q.yol ? `<ol>${q.yol.map((x) => `<li>${X.mdi(x)}</li>`).join('')}</ol>` : `<p>${X.mdi(q.z || '')}</p>`}</div></article>`; };
  function kagit(V) {
    const { S, A } = V, no = { n: 1 }, sor = [...S.test, ...S.acik], ilkY = sor.length + 1, F = S.formul.map((k) => [k, konu(k).bolum ? (D.ozet?.bolumler?.[konu(k).bolum]?.formul || []).map((f) => [f.baslik, f.tex]) : konu(k).tam ? [] : konu(k).formul]).filter(([, f]) => f?.length);
    const anahtar = S.test.map((id, i) => `<span><b>${i + 1}</b>${X.QM.get(id).q.c}</span>`).join('');
    return `<header class="kg-b"><b>Çalışma dosyası</b><span>${fmtDate(Date.now(), { day: 'numeric', month: 'long', year: 'numeric' })}</span></header>
      ${S.oku.length ? basla('Okunacaklar') + S.oku.map((b) => okuHtml(b, V)).join('') : ''}
      ${F.length ? basla('Formüller') + `<div class="kg-fx">${F.map(([k, f]) => `<section><h3>${esc(konu(k).ad)}</h3>${f.map(([b, t]) => `<div><span>${X.mdi(b)}</span>${X.md('$$' + t + '$$')}</div>`).join('')}</section>`).join('')}</div>` : ''}
      ${S.test.length ? basla('Test soruları', 'yeni') + `<div class="kg-2">${sorular(S.test, no, testHtml)}</div>` : ''}
      ${S.acik.length ? basla('Açık uçlu sorular', S.test.length ? '' : 'yeni') + sorular(S.acik, no, acikHtml) : ''}
      ${S.yazili.length ? basla('Yazılı soruları', sor.length ? '' : 'yeni') + S.yazili.map((id) => yaziliHtml(id, no.n++, A)).join('') : ''}
      ${S.kart.length ? basla('Kartlar', S.kart.reduce((a, k) => a + konu(k).kart.length, 0) > 8 ? 'yeni' : '') + '<p class="kg-a">Kâğıdı ortadaki çizgiden katla: solda soru, sağda cevap.</p>' + S.kart.map((k) => `<h3 class="kg-sk"><span>${esc(dersAd(k))}</span>${esc(konu(k).ad)}</h3><div class="kg-ka">${konu(k).kart.map(([a, b]) => `<div><span>${X.mdi(a)}</span><span>${X.mdi(b)}</span></div>`).join('')}</div>`).join('') : ''}
      ${st.cevap && (sor.length || S.yazili.length) ? basla('Cevaplar ve çözümler', 'yeni') + (anahtar ? `<div class="kg-an">${anahtar}</div>` : '') + `<div class="kg-2">${sor.map((id, i) => cevapHtml(id, i + 1)).join('')}${S.yazili.map((id, i) => { const [k, j] = id.split('#'), y = A.get(k)?.yazili?.[+j]; return y ? `<article class="kg-v"><b class="kg-n">${ilkY + i}</b><div><ul>${y.olcut.map(([p, t]) => `<li>${p} puan: ${X.mdi(t)}</li>`).join('')}</ul>${X.md(y.ornek)}</div></article>` : ''; }).join('')}</div>` : ''}`;
  }

  async function ciz() {
    const V = await topla(); if (dead) return; const { L, S } = V, soru = S.test.length + S.acik.length + S.yazili.length;
    if (!L.length) { app.innerHTML = `<div class="page-head"><div><h1>Sepet</h1></div></div><section class="card sp-bos"><p>Soruların, derslerin, şekillerin ve kartların yanındaki sepet simgesine dokun. Eklediklerin burada toplanır, tek dosya olarak indirirsin. Türüne ve dersine göre ayırmak bu sayfanın işi.</p><div class="row"><a class="btn btn-p" href="#11">Konulara git</a>${X.acikYanlis().length ? `<button class="btn" type="button" data-sep="${X.acikYanlis().map((q) => 'q:' + q).join('|')}" data-yenile>Açık yanlışlarımı ekle (${X.acikYanlis().length})</button>` : ''}</div></section>`; return; }
    const grup = [['Okunacaklar', L.filter(({ a }) => 'dogn'.includes(a[0]))], ['Sorular', L.filter(({ a }) => 'qy'.includes(a[0]))], ['Kartlar', L.filter(({ a }) => a[0] === 'c')]].filter(([, l]) => l.length), y = X.acikYanlis().filter((q) => !L.some(({ a }) => a === 'q:' + q));
    app.innerHTML = `<div class="page-head sp-h"><div><h1>Sepet</h1><p>${L.length} parça. Kâğıtta türüne ve dersine göre ayrılmış hâli aşağıda.</p></div></div>
      <div class="sp"><aside class="sp-l"><section class="card">${grup.map(([t, l]) => `<details open><summary><b>${t}</b><span>${l.length}</span></summary>${l.sort((x, z) => K.sira(konusu(x.a)) - K.sira(konusu(z.a))).map((x) => `<div class="sp-i"><span><b class="md">${ad(x, V)}</b><small>${dersAd(konusu(x.a))}, ${TUR[x.a[0]].toLocaleLowerCase('tr')}</small></span><button type="button" data-cik="${esc(x.a)}" aria-label="Sepetten çıkar">${I.trash}</button></div>`).join('')}</details>`).join('')}
        ${y.length ? `<button class="btn btn-s sp-y" type="button" data-sep="${y.map((q) => 'q:' + q).join('|')}" data-yenile>Açık yanlışlarımı da ekle (${y.length})</button>` : ''}</section>
        <section class="card sp-a">${soru ? `<label><input type="checkbox" data-st="cevap" ${st.cevap ? 'checked' : ''}><span><b>Cevaplar ve çözümler</b><small>En sonda, ayrı sayfada</small></span></label>${S.acik.length || S.yazili.length ? `<label><input type="checkbox" data-st="yer" ${st.yer ? 'checked' : ''}><span><b>Yazma yeri</b><small>Açık uçlu soruların altında çizgi</small></span></label>` : ''}` : ''}
          <button class="btn btn-p on-basla" type="button" data-pdf>PDF olarak indir</button><p class="muted">Açılan pencerede hedefi "PDF olarak kaydet" seç. Yazıcın varsa doğrudan da basabilirsin.</p><button class="btn btn-s" type="button" data-bosalt>Sepeti boşalt</button></section></aside>
        <div class="sp-k"><div class="kg md">${kagit(V)}</div></div></div>`;
    rozet();
  }
  async function pdf(b) {
    b.disabled = true; const R = [...app.querySelectorAll('.kg img')]; await Promise.all(R.map((i) => i.decode().catch(() => null)));
    const eski = document.title; document.title = `TAK çalışma dosyası ${fmtDate(Date.now(), { day: 'numeric', month: 'long' })}`; document.documentElement.classList.add('kagit');
    const geri = () => { document.title = eski; document.documentElement.classList.remove('kagit'); b.disabled = false; removeEventListener('afterprint', geri); };
    addEventListener('afterprint', geri); window.print(); setTimeout(() => { b.disabled = false; }, 1500);
  }
  const click = (e) => {
    const c = e.target.closest('[data-cik]'); if (c) { sepetle(c.dataset.cik); ciz(); return; }
    if (e.target.closest('[data-yenile]')) { setTimeout(ciz, 0); return; }        // ekleme işini sepet.js'teki genel dinleyici yapar
    if (e.target.closest('[data-bosalt]')) { const L = sepet().length; sepetBosalt(); toast(`${L} parça çıkarıldı`); ciz(); return; }
    const p = e.target.closest('[data-pdf]'); if (p) pdf(p);
  };
  const chg = (e) => { const s = e.target.closest('[data-st]'); if (s) { st[s.dataset.st] = s.checked; Local.set('sepet', st); ciz(); } };
  app.innerHTML = '<div class="skeleton" style="height:320px"></div>'; ciz(); app.addEventListener('click', click); app.addEventListener('change', chg);
  return () => { dead = true; document.documentElement.classList.remove('kagit'); app.removeEventListener('click', click); app.removeEventListener('change', chg); };
}

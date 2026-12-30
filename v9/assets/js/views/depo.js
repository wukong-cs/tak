// Soru deposu: eksik taraması, nokta haritası, tek noktaya çalışma sayfası.
// Soruları ve oynatıcıyı onbir.js verir (X); nokta durumu nokta.js'te hesaplanır, ayrıca kayıt tutulmaz.
import { $, $$, esc, I, kaydir } from '../util.js';
import { Local } from '../store.js';
import { noktalar, tara } from '../nokta.js';
import { mebVar, mebUrl } from '../meb.js';
import { kitapSekilleri, anHtml, anTik } from './anla.js';
import { sepBtn } from '../sepet.js';

const AD = { eksik: 'eksik', saglam: 'sağlam', yok: 'bakılmadı' };
const say = (L) => L.reduce((o, n) => { o[n.durum]++; return o; }, { eksik: 0, saglam: 0, yok: 0 });
const sayYazi = (o) => ['eksik', 'saglam', 'yok'].filter((d) => o[d]).map((d) => `${o[d]} ${AD[d]}`).join(', ');
const paketYok = () => (mebVar() ? '' : '<p class="dp-yok">MEB kitap soruları bu cihazda yok. <a href="#ayarlar">Ayarlar</a> sayfasından MEB paketini bir kez yüklersen burada ve konu sayfalarında açılır.</p>');

// Bitince: hangi nokta sağlam, hangisi eksik
export function sonuc(X, geri, geriAd = geri === '#11/depo' ? 'Yeni tarama' : 'Konuya dön') {
  return (box, L) => {
    const by = new Map(); for (const x of L) { const { q, k } = X.QM.get(x.id); if (!q.b || !X.ad(q.b)) continue; const n = by.get(q.b) || { b: q.b, k, D: 0, n: 0 }; n.n++; if (x.r === 'D') n.D++; by.set(q.b, n); }
    const eksik = [...by.values()].filter((n) => n.D < n.n), iyi = [...by.values()].filter((n) => n.D === n.n), D = L.filter((x) => x.r === 'D').length;
    box.innerHTML = `<div class="on-bit dp-s"><h2>${eksik.length ? `${eksik.length} noktada eksiğin var` : 'Bu turda eksik çıkmadı'}</h2>
      <p class="muted">${L.length} sorunun ${D} tanesi doğru.${eksik.length ? ' Yapamadığın sorular yarın yeniden gelecek. Şimdi noktaya çalışırsan yarın hatırlarsın.' : ''}</p>
      ${eksik.length ? `<div class="dp-l">${eksik.map((n) => satir(X, n.b, 'eksik')).join('')}</div>` : ''}
      ${iyi.length ? `<details class="dp-i"><summary>${iyi.length} nokta sağlam</summary><div class="dp-l">${iyi.map((n) => satir(X, n.b, 'saglam')).join('')}</div></details>` : ''}
      <div class="row dp-a">${D < L.length ? `<button class="btn btn-p" type="button" data-tek>Yapamadıklarımı tekrar çöz (${L.length - D})</button><button class="btn" type="button" data-sep="${L.filter((x) => x.r !== 'D').map((x) => 'q:' + x.id).join('|')}">Sepete ekle</button>` : ''}<a class="btn" href="${geri}" data-yeni>${geriAd}</a></div></div>`;
  };
}
const satir = (X, b, durum, ek = '') => { const k = X.konu(X.kon(b)); return `<a class="dp-n d-${durum}" href="#11/nokta/${b}"><i aria-hidden="true"></i><span><b>${esc(X.ad(b))}</b><small>${esc(X.DERS[k.ders][0])}, ${esc(k.ad)}</small></span><em>${ek || AD[durum]}</em></a>`; };

export function depo(app, arg, X) {
  const h = X.hafta(), acik = X.acikNoktalar();
  if (arg && X.konu(arg)) {                         // bir konunun MEB soruları: önce çözülmemişler
    const k = X.konu(arg), L = X.sorular().filter((q) => q.meb && q.k === arg), ids = tara(L, X.kayit, acik, 999), kalan = L.map((q) => q.id).filter((id) => !ids.includes(id));
    app.innerHTML = `<section class="card" id="pl"></section>`; const box = $('#pl', app);
    if (!L.length) { box.innerHTML = `<div class="empty"><h3>Bu konunun MEB sorusu yok</h3>${paketYok()}<p style="margin-top:12px"><a class="btn" href="${X.yol(k)}">Konuya dön</a></p></div>`; return null; }
    X.seri(box, [...ids, ...kalan], { bitince: sonuc(X, X.yol(k)) }); return () => box._off?.();
  }
  const st = Object.assign({ kapsam: 'simdi', ders: 'hepsi', adet: 15 }, Local.get('depo', {}));
  const kapsamda = (q) => { const k = X.konu(q.k); return st.kapsam === '910' ? !!k.bolum : !k.bolum && (st.kapsam === 'yil' || k.hafta[0] <= h); };
  const havuz = () => X.sorular().filter((q) => q.b && X.ad(q.b) && kapsamda(q));
  const opts = (n, l) => `<div class="on-set"><span>${n[1]}</span><div class="seg" role="group" aria-label="${n[1]}">${l.map(([v, t]) => `<button type="button" data-set="${n[0]}" data-v="${v}" aria-pressed="${String(st[n[0]]) === String(v)}">${t}</button>`).join('')}</div></div>`;
  let box = null;
  function ciz() {
    const H = havuz(), dersler = [...new Set(H.map((q) => q.ders))]; if (st.ders !== 'hepsi' && !dersler.includes(st.ders)) st.ders = 'hepsi';
    const L = H.filter((q) => st.ders === 'hepsi' || q.ders === st.ders), M = noktalar(L, X.kayit, acik), T = [...M.values()], o = say(T), meb = X.sorular().filter((q) => q.meb).length;
    const konular = new Map(); for (const n of T) konular.set(n.k, [...(konular.get(n.k) || []), n]);   // sıra: ders, sonra konu
    app.innerHTML = `<div class="page-head"><div><h1>Soru deposu</h1>
      <p>${meb ? `MEB kitaplarından seçilmiş ${meb} ölçücü soru ve sitenin kendi soruları.` : 'Sitenin kendi soruları.'} Her soru tek bir noktayı yoklar. Yanlışın kaydedilir, unutmadan yeniden gelir.</p>${paketYok()}</div></div>
      <section class="card on-setup"><div class="card-h"><h2>Eksik taraması</h2></div><p class="dp-p">Her noktadan bir soru gelir, önce hiç bakmadıkların. Bitince hangi noktada eksiğin olduğunu görürsün.</p>
        ${opts(['kapsam', 'Konular'], [['simdi', '11: bugüne kadar'], ['yil', '11: bütün yıl'], ...(X.sorular().some((q) => X.konu(q.k).bolum) ? [['910', '9 ve 10. sınıf']] : [])])}
        ${opts(['ders', 'Ders'], [['hepsi', 'Hepsi'], ...Object.keys(X.DERS).filter((d) => dersler.includes(d)).map((d) => [d, X.DERS[d][0]])])}
        ${opts(['adet', 'Soru'], [[10, '10'], [15, '15'], [25, '25']])}
        <div class="row" style="margin-top:20px"><button class="btn btn-p on-basla" type="button" data-basla ${T.length ? '' : 'disabled'}>Taramayı başlat${I.arrow}</button><span class="muted">${T.length ? (o.yok === T.length ? `${T.length} nokta, hiçbirine henüz bakmadın.` : `${T.length} nokta: ${sayYazi(o)}.`) : 'Bu seçimde soru yok.'}</span></div></section>
      ${o.eksik ? `<section class="card"><div class="card-h"><h2>Eksik görünen noktalar</h2><span class="label">${o.eksik}</span></div><div class="dp-l">${T.filter((n) => n.durum === 'eksik').sort((a, b) => b.t - a.t).slice(0, 12).map((n) => satir(X, n.b, 'eksik', 'çalış')).join('')}</div></section>` : ''}
      ${T.length ? `<section class="card"><div class="card-h"><h2>Nokta haritası</h2></div>${[...konular].map(([id, N], i, A) => { const k = X.konu(id), s = say(N); return `${i && X.konu(A[i - 1][0]).ders === k.ders ? '' : `<h3 class="dp-d-ad">${esc(X.DERS[k.ders][0])}</h3>`}<details class="dp-k"><summary><b>${esc(k.ad)}</b><span class="dp-c" aria-hidden="true">${['eksik', 'saglam', 'yok'].map((d) => `<i class="d-${d}"></i>`.repeat(s[d])).join('')}</span><em>${sayYazi(s)}</em></summary><div class="dp-l">${N.map((n) => satir(X, n.b, n.durum)).join('')}</div></details>`; }).join('')}</section>` : ''}`;
  }
  const basla = () => {
    const L = havuz().filter((q) => st.ders === 'hepsi' || q.ders === st.ders), ids = tara(L, X.kayit, X.acikNoktalar(), st.adet); if (!ids.length) return ciz();
    app.innerHTML = '<section class="card" id="pl"></section>'; box = $('#pl', app); X.seri(box, ids, { bitince: sonuc(X, '#11/depo'), yeni: ciz }); window.scrollTo(0, 0);
  };
  const click = (e) => {
    const b = e.target.closest('[data-set]');
    if (b) { st[b.dataset.set] = b.dataset.set === 'adet' ? +b.dataset.v : b.dataset.v; Local.set('depo', st); ciz(); return; }
    if (e.target.closest('[data-basla]')) basla();
  };
  app.addEventListener('click', click); arg === 'tara' ? basla() : ciz();   // '#11/depo/tara': Kokpit'ten doğrudan başlar
  return () => { app.removeEventListener('click', click); box?._off?.(); };
}

// ── Tek nokta: fikir, en inatçı yanlış, kitaptaki şekil, sorular, hoca ──
export function noktaSayfa(app, b, X) {
  const k = X.konu(X.kon(b)), n = X.not(b), L = X.sorular().filter((q) => q.b === b), M = noktalar(L, X.kayit, X.acikNoktalar()).get(b), adim = X.adim(b), ders = adim && k.anla?.[adim - 1], an = adim && k.anlar?.find((f) => f.adim === adim && f.an.length)?.an[0];
  const sira = { Y: 0, B: 0, undefined: 1, D: 2 }, ids = L.map((q) => q.id).sort((x, y) => sira[X.kayit(x)?.r] - sira[X.kayit(y)?.r]), durum = M?.durum || 'yok';
  app.innerHTML = `<section class="ch-hero" style="--acc:${X.DERS[k.ders][1]}"><div class="kick"><span class="tag">${esc(X.DERS[k.ders][0])}</span><span class="tag ${durum === 'eksik' ? 'tag-bad' : ''}">${AD[durum]}</span></div><h1>${esc(X.ad(b))}</h1><p class="dp-kn"><a href="${X.yol(k)}">${esc(k.ad)}</a></p></section>
    ${n ? `<section class="card dp-f">${sepBtn(`n:${b}@${k.id}`, 'Bu notu sepete ekle')}<p class="md dp-fk">${X.mdi(n[0])}</p><dl class="al-uy"><dt>Yanlış</dt><dd class="md">${X.mdi(n[1])}</dd></dl><figure class="al-gr" id="ns" hidden></figure></section>` : ''}
    ${ders ? `<a class="btn dp-d" href="#11/${k.id}/anla-${adim}">Dersin bu adımını oku: ${esc(ders[1])}${I.arrow}</a>` : ''}
    <section class="card" id="sorular"><div class="card-h"><h2>Bu noktanın soruları</h2><span class="label">${ids.length || ''}</span></div><div id="ks"></div></section>
    ${an ? `<section class="card al-vid"><div class="card-h"><h2>Hocadan dinle</h2></div>${anHtml(an)}</section>` : k.video.length ? '<section class="card"><div class="card-h"><h2>Hocadan dinle</h2></div><div id="vb"></div></section>' : ''}`;
  const box = $('#ks', app), uret = X.taze(b, ids);
  if (ids.length || uret.length) X.seri(box, [...ids, ...uret], { tekKonu: true, bitince: sonuc(X, X.yol(k)) }); else box.innerHTML = '<p class="muted">Bu noktanın sorusu henüz yok.</p>';
  if (!an && k.video.length) X.videoBox($('#vb', app), k);
  if (mebVar()) kitapSekilleri().then((S) => { const g = S[k.id]?.find((x) => x.s === X.sekil(b)), el = $('#ns', app); if (g && el) { el.hidden = false; el.innerHTML = `<div><img src="${mebUrl('k/' + g.s)}" width="${g.w}" height="${g.h}" alt="${esc(g.b)}"></div><figcaption>${esc(g.b)}<small>${esc(g.k)}</small></figcaption>`; } });
  const click = (e) => anTik(e); app.addEventListener('click', click);
  return () => { app.removeEventListener('click', click); box._off?.(); };
}

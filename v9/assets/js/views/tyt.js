// Çıkmış TYT'ler (#11/tyt): 2018-2026 sınavları yıl yıl, bölüm bölüm ya da konu konu. Sorular MEB paketinin cikmis.json'undan (araclar/kitap/cikmis.py), yayında yoktur.
// Soru: { id, d: ders, y: yıl, b: başlık, k: konu, c: cevap, v: meb.ai kısa adı (video çözüm), o: ortak parça, e: Din yerine sorulan ek felsefe }
// Kayıt: '11:z:tyt' { '<yıl>[-bölüm]': [{ t, D, Y, B, sn }] }; soru soru sonuç '11:q:' ve '11:y:' kayıtlarında; tam sınav 'denemeler'e de yazılır. Yarım kağıt: Local 'tytKagit'.
import { $, $$, esc, I, fmtNet, fmtDate, toast, kaydir, dayKey } from '../util.js';
import { Store, Local } from '../store.js';
import { mebVar } from '../meb.js';
import { mmss } from '../oynatici.js';
import { sebepOku, sebepSec } from '../yanlis.js';
import { reasonChips } from '../questions.js';

const BOL = { tr: ['Türkçe', ['tr'], 45], sos: ['Sosyal', ['tar', 'cog', 'fel', 'ek'], 20], mat: ['Matematik', ['mat'], 75], fen: ['Fen', ['fiz', 'kim', 'bio'], 25] };
const TAM = 165, DAD = { tr: 'Türkçe', tar: 'Tarih', cog: 'Coğrafya', fel: 'Felsefe', ek: 'Felsefe, ek', mat: 'Matematik', fiz: 'Fizik', kim: 'Kimya', bio: 'Biyoloji' };
const HARF = 'ABCDE', dk = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}.${mmss(s % 3600).padStart(5, '0')}` : mmss(s)), ders = (q) => (q.e ? 'ek' : q.d);
const videoUrl = (q) => 'https://meb.ai/' + q.v;
const net = (D, Y) => D - Y / 4;
const paketYok = '<section class="card empty"><h3>Sorular bu cihazda yok</h3><p>Çıkmış sorular MEB paketinde duruyor, sitede yayımlanmıyor. <a href="#ayarlar">Ayarlar</a> sayfasından paketi bir kez yüklersen burada açılır.</p></section>';

export function tyt(app, arg, X, C) {
  if (!mebVar() || !C?.soru?.length) { app.innerHTML = `<div class="page-head"><div><h1>Çıkmış TYT’ler</h1></div></div>${paketYok}`; return null; }
  const konu = /^konu-([a-z]+)-(\d+)$/.exec(arg || ''), sinav = /^(20\d\d)(?:-(tr|sos|mat|fen))?$/.exec(arg || '');
  if (konu) return konuTuru(app, konu[1], +konu[2], X, C);
  if (sinav && C.soru.some((q) => q.y === +sinav[1])) return kagit(app, +sinav[1], sinav[2] || '', X, C);
  return liste(app, X, C);
}
const sec = (C, y, b) => (b ? [b] : Object.keys(BOL)).flatMap((x) => BOL[x][1].flatMap((d) => C.soru.filter((q) => q.y === y && ders(q) === d)));
// Ders → başlıklar, dokuz yılda en çok çıkandan başlayarak
const basliklar = (C, d) => { const M = new Map(); for (const q of C.soru) if (q.d === d) M.set(q.b, [...(M.get(q.b) || []), q]); return [...M].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'tr')); };

// ── Liste: sınavlar ve konu dağılımı ──
function liste(app, X, C) {
  const Z = X.yz.oku('tyt'), yillar = [...new Set(C.soru.map((q) => q.y))].sort((a, b) => b - a), yarim = Local.get('tytKagit', null);
  const son = (a) => Z[a]?.at(-1), gun = (L) => L.filter((q) => X.kayit(q.id)?.r).length, D = (L) => L.filter((q) => X.kayit(q.id)?.r === 'D').length;
  const dug = (y, b) => { const a = b ? `${y}-${b}` : `${y}`, s = son(a), y_ = yarim?.a === a; return `<a class="ty-b${b ? '' : ' ty-tam'}" href="#11/tyt/${a}"><b>${b ? BOL[b][0] : 'Tam sınav'}</b><small>${y_ ? 'yarım kaldı' : s ? `${fmtNet(net(s.D, s.Y))} net` : `${sec(C, y, b).length} soru`}</small></a>`; };
  let acik = Local.get('tytDers', 'mat'); const dersler = ['tr', 'mat', 'fiz', 'kim', 'bio', 'tar', 'cog', 'fel'];
  const dagilim = () => { const L = basliklar(C, acik), top = L[0][1].length, T = L.flatMap((x) => x[1]); return `<div class="seg" role="group" aria-label="Ders">${dersler.map((d) => `<button type="button" data-dr="${d}" aria-pressed="${d === acik}">${DAD[d]}</button>`).join('')}</div>
    <p class="muted ty-n">${DAD[acik]}: dokuz sınavda ${T.length} soru, ${gun(T) ? `${gun(T)} tanesini çözdün, ${D(T)} doğru` : 'henüz hiçbirini çözmedin'}.</p>
    <div class="ty-k">${L.map(([b, Q], i) => { const g = gun(Q), dg = D(Q); return `<a href="#11/tyt/konu-${acik}-${i}"><span><b>${esc(b)}</b><small>${g ? `${dg} doğru, ${g - dg} eksik, ${Q.length - g} bakılmadı` : 'bakılmadı'}</small></span><i style="--n:${(100 * Q.length) / top}%"><u style="width:${(100 * dg) / Q.length}%"></u><u class="y" style="width:${(100 * (g - dg)) / Q.length}%"></u></i><em>${Q.length}</em></a>`; }).join('')}</div>`; };
  app.innerHTML = `<div class="page-head"><div><h1>Çıkmış TYT’ler</h1><p>2018’den 2026’ya dokuz gerçek sınav. Sorular ÖSYM’nin, cevaplar resmî anahtardan, her sorunun yanında MEB’in video çözümü var.</p></div></div>
    ${yarim ? `<a class="today-strip" href="#11/tyt/${yarim.a}">${I.tekrar}<span class="tx"><b>Yarım kalan sınavın var: ${esc(adi(yarim.a))}</b><span>${Object.keys(yarim.cev).length} soru işaretledin. Süre durdu, kaldığın yerden sürer.</span></span>${I.arrow}</a>` : ''}
    <section class="card"><div class="card-h"><h2>Sınavlar</h2></div><p class="muted ty-n">Eski yılları bölüm bölüm çöz, son üç yılı tam deneme için sakla. Aynı soruları ikinci kez gördüğünde netin seni yanıltır.</p>
      <div class="ty-y">${yillar.map((y) => `<div><h3>${y}</h3><div>${dug(y, '')}${Object.keys(BOL).map((b) => dug(y, b)).join('')}</div></div>`).join('')}</div></section>
    <section class="card"><div class="card-h"><h2>En çok nereden soruluyor?</h2></div><div id="tyd">${dagilim()}</div></section>
    <p class="src">Kaynak: ${esc(C.kaynak)}. Derlemede Din Kültürü soruları yok; sosyal testinde yerlerine, Din’den muaf adayların çözdüğü beş ek felsefe sorusu geliyor. 2018’de üç, 2019’da bir soru derlemeye alınmamış. Sorular konu sırasıyla dizili, gerçek kitapçık sırası değil.</p>`;
  const click = (e) => { const b = e.target.closest('[data-dr]'); if (b) { acik = b.dataset.dr; Local.set('tytDers', acik); $('#tyd', app).innerHTML = dagilim(); $(`[data-dr="${acik}"]`, app).focus(); } };
  app.addEventListener('click', click); return () => app.removeEventListener('click', click);
}
const adi = (a) => { const [y, b] = a.split('-'); return `${y} TYT${b ? ' ' + BOL[b][0] : ''}`; };

// ── Tek başlığın bütün çıkmış soruları: önce bakılmamış, sonra eksik kalan ──
function konuTuru(app, d, i, X, C) {
  const x = basliklar(C, d)[i]; if (!x) { location.hash = '#11/tyt'; return null; }
  const sira = (q) => { const r = X.kayit(q.id)?.r; return !r ? 0 : r === 'D' ? 2 : 1; }, G = new Map(); for (const q of x[1]) { const a = q.o ? 'o' + q.o : q.id; G.set(a, [...(G.get(a) || []), q]); }   // ortak parçanın iki sorusu yan yana kalır
  const L = [...G.values()].sort((a, b) => Math.min(...a.map(sira)) - Math.min(...b.map(sira))).flat(), K = [...new Set(L.map((q) => q.k))].map(X.konu).filter((k) => k && !k.yok);
  app.innerHTML = `<div class="page-head"><div><h1>${esc(x[0])}</h1><p>${DAD[d]}, dokuz TYT’de ${L.length} soru. ${K.length ? `Konu sayfası: ${K.map((k) => `<a href="${X.yol(k)}">${esc(k.ad)}</a>`).join(', ')}.` : 'Bu konunun sitede sayfası henüz yok.'}</p></div><a class="btn" href="#11/tyt">Bütün konular</a></div><section class="card" id="pl"></section>`;
  const box = $('#pl', app); X.seri(box, L.map((q) => q.id), { tekKonu: true, tus: true, yeni: () => { location.hash = '#11/tyt'; } }); return () => box._off?.();
}

// ── Sınav kâğıdı ──
function kagit(app, y, b, X, C) {
  const a = b ? `${y}-${b}` : `${y}`, Q = sec(C, y, b), sure = (b ? BOL[b][2] : TAM) * 60; let S = null, iv = null, t0 = 0;
  const bolum = (i) => Object.keys(BOL).find((x) => BOL[x][1].includes(ders(Q[i])));
  const yaz = () => Local.set('tytKagit', S && { ...S, kalan: kalan() });
  const kalan = () => Math.max(0, S.kalan - (t0 ? (Date.now() - t0) / 1000 : 0));
  // Soruda geçen süre: soru değişince, mola verince ve bitince eklenir
  const say = () => { if (!t0) return; const g = (Date.now() - t0) / 1000; S.kalan = Math.max(0, S.kalan - g); S.sn[S.i] = (S.sn[S.i] || 0) + g; t0 = Date.now(); };
  function kapi() {
    const yarim = Local.get('tytKagit', null), bu = yarim?.a === a, gec = X.yz.oku('tyt')[a] || [];
    app.innerHTML = `<section class="card yz-k"><h1>${esc(adi(a))}</h1><p>${Q.length} soru, ${sure / 60} dakika.${b ? '' : ' Gerçek sınavdaki gibi: masanı topla, telefonu başka odaya bırak, kalemle kâğıtta çöz, burada yalnız işaretle.'}</p>
      <ul>${b === 'sos' || !b ? '<li>Sosyal testinin son beş sorusu Din Kültürü yerine ek felsefe.</li>' : ''}<li>Yolunu bir dakikada göremediğin soruyu <b>Sonra bak</b> ile işaretleyip geç.</li><li>Dört yanlış bir doğruyu götürür. İki şıkka indirdiysen işaretle, fikrin yoksa boş bırak.</li></ul>
      ${gec.length ? `<p class="muted">Önceki sonuçların: ${gec.slice(-4).map((x) => `${fmtNet(net(x.D, x.Y))} net (${fmtDate(x.t)})`).join(', ')}.</p>` : ''}${yarim && !bu ? `<p class="muted">Yarım kalan ${esc(adi(yarim.a))} silinir.</p>` : ''}
      <div class="row">${bu ? `<button class="btn btn-p on-basla" type="button" data-sur>Kaldığın yerden sür</button><button class="btn" type="button" data-bas>Baştan başla</button>` : '<button class="btn btn-p on-basla" type="button" data-bas>Sınavı başlat</button>'}<a class="btn" href="#11/tyt">Vazgeç</a></div></section>`;
  }
  const izgara = () => { let o = ''; return Q.map((q, i) => { const bl = bolum(i), bas = !b && bl !== o ? `<h3>${BOL[bl][0]}</h3>` : ''; o = bl; return `${bas}<button type="button" data-no="${i}" class="${S.cev[i] ? 'v' : ''}${S.im[i] ? ' m' : ''}${i === S.i ? ' s' : ''}" aria-label="${no(i)}. soru${S.cev[i] ? ', ' + S.cev[i] : ', boş'}${S.im[i] ? ', sonra bak' : ''}">${no(i)}<small>${S.cev[i] || ''}</small></button>`; }).join(''); };
  const no = (i) => { const bl = bolum(i); return i - Q.findIndex((_, n) => bolum(n) === bl) + 1; };   // her testin numarası 1'den başlar
  function ciz() {
    const q = Q[S.i], x = X.QM.get(q.id).q, n = Object.keys(S.cev).length, gorunum = $('.ty-l', app)?.open;
    app.innerHTML = `<div class="yz-b ty-u"><b>${esc(adi(a))}</b><span class="yz-sr mono"></span><button class="btn" type="button" data-mola>Ara ver</button><button class="btn btn-p" type="button" data-son>Bitir</button></div>
      ${b ? '' : `<div class="seg ty-t" role="group" aria-label="Test">${Object.entries(BOL).map(([k, v]) => `<button type="button" data-test="${k}" aria-pressed="${k === bolum(S.i)}">${v[0]}</button>`).join('')}</div>`}
      <div class="ty-g"><section class="card on-q"><div class="ty-ba"><b>${BOL[bolum(S.i)][0]} ${no(S.i)}</b>${q.o ? '<span>Aynı parçanın iki sorusu var</span>' : ''}<button class="btn btn-s" type="button" data-im aria-pressed="${!!S.im[S.i]}">Sonra bak</button></div>
        ${X.mebHtml(x)}<div class="on-o harf" role="group" aria-label="Şıklar">${[...HARF].map((L) => `<button type="button" data-o="${L}" class="${S.cev[S.i] === L ? 'sec' : ''}" aria-pressed="${S.cev[S.i] === L}"><b>${L}</b></button>`).join('')}</div>
        <div class="row on-b"><button class="btn" type="button" data-git="-1" ${S.i ? '' : 'disabled'}>Geri</button><span class="spacer"></span><button class="btn btn-p" type="button" data-git="1" ${S.i < Q.length - 1 ? '' : 'disabled'}>Sonraki</button></div></section>
        <details class="card ty-l" ${gorunum ?? innerWidth > 1000 ? 'open' : ''}><summary><b>Cevap kâğıdı</b><span>${n} / ${Q.length} işaretli${Object.keys(S.im).length ? `, ${Object.keys(S.im).length} sonra bak` : ''}</span></summary><div class="ty-iz">${izgara()}</div></details></div>`;
    saat();
  }
  const saat = () => { const k = Math.round(kalan()), e = $('.yz-sr', app); if (e) { e.textContent = k ? dk(k) : 'Süre bitti'; e.classList.toggle('az', k <= 600); } if (!k && !S.haber) { S.haber = 1; toast('Süre bitti. Kâğıdı kapatıp sonucuna bak.'); } };
  const basla = (y_) => { S = y_ || { a, i: 0, cev: {}, im: {}, sn: {}, kalan: sure }; t0 = Date.now(); clearInterval(iv); iv = setInterval(() => { saat(); if (Math.round(kalan()) % 15 === 0) yaz(); }, 1000); ciz(); window.scrollTo(0, 0); };
  const git = (i) => { if (i < 0 || i >= Q.length) return; say(); S.i = i; ciz(); yaz(); const c = $('.ty-g', app).getBoundingClientRect(); if (c.top < 0 || c.top > 260) window.scrollTo({ top: scrollY + c.top - 130 }); };
  const isaretle = (L) => { if (S.cev[S.i] === L) delete S.cev[S.i]; else S.cev[S.i] = L; ciz(); yaz(); };
  function mola() { say(); t0 = 0; clearInterval(iv); yaz(); app.innerHTML = `<section class="card yz-k"><h1>Süre durdu</h1><p>${esc(adi(a))}, kalan süre ${dk(Math.round(S.kalan))}. Kâğıdın bu cihazda saklandı, sayfayı kapatabilirsin.</p><div class="row"><button class="btn btn-p on-basla" type="button" data-sur>Sürdür</button><a class="btn" href="#11/tyt">Çıkmış TYT’ler</a></div></section>`; }
  function bitir() {
    const bos = Q.length - Object.keys(S.cev).length; if (S.kalan && kalan() > 60 && bos && !confirm(`${bos} soru boş, ${dk(Math.round(kalan()))} süren var. Sınavı bitirelim mi?`)) return;
    say(); t0 = 0; clearInterval(iv); const h = X.hafta(), R = Q.map((q, i) => ({ q, s: S.cev[i] || null, r: !S.cev[i] ? 'B' : S.cev[i] === q.c ? 'D' : 'Y', sn: S.sn[i] || 0, yeni: (X.konu(q.k)?.hafta?.[0] || 0) > h }));
    for (const { q, s, r, yeni } of R) if (r !== 'B' || !yeni) X.kaydet(q.id, r, s, { dk: 1 });   // okulda işlenmemiş konunun boşu tekrar listesine girmez
    const T = (L) => ({ D: L.filter((x) => x.r === 'D').length, Y: L.filter((x) => x.r === 'Y').length, B: L.filter((x) => x.r === 'B').length }), t = T(R), gecen = Math.round(sure - S.kalan), Z = X.yz.oku('tyt'), once = Z[a]?.at(-1);
    X.yz.yaz('tyt', { ...Z, [a]: [...(Z[a] || []), { t: Date.now(), ...t, sn: gecen }].slice(-6) });
    if (!b) { const D = {}; for (const [d, k] of [['tr', 'tr'], ['tar', 'tar'], ['cog', 'cog'], ['fel', 'fel'], ['ek', 'din'], ['mat', 'mat'], ['fiz', 'fiz'], ['kim', 'kim'], ['bio', 'bio']]) { const x = T(R.filter((z) => ders(z.q) === d)); D[k] = { d: x.D, y: x.Y }; } Store.put('denemeler', 'd' + Date.now().toString(36), { tur: 'TYT', tarih: dayKey(), yayin: `ÖSYM ${y} TYT`, sure: Math.max(1, Math.round(gecen / 60)), ders: D, t: Date.now() }); }
    Store.bump(); S = null; Local.set('tytKagit', null); sonuc(R, T, t, gecen, once);
  }
  function sonuc(R, T, t, gecen, once) {
    const kayip = new Map(); for (const x of R) if (x.r !== 'D') { const o = kayip.get(x.q.b) || { b: x.q.b, k: X.konu(x.q.k), d: x.q.d, Y: 0, B: 0, yeni: x.yeni }; o[x.r]++; kayip.set(x.q.b, o); }
    const K = [...kayip.values()].map((o) => ({ ...o, n: o.Y * 1.25 + o.B })).sort((p, q) => p.yeni - q.yeni || q.n - p.n), dersler = [...new Set(R.map((x) => ders(x.q)))], yan = R.filter((x) => x.r !== 'D'), yavas = [...R].sort((p, q) => q.sn - p.sn).slice(0, 5).filter((x) => x.sn > 90), nt = net(t.D, t.Y), on = once && net(once.D, once.Y), ni = (q) => { const i = Q.indexOf(q); return `${BOL[bolum(i)][0]} ${no(i)}`; };
    const konuNo = (o) => basliklar(C, o.d).findIndex(([bb]) => bb === o.b);
    app.innerHTML = `<div class="page-head"><div><h1>${fmtNet(nt)} net</h1><p>${esc(adi(a))}: ${t.D} doğru, ${t.Y} yanlış, ${t.B} boş. ${Math.round(gecen / 60)} dakika sürdü.${once ? ` Bir öncekinde ${fmtNet(on)} net yapmıştın; aynı soruları gördüğün için bunu gerçek artış sayma.` : ''}</p></div><a class="btn" href="#11/tyt">Çıkmış TYT’ler</a></div>
      <section class="card"><div class="card-h"><h2>Ders ders</h2>${b ? '' : '<a class="btn btn-s" href="#denemeler">Denemelerime yazıldı</a>'}</div><div class="ty-so"><table><thead><tr><th>Ders</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th><th>Soru başına</th></tr></thead><tbody>${dersler.map((d) => { const L = R.filter((x) => ders(x.q) === d), x = T(L); return `<tr><td>${DAD[d]}</td><td>${x.D}</td><td>${x.Y}</td><td>${x.B}</td><td><b>${fmtNet(net(x.D, x.Y))}</b> / ${L.length}</td><td>${Math.round(L.reduce((p, q) => p + q.sn, 0) / L.length)} sn</td></tr>`; }).join('')}</tbody></table></div></section>
      ${K.length ? `<section class="card"><div class="card-h"><h2>Net kazandıracak konular</h2></div><p class="muted ty-n">En çok net bıraktığın konu üstte. Birini seç, dokuz yılın o konudaki bütün sorularını çöz.</p><div class="ty-k kay">${K.slice(0, 12).map((o) => `<a href="#11/tyt/konu-${o.d}-${konuNo(o)}"><span><b>${esc(o.b)}</b><small>${DAD[o.d]}${o.yeni ? ', okulda henüz işlenmedi' : ''}: ${[o.Y && `${o.Y} yanlış`, o.B && `${o.B} boş`].filter(Boolean).join(', ')}</small></span><em>${fmtNet(o.n)} net</em></a>`).join('')}</div></section>` : ''}
      ${yavas.length ? `<section class="card"><div class="card-h"><h2>En çok süre yiyen sorular</h2></div><p class="muted ty-n">${yavas.map((x) => `${ni(x.q)}: ${mmss(Math.round(x.sn))}${x.r === 'D' ? ' (doğru)' : ''}`).join(', ')}. Bir soruya iki dakikadan fazla gidiyorsa ilk turda geçmek daha çok net getirir.</p></section>` : ''}
      ${yan.length ? `<section class="card"><div class="card-h"><h2>Yapamadıkların</h2><span class="label">${yan.length} soru</span></div><div class="row"><button class="btn btn-p" type="button" data-tekrar>Cevaba bakmadan yeniden çöz</button></div><div class="on-yan ty-ya">${yan.map((x) => `<details data-y="${esc(x.q.id)}"><summary><b>${ni(x.q)}</b><span>${esc(x.q.b)}</span><em>${x.r === 'B' ? 'boş' : `${x.s} dedin`}</em></summary><div></div></details>`).join('')}</div></section>` : '<section class="card"><h2>Hepsi doğru.</h2></section>'}`;
    app._yan = yan; window.scrollTo(0, 0);
  }
  const ac = (e) => { const d = e.target; if (!d.matches?.('[data-y]') || !d.open || d.lastElementChild.innerHTML) return; const x = app._yan.find((z) => z.q.id === d.dataset.y), q = X.QM.get(x.q.id).q; d.lastElementChild.innerHTML = `${X.mebHtml(q)}<p class="cz-c"><b>Cevap ${x.q.c}</b></p>${q.yol ? `<ol class="cz-y md">${q.yol.map((s) => `<li>${X.mdi(s)}</li>`).join('')}</ol>` : ''}<div class="row">${x.q.v ? `<a class="btn btn-p" href="${videoUrl(x.q)}" target="_blank" rel="noopener">MEB’in video çözümü</a>` : ''}</div>${sebepOku(x.q.id) !== null || x.r === 'Y' || !x.yeni ? `<div class="on-seb" data-sk="${esc(x.q.id)}">${reasonChips({ sebep: sebepOku(x.q.id) })}</div>` : ''}`; };
  let box = null;
  const click = (e) => {
    if (box) return; const h = (s) => e.target.closest(s), by = h('[data-buyut]'); if (by) { by.setAttribute('aria-pressed', String(by.getAttribute('aria-pressed') !== 'true')); return; }
    if (h('[data-bas]')) return basla(); if (h('[data-sur]')) return basla({ ...(S || Local.get('tytKagit', null)) });
    const sb = h('[data-sebep]'); if (sb) { const k = sb.closest('[data-sk]'), v = sebepSec(k.dataset.sk, sb.dataset.sebep); $$('[data-sebep]', k).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.sebep === v))); return; }
    if (h('[data-tekrar]')) { const ids = app._yan.map((x) => x.q.id); app.innerHTML = '<section class="card" id="pl"></section>'; box = $('#pl', app); X.seri(box, ids, { yeni: () => { location.hash = '#11/tyt'; } }); window.scrollTo(0, 0); return; }
    if (!S || !t0) return;
    if (h('[data-son]')) return bitir(); if (h('[data-mola]')) return mola();
    const o = h('[data-o]'); if (o) { isaretle(o.dataset.o); if (!e.detail) $(`[data-o="${o.dataset.o}"]`, app).focus(); return; }
    if (h('[data-im]')) { S.im[S.i] ? delete S.im[S.i] : (S.im[S.i] = 1); ciz(); yaz(); return; }
    const n = h('[data-no]'); if (n) return git(+n.dataset.no); const g = h('[data-git]'); if (g) return git(S.i + +g.dataset.git);
    const ts = h('[data-test]'); if (ts) return git(Q.findIndex((_, i) => bolum(i) === ts.dataset.test));
  };
  const tus = (e) => { if (!S || !t0 || box || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; const L = e.key.toUpperCase(); if (L.length === 1 && HARF.includes(L)) isaretle(L); else if (e.key === 'ArrowRight') git(S.i + 1); else if (e.key === 'ArrowLeft') git(S.i - 1); };
  kapi(); app.addEventListener('click', click); app.addEventListener('toggle', ac, true); document.addEventListener('keydown', tus);
  return () => { if (S && t0) { say(); t0 = 0; yaz(); } clearInterval(iv); box?._off?.(); app.removeEventListener('click', click); app.removeEventListener('toggle', ac, true); document.removeEventListener('keydown', tus); };
}

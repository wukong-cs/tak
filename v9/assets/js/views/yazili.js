// Yazılı hazırlığı: gün gün plan, dersin senaryo tablosu, 40 dakikalık açık uçlu prova. Hesap yazili.js'te, soru oynatıcı onbir.js'te (X).
// Kayıt: hints '11:z:<ders>' { s: senaryo sırası, tur: ders saati, p: [{ t, y: yüzlük, s }], g: [görülen prova soruları] }, '11:z:plan' { kap, bitti: { konu: t } }.
import { $, $$, esc, I, fmtDate, toast, dayKey, kaydir } from '../util.js';
import { Local } from '../store.js';
import { ac, satirlar, konuSirasi, planla, provaSec, yuzluk, gunNo, hatirlat, hatirlaSonuc, tekrarSec } from '../yazili.js';
import { noktalar, tara } from '../nokta.js';
import { mebVar, mebJson, mebUrl } from '../meb.js';
import { SG } from '../simge.js';
import { sonuc } from './depo.js';
import { dersAl, anlaKayit } from './anla.js';
import { havuz, havuzKarti, yaziliSorulari } from './havuz.js';
import { mmss } from '../oynatici.js';
import { sepBtn } from '../sepet.js';

let veriP = null, hazir = null;
const oku = (y) => fetch(y, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));
// dolu: önceden bilinen, çalışılamayacak günler (data/takvim.json)
export const yaziliVeri = () => veriP ||= Promise.all([oku('data/yazili.json'), oku('data/takvim.json').catch(() => ({}))]).then(([V, T]) => (hazir = { ...V, dolu: T.dolu || [] })).catch((e) => { veriP = null; throw e; });
const DK = 40, DIN = 'Din Kültürü';
const adi = (X, d) => X.DERS[d]?.[0] || DIN;
const tarih = (g, opt) => fmtDate(g + 'T00:00:00', opt);
const uzun = (g) => tarih(g, { day: 'numeric', month: 'long', weekday: 'long' });
const kalan = (g, b) => { const n = gunNo(g) - gunNo(b); return n <= 0 ? 'bugün' : n === 1 ? 'yarın' : `${n} gün sonra`; };
const senAdi = (s) => (s == null ? '' : `Senaryo ${s + 1}`);
const kayit = (X, d) => X.yz.oku(d);
const dersi = (X, V, d) => { const r = kayit(X, d), D = ac(V.ders[d], r.tur); return { D, sen: r.s != null && r.s < D.toplam.length ? r.s : null, r }; };
const sinavlar = (V) => { const o = {}; for (const [d, x] of Object.entries(V.ders)) (o[x.gun] ||= []).push(d); return Object.entries(o).sort((a, b) => a[0].localeCompare(b[0])); };
const aralik = (t) => { const a = Math.min(...t), b = Math.max(...t); return a === b ? `${a}` : `${a} ile ${b} arası`; };

// Bugünkü tekrarın sınırı (yazili.js, tekrarSec). Tablo yüklenmediyse sınırsız döner.
export const sinirla = (L, yapilan) => (hazir ? tekrarSec(L, { bugun: dayKey(), sinav: sinavlar(hazir), yapilan }) : { L, donem: false });
const doluGunler = (V, P) => { const m = new Map(V.dolu); for (const [g, v] of Object.entries(P.dolu || {})) v ? m.set(g, m.get(g) || '') : m.delete(g); return m; };
// İkinci dokunuş bekleyen konular: dersini bitirdiği ya da 'çalıştım' dediği, dersi olan konular
export function hatirlananlar(X, V, isler, bugun = dayKey()) {
  const P = X.yz.oku('plan'), H = X.yz.oku('h'), son = new Map(); for (const [d, x] of Object.entries(V.ders)) if (x.gun >= bugun) for (const c of konuSirasi(...((o) => [o.D, o.sen])(dersi(X, V, d)))) son.set(c.k, x.gun);
  const L = X.konuSirasi().map((k) => X.konu(k)).filter((k) => k.anla).map((k) => { const a = anlaKayit(k.id), t = P.bitti?.[k.id] || (a.g.length >= k.anla.length ? a.t : 0); return t && { k: k.id, ders: k.ders, bit: dayKey(new Date(t)), son: son.get(k.id) || null, h: H[k.id] }; }).filter(Boolean);
  const kapali = new Set(isler.filter((x) => !P.bitti?.[x.k] && !anlaKayit(x.k).g.length).map((x) => x.ders)); return hatirlat(L, { bugun, acik: (d) => kapali.has(d) });
}
// Planın girdisi: sınavda çıkabilecek konular. Dersi biten, bütün noktaları sağlam olan ya da elle işaretlenen konu düşer.
export function plan(X, V, bugun = dayKey()) {
  const P = X.yz.oku('plan'), kap = P.kap || 3, bitti = P.bitti || {}, M = noktalar(X.sorular(), X.kayit, X.acikNoktalar()), durum = new Map();
  for (const n of M.values()) { const o = durum.get(n.k) || { eksik: 0, saglam: 0, yok: 0 }; o[n.durum]++; durum.set(n.k, o); }
  const isler = [], biten = [];
  for (const [d, x] of Object.entries(V.ders)) {
    const { D, sen } = dersi(X, V, d);
    for (const c of konuSirasi(D, sen)) { const k = X.konu(c.k); if (!k) continue; const s = durum.get(c.k), is = { ...c, ders: d, son: x.gun, durum: s }, ok = k.anla && anlaKayit(c.k).g.length >= k.anla.length; (bitti[c.k] || ok || (s && !s.eksik && !s.yok) ? biten : isler).push(is); }   // dersi biten konu plandan düşer, kısa Hatırla olarak döner
  }
  // Hafta sonu ve yılbaşı tatilinde iki konu fazla yer var
  const yer = (g) => kap + ([0, 6].includes(new Date(g + 'T00:00:00').getDay()) || g.endsWith('-01-01') ? 2 : 0);
  const dolu = doluGunler(V, P); return { ...planla({ isler, sinav: sinavlar(V), bugun, kap: yer, dolu: new Set(dolu.keys()), provali: (d) => !!X.DERS[d] }), biten, kap, dolu, hatirla: hatirlananlar(X, V, isler, bugun) };
}

export function yazili(app, arg, X) {
  let off = null, dead = false; const [d, alt] = (arg || '').split('-');
  app.innerHTML = '<div class="skeleton" style="height:260px"></div>';
  yaziliVeri().then((V) => { if (!dead) off = d === 'hatirla' ? hatirla(app, arg.slice(8), X, V) : V.ders[d] ? (alt === 'prova' ? prova(app, d, X, V) : alt === 'havuz' ? havuz(app, d, X, { ...dersi(X, V, d), ad: adi(X, d), senaryo: senAdi(dersi(X, V, d).sen), oku: () => kayit(X, d) }) : dersSayfa(app, d, X, V)) : ana(app, X, V); })
    .catch((e) => { console.error(e); if (!dead) app.innerHTML = '<div class="card empty"><h3>Yazılı tablosu yüklenemedi</h3><p>İnternetini kontrol edip sayfayı yenile.</p></div>'; });
  return () => { dead = true; off?.(); };
}

// ── Bütün yazılılar ve gün gün plan ──
const isHtml = (X, V, x) => {
  const k = X.konu(x.k), hep = x.p === 1, { sen } = dersi(X, V, x.ders);
  return `<div class="yp-i"><button type="button" class="yp-c" data-bit="${esc(x.k)}" aria-label="Çalıştım: ${esc(k.ad)}"></button><a href="${k.anla ? `#11/${k.id}/anla-1` : `#11/${k.id}`}">${SG[x.ders] || SG.tyt}<span><b>${esc(k.ad)}</b><small>${adi(X, x.ders)}, ${sen != null ? `${x.n} soru` : hep ? 'her senaryoda var' : `${x.s.length} senaryonun ${x.kac} tanesinde`}${x.durum?.eksik ? `, ${x.durum.eksik} noktada eksiğin var` : ''}</small></span></a></div>`;
};
const hatHtml = (X, x) => `<div class="yp-i"><i class="yp-c bos"></i><a href="#11/yazili/hatirla-${x.k}">${SG[x.ders] || SG.tyt}<span><b>Hatırla: ${esc(X.konu(x.k).ad)}</b><small>5 dakika, kitap kapalı tek soru</small></span></a></div>`;

// ── İkinci dokunuş: tek açık uçlu soru, kâğıda; ölçüt; tam ya da eksik ──
function hatirla(app, kid, X, V) {
  const k = X.konu(kid); let dead = false, S = null; if (!k?.anla) { app.innerHTML = '<div class="card empty"><h3>Bu konunun dersi yok</h3></div>'; return null; }
  const son = V.ders[k.ders]?.gun >= dayKey() ? V.ders[k.ders].gun : null, bitir = (r) => X.yz.yaz('h', { ...X.yz.oku('h'), [kid]: hatirlaSonuc(X.yz.oku('h')[kid], r, { bugun: dayKey(), son }) });
  dersAl(kid).then((A) => {
    if (dead) return; const r = X.yz.oku(k.ders), g = r.g || [], i = (A.yazili || []).findIndex((_, n) => !g.includes(`${kid}#${n}`)), a = A.anlatsana?.[(X.yz.oku('h')[kid]?.n || 0) % (A.anlatsana?.length || 1)];
    S = i >= 0 ? { s: A.yazili[i].s, ol: A.yazili[i].olcut.map(([p, t]) => `${p} puan: ${t}`), ornek: A.yazili[i].ornek, id: `${kid}#${i}` } : { s: a.s, ol: a.olcut, ornek: a.ornek };
    app.innerHTML = `<section class="card yz-k yz-h"><p class="yz-hk">${SG[k.ders] || ''}<a href="#11/${kid}">${esc(k.ad)}</a></p><h1>Hatırla</h1><p>Kitap ve ders kapalı. Cevabını kâğıda yaz, sonra ölçütle karşılaştır. Beş dakika yeter.</p><div class="md yz-q">${X.md(S.s)}</div>
      <div class="row"><button class="btn btn-p on-basla" type="button" data-olc>Ölçütü göster</button><button class="btn" type="button" data-r="gec">Bugün değil</button></div></section>`;
  });
  const click = (e) => {
    if (e.target.closest('[data-olc]')) {
      if (S.id) { const r = X.yz.oku(k.ders); X.yz.yaz(k.ders, { ...r, g: [S.id, ...(r.g || [])].slice(0, 400) }); }
      $('.yz-h .row', app).outerHTML = `<ul class="yz-ol md">${S.ol.map((o) => `<li>${X.mdi(o)}</li>`).join('')}</ul><details class="yz-or"><summary>Tam puanlık cevap</summary><blockquote class="md">${X.md(S.ornek)}</blockquote></details><p class="yz-hs">Kâğıdındaki cevap bu ölçütlerin hepsini karşılıyor mu?</p><div class="row"><button class="btn btn-p" type="button" data-r="tam">Tam</button><button class="btn" type="button" data-r="eksik">Eksik</button></div>`; return;
    }
    const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return; bitir(r);
    if (r === 'eksik') { app.innerHTML = `<section class="card yz-k"><h1>Eksiğin göründü</h1><p>${X.yz.oku('h')[kid].bitti ? 'Dersin ilgili adımına şimdi dön.' : 'Yarın bir soru daha gelecek. Önce dersin ilgili adımına dön.'}</p><div class="row"><a class="btn btn-p" href="#11/${kid}/anla-1">Derse dön</a><a class="btn" href="#11/yazili">Plana dön</a></div></section>`; return; }
    if (r === 'gec') toast('Yarına kaldı'); location.hash = '#11/yazili';
  };
  app.addEventListener('click', click); return () => { dead = true; app.removeEventListener('click', click); };
}
function ana(app, X, V) {
  const bugun = dayKey();
  function ciz() {
    const S = sinavlar(V), { gunler, sigmayan, provasiz, biten, kap, dolu, hatirla: HL } = plan(X, V, bugun), acik = gunler.filter((g) => g.is.length || g.prova.length || g.sinav.length || g.dolu || (g.gun === bugun && HL.length));
    const gunAd = (g) => (g === bugun ? 'Bugün' : gunNo(g) - gunNo(bugun) === 1 ? 'Yarın' : tarih(g, { day: 'numeric', month: 'long' }));
    app.innerHTML = `<div class="page-head"><div><h1>Yazılılar</h1><p>Sorular açık uçlu, test yok. Plan, sınavda çıkma ihtimali yüksek konuyu öne alır ve her gün yeniden hesaplanır.</p></div></div>
      <section class="yp-s">${S.map(([g, L]) => `<div class="yp-g${g < bugun ? ' gecti' : ''}"><div class="yp-t"><b>${tarih(g, { day: 'numeric', month: 'long' })}</b><span>${tarih(g, { weekday: 'long' })}, ${g < bugun ? 'geçti' : kalan(g, bugun)}</span></div>
        ${L.map((d) => { const { sen, r } = dersi(X, V, d), son = r.p?.at(-1); return `<a href="#11/yazili/${d}">${SG[d] || SG.tyt}<span><b>${adi(X, d)}</b><small>${sen != null ? senAdi(sen) : 'senaryo seçilmedi'}</small></span>${son ? `<em>son prova ${son.y}</em>` : ''}</a>`; }).join('')}</div>`).join('')}</section>
      ${acik.length ? `<section class="card yp-p"><div class="card-h"><h2>Gün gün plan</h2><div class="seg" role="group" aria-label="Günde kaç konu">${[2, 3, 4, 5].map((n) => `<button type="button" data-kap="${n}" aria-pressed="${n === kap}">${n} konu</button>`).join('')}</div></div>
        <p class="muted">Hafta sonu ve 1 Ocak'ta iki konu fazla. Bitirdiğin konunun yanındaki halkaya dokun; kalanlar yeniden dağılır.</p>
        ${acik.map((g, i) => `<details class="yp-d${g.sinav.length ? ' zv' : ''}" ${i < 3 ? 'open' : ''}><summary><b>${gunAd(g.gun)}</b><span>${[g.sinav.length && `${g.sinav.map((d) => adi(X, d)).join(' ve ')} yazılısı`, g.is.length && `${g.is.length} konu`, g.prova.length && `${g.prova.map((d) => adi(X, d)).join(' ve ')} provası`, g.dolu && (dolu.get(g.gun) || 'dolu gün')].filter(Boolean).join(', ')}</span></summary>
          ${g.gun === bugun ? HL.map((x) => hatHtml(X, x)).join('') : ''}
          ${g.is.map((x) => isHtml(X, V, x)).join('')}${g.prova.map((d) => `<div class="yp-i"><i class="yp-c bos"></i><a href="#11/yazili/${d}-prova">${SG[d] || SG.tyt}<span><b>${adi(X, d)} provası</b><small>40 dakika, sınavdaki gibi kâğıda</small></span></a></div>`).join('')}${g.gun === S.at(-1)[0] ? '' : `<button type="button" class="yp-b" data-dolu="${g.gun}" aria-pressed="${g.dolu}">${g.dolu ? 'Bu gün boşaldı, konu koy' : 'Bu gün dolu'}</button>`}</details>`).join('')}
        ${sigmayan.length ? `<details class="yp-d"><summary><b>Sığmayanlar</b><span>${sigmayan.length} konu${provasiz.length ? ` ve ${provasiz.map((d) => adi(X, d)).join(', ')} provası` : ''}. En az senaryoda çıkanlar dışarıda kaldı</span></summary>${sigmayan.map((x) => isHtml(X, V, x)).join('')}</details>` : ''}
        ${biten.length ? `<details class="yp-d"><summary><b>Bitenler</b><span>${biten.length} konu</span></summary>${biten.map((x) => isHtml(X, V, x).replace('class="yp-c"', 'class="yp-c ok"').replace('Çalıştım', 'Geri al')).join('')}</details>` : ''}</section>` : '<section class="card"><p>Bu dönemin yazılıları bitti. Yeni tablo çıkınca burası yenilenir.</p></section>'}
      <p class="src">${esc(V.kaynak)}. Sınav günlerini okulun değiştirebilir. İngilizce yazılısını okul kendi hazırlıyor, burada yok.</p>`;
  }
  const click = (e) => {
    const n = e.target.closest('[data-kap]'), b = e.target.closest('[data-bit]'), dg = e.target.closest('[data-dolu]'); if (!n && !b && !dg) return;
    const P = X.yz.oku('plan'), bitti = { ...P.bitti }, acik = $$('.yp-d', app).map((x) => [$('b', x).textContent, x.open]);
    if (b) bitti[b.dataset.bit] ? delete bitti[b.dataset.bit] : (bitti[b.dataset.bit] = Date.now());
    X.yz.yaz('plan', { ...P, bitti, ...(n && { kap: +n.dataset.kap }), ...(dg && { dolu: { ...P.dolu, [dg.dataset.dolu]: dg.getAttribute('aria-pressed') === 'true' ? 0 : 1 } }) }); ciz();
    for (const x of $$('.yp-d', app)) { const a = acik.find(([t]) => t === $('b', x).textContent); if (a) x.open = a[1]; }
  };
  ciz(); app.addEventListener('click', click); return () => app.removeEventListener('click', click);
}

// ── Tek ders: senaryo seçimi, çıkacak konular, tarama, prova ──
function dersSayfa(app, d, X, V) {
  const bugun = dayKey(); let box = null;
  function ciz() {
    const { D, sen, r } = dersi(X, V, d), L = satirlar(D, sen), M = [...noktalar(X.sorular(), X.kayit, X.acikNoktalar()).values()], konular = [...new Set(L.flatMap((c) => c.k || []))].filter((k) => X.konu(k)), nk = M.filter((n) => konular.includes(n.k)), eksik = nk.filter((n) => n.durum === 'eksik').length, yok = nk.filter((n) => n.durum === 'yok').length;
    const konu = (id) => { const k = X.konu(id); if (!k) return ''; const N = M.filter((n) => n.k === id), e = N.filter((n) => n.durum === 'eksik').length; return `<a href="${k.anla ? `#11/${id}/anla-1` : `#11/${id}`}">${esc(k.ad)}${e ? `<em>${e} eksik</em>` : ''}</a>`; };
    app.innerHTML = `<div class="page-head"><div><h1>${adi(X, d)} yazılısı</h1><p>${uzun(D.gun)}, ${kalan(D.gun, bugun)}. Açık uçlu ${sen == null ? aralik(D.toplam) : D.toplam[sen]} soru, ${DK} dakika.</p></div></div>
      <section class="card yz-s">${V.ders[d].tur ? `<div class="on-set"><span>${esc(V.ders[d].soru)}</span><div class="seg" role="group" aria-label="${esc(V.ders[d].soru)}">${Object.entries(V.ders[d].tur).map(([t, x]) => `<button type="button" data-tur="${t}" aria-pressed="${x.toplam === D.toplam}">${esc(x.ad)}</button>`).join('')}</div></div><p class="yz-not">${esc(D.not)}</p>` : ''}
        <div class="on-set"><span>Öğretmenin hangi senaryoyu söyledi?</span><div class="seg" role="group" aria-label="Senaryo"><button type="button" data-sen="" aria-pressed="${sen == null}">Bilmiyorum</button>${D.toplam.map((_, i) => `<button type="button" data-sen="${i}" aria-pressed="${sen === i}">${i + 1}</button>`).join('')}</div></div></section>
      <section class="card"><div class="card-h"><h2>${sen == null ? 'Çıkma ihtimaline göre konular' : `${senAdi(sen)} konuları`}</h2><span class="label">${sen == null ? 'senaryolardaki soru sayısı' : `${D.toplam[sen]} soru`}</span></div>
        <div class="yz-l">${L.map((c) => `<div class="yz-r${sen == null && c.p === 1 ? ' hep' : ''}"><div><b>${esc(c.ad)}</b><p>${(c.k || []).map(konu).join('') || '<span>Bu konunun sayfası henüz yok.</span>'}</p></div>${sen == null ? `<div class="yz-t" role="img" aria-label="${c.s.length} senaryonun ${c.kac} tanesinde var">${c.s.map((n) => `<i class="${n ? 'v' : ''}">${n || ''}</i>`).join('')}</div>` : `<strong>${c.n} soru</strong>`}</div>`).join('')}</div>
        ${sen == null ? '<p class="src">Her kutu bir senaryo, içindeki rakam o senaryodaki soru sayısı. Sarı satırlar hangi senaryo gelirse gelsin çıkıyor.</p>' : ''}</section>
      <section class="card yr" id="yr" hidden></section>
      ${konular.length ? `<div class="yz-i"><section class="card"><h2>Önce eksiğini gör</h2><p class="muted">${nk.length ? `${yok === nk.length ? `Bu konularda ${nk.length} nokta var, hiçbirine bakmadın` : `Bu konulardaki ${nk.length} noktanın ${yok ? `${yok} tanesine hiç bakmadın` : 'hepsine baktın'}${eksik ? `, ${eksik} tanesinde eksiğin var` : ''}`}. Her noktadan bir soru, turda en çok 20 soru gelir.` : 'Bu konularda nokta sorusu yok.'}</p><button class="btn${nk.length ? ' btn-p' : ''}" type="button" data-tara ${nk.length ? '' : 'disabled'}>Taramayı başlat${I.arrow}</button></section>
        <section class="card"><h2>Sonra sınavı prova et</h2><p class="muted">Açık uçlu kâğıt, süre tutulur, puanlama ölçütüne göre kendin puanlarsın.${r.p?.length ? ` Önceki provaların: ${r.p.slice(-4).map((x) => `${x.y} (${tarih(dayKey(new Date(x.t)), { day: 'numeric', month: 'short' })})`).join(', ')}.` : ''}</p><a class="btn" href="#11/yazili/${d}-prova">Provaya geç${I.arrow}</a></section></div>${havuzKarti(d)}` : ''}`;
    resmi($('#yr', app), d, D, sen);
  }
  const click = (e) => {
    const s = e.target.closest('[data-sen]'), t = e.target.closest('[data-tur]'), { r } = dersi(X, V, d);
    if (s) { X.yz.yaz(d, { ...r, s: s.dataset.sen === '' ? null : +s.dataset.sen }); return ciz(); }
    if (t) { X.yz.yaz(d, { ...r, tur: t.dataset.tur, s: null }); return ciz(); }
    const by = e.target.closest('[data-buyut]'); if (by) { by.setAttribute('aria-pressed', String(by.getAttribute('aria-pressed') !== 'true')); return; }
    if (e.target.closest('[data-tara]')) {
      const { D, sen } = dersi(X, V, d), K = new Set(konuSirasi(D, sen).map((c) => c.k)), ids = tara(X.sorular().filter((q) => K.has(q.k)), X.kayit, X.acikNoktalar(), 20); if (!ids.length) return;
      app.innerHTML = '<section class="card" id="pl"></section>'; box = $('#pl', app); X.seri(box, ids, { bitince: sonuc(X, '#11/yazili/' + d, 'Yazılı sayfasına dön'), yeni: ciz }); window.scrollTo(0, 0);
    }
  };
  ciz(); app.addEventListener('click', click); return () => { app.removeEventListener('click', click); box?._off?.(); };
}

// MEB'in bu yazılı için yayımladığı örnek sorular ve puanlama anahtarı (paket: yazili.json, araclar/kitap/meb_yazili.py). Senaryodaki çıktılar önde.
const sayfa = ([y, w, h]) => `<figure class="mq"><button type="button" data-buyut aria-pressed="false" aria-label="Sayfayı büyüt ya da küçült"><img src="${esc(mebUrl(y))}" width="${w}" height="${h}" loading="lazy" alt="MEB örnek yazılısından sayfa"></button></figure>`;
function resmi(el, d, D, sen) {
  mebJson('yazili.json').then((J) => {
    if (!J?.[d] || !el.isConnected) return;
    const c = (q) => D.cikti?.find((x) => x.kod === q.kod), var_ = (q) => sen != null && !!c(q)?.s[sen], S = [...J[d]].sort((a, b) => var_(b) - var_(a) || a.no - b.no), n = S.filter(var_).length;
    el.innerHTML = `<div class="card-h"><h2>MEB’in örnek yazılısı</h2><span class="label">${n ? `${n} / ${S.length} soru senaryonda` : `${S.length} soru`}</span></div><p class="muted">Kâğıda çöz, sonra puanlama anahtarını açıp kendini puanla. Tam puan ve kısmi puan orada yazıyor.</p>
      ${S.map((q) => `<details class="yp-d"><summary><b>${q.no}. soru</b><span>${esc(c(q)?.ad || '')}</span>${var_(q) ? '<em>senaryonda</em>' : ''}</summary>${q.s.map(sayfa).join('')}<details class="yr-c"><summary class="btn">Puanlama anahtarını gör</summary>${q.c.map(sayfa).join('')}</details></details>`).join('')}<p class="src">MEB Ortaöğretim Genel Müdürlüğü, Yazılıya Hazırlanıyorum, 1. dönem 2. yazılı. Bir sayfada birden çok soru olabilir.</p>`;
    el.hidden = false;
  });
}
// ── Prova: kâğıt, süre, kendi puanlaman ──
const MEBP = 10;   // kitap sorusunun puanı: ölçütü yok, tam / yarım / olmadı
function prova(app, d, X, V) {
  let iv = null, dead = false, S = null; const geri = '#11/yazili/' + d, AN = 'prova-' + d;
  const { D, sen, r } = dersi(X, V, d);
  const kur = async () => {
    const K = [...new Set(D.cikti.flatMap((c) => c.k || []))].filter((k) => X.konu(k)), H = await yaziliSorulari(X, D);
    if (mebVar()) for (const q of X.sorular()) if (q.meb && K.includes(q.k) && !X.QM.get(q.id).q.t) H.push({ id: q.id, k: q.k, m: X.QM.get(q.id).q });
    return H;
  };
  const puani = (q) => (q.y ? q.y.puan : MEBP), metin = (q) => (q.y ? `<div class="md yz-q">${X.md(q.y.s)}</div>` : X.mebHtml(q.m));
  function kapi(H) {
    const n = sen == null ? aralik(D.toplam) : D.toplam[sen];
    app.innerHTML = `<section class="card yz-k"><h1>${adi(X, d)} provası</h1>${H.length ? `<p>${sen == null ? 'Senaryonu bilmediğin için kâğıt senaryolardan birine göre kurulur' : `${senAdi(sen)} dağılımı`}: ${n} soru, ${DK} dakika. Kâğıt ve kalem al, cevaplarını sınavdaki gibi yaz.</p>
      <ul><li><b>Açıkla</b> nedenini de istiyor: sonucu yaz, ardından "çünkü" ile bağla.</li><li><b>Karşılaştır</b> aynı ölçütü iki tarafa da uygulamanı istiyor.</li><li><b>Hesapla</b> dediğinde puanın bir kısmı yolda: kullandığın ilişkiyi, işlemi ve birimi yaz.</li></ul>
      <div class="row"><button class="btn btn-p on-basla" type="button" data-bas>Süreyi başlat</button><a class="btn" href="${geri}">Vazgeç</a></div>` : `<p>Bu dersin provası için henüz soru yok.</p><div class="row"><a class="btn" href="${geri}">Geri dön</a></div>`}</section>`;
  }
  const sureYaz = () => { const k = Math.round((S.son - Date.now()) / 1000), e = $('.yz-sr', app); if (e) { e.textContent = k > 0 ? mmss(k) : 'Süre bitti'; e.classList.toggle('az', k <= 300); } if (k <= 0) { clearInterval(iv); if (!S.haber) { S.haber = 1; toast('Süre bitti, kalemi bırak.'); } } };
  function kagit() {
    const top = S.L.reduce((a, q) => a + puani(q), 0);
    app.innerHTML = `<div class="yz-b"><b>${adi(X, d)} provası</b><span class="yz-sr mono"></span>${sepBtn(S.L.map((q) => (q.y ? 'y:' : 'q:') + q.id).join('|'), 'Kâğıdı sepete ekle')}<button class="btn btn-p" type="button" data-son>Bitirdim, puanla</button></div>
      <section class="card yz-kg">${S.L.map((q, i) => `<article><header><b>${i + 1}</b><span>${Math.round((100 * puani(q)) / top)} puan</span></header>${metin(q)}</article>`).join('')}</section>`;
    sureYaz(); clearInterval(iv); iv = setInterval(sureYaz, 1000);
  }
  function puanla() {
    clearInterval(iv); const top = S.L.reduce((a, q) => a + puani(q), 0), y = (p) => Math.round((100 * p) / top);
    app.innerHTML = `<div class="yz-b"><b>Kendini puanla</b><span class="yz-sr mono"><span class="yz-tp">0</span> / 100</span><button class="btn btn-p" type="button" data-kay>Puanı kaydet</button></div><p class="yz-ac">Kâğıdına bak, yazdığın her ölçütü işaretle. Aklından geçen ama yazmadığın şey sayılmaz. Puan dağılımı MEB'in değil, bu sitenin örneği.</p>
      <section class="card yz-kg">${S.L.map((q, i) => `<article data-q="${i}"><header><b>${i + 1}</b><span>${y(puani(q))} puan</span></header>${metin(q)}${q.y
        ? `<ul class="al-ol yz-o">${q.y.olcut.map(([p, t]) => `<li><label><input type="checkbox" value="${p}"><b class="mono">${y(p) || 1}</b><span class="md">${X.mdi(t)}</span></label></li>`).join('')}</ul><details class="yz-or"><summary>Tam puanlık cevap</summary><blockquote class="md">${X.md(q.y.ornek)}</blockquote></details>`
        : `${X.cevapHtml(q.m)}<details class="yz-or"><summary>Çözümü</summary><ol class="cz-y md">${q.m.yol.map((x) => `<li>${X.mdi(x)}</li>`).join('')}</ol></details><div class="seg" role="group" aria-label="Senin cevabın">${[[1, 'Tam'], [.5, 'Yarım'], [0, 'Olmadı']].map(([v, t]) => `<button type="button" data-ver="${v}" aria-pressed="false">${t}</button>`).join('')}</div>`}</article>`).join('')}</section>`;
    window.scrollTo(0, 0);
  }
  const alinan = () => S.L.map((q, i) => { const a = $(`[data-q="${i}"]`, app); return [q.y ? $$('.yz-o input:checked', a).reduce((t, x) => t + +x.value, 0) : MEBP * +($('[data-ver][aria-pressed="true"]', a)?.dataset.ver || 0), puani(q)]; });
  function bitir() {
    const A = alinan(), yuz = yuzluk(A), zayif = new Map(); S.L.forEach((q, i) => { if (A[i][0] / A[i][1] < .6) zayif.set(q.k, (zayif.get(q.k) || 0) + 1); if (q.m) X.kaydet(q.id, A[i][0] === MEBP ? 'D' : 'Y', A[i][0] === MEBP ? 'D' : 'Y'); });
    const once = r.p?.at(-1); X.yz.yaz(d, { ...kayit(X, d), p: [...(r.p || []), { t: Date.now(), y: yuz, s: sen }].slice(-12), g: [...new Set([...S.L.map((q) => q.id), ...(r.g || [])])].slice(0, 400) }); Local.set(AN, null);
    app.innerHTML = `<section class="card yz-k"><h1>${yuz} puan</h1><p>${once ? `Bir önceki provan ${once.y} puandı. ` : ''}${zayif.size ? 'Puanın çoğunu şu konularda bıraktın. Dersi oku, sonra yeni bir kâğıtla yeniden dene; sorular değişir.' : 'Her soruda puanın yarısından çoğunu topladın.'}</p>
      ${zayif.size ? `<div class="yz-z">${[...zayif].map(([k, n]) => `<a href="${X.konu(k).anla ? `#11/${k}/anla-1` : `#11/${k}`}"><b>${esc(X.konu(k).ad)}</b><span>${n} soru</span></a>`).join('')}</div>` : ''}<div class="row"><a class="btn btn-p" href="${geri}">${adi(X, d)} yazılısına dön</a><a class="btn" href="#11/yazili">Bütün yazılılar</a></div></section>`; window.scrollTo(0, 0); S = null;
  }
  const click = (e) => {
    const by = e.target.closest('[data-buyut]'); if (by) { by.setAttribute('aria-pressed', String(by.getAttribute('aria-pressed') !== 'true')); return; }
    if (e.target.closest('[data-bas]')) { S = { L: provaSec(D, sen, app._H, new Set(r.g || [])), son: Date.now() + DK * 60e3 }; Local.set(AN, { ids: S.L.map((q) => q.id), son: S.son }); kagit(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-son]')) return puanla();
    const v = e.target.closest('[data-ver]'); if (v) $$('[data-ver]', v.parentElement).forEach((x) => x.setAttribute('aria-pressed', String(x === v)));
    if (e.target.closest('[data-kay]')) return bitir();
    if ((v || e.target.closest('.yz-o input')) && S) $('.yz-tp', app).textContent = yuzluk(alinan());
  };
  kur().then((H) => {
    if (dead) return; app._H = H; const y = Local.get(AN, null), L = y && y.son > Date.now() - 36e5 && y.ids.map((i) => H.find((q) => q.id === i));   // yarım kalan kâğıt: sayfa yenilense de sürer
    if (L && L.length && L.every(Boolean)) { S = { L, son: y.son, haber: y.son < Date.now() }; kagit(); } else kapi(H);
  });
  app.addEventListener('click', click); return () => { dead = true; clearInterval(iv); app.removeEventListener('click', click); };
}

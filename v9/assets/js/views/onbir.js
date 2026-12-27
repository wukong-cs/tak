// 11. sınıf merkezi: konu sayfaları, "Tak tak çöz", deneme gecesi, son bakış, resmî program.
// Kayıtlar 'hints' koleksiyonunda '11:' önekiyle tutulur (bulut şeması değişmez, 9–10 sayaçlarına karışmaz).
import { $, $$, esc, I, fmtNet, pct, fmtDate, mdReady, mdToHtml, embedUrl, toast, kaydir, DAY } from '../util.js';
import { Store, Local } from '../store.js';
import { ilerlet, vakti } from '../tekrar-plan.js';
import { loadS11, loadK11 } from '../data.js';
import { uret, ikiziVar } from '../uretec.js';
import { yanlisIsle, uretecYanlislari, tumYanlislar, sebepOku, sebepSec } from '../yanlis.js';
import { reasonChips, zorHtml, planYazi } from '../questions.js';

const DERS = { mat: ['Matematik', 'var(--mat)', 'MAT'], fiz: ['Fizik', 'var(--fen)', 'FİZ'], kim: ['Kimya', 'var(--fen)', 'KİM'], bio: ['Biyoloji', 'var(--fen)', 'BİY'],
  tar: ['Tarih', 'var(--ts)', 'TAR'], cog: ['Coğrafya', 'var(--ts)', 'COĞ'], fel: ['Felsefe', 'var(--ts)', 'FEL'], tde: ['Edebiyat', 'var(--ts)', 'EDB'] };
const HARF = 'ABCDE';
const T0 = new Date(2026, 8, 14);
// MEB 2026–2027 takvimi: ara tatiller hafta sayısına girmez
const TATIL = [[new Date(2026, 10, 16), 1], [new Date(2027, 0, 25), 2], [new Date(2027, 3, 12), 1]];
export function haftaNo(d = new Date()) {
  let n = Math.floor((d - T0) / (7 * DAY)) + 1;
  for (const [t, k] of TATIL) if (d >= t) n -= Math.min(k, Math.floor((d - t) / (7 * DAY)) + 1);
  return Math.max(1, Math.min(37, n));
}
const key = (s) => '11:' + s;
const get = (s) => Store.get('hints', key(s));
const put = (s, v, silent = true) => Store.put('hints', key(s), v, { silent });
const allBy = (p) => Store.all('hints').filter(([id]) => id.startsWith('11:' + p));

let S = null, QM = new Map();
function ready(d) {
  S = d; QM = new Map();
  for (const k of d.konular) k.soru.forEach(q => QM.set(q.id, { q, k }));
  for (const { q, k: kid } of uretecYanlislari()) { const k = d.konular.find(x => x.id === kid); if (k) QM.set(q.id, { q, k }); }
}
const beceriAdi = (b) => S.beceri?.[b]?.[0];
// Aynı beceriden taze üreteç sorusu; asıl sorunun ya da eldekilerin sayılarını tekrarlamaz
function ikizUret(beceri, eldekiler) {
  const cevap = (q) => q.o['ABCDE'.indexOf(q.c)].replace(/[^\d,.\-]/g, ''), var_ = eldekiler.map(q => q.s), son = new Set(eldekiler.map(cevap));
  let u = null;
  for (let n = 0; n < 60; n++) { const x = uret(null, beceri); if (!x || var_.includes(x.q.s)) continue; u = x; if (!son.has(cevap(x.q))) break; }
  if (!u) return null;
  QM.set(u.q.id, { q: u.q, k: S.konular.find(x => x.id === u.k) }); return u.q.id;
}
// Açık yanlış ve boşlar, beceriye göre. Yanlış deposundan önceki kayıtlar 11:q üzerinden katılır.
function kaybettirenler() {
  const acik = tumYanlislar().filter(y => y.kaynak === '11'), depoda = new Set(acik.map(y => y.id)), o = new Map(); let etiketsiz = 0;
  const L = acik.filter(y => y.acik);
  for (const [id, r] of allBy('q:')) if (r && r.r !== 'D' && !depoda.has(id.slice(5))) L.push({ id: id.slice(5), tur: r.s ? 'yanlis' : 'bos', t: r.t });
  for (const y of L) {
    const b = QM.get(y.id)?.q.b; if (!QM.has(y.id)) continue;
    if (!beceriAdi(b)) { etiketsiz++; continue; }
    const g = o.get(b) || { b, yanlis: 0, bos: 0, t: 0 }; g[y.tur]++; g.t = Math.max(g.t, y.t || 0); o.set(b, g);
  }
  return { liste: [...o.values()].sort((x, y) => y.yanlis + y.bos - x.yanlis - x.bos || y.t - x.t), etiketsiz };
}
// Beceri turu: üreteç varsa taze sorular, yoksa bankadaki gerçek sorular
function beceriSorulari(b) {
  if (!ikiziVar(b)) return [...QM.values()].filter(x => x.q.b === b && !x.q.uret).map(x => x.q.id);
  const ids = []; while (ids.length < 5) { const id = ikizUret(b, ids.map(i => QM.get(i).q)); if (!id) break; ids.push(id); }
  return ids;
}
const md = (t) => (window.katex ? mdToHtml(t) : esc(t));
const mdi = (t) => md(t).replace(/^\s*<p>([\s\S]*)<\/p>\s*$/, '$1');
const zaman = (k, h) => (k.hafta[1] <= h ? 'islendi' : k.hafta[0] <= h ? 'simdi' : k.hafta[0] <= h + 2 ? 'yakin' : 'sonra');
const ZAD = { islendi: 'işlendi', simdi: 'bu hafta', yakin: 'sırada', sonra: 'ileride' };
const kStat = (k) => {
  let D = 0, Y = 0; for (const q of k.soru) { const r = get('q:' + q.id); if (r) r.r === 'D' ? D++ : Y++; }
  return { n: k.soru.length, D, Y, done: D + Y, durum: get('t:' + k.id)?.d || '' };
};
const zayif = (k) => { const s = kStat(k); return s.durum === 'zor' || s.Y > 0 && s.D / (s.done || 1) < 0.7; };
const dueQ = () => allBy('q:').filter(([, v]) => vakti(v.v)).map(([id]) => id.slice(5)).filter(id => QM.has(id));
const dueC = () => allBy('c:').filter(([, v]) => vakti(v.v)).map(([id]) => id.slice(5));
// Tekrar bekleyen 11 soruları (üst menü, Kokpit ve Tekrar sayfası için). Veri yüklüyse artık var olmayan sorular sayılmaz.
export const tekrar11 = () => allBy('q:').filter(([id, v]) => v?.v && (!S || QM.has(id.slice(5))))
  .map(([id, v]) => ({ ders: DERS[id.slice(5).split('-')[0]]?.[0] || 'Diğer', vade: v.v, asama: v.a }));
export const due11 = () => tekrar11().filter(v => vakti(v.vade));
export const dersDokum = (l) => Object.entries(l.reduce((o, v) => ({ ...o, [v.ders]: (o[v.ders] || 0) + 1 }), {})).map(([d, n]) => `${d} ${n}`).join(' · ');

export function onbir({ app, crumbs, route }) {
  let off = null, dead = false;
  const sub = route.sub || '';
  crumbs.innerHTML = sub ? '<a href="#11">11. Sınıf</a><span class="sep">/</span><b id="cr11"></b>' : '<b>11. Sınıf</b>';
  app.innerHTML = '<div class="skeleton" style="height:260px"></div>';
  Promise.all([loadS11(), mdReady().catch(() => null)]).then(([d]) => {
    if (dead) return;
    if (!d.konular.length) { app.innerHTML = '<div class="card empty"><h3>11. sınıf verisi yüklenemedi</h3><p>İnternetini kontrol edip sayfayı yenile.</p></div>'; return; }
    ready(d);
    const cr = (t) => { const e = $('#cr11'); if (e) e.textContent = t; };
    if (!sub) off = hub(app);
    else if (sub === 'coz') { cr('Tak tak çöz'); off = coz(app, route.arg); }
    else if (sub === 'deneme') { cr('Deneme gecesi'); off = deneme(app); }
    else if (sub === 'sonbakis') { cr('Son bakış'); off = sonbakis(app); }
    else if (sub === 'program') { cr('Maarif programı'); off = program(app, route.arg); }
    else {
      const k = d.konular.find(x => x.id === sub);
      if (!k) { app.innerHTML = '<div class="card empty"><h3>Konu bulunamadı</h3><p style="margin-top:12px"><a class="btn" href="#11">11. sınıfa dön</a></p></div>'; return; }
      cr(k.ad); off = konu(app, k);
    }
  });
  return () => { dead = true; off?.(); };
}

// ── Merkez ─────────────────────────────────────────────────────────────
function hub(app) {
  const h = haftaNo(), ks = S.konular, kap = ks.filter(k => k.hafta[0] <= h);
  const tot = kap.reduce((a, k) => { const s = kStat(k); a.n += s.n; a.D += s.D; a.Y += s.Y; return a; }, { n: 0, D: 0, Y: 0 });
  const dq = dueQ().length, dc = dueC().length;
  const grup = Object.keys(DERS).map(d => [d, ks.filter(k => k.ders === d)]).filter(([, l]) => l.length);
  app.innerHTML = `
  <header class="mast on-mast"><div><div class="kicker">Maarif Modeli · ${h}. hafta</div><h1>11. Sınıf</h1>
    <p>Bugüne kadar işlenen <b>${kap.length} konu</b> hazır: kısa özet, formül, tuzak, kart, soru ve gerçek hoca videosu.</p>
    <div class="row"><a class="btn btn-p" href="#11/coz">Tak tak çöz${I.arrow}</a><a class="btn" href="#11/deneme">Deneme gecesi</a><a class="btn" href="#11/sonbakis">Son bakış</a></div></div>
    <div class="count"><span class="big num">${tot.D}</span><span class="label">doğru / ${tot.n} soru</span><small>${tot.D + tot.Y ? `isabet %${pct(tot.D, tot.D + tot.Y)}` : 'henüz başlamadın'}</small></div></header>
  ${dq || dc ? `<a class="today-strip" href="#11/coz/tekrar">${I.tekrar}<span class="tx"><b>Bugün 11. sınıftan ${dq} soru${dc ? ` ve ${dc} kart` : ''} tekrar bekliyor</b><span>Yapamadıkların, unutmaya yakın olduğun gün yeniden gelir.</span></span>${I.arrow}</a>` : ''}
  ${beceriHtml()}
  ${grup.map(([d, l]) => `<section class="on-ders" style="--acc:${DERS[d][1]}"><div class="on-dh"><h2>${DERS[d][0]}</h2><a class="btn btn-s" href="#11/coz/${d}">${DERS[d][0]} çöz</a></div>
    <div class="on-list">${l.map(k => { const s = kStat(k), z = zaman(k, h); return `<a class="on-row z-${z}" href="#11/${k.id}"><span class="on-h mono">${k.hafta[0] === k.hafta[1] ? k.hafta[0] : k.hafta.join('–')}. hf</span>
      <span class="on-ad">${esc(k.ad)}</span><span class="on-tg">${z === 'simdi' ? '<span class="tag tag-acc">bu hafta</span>' : z === 'yakin' ? '<span class="tag">sırada</span>' : ''}${s.durum === 'zor' ? '<span class="tag tag-warn">zorlanıyorum</span>' : ''}</span>
      <span class="on-p"><i style="width:${pct(s.D, s.n)}%"></i><i class="bad" style="width:${pct(s.Y, s.n)}%"></i></span><span class="on-n mono">${s.D}/${s.n}</span></a>`; }).join('')}</div></section>`).join('')}
  <section class="card"><div class="card-h"><h2>Resmî program</h2><a class="btn btn-s" href="#11/program">Tümünü aç</a></div>
    <p class="muted" style="font-size:var(--y3)">Dokuz dersin öğrenme çıktıları ve alt maddeleri, MEB metniyle. Haftalar MEB'in 2026–2027 taslak çerçeve planından; öğretmenin birkaç hafta önde ya da geride olabilir.</p></section>`;
}

function beceriHtml() {
  const { liste, etiketsiz } = kaybettirenler(); if (!liste.length && !etiketsiz) return '';
  const say = (g) => [g.yanlis && `${g.yanlis} yanlış`, g.bos && `${g.bos} boş`].filter(Boolean).join(', ');
  return `<section class="card on-bec"><div class="card-h"><h2>En çok kaybettiren beceriler</h2>${liste.length > 5 ? `<span class="label">ilk 5 / ${liste.length}</span>` : ''}</div>
    ${liste.slice(0, 5).map(g => { const k = S.konular.find(x => x.id === S.beceri[g.b][1]); return `<a class="on-br" href="#11/coz/b-${g.b}" style="--acc:${DERS[k.ders][1]}"><i></i><span class="on-bn"><b>${esc(beceriAdi(g.b))}</b><small>${DERS[k.ders][0]} · ${esc(k.ad)}</small></span><span class="on-bs">${say(g)}</span><span class="on-bc">Çöz${I.arrow}</span></a>`; }).join('')}
    ${etiketsiz ? `<p class="src">${etiketsiz} yanlış ya da boş henüz etiketsiz konularda. Beceri etiketi şimdilik ${new Set(Object.values(S.beceri || {}).map(x => x[1])).size} konuda var.</p>` : ''}</section>`;
}

// ── Konu sayfası ───────────────────────────────────────────────────────
function konu(app, k) {
  const h = haftaNo(), [ad, renk, kis] = DERS[k.ders];
  const st = () => { const s = kStat(k); return `<div><b>${s.done}/${s.n}</b><span>çözülen</span></div><div><b>${s.done ? '%' + pct(s.D, s.done) : '—'}</b><span>isabet</span></div><div><b>${k.kart.length}</b><span>kart</span></div>${k.sayfa === '-' ? '' : `<div><b>${esc(k.sayfa)}</b><span>MEB sayfa</span></div>`}`; };
  const same = S.konular.filter(x => x.ders === k.ders), i = same.indexOf(k);
  app.innerHTML = `
  <section class="ch-hero" style="--acc:${renk}" data-no="${kis}"><div class="kick"><span class="tag tag-acc">${ad} 11</span><span class="tag">${k.hafta.join('–')}. hafta · ${ZAD[zaman(k, h)]}</span></div>
    <h1>${esc(k.ad)}</h1><div class="ch-stats" id="ost">${st()}</div>
    <div class="row on-act"><button class="btn btn-p" type="button" data-go>Soruları çöz</button>
      <div class="seg" id="durum">${[['ok', 'Biliyorum'], ['zor', 'Zorlanıyorum']].map(([v, l]) => `<button type="button" data-d="${v}" aria-pressed="${(get('t:' + k.id)?.d || '') === v}">${l}</button>`).join('')}</div></div></section>
  <div class="kz2" style="--acc:${renk}"><div class="stack">
    <section class="card"><div class="card-h"><h2>Özet</h2></div><ul class="md on-oz">${k.ozet.map(x => `<li>${mdi(x)}</li>`).join('')}</ul></section>
    <section class="card"><div class="card-h"><h2>Kartlar</h2><span class="label">dokun, çevir</span></div><div class="on-cards">${k.kart.map(([a, b]) => `<button type="button" class="on-card" aria-expanded="false"><span class="md">${mdi(a)}</span><span class="md on-back">${mdi(b)}</span></button>`).join('')}</div></section>
    <section class="card" id="sorular"><div class="card-h"><h2>Sorular</h2><span class="label">${k.soru.length} soru</span></div><div id="ks"></div></section>
    <section class="card"><div class="card-h"><h2>Hocadan dinle</h2></div><div id="vb"></div></section>
  </div><div class="stack">
    ${k.formul.length ? `<section class="card"><div class="card-h"><h2>Formüller</h2></div><div class="fx">${k.formul.map(([b, t]) => `<div class="fx-row"><div class="on-fb md">${mdi(b)}</div><div class="md">${md('$$' + t + '$$')}</div></div>`).join('')}</div></section>` : ''}
    <section class="card trap"><div class="card-h"><h2>Sınav tuzağı</h2></div><ul class="md">${k.tuzak.map(t => `<li>${mdi(t)}</li>`).join('')}</ul></section>
    ${k.sinir.length ? `<section class="card on-sinir"><div class="card-h"><h2>Buna çalışma</h2></div><ul class="md">${k.sinir.map(t => `<li>${mdi(t)}</li>`).join('')}</ul></section>` : ''}
    <section class="card"><div class="card-h"><h2>Öğrenme çıktıları</h2></div><div id="cik"><p class="muted">Yükleniyor</p></div></section>
  </div></div>
  <nav class="row on-nav">${same[i - 1] ? `<a class="btn" href="#11/${same[i - 1].id}">Önceki: ${esc(same[i - 1].ad)}</a>` : ''}<span class="spacer"></span>${same[i + 1] ? `<a class="btn" href="#11/${same[i + 1].id}">Sonraki: ${esc(same[i + 1].ad)}</a>` : ''}</nav>`;
  videoBox($('#vb', app), k);
  loadK11().then(d => {
    const el = $('#cik', app); if (!el) return;
    const all = (d.dersler[k.ders]?.temalar || []).flatMap(t => t.kazanimlar).filter(z => k.kod.includes(z.kod));
    el.innerHTML = all.length ? all.map(ciktiRow).join('') : '<p class="muted">Bu konu için çıktı listesi yok.</p>';
  });
  const box = $('#ks', app);
  const start = () => seri(box, k.soru.map(q => q.id), { baslik: k.ad, tekKonu: true, onAns: () => { $('#ost', app).innerHTML = st(); } });
  start();
  const click = (e) => {
    const c = e.target.closest('.on-card'); if (c) { c.setAttribute('aria-expanded', String(c.getAttribute('aria-expanded') !== 'true')); return; }
    const b = e.target.closest('[data-d]');
    if (b) { const cur = get('t:' + k.id)?.d, v = cur === b.dataset.d ? '' : b.dataset.d; put('t:' + k.id, { d: v, t: Date.now() }); $$('#durum button', app).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.d === v))); return; }
    if (e.target.closest('[data-go]')) $('#sorular', app).scrollIntoView({ behavior: kaydir(), block: 'start' });
  };
  const chg = kazanimChange;
  app.addEventListener('click', click); app.addEventListener('change', chg);
  return () => { app.removeEventListener('click', click); app.removeEventListener('change', chg); box._off?.(); };
}
const ciktiRow = (z) => `<label class="check${Store.get('kazanim', z.kod) ? ' done' : ''}"><input type="checkbox" data-kod="${esc(z.kod)}" ${Store.get('kazanim', z.kod) ? 'checked' : ''}>
  <span class="txt"><span class="code">${esc(z.kod)}</span>${esc(z.metin)}${z.alt?.length ? `<details><summary>${z.alt.length} alt madde</summary><ul>${z.alt.map(a => `<li>${esc(a)}</li>`).join('')}</ul></details>` : ''}</span></label>`;
function kazanimChange(e) {
  const cb = e.target.closest('[data-kod]'); if (!cb) return;
  if (cb.checked) Store.put('kazanim', cb.dataset.kod, Date.now()); else Store.del('kazanim', cb.dataset.kod);
  cb.closest('.check').classList.toggle('done', cb.checked);
}

// ── Video ──────────────────────────────────────────────────────────────
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const HK = 'tak.os.hoca11';
const hocaOku = () => { try { return JSON.parse(localStorage.getItem(HK)) || {}; } catch { return {}; } };
const hocaYaz = (ders, kanal) => { try { localStorage.setItem(HK, JSON.stringify({ ...hocaOku(), [ders]: kanal })); } catch { /* tercih kaydı zorunlu değil */ } };
function videoBox(el, k, { tek = null } = {}) {
  const sev = hocaOku()[k.ders];
  const L = tek ? [tek, ...k.video.filter(v => v.id !== tek.id)] : [...k.video].sort((a, b) => (b.kanal === sev) - (a.kanal === sev));
  if (!L.length) { el.innerHTML = `<p class="muted" style="font-size:var(--y3)">Bu konu için doğrulanmış video henüz eklenmedi. Uydurma bağlantı koymuyoruz.</p>`; return; }
  let cur = L[0], play = false, t = cur.bas || 0;
  // Video bitince YouTube'un öneri ekranı görünmeden oynatıcıyı kaldır
  const msg = (e) => {
    if (!el.isConnected) { removeEventListener('message', msg); return; }
    const fr = $('iframe', el); if (!fr || e.source !== fr.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    let d; try { d = JSON.parse(e.data); } catch { return; }
    duydu = true; const n = d.info || {}; if (n.duration) sure = n.duration;
    if ((d.event === 'onStateChange' && d.info === 0) || n.playerState === 0 || (sure > 5 && n.currentTime > sure - 0.8))
      $('.player', el).innerHTML = '<div class="on-vbit"><b>Video bitti.</b><button class="btn btn-p" type="button" data-vd>Soruya dön</button><button class="btn" type="button" data-vp>Baştan izle</button></div>';
  };
  let duydu = false, sure = 0, iv = null;
  addEventListener('message', msg);
  const dinle = () => {
    duydu = false; sure = 0; let n = 0; clearInterval(iv);
    iv = setInterval(() => {
      const fr = $('iframe', el); if (!fr || !el.isConnected || duydu) { clearInterval(iv); return; }
      if (++n % 16 === 0 && n < 80) { fr.src = fr.src; return; } // 8 sn yanıt yoksa kendiliğinden yeniden bağlan
      if (n > 80) { clearInterval(iv); $('.player', el).innerHTML = '<div class="on-vbit"><b>Video yüklenemedi.</b><span>Bağlantı koptu ya da çok yavaş.</span><button class="btn btn-p" type="button" data-vp>Tekrar dene</button></div>'; return; }
      fr.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
    }, 500);
  };
  const paint = () => {
    el.innerHTML = `<div class="player">${play ? `<iframe src="${embedUrl({ vid: cur.id })}&start=${t}&enablejsapi=1&origin=${encodeURIComponent(location.origin)}" sandbox="allow-scripts allow-same-origin allow-presentation" title="${esc(cur.baslik)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
      : `<button class="facade" type="button" data-vp style="background-image:url('https://i.ytimg.com/vi/${cur.id}/hqdefault.jpg')" aria-label="Oynat: ${esc(cur.baslik)}"><span></span></button>`}</div>
      <div class="on-vt">${esc(cur.baslik)}</div>
      <div class="on-vm"><b>${esc(cur.kanal)}</b><span class="src">${cur.tur === 'c' ? 'soru çözümü' : 'konu anlatımı'} · ${mmss(cur.sn)}${t ? ` · ${mmss(t)}'den başlar` : ''}</span></div>
      ${cur.bolum?.length && cur !== tek ? `<details class="on-bol"><summary>${cur.bolum.length} bölüm başlığı</summary>${cur.bolum.map(([s, b]) => `<button type="button" data-vt="${s}"><span class="mono">${mmss(s)}</span>${esc(b)}</button>`).join('')}</details>` : ''}
      ${L.length > 1 ? `<details class="on-bol on-hoca"${tek ? '' : ' open'}><summary>${tek ? 'Başka hocadan dinle' : 'Hocanı seç'} · ${new Set(L.map(v => v.kanal)).size} hoca, ${L.length} video</summary><div class="on-vl">${L.map((v, n) => `<button type="button" data-vn="${n}" aria-pressed="${v === cur}"><span class="tag ${v.tur === 'c' ? 'tag-acc' : ''}">${v.tur === 'c' ? 'Çözüm' : 'Konu'}</span><span><b>${esc(v.kanal)}</b>${esc(v.baslik)}</span><span class="mono dim">${mmss(v.sn)}</span></button>`).join('')}</div></details>` : ''}`;
    dinle();
  };
  el.onclick = (e) => {
    if (e.target.closest('[data-vd]')) { play = false; paint(); (el.closest('.on-q') || document.getElementById('sorular') || el).scrollIntoView({ behavior: kaydir() }); return; }
    if (e.target.closest('[data-vp]')) { play = true; paint(); return; }
    const vt = e.target.closest('[data-vt]'); if (vt) { t = +vt.dataset.vt; play = true; paint(); return; }
    const vn = e.target.closest('[data-vn]'); if (vn) { cur = L[+vn.dataset.vn]; t = cur.bas || 0; hocaYaz(k.ders, cur.kanal); play = true; paint(); }
  };
  paint();
}
function soruVideosu(q, k) {
  if (q.v) { const v = k.video.find(x => x.id === q.v[0]); if (v) return { ...v, bas: q.v[1] }; }
  const sev = hocaOku()[k.ders], c = k.video.filter(v => v.tur === 'c').sort((a, b) => (b.kanal === sev) - (a.kanal === sev) || a.sn - b.sn)[0] || k.video[0];
  return c || null;
}

// ── Soru oynatıcı (seri mod ve süreli mod) ─────────────────────────────
function seri(box, ids, opt = {}) {
  let i = 0; const cev = {}, ikizler = new Set(); let iv = null, kalan = opt.dk ? opt.dk * 60 : 0; const t0 = Date.now(); let bitti = false;
  const yeniU = () => { const u = uret(opt.gen); QM.set(u.q.id, { q: u.q, k: S.konular.find(x => x.id === u.k) }); return u.q.id; };
  if (opt.gen) ids = [yeniU()];
  const planYaz = (id, d, y) => put('q:' + id, { ...d, a: y.a, v: y.v, ...(y.f && { f: y.f }) }, false);
  const kaydet = (id, r, s) => {
    const { q, k } = QM.get(id); if (r === 'Y' && !s) r = 'B';
    const kap = yanlisIsle(q, k.id, r, s);
    if (s || !opt.dk) Store.bump();   // süreli denemenin boşu çözülmüş soru sayılmaz
    if (q.uret) return { kap };
    const p = get('q:' + id) || {}, sira = vakti(p.v);
    // Vakti gelmeden doğru yapmak tarihi ilerletmez; ilk seferde doğru yapılan soru listeye girmez
    const y = r !== 'D' ? ilerlet(p, 'yanlis', Store.sinav()) : sira ? ilerlet(p, 'normal', Store.sinav()) : { a: p.a ?? -1, v: p.v || 0, f: p.f };
    planYaz(id, { r, s, t: Date.now(), n: (p.n || 0) + 1 }, y); opt.onAns?.();
    return { kap, zor: r === 'D' && !opt.dk && (sira || !p.v) ? { once: p, sira, y: sira ? y : null } : null };
  };
  const cozumHtml = (q) => `<div class="on-coz md"><b>Cevap ${q.c}.</b> ${mdi(q.z)}</div>`;
  // "Zorlandım": cevaptan önceki kayıttan yeniden hesaplanır, ikinci dokunuş geri alır
  function zorla(id) {
    const z = cev[id].zor, { f, ...q } = get('q:' + id), p = z.once; z.secili = !z.secili;
    z.y = z.secili ? ilerlet(p, 'zor', Store.sinav()) : z.sira ? ilerlet(p, 'normal', Store.sinav()) : null;
    planYaz(id, q, z.y || { a: p.a ?? -1, v: p.v || 0, f: p.f }); paint();
  }
  // İkiz: yanlış ya da boş sorudan hemen sonra aynı beceriden taze soru. Üreteci olmayan beceride düğme yok.
  const ikizHtml = (q) => (ikiziVar(q.b) ? `<div class="on-iz"><button class="btn" type="button" data-ikiz="${esc(q.id)}">${opt.mini ? 'Bir ikiz daha' : 'İkizini çöz'}</button><span class="src">Aynı beceri, yeni soru</span></div>` : '');
  function ikizAc(id) {
    if (!cev[id].ikiz) { const y = ikizUret(QM.get(id).q.b, ids.map(x => QM.get(x).q)); if (!y) return; cev[id].ikiz = y; ikizler.add(y); ids.splice(i + 1, 0, y); }
    i = ids.indexOf(cev[id].ikiz); paint(); ust();
  }
  const sebepHtml = (id) => `<div class="on-seb" data-sk="${esc(id)}">${reasonChips({ sebep: sebepOku(id) })}</div>`;
  function paint() {
    if (bitti) return son();
    const id = ids[i], { q, k } = QM.get(id), c = cev[id], sure = !!opt.dk, acik = c && !sure;
    box.innerHTML = `<div class="on-q${opt.mini ? ' on-mq' : ''}" style="--acc:${DERS[k.ders][1]}">
      <div class="on-qt"><span class="mono">${i + 1}${opt.gen ? '. soru' : ' / ' + ids.length}</span><div class="bar"><i style="width:${(100 * Object.keys(cev).length) / ids.length}%"></i></div>${sure ? `<span class="mono on-sr">${mmss(kalan)}</span>` : `<span class="mono"><span class="say ok" title="Doğru">${Object.values(cev).filter(x => x.r === 'D').length}</span><span class="say no" title="Yanlış ya da yapılamadı">${Object.values(cev).filter(x => x.r === 'Y').length}</span></span>`}</div>
      ${opt.tekKonu ? '' : `<a class="on-k" href="#11/${k.id}"><i></i>${DERS[k.ders][0]} · ${esc(k.ad)}</a>`}
      ${ikizler.has(id) || opt.mini ? '<span class="tag tag-acc on-it">İkiz soru</span>' : ''}
      <div class="md on-s">${md(q.s)}</div>
      <div class="on-o" role="group" aria-label="Şıklar">${q.o.map((o, n) => { const L = HARF[n]; const cls = acik ? (L === q.c ? 'ok' : L === c.s ? 'no' : 'sol') : c?.s === L ? 'sec' : ''; return `<button type="button" data-o="${L}" class="${cls}" ${acik ? 'disabled' : ''}><b>${L}</b><span class="md">${mdi(o)}</span></button>`; }).join('')}</div>
      <div class="on-f" aria-live="polite">${acik ? `<div class="on-son ${c.r === 'D' ? 'ok' : c.s ? 'no' : ''}">${c.r === 'D' ? 'Doğru.' : c.s ? 'Yanlış.' : 'Sorun değil, çözümü aşağıda.'}${q.uret ? (c.kap ? '' : '<span>Yanlışlarım listesinde; başka bir gün doğru yapınca çıkar.</span>') : c.r === 'Y' ? '<span>Yarın tekrar karşına çıkacak.</span>' : ''}</div>${cozumHtml(q)}${c.r === 'Y' ? sebepHtml(id) + ikizHtml(q) : c.zor ? zorHtml(c.zor.secili, c.zor.y ? planYazi(c.zor.y) : 'Basarsan tekrar listene girer.', 'data-zor') : ''}<div class="on-hv" id="hv"></div>` : ''}</div>
      <div class="row on-b">${i ? '<button class="btn" type="button" data-git="-1">Geri</button>' : ''}${!acik && !sure ? '<button class="btn" type="button" data-bil>Yapamadım, göster</button>' : ''}<span class="spacer"></span>
        ${acik && c.r === 'D' ? `<button class="btn" type="button" data-hv>Hocadan dinle</button>` : ''}${opt.gen ? '<button class="btn" type="button" data-bitir>Bitir</button>' : ''}${opt.gen || i < ids.length - 1 ? `<button class="btn ${acik || sure ? 'btn-p' : ''}" type="button" data-git="1">${acik || sure ? 'Sonraki' : 'Atla'}</button>` : `<button class="btn btn-p" type="button" data-bitir>Bitir</button>`}</div></div>`;
    if (acik && c.r === 'Y') video(q, k);
  }
  function video(q, k) {
    const el = $('#hv', box), v = soruVideosu(q, k); if (!el) return;
    if (!v) { el.innerHTML = `<a class="btn" href="#11/${k.id}">Konunun özetine git</a>`; return; }
    el.innerHTML = `<div class="on-hb">${q.v ? 'Bu soru tipini hoca burada çözüyor' : 'Aynı konunun hoca çözümü'}</div><div></div>`;
    videoBox(el.lastElementChild, k, { tek: v });
  }
  function sec(L) {
    const id = ids[i], { q } = QM.get(id);
    if (opt.dk) { cev[id] = cev[id]?.s === L ? undefined : { s: L, r: L === q.c ? 'D' : 'Y' }; if (!cev[id]) delete cev[id]; paint(); return; }
    if (cev[id]) return;
    cev[id] = { s: L, r: L === q.c ? 'D' : 'Y' }; Object.assign(cev[id], kaydet(id, cev[id].r, L)); paint();
  }
  function bitir() {
    if (opt.dk && !bitti) for (const id of ids) kaydet(id, cev[id]?.r || 'B', cev[id]?.s || null);
    if (opt.gen && ids.length > 1 && !cev[ids.at(-1)]) ids.pop();
    bitti = true; clearInterval(iv); paint(); box.scrollIntoView({ block: 'start' });
  }
  function son() {
    const D = ids.filter(x => cev[x]?.r === 'D').length, Y = ids.filter(x => cev[x]?.r === 'Y' && cev[x].s).length, B = ids.length - D - Y;
    const g = new Map(); for (const id of ids) { const { k } = QM.get(id); const o = g.get(k.id) || { k, D: 0, n: 0 }; o.n++; if (cev[id]?.r === 'D') o.D++; g.set(k.id, o); }
    const yan = ids.filter(x => cev[x]?.r !== 'D');
    box.innerHTML = `<div class="on-bit"><div class="row" style="align-items:flex-end"><span class="big num">${fmtNet(D - Y / 4)}</span><span class="muted" style="margin-bottom:6px">net / ${ids.length} · ${mmss(Math.round((Date.now() - t0) / 1000))}</span></div>
      <p class="muted" style="margin:8px 0 18px">${D} doğru, ${Y} yanlış, ${B} boş. ${yan.length ? 'Aşağıdakileri şimdi çöz, yarın unutmazsın.' : 'Hepsi doğru, bu konular tamam.'}</p>
      <div class="on-g">${[...g.values()].sort((a, b) => a.D / a.n - b.D / b.n).map(o => `<a href="#11/${o.k.id}" style="--acc:${DERS[o.k.ders][1]}"><i></i><span>${esc(o.k.ad)}</span><b class="mono">${o.D}/${o.n}</b></a>`).join('')}</div>
      ${opt.dk && yan.length ? `<div class="on-yan">${yan.map(id => { const { q, k } = QM.get(id); return `<details><summary><span class="md">${mdi(q.s.split('\n')[0])}</span></summary><p class="src">Senin cevabın: ${cev[id]?.s || 'boş'}</p>${cozumHtml(q)}${sebepHtml(id)}${ikizHtml(q)}<button class="btn btn-s" type="button" data-yv="${esc(id)}">Hocadan dinle</button><div></div><div class="on-mini"></div></details>`; }).join('')}</div>` : ''}
      <div class="row" style="margin-top:20px">${yan.length ? `<button class="btn btn-p" type="button" data-tek>Yapamadıklarımı tekrar çöz (${yan.length})</button>` : ''}<a class="btn" href="#11/coz" data-yeni>Yeni tur</a><a class="btn" href="#11">Konulara dön</a></div></div>`;
    box._yan = yan;
  }
  const click = (e) => {
    // Listede açılan ikizi kendi oynatıcısı yönetir. Düğme o sırada DOM'dan çıkmış olabilir, onun için yol olaydan okunur.
    const ic = e.composedPath().find(x => x.classList?.contains('on-mini')); if (ic && ic !== box) return;
    const iz = e.target.closest('[data-ikiz]');
    if (iz) {
      const id = iz.dataset.ikiz; if (!bitti) return ikizAc(id);
      const m = $('.on-mini', iz.closest('details')), y = ikizUret(QM.get(id).q.b, [QM.get(id).q]);
      if (y) { iz.closest('.on-iz').remove(); seri(m, [y], { tekKonu: true, mini: true }); m.scrollIntoView({ behavior: kaydir(), block: 'nearest' }); }
      return;
    }
    const o = e.target.closest('[data-o]'); if (o) return sec(o.dataset.o);
    const sb = e.target.closest('[data-sebep]');
    if (sb) {
      const kutu = sb.closest('[data-sk]'), v = sebepSec(kutu.dataset.sk, sb.dataset.sebep);
      $$('[data-sebep]', kutu).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.sebep === v)));
      if (e.detail) sb.blur();   // fareyle seçince Enter yine sonraki soruya geçsin
      return;
    }
    if (e.target.closest('[data-bil]')) { const id = ids[i]; cev[id] = { s: null, r: 'Y' }; kaydet(id, 'Y', null); return paint(); }
    if (e.target.closest('[data-zor]')) { zorla(ids[i]); if (!e.detail) $('[data-zor]', box)?.focus(); return; }
    if (e.target.closest('[data-hv]')) { const { q, k } = QM.get(ids[i]); e.target.closest('[data-hv]').remove(); return video(q, k); }
    const g = e.target.closest('[data-git]'); if (g) { git(+g.dataset.git); return; }
    if (e.target.closest('[data-bitir]')) return bitir();
    if (e.target.closest('[data-tek]')) { const y = box._yan; off(); seri(box, y, { ...opt, dk: 0, gen: null }); ust(); return; }
    if (e.target.closest('[data-yeni]') && opt.yeni) { e.preventDefault(); off(); opt.yeni(); return; }
    const yv = e.target.closest('[data-yv]'); if (yv) { const { q, k } = QM.get(yv.dataset.yv); const v = soruVideosu(q, k); if (v) videoBox(yv.nextElementSibling, k, { tek: v }); yv.remove(); }
  };
  const git = (n) => { if (opt.gen && n > 0 && i === ids.length - 1) { if (cev[ids[i]]) ids.push(yeniU()); else { ids[i] = yeniU(); paint(); return; } } i = Math.max(0, Math.min(ids.length - 1, i + n)); paint(); ust(); };
  const ust = () => { const r = box.getBoundingClientRect(); if (r.top < 50 || r.top > innerHeight * 0.6) window.scrollTo({ top: scrollY + r.top - 76 }); };
  const kd = (e) => {
    if (bitti || opt.tekKonu || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    const L = e.key.toUpperCase(); if (HARF.includes(L) && L.length === 1) sec(L);
    else if (e.key === 'ArrowRight' || (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON')) { if (opt.gen || i < ids.length - 1) git(1); else if (cev[ids[i]]) bitir(); }
    else if (e.key === 'ArrowLeft' && i) { i--; paint(); ust(); }
  };
  function off() { clearInterval(iv); $$('.on-mini', box).forEach(m => m._off?.()); box.removeEventListener('click', click); document.removeEventListener('keydown', kd); }
  box._off?.(); box._off = off;
  box.addEventListener('click', click); document.addEventListener('keydown', kd);
  if (opt.dk) iv = setInterval(() => { kalan--; const s = $('.on-sr', box); if (s) s.textContent = mmss(Math.max(0, kalan)); if (kalan <= 0) { toast('Süre bitti.'); bitir(); } }, 1000);
  paint();
}

// ── Tak tak çöz ────────────────────────────────────────────────────────
const karis = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SAYISAL = ['mat', 'fiz', 'kim', 'bio'];
function coz(app, arg) {
  const h = haftaNo();
  const bec = arg?.startsWith('b-') && arg.slice(2);
  if (bec && beceriAdi(bec)) {
    const cr = $('#cr11'); if (cr) cr.textContent = beceriAdi(bec);
    app.innerHTML = '<section class="card" id="pl"></section>'; const b = $('#pl', app); seri(b, beceriSorulari(bec)); return () => b._off?.();
  }
  const st = Object.assign({ kapsam: 'simdi', ders: 'say', adet: 20, mod: 'seri' }, Local.get('coz11', {}));
  if (DERS[arg]) st.ders = arg; if (arg === 'tekrar') Object.assign(st, { kapsam: 'tekrar', ders: 'hepsi', mod: st.mod === 'sinirsiz' ? 'seri' : st.mod }); if (arg === 'zayif') st.kapsam = 'zayif';
  if (arg === 'deneme') Object.assign(st, { kapsam: 'simdi', ders: 'say', adet: 20, mod: 'sure' });
  if (!arg && (st.kapsam === 'tekrar')) st.kapsam = 'simdi';
  const havuz = () => {
    const ds = st.ders === 'hepsi' ? null : st.ders === 'say' ? SAYISAL : [st.ders];
    let ks = S.konular.filter(k => (!ds || ds.includes(k.ders)));
    if (st.kapsam === 'simdi') ks = ks.filter(k => k.hafta[0] <= h);
    else if (st.kapsam === 'iki') ks = ks.filter(k => k.hafta[0] <= h + 2);
    else if (st.kapsam === 'zayif') ks = ks.filter(k => k.hafta[0] <= h + 2 && zayif(k));
    let qs = ks.flatMap(k => k.soru.map(q => q.id));
    if (st.kapsam === 'tekrar') { const d = new Set(dueQ()); qs = qs.filter(id => d.has(id)); }
    if (st.kapsam === 'yanlis') qs = [...qs.filter(id => 'YB'.includes(get('q:' + id)?.r || '-')), ...uretecYanlislari().filter(u => u.acik && ks.some(k => k.id === u.k)).map(u => u.q.id).filter(id => QM.has(id))];
    return qs;
  };
  // Seçim: önce hiç çözülmemiş, sonra yanlış, en son doğru yapılmış; derslere dengeli dağıtılır
  const sec = () => {
    const puan = (id) => { const r = get('q:' + id); return (r ? (r.r !== 'D' ? 1 : 2) : QM.get(id).q.uret ? 1 : 0) + Math.random() * 0.9; };
    const by = {}; for (const id of havuz()) (by[QM.get(id).k.ders] ||= []).push(id);
    for (const d in by) {
      const kk = {}; for (const id of by[d].sort((a, b) => puan(a) - puan(b))) (kk[QM.get(id).k.id] ||= []).push(id);
      const q = karis(Object.values(kk)), o = []; while (q.some(x => x.length)) for (const x of q) if (x.length) o.push(x.shift()); by[d] = o;
    }
    const out = [], sira = karis(Object.keys(by)); while (out.length < st.adet && sira.some(d => by[d].length)) for (const d of sira) if (by[d].length && out.length < st.adet) out.push(by[d].shift());
    return st.mod === 'sure' ? out.sort((a, b) => Object.keys(DERS).indexOf(QM.get(a).k.ders) - Object.keys(DERS).indexOf(QM.get(b).k.ders)) : out;
  };
  const genSet = () => { const ks = S.konular.filter(k => SAYISAL.includes(k.ders) && (['say', 'hepsi'].includes(st.ders) || k.ders === st.ders) && (st.kapsam === 'yil' || k.hafta[0] <= (st.kapsam === 'iki' ? h + 2 : h)) && (st.kapsam !== 'zayif' || zayif(k))); return new Set(ks.map(k => k.id)); };
  const opts = (n, l) => `<div class="on-set"><span>${n[1]}</span><div class="seg" role="group" aria-label="${n[1]}">${l.map(([v, t]) => `<button type="button" data-set="${n[0]}" data-v="${v}" aria-pressed="${String(st[n[0]]) === String(v)}">${t}</button>`).join('')}</div></div>`;
  function setup() {
    const gen = st.mod === 'sinirsiz' ? genSet() : null, n = gen ? (uret(gen) ? 1 : 0) : havuz().length;
    app.innerHTML = `<div class="page-head"><div><div class="kicker">11. sınıf · ${h}. hafta</div><h1>Tak tak çöz</h1><p>İşaretle, anında gör. Yapamadığında kısa çözüm ve <b>aynı konunun gerçek hoca videosu</b> hemen altında açılır.</p></div></div>
      <section class="card on-setup">
        ${opts(['kapsam', 'Konular'], [['simdi', 'Bugüne kadar'], ['iki', '2 hafta sonrası dahil'], ['zayif', 'Zayıflarım'], ['yanlis', 'Yanlışlarım'], ['tekrar', 'Bugünkü tekrar'], ['yil', 'Bütün yıl']])}
        ${opts(['ders', 'Ders'], [['say', 'Sayısal karışık'], ['hepsi', 'Bütün dersler'], ...Object.keys(DERS).filter(d => S.konular.some(k => k.ders === d)).map(d => [d, DERS[d][0]])])}
        ${opts(['mod', 'Biçim'], [['seri', 'Anında cevap'], ['sure', 'Süreli deneme'], ['sinirsiz', 'Sınırsız']])}
        ${opts(['adet', 'Soru'], [[10, '10'], [20, '20'], [40, '40'], [999, 'Hepsi']])}
        <div class="row" style="margin-top:20px"><button class="btn btn-p on-basla" type="button" data-basla ${n ? '' : 'disabled'}>Başla${I.arrow}</button><span class="muted">${gen ? (n ? 'Sayılar her seferinde değişir; istediğin kadar çöz.' : 'Sınırsız mod matematik, fizik ve kimyadaki hesap sorularında çalışır.') : n ? `Havuzda ${n} soru${st.mod === 'sure' ? ` · süre ${Math.round(Math.min(n, st.adet) * 1.6)} dk` : ''}` : st.kapsam === 'zayif' ? 'Zorlandığın konu işaretli değil. Önce Deneme gecesi listesinden işaretle.' : 'Bu seçimde soru yok, başka kapsam dene.'}</span></div>
        <p class="src on-kl">Klavye: A–E işaretler, Enter ya da → sonraki soruya geçer.</p></section>`;
  }
  let box = null;
  const click = (e) => {
    const b = e.target.closest('[data-set]');
    if (b) { const v = b.dataset.v; st[b.dataset.set] = b.dataset.set === 'adet' ? +v : v; Local.set('coz11', st); setup(); return; }
    if (e.target.closest('[data-basla]')) {
      const gen = st.mod === 'sinirsiz' ? genSet() : null, ids = gen ? [] : sec(); app.innerHTML = '<section class="card" id="pl"></section>'; box = $('#pl', app);
      seri(box, ids, { dk: st.mod === 'sure' ? Math.round(ids.length * 1.6) : 0, yeni: setup, gen }); window.scrollTo(0, 0);
    }
  };
  app.addEventListener('click', click); setup();
  return () => { app.removeEventListener('click', click); box?._off?.(); };
}

// ── Deneme gecesi ──────────────────────────────────────────────────────
function deneme(app) {
  const h = haftaNo(), ks = S.konular.filter(k => k.hafta[0] <= h + 2);
  const sabah = ['Kimlik ve sınav giriş bilgisi', 'İki koyu kurşun kalem, yumuşak silgi, kalemtıraş', 'Etiketi sökülmüş şişede su', 'Kahvaltı: alışık olduğun, hafif', 'Son bakış sayfasını 10 dakika oku, yeni konu açma'];
  const paint = () => {
    const zor = ks.filter(k => get('t:' + k.id)?.d === 'zor'), bak = ks.filter(k => !get('t:' + k.id)?.d).length;
    app.innerHTML = `<div class="page-head"><div><div class="kicker">${fmtDate(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' })}</div><h1>Deneme gecesi</h1>
      <p>Yarın her şeyi bilmen gerekmiyor. Bu gece amaç, <b>zaten gördüğün konulardan kolay net kaçırmamak</b>.</p></div></div>
    <ol class="on-plan">
      <li><div><b>Konuları tara</b><span class="mono">5 dk</span></div><p>Aşağıdaki listede her konuya bir işaret koy. Düşünme, ilk hissin doğrudur.</p></li>
      <li><div><b>Zorlandığın en çok 3 konu</b><span class="mono">30 dk</span></div><p>${zor.length ? zor.slice(0, 3).map(k => `<a href="#11/${k.id}">${esc(k.ad)}</a>`).join(', ') + (zor.length > 3 ? `. Kalan ${zor.length - 3} konuyu bu gece bırak.` : '.') : 'İşaretledikçe burada çıkar. Sadece formül, tuzak ve kartlarını oku.'}</p></li>
      <li><div><b>20 soruluk tur</b><span class="mono">30 dk</span></div><p>Yapamadığında hocanın çözümünü dinle. <a href="#11/coz${zor.length ? '/zayif' : ''}">Tak tak çöz</a></p></li>
      <li><div><b>Son bakış ve uyku</b><span class="mono">10 dk</span></div><p>Bütün formüller ve tuzaklar tek sayfada: <a href="#11/sonbakis">Son bakış</a>. Sonra yat; uykusuz kafa bildiğini de kaçırır.</p></li>
    </ol>
    <section class="card"><div class="card-h"><h2>Hızlı tarama</h2><span class="label">${bak ? `${bak} konu kaldı` : 'tamam'}</span></div>
      <div class="on-tara">${ks.map(k => { const d = get('t:' + k.id)?.d || ''; return `<div style="--acc:${DERS[k.ders][1]}"><i></i><a href="#11/${k.id}">${esc(k.ad)}</a>${k.hafta[0] > h ? '<span class="tag">sırada</span>' : ''}<div class="seg">${[['ok', 'Biliyorum'], ['zor', 'Zor']].map(([v, l]) => `<button type="button" data-tr="${k.id}" data-v="${v}" aria-pressed="${d === v}">${l}</button>`).join('')}</div></div>`; }).join('')}</div></section>
    <div class="grid g-2">
      <section class="card"><div class="card-h"><h2>Sınavda</h2></div><ul class="md on-oz"><li><b>İki tur çöz.</b> İlk turda 1 dakikada yolunu göremediğin soruyu işaretle ve geç.</li><li>4 yanlış 1 doğruyu götürür. <b>İki şıkka indirdiysen işaretle</b>, hiç fikrin yoksa boş bırak.</li><li>Soru kökündeki <b>yanlıştır, değildir, en az, kesinlikle</b> sözcüklerinin altını çiz.</li><li>Uzun soruda önce <b>son cümleyi</b> oku, sonra metne dön.</li><li>Kodlamayı sayfa sayfa yap, son 10 dakikaya bırakma.</li></ul></section>
      <section class="card"><div class="card-h"><h2>Sabah listesi</h2></div>${sabah.map((t, n) => `<label class="check"><input type="checkbox" data-sb="${n}" ${Local.get('sabah11', {})[n] ? 'checked' : ''}><span class="txt">${t}</span></label>`).join('')}</section></div>
    <section class="card"><div class="card-h"><h2>Deneme bitince</h2></div><p class="muted" style="font-size:var(--y3)">Netlerini <a href="#denemeler">Denemeler</a> sayfasına gir. Yanlış yaptığın konuyu burada "Zor" işaretle; Tak tak çöz'ün "Zayıflarım" seçeneği o konulardan soru getirir.</p></section>`;
  };
  const click = (e) => {
    const b = e.target.closest('[data-tr]'); if (!b) return;
    const cur = get('t:' + b.dataset.tr)?.d; put('t:' + b.dataset.tr, { d: cur === b.dataset.v ? '' : b.dataset.v, t: Date.now() });
    const y = scrollY; paint(); window.scrollTo(0, y);
  };
  const chg = (e) => { const c = e.target.closest('[data-sb]'); if (c) { const o = Local.get('sabah11', {}); o[c.dataset.sb] = c.checked; Local.set('sabah11', o); } };
  app.addEventListener('click', click); app.addEventListener('change', chg); paint();
  return () => { app.removeEventListener('click', click); app.removeEventListener('change', chg); };
}

// ── Son bakış ──────────────────────────────────────────────────────────
function sonbakis(app) {
  const h = haftaNo(), ks = S.konular.filter(k => k.hafta[0] <= h);
  app.innerHTML = `<div class="page-head"><div><div class="kicker">${h}. haftaya kadar · ${ks.length} konu</div><h1>Son bakış</h1><p>Yalnız formüller ve tuzaklar. Yazdırıp yanına da alabilirsin.</p></div><button class="btn" type="button" id="yaz">Yazdır</button></div>
    ${Object.keys(DERS).map(d => { const l = ks.filter(k => k.ders === d); return l.length ? `<section class="on-sb" style="--acc:${DERS[d][1]}"><h2>${DERS[d][0]}</h2><div class="on-sbg">${l.map(k => `<article><h3><a href="#11/${k.id}">${esc(k.ad)}</a></h3>
      ${k.formul.length ? `<div class="on-sf">${k.formul.map(([b, t]) => `<div><span class="md">${mdi(b)}</span><span class="md">${mdi('$' + t + '$')}</span></div>`).join('')}</div>` : `<ul class="md">${k.ozet.slice(0, 5).map(x => `<li>${mdi(x)}</li>`).join('')}</ul>`}
      <ul class="md on-st">${k.tuzak.map(x => `<li>${mdi(x)}</li>`).join('')}</ul></article>`).join('')}</div></section>` : ''; }).join('')}`;
  $('#yaz', app).onclick = () => print();
}

// ── Resmî program ──────────────────────────────────────────────────────
function program(app, arg) {
  let ds = arg || Local.get('pr11', 'mat'), dead = false, D = null, ara = '';
  const paint = () => {
    if (!D.dersler[ds]) ds = 'mat';
    const f = ara.toLocaleLowerCase('tr');
    const tum = f ? Object.values(D.dersler).flatMap(x => x.temalar.map(t => ({ ...t, ad: `${x.ad}: ${t.ad}` }))) : D.dersler[ds].temalar;
    const tem = tum.map(t => ({ ...t, kazanimlar: t.kazanimlar.filter(z => !f || (z.kod + z.metin + (z.alt || []).join(' ')).toLocaleLowerCase('tr').includes(f)) })).filter(t => t.kazanimlar.length);
    $('#prl', app).innerHTML = `${tem.map(t => `<section class="card" style="margin-bottom:14px"><div class="card-h"><h2>${f ? '' : t.no + '. '}${esc(t.ad)}</h2><span class="label">${t.kazanimlar.length} çıktı</span></div>${t.kazanimlar.map(ciktiRow).join('')}</section>`).join('') || '<div class="card empty"><h3>Eşleşen çıktı yok</h3></div>'}`;
    $$('[data-pd]', app).forEach(b => b.setAttribute('aria-pressed', String(!f && b.dataset.pd === ds)));
  };
  loadK11().then(d => {
    if (dead) return; D = d;
    app.innerHTML = `<div class="page-head"><div><div class="kicker">Türkiye Yüzyılı Maarif Modeli</div><h1>11. sınıf programı</h1><p>MEB öğretim programlarındaki öğrenme çıktıları. Hazır hissettiğini işaretle.</p></div></div>
      <div class="row" style="margin-bottom:16px"><div class="seg">${Object.entries(d.dersler).map(([k, x]) => `<button type="button" data-pd="${k}" aria-pressed="false">${esc(x.ad)}</button>`).join('')}</div><input type="text" id="pra" placeholder="Ara: sürtünme, denge, refleks" style="max-width:280px" aria-label="Programda ara"></div><div id="prl"></div>
      <p class="src">Kaynak: tymm.meb.gov.tr öğretim programları.</p>`;
    $('#pra', app).oninput = (e) => { ara = e.target.value.trim(); paint(); };
    paint();
  });
  const click = (e) => { const b = e.target.closest('[data-pd]'); if (b) { ds = b.dataset.pd; Local.set('pr11', ds); ara = ''; $('#pra', app).value = ''; paint(); } };
  app.addEventListener('click', click); app.addEventListener('change', kazanimChange);
  return () => { dead = true; app.removeEventListener('click', click); app.removeEventListener('change', kazanimChange); };
}

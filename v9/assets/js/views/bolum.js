// Bölüm: [Konu & Özet] [Video Kampı] [Kitap Testleri (QR)] [Notlarım]
import { hocalarYukle, hocaKime, duzeltmeHtml, atlaHtml } from '../hocalar.js';
import { anlaKayit, sekilKarti } from './anla.js';
import { bolumKarti } from './onbir.js';
import { $, $$, esc, I, fmtNet, pct, debounce, mdReady, mdToHtml, parseYouTube, embedUrl, toast, kaydir, fmtDate } from '../util.js';
import { Store, Local } from '../store.js';
import { D, qKey, grupKisa, loadVideos, loadOzet } from '../data.js';
import { qRow, bindQuestions, chapterStats } from '../questions.js';

const TABS = [['konu', 'Konu & Özet', 'konu', 'Konu'], ['video', 'Video Kampı', 'video', 'Video'], ['test', 'Kitap Testleri', 'qr', 'Testler'], ['not', 'Notlarım', 'not', 'Notlar']];

export function bolum({ app, crumbs, route }) {
  const ch = D.ch.get(route.no);
  const tab = route.tab, test = route.test;
  if (test && !ch.testNos.includes(test)) {
    crumbs.innerHTML = '<b>Bulunamadı</b>';
    app.innerHTML = `<div class="card empty"><h3>Bu bölümde Test ${String(test).padStart(2, '0')} yok</h3><p><a class="btn" href="#b${ch.no}" style="margin-top:12px">Bölümün testlerine git</a></p></div>`;
    return;
  }
  crumbs.innerHTML = `<a href="#dersler/${ch.ders}">${esc(ch.dersObj.ad)}</a><span class="sep">/</span><b>${esc(ch.sira)} · ${esc(ch.ad)}</b>`;
  app.innerHTML = `
  <section class="ch-hero" style="--acc:${ch.renk}" data-no="${esc(ch.sira)}">
    <div class="kick"><span class="tag tag-acc">${esc(grupKisa[ch.grup] || ch.dersObj.kisa)} ${esc(ch.sira)}</span><span class="tag">Kitap ${esc(ch.dersObj.kitap)} · ${esc(ch.dersObj.ad)}</span></div>
    <h1>${esc(ch.ad)}</h1>
    <div class="sinif">${esc(ch.sinif || '')}</div>
    <div class="ch-stats" id="chstats">${heroStats(ch)}</div>
    <nav class="tabs" aria-label="Bölüm sekmeleri">${TABS.map(([k, lab, ic, kisa]) => `<a href="#b${ch.no}${k === 'test' ? '' : '/' + k}" ${tab === k ? 'aria-current="page"' : ''}>${I[ic]}<span class="t-l">${lab}</span><span class="t-s">${kisa}</span></a>`).join('')}</nav>
  </section>
  <div id="tab" style="--acc:${ch.renk}"></div>`;
  const el = $('#tab', app);
  if (tab === 'test') return testTab(el, ch, test);
  if (tab === 'konu') return konuTab(el, ch);
  if (tab === 'video') return videoTab(el, ch);
  if (tab === 'not') return notTab(el, ch);
}

function heroStats(ch) {
  const s = chapterStats(ch);
  const kz = ch.kazanim || [], kzDone = kz.filter(k => Store.get('kazanim', k.kod)).length;
  return `<div><b>${s.done}/${s.n}</b><span>çözülen</span></div><div><b>${s.done ? '%' + pct(s.D, s.done) : '—'}</b><span>isabet</span></div>
    <div><b>${fmtNet(s.net)}</b><span>net</span></div><div><b>${s.due}</b><span>bugün tekrar</span></div>${kz.length ? `<div><b>${kzDone}/${kz.length}</b><span>kazanım</span></div>` : ''}`;
}

// ── Kitap Testleri (QR) ────────────────────────────────────────────────
function testTab(el, ch, test) {
  const rows = ch.sorular.filter(s => !test || s.test === test);
  const meta = (ch.testler || []).find(t => t.no === test);
  const pills = `<a href="#b${ch.no}" ${test ? '' : 'aria-current="page"'}>Tümü</a>` + ch.testNos.map(n => {
    const s = chapterStats(ch, n);
    return `<a href="#b${ch.no}t${n}" ${n === test ? 'aria-current="page"' : ''}><i class="pd ${s.done === s.n ? 'full' : s.done ? 'part' : ''}"></i>Test ${String(n).padStart(2, '0')}</a>`;
  }).join('');
  el.innerHTML = `<nav class="test-pills" aria-label="Testler">${pills}</nav>
    <div class="test-sum" id="tsum">${sum(ch, test, rows, meta)}</div>
    <section class="card"><div class="qs" data-test="${test}">${rows.map(s => qRow(qKey(ch.no, s.id), 'test')).join('')}</div></section>
    <p class="src" style="margin-top:12px">Soruyu kitapta çöz, şıkkını burada işaretle. Yanlış ve boşlar ertesi gün Tekrar sekmesine düşer, bildikçe araları açılır.</p>`;
  bindQuestions($('.qs', el), () => {
    $('#tsum', el).innerHTML = sum(ch, test, rows, meta);
    $('#chstats').innerHTML = heroStats(ch);
  });
}
function sum(ch, test, rows, meta) {
  const s = chapterStats(ch, test);
  return `<span><b>${test ? 'Test ' + String(test).padStart(2, '0') : 'Tüm bölüm'}</b> · ${rows[0].id}–${rows.at(-1).id}</span><span><b>${s.n}</b> soru</span>${meta?.sure ? `<span>önerilen <b>${meta.sure} dk</b></span>` : ''}
    <span class="spacer" style="flex:1"></span><span class="say ok">Doğru ${s.D}</span><span class="say no" style="margin:0">Yanlış ${s.Y}</span><span>Boş <b>${s.B}</b></span><span>net <b>${fmtNet(s.net)}</b></span>`;
}

// ── Konu & Özet ────────────────────────────────────────────────────────
// v2 (Faz 2): MEB ders kitabı kesitleri, kısa formül şeridi, 2–3 maddelik sınav tuzağı, tıklanır çözümlü örnekler.
// Düz AI konu anlatımı yok: metin yalnız formül/tuzak maddeleri ve örneklerin tek satırlık notu.
let dersP = null;
const dersler_ = () => dersP ||= fetch('data/anla/bolum.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).catch(() => ({}));   // konu anlatımı olan bölümler
function konuTab(el, ch) {
  const kz = ch.kazanim || [];
  const kzCard = () => `<section class="card"><div class="card-h"><h2>Resmî kazanım listesi</h2><span class="label" id="kzc"></span></div>
      ${kz.length ? `<div>${kz.map(k => `<label class="check${Store.get('kazanim', k.kod) ? ' done' : ''}"><input type="checkbox" data-kod="${esc(k.kod)}" ${Store.get('kazanim', k.kod) ? 'checked' : ''}>
        <span class="txt"><span class="code">${esc(k.kod)}</span>${esc(k.metin)}${k.alt?.length ? `<details><summary>${k.alt.length} alt madde</summary><ul>${k.alt.map(a => `<li>${esc(a)}</li>`).join('')}</ul></details>` : ''}</span></label>`).join('')}</div>`
        : '<p class="muted">Bu bölüm ÖSYM çıkmış sorularından oluşuyor; Maarif programında eşleşen kazanım metni bulunamadı.</p>'}
      <p class="src" style="margin-top:10px">Kaynak: MEB Türkiye Yüzyılı Maarif Modeli öğretim programları. Kendini hazır hissettiğin kazanımı işaretle.</p>
    </section>`;
  el.innerHTML = '<div class="skeleton" style="height:240px"></div>';
  const paintCount = () => { const c = $('#kzc', el); if (c) c.textContent = `${kz.filter(k => Store.get('kazanim', k.kod)).length}/${kz.length}`; };
  el.addEventListener('change', (e) => {
    const cb = e.target.closest('[data-kod]'); if (!cb) return;
    if (cb.checked) Store.put('kazanim', cb.dataset.kod, Date.now()); else Store.del('kazanim', cb.dataset.kod);
    cb.closest('.check').classList.toggle('done', cb.checked); paintCount(); $('#chstats').innerHTML = heroStats(ch);
  });
  Promise.all([loadOzet(), mdReady().catch(() => null), dersler_()]).then(([, , dl]) => {
    const oz = D.ozet?.bolumler?.[ch.no], ders = dl[ch.no], bit = ders ? anlaKayit('b' + ch.no).g : [];
    const md = (t) => (window.katex ? mdToHtml(t) : esc(t));
    if (oz && !oz.kartlar) {                                    // v2: kartlar[] yok
      el.innerHTML = `<div class="kz2">
        <div class="stack">
          <section class="card kt" id="kt" hidden></section><div id="mk" hidden></div>
          ${ders ? `<section class="card"><div class="card-h"><h2>Konu anlatımı</h2><span class="label">${bit.length} / ${ders.adim.length} bitti</span></div><ol class="al-l">${ders.adim.map(([no, a], n) => `<li class="${bit.includes(no) ? 'bitti' : ''}"><a href="#anla/b${ch.no}/${n + 1}">${esc(a)}</a></li>`).join('')}</ol></section>` : ''}
          ${oz.gorseller?.length ? `<section class="card" id="ro"><div class="card-h"><h2>Resimli özet</h2><span class="label">${oz.gorseller.length} kesit</span></div>
            <div class="fig-grid">${oz.gorseller.map((g, n) => `<figure class="fig"><button type="button" class="fig-img" data-zoom="${n}" aria-label="Büyüt: ${esc(g.baslik)}">
              <img loading="lazy" src="${esc(g.src)}" width="${g.w}" height="${g.h}" alt="${esc(g.alt || g.baslik)}"></button>
              <figcaption><b>${esc(g.baslik)}</b><span class="src">${esc(g.kaynak)}${(g.kazanim || []).length ? ' · ' + g.kazanim.map(esc).join(' · ') : ''}</span></figcaption></figure>`).join('')}</div></section>` : ''}
          ${oz.ornekler?.length ? `<section class="card"><div class="card-h"><h2>Çözümlü örnekler</h2><span class="label">${oz.ornekler.length} soru</span></div>
            <div class="ex-list">${oz.ornekler.map((o, n) => exCard(ch, o, n)).join('')}</div></section>` : ''}
        </div>
        <div class="stack">
          ${oz.formul?.length ? `<section class="card"><div class="card-h"><h2>Formül şeridi</h2></div>
            <div class="fx">${oz.formul.map(f => `<div class="fx-row"><span class="src">${esc(f.baslik)}</span><div class="md">${md('$$' + f.tex + '$$')}</div></div>`).join('')}</div></section>` : ''}
          ${oz.tuzak?.length ? `<section class="card trap"><div class="card-h"><h2>Sınav tuzağı</h2><span class="tag tag-bad">${oz.tuzak.length}</span></div>
            <ul class="md">${oz.tuzak.map(t => `<li>${md(t).replace(/^\s*<p>|<\/p>\s*$/g, '')}</li>`).join('')}</ul></section>` : ''}
          ${kzCard()}
          ${oz.kaynaklar?.length ? `<p class="src">Kesitler: ${oz.kaynaklar.map(k => `<a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.kitap)}</a>`).join(' · ')} — MEB ders kitabı, ücretsiz eğitim amaçlı; kesitler değiştirilmeden alınmıştır.</p>` : ''}
        </div></div>
        <dialog class="zoom" id="zoom"><form method="dialog"><button class="icon-btn" aria-label="Kapat">✕</button></form><img alt=""><p class="src"></p></dialog>`;
      paintCount(); ekKartlar(el, ch.no);
      const zoom = (src, alt, cap) => { const d = $('#zoom', el); $('img', d).src = src; $('img', d).alt = alt; $('p', d).textContent = cap; d.showModal(); };
      el.addEventListener('click', (e) => {
        const z = e.target.closest('[data-zoom]');
        if (z) { const g = oz.gorseller[+z.dataset.zoom]; return zoom(g.src, g.alt || g.baslik, `${g.baslik} · ${g.kaynak}`); }
        const zi = e.target.closest('[data-zoom-src]'); if (zi) return zoom(zi.dataset.zoomSrc, zi.alt, zi.alt);
        const b = e.target.closest('[data-ex]'); if (!b) return;
        const card = b.closest('.ex'), o = oz.ornekler[+card.dataset.n];
        if (b.dataset.ex === 'show') return reveal(card, o);
        const h = b.dataset.ex, ok = h === o.cevap, first = !card.dataset.tried;
        b.classList.add(ok ? 'ok' : 'no'); b.disabled = true; card.dataset.tried = 1;
        if (first) Local.set(`ex.${ch.no}.${card.dataset.n}`, { secim: h, r: ok ? 'D' : 'Y', t: Date.now() });
        if (ok) reveal(card, o, `<span class="ok">Doğru${first ? '' : ' (ikinci denemede)'}.</span>`);
        else $('.ex-fb', card).innerHTML = `<div class="line"><span class="no">Olmadı.</span><span class="src">Bir daha dene ya da çözüme bak.</span><button class="btn btn-ghost btn-s" type="button" data-ex="show">Çözümü göster</button></div>`;
      });
      function reveal(card, o, head = '') {
        card.querySelectorAll('.eopt').forEach(x => { x.disabled = true; if (x.dataset.ex === o.cevap) x.classList.add('ok'); });
        $('.ex-fb', card).innerHTML = `<div class="line">${head}${o.cevap ? `<b>Cevap ${esc(o.cevap)}</b>` : ''}<span class="src">${esc(o.kaynak_cozum || 'Kitaptaki çözüm')}</span></div>${o.not ? `<div class="md ex-not">${md(o.not)}</div>` : ''}
          ${o.cozum ? `<img class="ex-img" loading="lazy" src="${esc(o.cozum)}" alt="Kitaptaki çözüm" data-zoom-src="${esc(o.cozum)}">` : ''}`;
      }
      return;
    }
    const icon = { kavram: 'Kavram', formul: 'Formül', tuzak: 'Sınav tuzağı', ornek: 'Örnek', ipucu: 'İpucu' };
    el.innerHTML = `<div class="grid g-21" style="align-items:start">${kzCard()}<div class="stack"><section class="card kt" id="kt" hidden></section><div id="mk" hidden></div>${oz ? `<div class="card-h" style="margin:0"><h2>Konu özeti</h2><span class="label">${oz.kartlar.length} kart</span></div>
      <div class="oz-grid">${oz.kartlar.map(k => `<article class="oz ${esc(k.tip)}"><div class="oz-k"><span class="tag ${k.tip === 'tuzak' ? 'tag-bad' : k.tip === 'ipucu' ? '' : 'tag-acc'}">${icon[k.tip] || esc(k.tip)}</span><span class="src">${(k.kazanim || []).map(esc).join(' · ')}</span></div>
        <h3 style="margin-bottom:8px">${esc(k.baslik.replace(/^Sınav tuzağı · /, ''))}</h3><div class="md">${md(k.govde)}</div></article>`).join('')}</div>`
      : `<div class="slot"><b style="color:var(--text)">Bu bölümde resimli özet yok</b><br>MEB ders kitabında bu konu için kırpılabilecek anlatım kutusu veya çözümlü örnek bulunmuyor (paragraf, dil bilgisi ve ÖSYM soru bölümleri). <a href="#b${ch.no}/video">Video Kampı</a> ve <a href="#b${ch.no}">Kitap Testleri</a> ile çalış.</div>`}</div></div>`;
    paintCount(); ekKartlar(el, ch.no);
  });
}
// MEB paketi varsa: kitabın şekilleri ve ölçücü soruları
function ekKartlar(el, no) {
  sekilKarti($('#kt', el), 'b' + no).then((var_) => { if (var_) $('#ro', el)?.remove(); });   // yeni kesitler varsa eski, yarım kesilmiş olanlar gösterilmez
  bolumKarti(no).then((h) => { const m = $('#mk', el); if (m && h) { m.hidden = false; m.innerHTML = h; } });
}
function exCard(ch, o, n) {
  const prev = Local.get(`ex.${ch.no}.${n}`);
  return `<article class="ex" data-n="${n}"><div class="ex-h"><span class="tag tag-acc">Örnek ${n + 1}</span><span class="src">${esc(o.kaynak)}</span>
      ${prev ? `<span class="tag ${prev.r === 'D' ? 'tag-ok' : 'tag-bad'}" title="İlk denemen">ilk deneme ${prev.r === 'D' ? '✓' : '✗'}</span>` : ''}</div>
    <img class="ex-img" loading="lazy" src="${esc(o.soru)}" ${o.w ? `width="${o.w}" height="${o.h}" style="max-width:${Math.max(62, Math.min(100, Math.round(o.w / 9)))}%"` : ''} alt="${esc(o.alt || 'Örnek soru')}" data-zoom-src="${esc(o.soru)}">
    ${o.secenek ? `<div class="opts" role="group" aria-label="Örnek ${n + 1} cevabı">${[...o.secenek].map(L => `<button class="eopt" type="button" data-ex="${L}">${L}</button>`).join('')}</div>`
      : `<div><button class="btn btn-s" type="button" data-ex="show">Önce kendin çöz · Çözümü göster</button></div>`}
    <div class="ex-fb"></div></article>`;
}

// ── Video Kampı ────────────────────────────────────────────────────────
function videoTab(el, ch) {
  el.innerHTML = '<div class="skeleton" style="height:320px"></div>';
  Promise.all([loadVideos(), hocalarYukle()]).then(() => paint());
  let cur = null, playing = false;
  function list() {
    const ver = (D.videos.bolumler?.[ch.no] || []).map(v => ({ key: v.id, vid: v.id, title: v.baslik, kanal: v.kanal, sure: v.sure, etiket: v.etiket, tur: v.tur, atla: v.atla, yayin: v.yayin, src: 'ver' }));
    const own = Store.all('videos').filter(([, v]) => v.bolum === ch.no).sort((a, b) => a[1].t - b[1].t)
      .map(([id, v]) => ({ key: v.vid || v.list, id, vid: v.vid, list: v.list, title: v.title || (v.list ? 'Oynatma listesi' : 'Video'), kanal: 'senin eklediğin', src: 'own' }));
    return [...ver, ...own];
  }
  function paint() {
    const items = list();
    const watched = (it) => !!Store.get('watched', ch.no + ':' + it.key);
    const w = items.filter(watched).length;
    cur ||= items.find(it => !watched(it)) || items[0] || null;
    el.innerHTML = `<div class="camp">
      <div class="stack">
        <div class="player" id="player">${cur ? (playing ? `<iframe src="${embedUrl(cur)}" sandbox="allow-scripts allow-same-origin allow-presentation" title="${esc(cur.title)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
          : `<button class="facade" type="button" data-play style="background-image:url('${cur.vid ? `https://i.ytimg.com/vi/${cur.vid}/hqdefault.jpg` : ''}')" aria-label="Oynat: ${esc(cur.title)}"><span></span></button>`)
          : '<div class="empty" style="color:#aaa;padding-top:18%">Bu bölüm için henüz video yok. Sağdan kendi videonu ya da oynatma listeni ekle.</div>'}</div>
        ${cur ? `<div class="row"><div style="min-width:0;flex:1"><b>${esc(cur.title)}</b><div class="src">${esc(cur.kanal || '')}${cur.sure ? ' · ' + esc(cur.sure) : ''}${cur.src === 'ver' ? ' · doğrulandı ✓' : ''}</div></div>
          <button class="btn ${watched(cur) ? '' : 'btn-p'}" data-watch="${esc(cur.key)}" type="button">${watched(cur) ? 'İzlendi ✓' : 'İzledim'}</button></div>${atlaHtml(cur)}${hocaKime(cur.kanal)}${duzeltmeHtml(cur.vid)}` : ''}
        <p class="src">Oynatıcı youtube-nocookie üzerinden, önerisiz (rel=0) açılır; ana sayfa ve Shorts akışı yoktur.</p>
      </div>
      <section class="card">
        <div class="card-h"><h2>Kamp ilerlemesi</h2><span class="label">${w}/${items.length}</span></div>
        <div class="bar" style="height:8px;margin-bottom:14px"><i style="width:${items.length ? (100 * w) / items.length : 0}%"></i></div>
        <div class="vidlist">${items.map(it => `<div class="vitem${it === cur ? ' cur' : ''}${watched(it) ? ' done' : ''}" data-key="${esc(it.key)}">
            <label class="check" title="İzlendi"><input type="checkbox" data-watch="${esc(it.key)}" ${watched(it) ? 'checked' : ''} aria-label="İzlendi"></label>
            ${it.vid ? `<img loading="lazy" src="https://i.ytimg.com/vi/${it.vid}/mqdefault.jpg" alt="">` : '<img alt="">'}
            <div style="min-width:0"><div class="vt">${esc(it.title)}</div><div class="vm">${it.tur === 'c' ? '<span class="tag tag-acc" style="height:18px">Çözüm</span> ' : it.tur === 'k' ? '<span class="tag" style="height:18px">Konu</span> ' : ''}${esc(it.kanal || '')}${it.sure ? ' · ' + esc(it.sure) : ''}${it.yayin ? ' · ' + esc(it.yayin) : ''}${it.src === 'ver' ? ' <span class="tag tag-ok" style="height:18px">✓</span>' : ` <button class="rm" data-rm="${esc(it.id)}" type="button">kaldır</button>`}</div></div></div>`).join('')
          || '<p class="muted" style="font-size:var(--y2)">Doğrulanmış video bulunamadı; uydurma bağlantı eklemiyoruz.</p>'}</div>
        <hr class="sep">
        <form class="stack" id="addv" style="gap:8px"><label class="f">Kendi YouTube videon / oynatma listen<input type="url" name="u" placeholder="https://www.youtube.com/watch?v=… veya playlist?list=…" required></label>
          <input type="text" name="t" placeholder="Başlık (isteğe bağlı)"><button class="btn" type="submit">${I.plus}Kampa ekle</button></form>
      </section></div>`;
  }
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-play]')) { playing = true; paint(); return; }
    const rm = e.target.closest('[data-rm]'); if (rm) { Store.del('videos', rm.dataset.rm); cur = null; playing = false; paint(); return; }
    const wb = e.target.closest('button[data-watch]'); if (wb) { toggleWatch(wb.dataset.watch); return; }
    const it = e.target.closest('.vitem'); if (it && !e.target.closest('label,button,input')) {
      cur = list().find(x => x.key === it.dataset.key); playing = true; paint(); $('#player', el)?.scrollIntoView({ block: 'nearest', behavior: kaydir() });
    }
  });
  el.addEventListener('change', (e) => { const cb = e.target.closest('input[data-watch]'); if (cb) toggleWatch(cb.dataset.watch); });
  el.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target; const p = parseYouTube(f.u.value);
    if (!p) { toast('Geçerli bir YouTube video ya da oynatma listesi bağlantısı değil.'); return; }
    const key = p.vid || p.list;
    if (list().some(x => x.key === key)) { toast('Bu video zaten kampta.'); return; }
    const id = 'v' + Date.now().toString(36);
    Store.put('videos', id, { bolum: ch.no, vid: p.vid, list: p.list, title: f.t.value.trim() || null, t: Date.now() });
    cur = list().find(x => x.key === key); playing = false; paint(); toast('Kampa eklendi.');
  });
  function toggleWatch(key) {
    const id = ch.no + ':' + key;
    if (Store.get('watched', id)) Store.del('watched', id); else { Store.put('watched', id, Date.now()); Store.bump(); }
    paint();
  }
}

// ── Notlarım ───────────────────────────────────────────────────────────
function notTab(el, ch) {
  const doc = Store.get('notes', String(ch.no));
  el.innerHTML = `<div class="row" style="margin-bottom:12px"><span class="src" id="nsave">${doc?.t ? 'Son kayıt ' + fmtDate(doc.t, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Markdown + KaTeX: $a^2+b^2=c^2$, $$\\frac{a}{b}$$, **kalın**, - liste'}</span><span class="spacer"></span>
      <div class="seg" id="nmode"><button type="button" data-m="off" aria-pressed="true">Yaz</button><button type="button" data-m="on" aria-pressed="false">Önizle</button></div></div>
    <div class="notes prev-off"><div class="md-edit"><textarea id="ned" spellcheck="true" placeholder="# ${esc(ch.ad)}\n\n- Kendi cümlelerinle özet\n- Formül: $x = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}$\n- Takıldığın soru: S12 → ilk hamle…">${esc(doc?.md || '')}</textarea></div>
    <section class="card md-prev"><div class="md" id="nprev"><p class="muted">Önizleme</p></div></section></div>`;
  const ta = $('#ned', el), prev = $('#nprev', el);
  let ready = false;
  const draw = () => { if (ready) prev.innerHTML = ta.value.trim() ? mdToHtml(ta.value) : '<p class="muted">Henüz not yok.</p>'; };
  mdReady().then(() => { ready = true; draw(); }).catch(() => { prev.innerHTML = '<p class="muted">Önizleme kitaplıkları yüklenemedi (çevrimdışı). Notun yine de kaydediliyor.</p>'; });
  const save = debounce(() => {
    const v = ta.value;
    if (v.trim()) Store.put('notes', String(ch.no), { md: v, t: Date.now() }); else Store.del('notes', String(ch.no));
    $('#nsave', el).textContent = 'Kaydedildi · ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }, 600);
  const redraw = debounce(draw, 180);
  ta.addEventListener('input', () => { save(); redraw(); });
  $('#nmode', el).addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    $$('#nmode button', el).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $('.notes', el).className = 'notes prev-' + b.dataset.m; draw();
  });
}

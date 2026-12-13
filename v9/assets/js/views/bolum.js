// Bölüm: [Konu & Özet] [Video Kampı] [Kitap Testleri (QR)] [Notlarım]
import { $, $$, esc, I, fmtNet, pct, debounce, mdReady, mdToHtml, parseYouTube, embedUrl, toast, fmtDate } from '../util.js';
import { Store } from '../store.js';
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
  <section class="ch-hero" style="--acc:${ch.renk}">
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
    <p class="src" style="margin-top:12px">Soruyu kitapta çöz, şıkkını burada işaretle. Yanlış ve boşlar 1 → 3 → 7 → 21 gün aralıklarla Tekrar sekmesine düşer.</p>`;
  bindQuestions($('.qs', el), () => {
    $('#tsum', el).innerHTML = sum(ch, test, rows, meta);
    $('#chstats').innerHTML = heroStats(ch);
  });
}
function sum(ch, test, rows, meta) {
  const s = chapterStats(ch, test);
  return `<span><b>${test ? 'Test ' + String(test).padStart(2, '0') : 'Tüm bölüm'}</b> · ${rows[0].id}–${rows.at(-1).id}</span><span><b>${s.n}</b> soru</span>${meta?.sure ? `<span>önerilen <b>${meta.sure} dk</b></span>` : ''}
    <span class="spacer" style="flex:1"></span><span style="color:var(--ok)">D <b>${s.D}</b></span><span style="color:var(--bad)">Y <b>${s.Y}</b></span><span style="color:var(--warn)">B <b>${s.B}</b></span><span>net <b>${fmtNet(s.net)}</b></span>`;
}

// ── Konu & Özet ────────────────────────────────────────────────────────
function konuTab(el, ch) {
  const kz = ch.kazanim || [];
  el.innerHTML = `<div class="grid g-21" style="align-items:start">
    <section class="card"><div class="card-h"><h2>Resmî kazanım listesi</h2><span class="label" id="kzc"></span></div>
      ${kz.length ? `<div>${kz.map(k => `<label class="check${Store.get('kazanim', k.kod) ? ' done' : ''}"><input type="checkbox" data-kod="${esc(k.kod)}" ${Store.get('kazanim', k.kod) ? 'checked' : ''}>
        <span class="txt"><span class="code">${esc(k.kod)}</span>${esc(k.metin)}${k.alt?.length ? `<details><summary>${k.alt.length} alt madde</summary><ul>${k.alt.map(a => `<li>${esc(a)}</li>`).join('')}</ul></details>` : ''}</span></label>`).join('')}</div>`
        : '<p class="muted">Bu bölüm ÖSYM çıkmış sorularından oluşuyor; Maarif programında eşleşen kazanım metni bulunamadı.</p>'}
      <p class="src" style="margin-top:10px">Kaynak: MEB Türkiye Yüzyılı Maarif Modeli öğretim programları (depo/program). Kendini hazır hissettiğin kazanımı işaretle.</p>
    </section>
    <div class="stack" id="oz"><div class="skeleton" style="height:180px"></div></div></div>`;
  const paintCount = () => { $('#kzc', el).textContent = `${kz.filter(k => Store.get('kazanim', k.kod)).length}/${kz.length}`; };
  if (kz.length) paintCount();
  el.addEventListener('change', (e) => {
    const cb = e.target.closest('[data-kod]'); if (!cb) return;
    if (cb.checked) Store.put('kazanim', cb.dataset.kod, Date.now()); else Store.del('kazanim', cb.dataset.kod);
    cb.closest('.check').classList.toggle('done', cb.checked); paintCount(); $('#chstats').innerHTML = heroStats(ch);
  });
  Promise.all([loadOzet(), mdReady().catch(() => null)]).then(() => {
    const oz = D.ozet?.bolumler?.[ch.no];
    const box = $('#oz', el); if (!box) return;
    const katexOk = !!window.katex;
    const icon = { kavram: 'Kavram', formul: 'Formül', tuzak: 'Sınav tuzağı', ornek: 'Örnek', ipucu: 'İpucu' };
    box.innerHTML = oz ? `<div class="card-h" style="margin:0"><h2>Konu özeti</h2><span class="label">${oz.kartlar.length} kart</span></div>
      <div class="oz-grid">${oz.kartlar.map(k => `<article class="oz ${esc(k.tip)}"><div class="oz-k"><span class="tag ${k.tip === 'tuzak' ? 'tag-bad' : k.tip === 'ipucu' ? '' : 'tag-acc'}">${icon[k.tip] || esc(k.tip)}</span><span class="src">${(k.kazanim || []).map(esc).join(' · ')}</span></div>
        <h3 style="margin-bottom:8px">${esc(k.baslik.replace(/^Sınav tuzağı · /, ''))}</h3><div class="md">${katexOk ? mdToHtml(k.govde) : esc(k.govde)}</div></article>`).join('')}</div>
      ${slots(oz)}`
      : `<div class="slot"><b style="color:var(--text)">Konu özeti · Faz 2</b><br>Bu bölümün resimli özet kartları, formül şeritleri ve MEB örnek soruları <code class="inline">data/konu_ozet.json</code> şemasıyla buraya bağlanacak. Pilot örnekler: <a href="#b101/konu">Matematik 01</a> · <a href="#b301/konu">Fizik 01</a>.</div>`;
  });
}
function slots(oz) {
  return `<div class="slot">${oz.meb_ornek?.length ? '' : '<b style="color:var(--text)">MEB örnek soruları · Faz 2</b><br>Bu bölüme ait MEB örnek soru kartları (görsel + çözüm) şemadaki <code class="inline">meb_ornek[]</code> alanına eklenince burada açılır.'}</div>`;
}

// ── Video Kampı ────────────────────────────────────────────────────────
function videoTab(el, ch) {
  el.innerHTML = '<div class="skeleton" style="height:320px"></div>';
  loadVideos().then(() => paint());
  let cur = null, playing = false;
  function list() {
    const ver = (D.videos.bolumler?.[ch.no] || []).map(v => ({ key: v.id, vid: v.id, title: v.baslik, kanal: v.kanal, sure: v.sure, src: 'ver' }));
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
        <div class="player" id="player">${cur ? (playing ? `<iframe src="${embedUrl(cur)}" title="${esc(cur.title)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
          : `<button class="facade" type="button" data-play style="background-image:url('${cur.vid ? `https://i.ytimg.com/vi/${cur.vid}/hqdefault.jpg` : ''}')" aria-label="Oynat: ${esc(cur.title)}"><span></span><em>${esc(cur.title)}</em></button>`)
          : '<div class="empty" style="color:#aaa;padding-top:18%">Bu bölüm için henüz video yok. Sağdan kendi videonu ya da oynatma listeni ekle.</div>'}</div>
        ${cur ? `<div class="row"><div style="min-width:0;flex:1"><b>${esc(cur.title)}</b><div class="src">${esc(cur.kanal || '')}${cur.sure ? ' · ' + esc(cur.sure) : ''}${cur.src === 'ver' ? ' · doğrulandı ✓' : ''}</div></div>
          <button class="btn ${watched(cur) ? '' : 'btn-p'}" data-watch="${esc(cur.key)}" type="button">${watched(cur) ? 'İzlendi ✓' : 'İzledim'}</button></div>` : ''}
        <p class="src">Oynatıcı youtube-nocookie üzerinden, önerisiz (rel=0) açılır; ana sayfa ve Shorts akışı yoktur.</p>
      </div>
      <section class="card">
        <div class="card-h"><h2>Kamp ilerlemesi</h2><span class="label">${w}/${items.length}</span></div>
        <div class="bar" style="height:8px;margin-bottom:14px"><i style="width:${items.length ? (100 * w) / items.length : 0}%"></i></div>
        <div class="vlist">${items.map(it => `<div class="vitem${it === cur ? ' cur' : ''}${watched(it) ? ' done' : ''}" data-key="${esc(it.key)}">
            <label class="check" title="İzlendi"><input type="checkbox" data-watch="${esc(it.key)}" ${watched(it) ? 'checked' : ''} aria-label="İzlendi"></label>
            ${it.vid ? `<img loading="lazy" src="https://i.ytimg.com/vi/${it.vid}/mqdefault.jpg" alt="">` : '<img alt="">'}
            <div style="min-width:0"><div class="vt">${esc(it.title)}</div><div class="vm">${esc(it.kanal || '')}${it.sure ? ' · ' + esc(it.sure) : ''}${it.src === 'ver' ? ' <span class="tag tag-ok" style="height:18px">✓</span>' : ` <button class="rm" data-rm="${esc(it.id)}" type="button">kaldır</button>`}</div></div></div>`).join('')
          || '<p class="muted" style="font-size:13px">Doğrulanmış video bulunamadı; uydurma bağlantı eklemiyoruz.</p>'}</div>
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
      cur = list().find(x => x.key === it.dataset.key); playing = true; paint(); $('#player', el)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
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

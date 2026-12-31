// Yanlışlarım (#11/yanlis): kâğıt denemeden fotoğrafla eklenen ve sitede yapılamayan bütün sorular.
// Neden kaçtı, hangi konudan kaçtı, önce ne çalışılacak; her sorunun çözümü ve benzeri. Sayım defter.js'te, oynatıcı onbir.js'te (X).
import { $, $$, esc, I, fmtDate, fmtNet, dayKey, toast, kaydir } from '../util.js';
import { Store, Local, SEBEP } from '../store.js';
import { D } from '../data.js';
import { tumYanlislar, sebepOku, sebepSec } from '../yanlis.js';
import { reasonChips } from '../questions.js';
import { yaziliVeri } from './yazili.js';
import { analiz, KACAN, EKSIK, defterKayit, defterUrl, defterYaz, defterSil, defterYeniId, defterDisa, defterIce, defterKlasor, fotoHazirla } from '../defter.js';

const HARF = 'ABCDE';
const ILAC = {
  okuma: 'Soruda istenen maddeyi ve birimi yuvarlak içine al.', islem: 'Son adımı ters yoldan bir kez yokla.', tuzak: '“Yalnız, her zaman, en çok” sözcüklerinin altını çiz.', sure: '90 saniyede yol bulamadığın soruyu sona bırak.',
  bilgi: 'Konunun dersini aç, sonra aynı noktadan iki soru çöz.', yontem: 'Benzer soruları art arda çöz, hangi işaretten tanıdığını yaz.',
};

export function yanlislar(app, X, arg) {
  let dead = false, V = null, kuyruk = [], taslak = null, duz = null;
  const f = Object.assign({ kay: 'hepsi', ders: '', sebep: '', kapali: false }, Local.get('yanlisF', {}));
  const dersAd = (d) => X.DERS[d]?.[0] || 'Diğer';

  // ── Veri ──
  const liste = () => {
    const F = new Map(defterKayit().map((r) => [r.id, r])), L = [];
    for (const y of tumYanlislar()) {
      if (y.kaynak === '11') { const v = X.QM.get(y.id); if (v) L.push({ ...y, k: v.k.id, konu: v.k, ders: v.k.ders, q: v.q, r: F.get(y.id), foto: F.has(y.id) }); }
      else { const v = D.q.get(y.id), k = v && X.konuAc(y.konu); if (k) L.push({ ...y, k: k.id, konu: k, ders: k.ders, kitap: v }); }
    }
    for (const r of F.values()) { const v = r.dy && X.QM.get(r.id); if (v) L.push({ id: r.id, k: v.k.id, konu: v.k, ders: v.k.ders, q: v.q, r, foto: true, dy: 1, t: r.t }); }
    return L.sort((a, b) => b.t - a.t);
  };
  const suz = (L) => L.filter((x) => (f.kay === 'hepsi' || (f.kay === 'foto') === !!x.foto));
  // Konu, senaryona göre yaklaşan yazılıda çıkıyorsa yazılının günü
  const yaziliGun = (k, ders) => {
    const x = V?.ders?.[ders]; if (!x || x.gun < dayKey()) return null;
    const r = X.yz.oku(ders), T = x.tur ? x.tur[r.tur || Object.keys(x.tur)[0]] : x;
    return T.cikti.some((c) => c.k?.includes(k) && (r.s != null ? c.s[r.s] : c.s.some(Boolean))) ? x.gun : null;
  };
  const gunAd = (g) => fmtDate(g + 'T00:00:00', { day: 'numeric', month: 'long' });
  const kaydet = (id, r, sebep) => { X.yenile(); if (r.dy) return; X.kaydet(id, 'Y', r.s || null); if (sebep && SEBEP[sebep] && sebepOku(id) !== sebep) sebepSec(id, sebep); };
  const konuVar = (k) => !!X.konuAc(k);

  // ── Analiz ──
  function analizHtml(H) {
    const L = suz(H).filter((x) => !x.dy), A = analiz(L), fot = L.filter((x) => x.foto);
    if (!A.n) return `<section class="card empty"><h3>Burada yanlış yok</h3><p>${f.kay === 'site' ? 'Sitede yapamadığın sorular buraya kendiliğinden gelir.' : 'Denemende yapamadığın sorunun fotoğrafını ekle; neden kaçtığını ve neye çalışacağını burada gör.'}</p></section>`;
    const top = Math.max(1, ...A.sebep.values());
    const satir = (s) => { const n = A.sebep.get(s) || 0; return n ? `<button type="button" data-sf="${s}" aria-pressed="${f.sebep === s}"><span><b>${SEBEP[s]}</b><small>${ILAC[s]}</small></span><i style="--n:${(100 * n) / top}%"></i><em>${n}</em></button>` : ''; };
    const konu = [...A.konu].map(([k, n]) => { const x = L.find((y) => y.k === k); return { k, n, x, g: yaziliGun(k, x.ders), nk: [...new Set(L.filter((y) => y.k === k && y.q?.b).map((y) => X.ad(y.q.b)).filter(Boolean))] }; })
      .sort((a, b) => (a.g || '9').localeCompare(b.g || '9') || b.n - a.n);
    const git = (x) => (x.konu.anla ? `#11/${x.k}/anla-${x.q?.an || 1}` : X.yol(x.konu));
    const kural = defterKayit().filter((r) => r.kural && !r.dy && L.some((x) => x.id === r.id && x.acik) && f.kay !== 'site');
    return `<div class="grid g-21 yn-a">
      <section class="card"><h2 class="yn-b">${A.n} yanlış${A.kacan ? `, ${A.kacan} tanesini aslında biliyordun` : ''}</h2>
        <p class="muted">${A.kacan ? 'Bunlar için yeni konu gerekmez; soruyu okurken ve son adımda dikkat yeter. ' : ''}${A.eksik ? `${A.eksik} tanesinde konu eksiğin var. ` : ''}${A.belirsiz ? `${A.belirsiz} tanesinin sebebini henüz seçmedin. ` : ''}${fot.length ? `Denemelerde kaybın yaklaşık ${fmtNet(analiz(fot).net)} net.` : ''}</p>
        ${A.kacan ? `<h3>Biliyordun, kaçtı</h3><div class="yn-s">${KACAN.map(satir).join('')}</div>` : ''}${A.eksik ? `<h3>Öğrenmen gereken</h3><div class="yn-s ek">${EKSIK.map(satir).join('')}</div>` : ''}</section>
      <section class="card"><div class="card-h"><h2>Önce bunları çalış</h2></div><div class="ty-k kay yn-k">${konu.slice(0, 6).map(({ n, x, g, nk }) => `<a href="${git(x)}"><span><b>${esc(x.konu.ad)}</b><small>${dersAd(x.ders)}${g ? `, yazılısı ${gunAd(g)}` : ''}${nk.length ? `. ${esc(nk.slice(0, 2).join('; '))}` : ''}</small></span><em>${n} yanlış</em></a>`).join('')}</div>
        ${konu.length > 6 ? `<p class="src">${konu.length - 6} konu daha aşağıdaki listede.</p>` : ''}</section></div>
      ${kural.length ? `<section class="card"><div class="card-h"><h2>Sınavdan önce oku</h2><span class="label">kendi hatalarından</span></div><ul class="md yn-r">${kural.map((r) => `<li>${X.mdi(r.kural)} <a href="#s-${esc(r.id)}" data-ata="${esc(r.id)}">${esc(dersAd(X.konu(r.k)?.ders))}${r.no ? ` ${r.no}` : ''}</a></li>`).join('')}</ul></section>` : ''}`;
  }

  // ── Liste ──
  const baslik = (x) => (x.kitap ? `Kitap, test ${x.kitap.s.test}, ${esc(x.kitap.s.id.replace('S', ''))}. soru` : x.q.b && X.ad(x.q.b) ? esc(X.ad(x.q.b)) : x.q.meb ? esc(x.q.kay || 'Soru') : X.mdi(x.q.s.split('\n')[0].replace(/^(.{70}\S*)\s.+$/, '$1…')));
  const alt = (x) => { const s = x.r ? x.r.s : x.q && Store.get('hints', '11:y:' + x.id)?.s; return [x.r ? [x.r.d, x.r.no && `${x.r.no}. soru`].filter(Boolean).join(', ') : x.kitap ? '' : 'Sitede çözdün', x.dy ? 'doğru yaptın, sorun vardı' : x.r?.sy ? `işaretin okunmuyor, doğrusu ${x.q.c}` : x.tur === 'bos' || !s ? 'boş' : `sen ${s}, doğrusu ${x.q?.c}`].filter(Boolean).map((a) => esc(a[0].toLocaleUpperCase('tr') + a.slice(1))).join('. '); };
  const etiket = (x) => (x.dy ? '' : `<em class="${x.sebep ? '' : 'yok'}">${x.sebep ? SEBEP[x.sebep] : 'Sebep seç'}</em>`) + (x.acik === false ? '<em class="kp">Kapandı</em>' : '');
  function listeHtml(H) {
    let L = suz(H); const dersler = [...new Set(L.map((x) => x.ders))].sort((a, b) => Object.keys(X.DERS).indexOf(a) - Object.keys(X.DERS).indexOf(b)); if (f.ders && !dersler.includes(f.ders)) f.ders = '';
    const kapali = L.filter((x) => x.acik === false).length;
    L = L.filter((x) => (!f.ders || x.ders === f.ders) && (!f.sebep || x.sebep === f.sebep) && (f.kapali || x.acik !== false));
    const G = new Map(); for (const x of L) (G.get(x.k) || G.set(x.k, []).get(x.k)).push(x);
    const sira = [...G.values()].sort((a, b) => dersler.indexOf(a[0].ders) - dersler.indexOf(b[0].ders) || b.length - a.length);
    return `<div class="card-h"><h2>Sorular</h2><span class="label">${L.length}</span></div>
      <div class="yn-f"><div class="seg" role="group" aria-label="Ders"><button type="button" data-df="" aria-pressed="${!f.ders}">Hepsi</button>${dersler.map((d) => `<button type="button" data-df="${d}" aria-pressed="${f.ders === d}">${dersAd(d)}</button>`).join('')}</div>
        ${f.sebep ? `<button type="button" class="chip" data-sf="${f.sebep}" aria-pressed="true">Yalnız ${SEBEP[f.sebep].toLocaleLowerCase('tr')}, kaldır</button>` : ''}${kapali ? `<button type="button" class="chip" data-kp aria-pressed="${f.kapali}">Kapananlar (${kapali})</button>` : ''}</div>
      ${sira.map((g) => `<div class="yn-g"><h3>${dersAd(g[0].ders)}<a href="${X.yol(g[0].konu)}">${esc(g[0].konu.ad)}</a></h3>${g.map((x) => `<details class="yp-d yn-d" data-id="${esc(x.id)}" id="s-${esc(x.id)}"><summary><span class="md"><b>${baslik(x)}</b><small>${alt(x)}</small></span><span class="yn-t">${etiket(x)}</span></summary><div class="yn-i"></div></details>`).join('')}</div>`).join('') || '<p class="muted">Bu seçimde soru yok.</p>'}`;
  }
  function icHtml(x) {
    if (x.kitap) return `<p class="muted">Bu soru 9–10 kitabında. ${esc(x.konu.ad)} bölümünün ${x.kitap.s.test}. testinden yeniden çöz.</p><div class="row"><a class="btn btn-p" href="#${x.id.split('.')[0]}t${x.kitap.s.test}">Teste git</a></div>`;
    const { q, r } = x, s = r ? r.s : Store.get('hints', '11:y:' + x.id)?.s, u = r && defterUrl(x.id);
    const resim = r ? (u ? `<figure class="mq"><button type="button" data-buyut aria-pressed="false" aria-label="Fotoğrafı büyüt ya da küçült"><img src="${u}" width="${r.w}" height="${r.h}" alt="Sorunun fotoğrafı"></button></figure>` : `<div class="md on-s">${X.md(q.s || '')}</div><p class="src">Fotoğrafı bu cihazda yok.</p>`)
      : q.meb ? X.mebHtml(q) : `<div class="md on-s">${X.md(q.s)}</div>${q.o ? `<ol class="yn-o" type="A">${q.o.map((o) => `<li class="md">${X.mdi(o)}</li>`).join('')}</ol>` : ''}`;
    return `${resim}${X.cozum(q, s)}
      ${x.dy ? '' : `<div class="on-seb">${reasonChips({ sebep: sebepOku(x.id) })}</div>`}
      <div class="row yn-u">${X.QM.has(x.id + '-i') || (q.b && X.ikizi(q)) || ayniKonu(x) ? '<button class="btn btn-p" type="button" data-benzer>Benzerini çöz</button>' : `<a class="btn btn-p" href="${X.yol(x.konu)}">Konuya git</a>`}<button class="btn" type="button" data-tekrar>Bunu yeniden çöz</button>${r ? '<button class="btn" type="button" data-duz>Düzelt</button><button class="btn" type="button" data-sil>Sil</button>' : ''}</div><div class="yn-m"></div>`;
  }

  // ── Ekleme ve düzeltme formu ──
  const konuSec = (d, k) => `<option value="">Seç</option><optgroup label="11. sınıf">${X.konular().filter((x) => x.ders === d).map((x) => `<option value="${x.id}" ${x.id === k ? 'selected' : ''}>${esc(x.ad)}</option>`).join('')}</optgroup><optgroup label="9 ve 10. sınıf">${[...D.ch.values()].filter((c) => c.grup === d).map((c) => `<option value="b${c.no}" ${'b' + c.no === k ? 'selected' : ''}>${esc(c.ad)}</option>`).join('')}</optgroup>`;
  const noktaSec = (k, b) => { const N = k ? X.noktalari(k) : []; return N.length ? `<option value="">Emin değilim</option>${N.map(([id, ad]) => `<option value="${esc(id)}" ${id === b ? 'selected' : ''}>${esc(ad)}</option>`).join('')}` : ''; };
  const harfler = (ad, v, bos) => `<div class="seg" role="group" aria-label="${ad}">${[...HARF, ...(bos ? ['-'] : [])].map((h) => `<button type="button" data-${bos ? 's' : 'c'}="${h}" aria-pressed="${v === h}">${h === '-' ? 'Boş' : h}</button>`).join('')}</div>`;
  function formHtml() {
    const t = taslak, son = Local.get('yanlisSon', {}); if (!t) return '';
    const N = noktaSec(t.k, t.b);
    return `<section class="card yn-fo"><div class="card-h"><h2>${duz ? 'Kaydı düzelt' : 'Yanlışı ekle'}</h2>${kuyruk.length ? `<span class="label">${kuyruk.length} fotoğraf sırada</span>` : ''}<button class="btn btn-ghost btn-s" type="button" data-vaz>Vazgeç</button></div>
      <div class="yn-fg">${duz ? '' : `<div class="yn-fr"><img src="${t.url}" alt="Eklenen fotoğraf"><button class="btn btn-s" type="button" data-cevir>Döndür</button></div>`}
      <div class="yn-ff"><div class="yn-2"><label class="f">Ders<select data-al="ders" ${duz ? 'disabled' : ''}>${Object.keys(X.DERS).map((d) => `<option value="${d}" ${d === t.ders ? 'selected' : ''}>${dersAd(d)}</option>`).join('')}</select></label>
        <label class="f">Konu<select data-al="k">${konuSec(t.ders, t.k)}</select></label>
        ${N ? `<label class="f yn-2w">Tam olarak nerede takıldın?<select data-al="b">${N}</select></label>` : ''}</div>
        <div class="yn-h"><span>Senin cevabın</span>${harfler('Senin cevabın', t.s, true)}</div><div class="yn-h"><span>Doğru cevap</span>${harfler('Doğru cevap', t.c, false)}</div>
        <div class="yn-h"><span>Neden kaçtı?</span><div class="chips">${Object.entries(SEBEP).map(([k, a]) => `<button class="chip" type="button" data-n="${k}" aria-pressed="${t.sebep === k}">${a}</button>`).join('')}</div></div>
        <label class="f">Bir dahaki sefere neye dikkat edeceksin?<textarea data-al="kural" rows="2" maxlength="300" placeholder="Örnek: Hacmi litreye çevirmeyi unuttum">${esc(t.kural || '')}</textarea></label>
        <div class="yn-2"><label class="f">Deneme<input type="text" data-al="d" maxlength="60" value="${esc(t.d ?? son.d ?? '')}"></label><label class="f">Soru no<input type="number" data-al="no" min="1" max="120" value="${esc(t.no || '')}"></label></div>
        <p class="bad" id="ynh" role="alert"></p><button class="btn btn-p" type="button" data-kaydet>${duz ? 'Düzeltmeyi kaydet' : kuyruk.length ? 'Kaydet, sıradakine geç' : 'Kaydet'}</button></div></div></section>`;
  }
  const formCiz = () => { $('#ynf', app).innerHTML = formHtml(); };
  async function siradaki() {
    if (taslak?.url) URL.revokeObjectURL(taslak.url); taslak = null; duz = null; const dosya = kuyruk.shift();
    if (!dosya) { formCiz(); return; }
    try { const F = await fotoHazirla(dosya); if (dead) return; const son = Local.get('yanlisSon', {}); taslak = { dosya, F, cevir: 0, url: URL.createObjectURL(F.blob), ders: son.ders || 'mat', d: son.d }; formCiz(); $('#ynf', app).scrollIntoView({ behavior: kaydir(), block: 'start' }); }
    catch { toast('Bu fotoğraf açılamadı. JPG ya da PNG dene.'); siradaki(); }
  }
  async function formKaydet() {
    const t = taslak, hata = !t.k ? 'Konuyu seç.' : !t.c ? 'Doğru cevabı seç.' : t.s === t.c && !t.dy ? 'Senin cevabınla doğru cevap aynı. Birini düzelt.' : '';
    if (hata) { $('#ynh', app).textContent = hata; return; }
    const { dosya, F, cevir, url, ders, sebep, id, ...r } = t; if (t.s) delete r.sy; for (const a of ['s', 'b', 'no', 'kural', 'd']) if (!r[a] || r[a] === '-') delete r[a]; if (r.no) r.no = +r.no; if (r.kural) r.kural = r.kural.trim();
    Local.set('yanlisSon', { ders, d: t.d || '' });
    if (duz) {
      const y = Store.get('hints', '11:y:' + id); await defterYaz(id, r);
      if (y) Store.put('hints', '11:y:' + id, { ...y, k: r.k, s: r.s || null, tur: r.s ? 'yanlis' : 'bos' }, { silent: true });
      if (sebep !== (sebepOku(id) || undefined)) sebepSec(id, sebep || sebepOku(id)); X.yenile();
    } else {
      const yeni = defterYeniId(r.k, ders); Object.assign(r, { w: F.w, h: F.h, t: Date.now() });
      try { await defterYaz(yeni, r, { '': F.blob }); } catch { $('#ynh', app).textContent = 'Fotoğraf bu tarayıcıya kaydedilemedi. Yer kalmamış ya da gizli pencerede olabilirsin.'; return; }
      kaydet(yeni, r, sebep);
    }
    if (dead) return; toast(duz ? 'Düzeltildi.' : 'Eklendi, yarın tekrarına gelecek.'); ciz(); siradaki();
  }

  // ── Çizim ──
  const analizCiz = () => { const H = liste(); $('#yna', app).innerHTML = analizHtml(H); };
  function ciz() {
    if (dead) return; const H = liste(), acik = suz(H).filter((x) => x.q && x.acik), var_ = H.length, kay = [['hepsi', 'Hepsi'], ['foto', 'Denemelerim'], ['site', 'Sitede çözdüklerim']];
    Local.set('yanlisF', f);
    $('#ynb', app).innerHTML = `<div class="row"><label class="btn btn-p">${I.plus}Yanlış ekle<input type="file" id="ynek" accept="image/*" multiple hidden></label>${acik.length ? `<button class="btn" type="button" data-hepsi>Açık olanları çöz (${acik.length})</button>` : ''}</div>`;
    $('#ynk', app).innerHTML = var_ ? `<div class="seg" role="group" aria-label="Kaynak">${kay.map(([k, a]) => `<button type="button" data-ky="${k}" aria-pressed="${f.kay === k}">${a}</button>`).join('')}</div>` : '';
    $('#yna', app).innerHTML = analizHtml(H); $('#ynl', app).innerHTML = var_ ? listeHtml(H) : ''; $('#ynl', app).hidden = !var_;
  }
  const listeCiz = () => { Local.set('yanlisF', f); $('#yna', app).innerHTML = analizHtml(liste()); $('#ynl', app).innerHTML = listeHtml(liste()); };
  function coz(ids) {
    app.innerHTML = `<div class="page-head"><div><h1>Yanlışlarını çöz</h1></div><button class="btn" type="button" data-don>Listeye dön</button></div><section class="card" id="pl"></section>`;
    X.seri($('#pl', app), ids, {}); window.scrollTo(0, 0);
  }
  function kur() {
    app.innerHTML = `<div class="page-head"><div><h1>Yanlışlarım</h1><p>Denemede yapamadığın soruların fotoğrafı ve sitede yaptığın yanlışlar tek yerde. Her soru tekrarına kendiliğinden girer.</p></div><div id="ynb"></div></div>
      <div id="ynf"></div><div id="ynk"></div><div id="yna"></div><section class="card" id="ynl"></section>
      <section class="card yn-y"><h2>Defteri taşı</h2><p class="muted">Fotoğraflar yalnız bu cihazda durur. Telefonla bilgisayar arasında geçirmek ve yedeklemek için dosyayı indir, öbür cihazda yükle.</p><div class="row"><button class="btn" type="button" data-indir>${I.down}Defteri indir</button><label class="btn">${I.up}Defter yükle<input type="file" id="ynyuk" accept=".json,application/json" hidden></label></div></section>`;
    ciz();
  }
  async function yukle(metin, sessiz) {
    const s = await defterIce(metin, konuVar, kaydet); X.yenile(); if (dead) return;
    f.kay = 'hepsi'; f.ders = f.sebep = ''; ciz(); if (!sessiz || s.n) toast(s.n ? `${s.n} soru eklendi.` : 'Yeni soru yok, çözümler tazelendi.');
  }

  const bul = (el) => { const d = el.closest('.yn-d'); return d && [d, liste().find((x) => x.id === d.dataset.id)]; };
  // Aynı noktadan soru yoksa aynı konudan, önce çözülmemiş olan
  const ayniKonu = (x) => { const L = [...X.QM.values()].filter(({ q, k }) => k.id === x.k && !q.uret && !q.foto && q.id !== x.id).map(({ q }) => q.id); return L.find((id) => !X.kayit(id)) || L[0]; };
  const mini = (d, ids) => { const m = $('.yn-m', d); m._off?.(); m.innerHTML = '<div></div>'; const b = m.firstElementChild; X.seri(b, ids, { tekKonu: true, mini: true, onAns: () => setTimeout(() => !dead && $('#yna', app) && analizCiz()) }); m._off = () => b._off?.(); m.scrollIntoView({ behavior: kaydir(), block: 'nearest' }); };
  const click = async (e) => {
    if (e.composedPath().some((x) => x.classList?.contains('yn-m') || x.id === 'pl')) return;
    const t = (s) => e.target.closest(s); let b;
    if (t('[data-don]')) { $('#pl', app)?._off?.(); kur(); return; }
    if ((b = t('[data-buyut]'))) { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); return; }
    if ((b = t('[data-ky]'))) { f.kay = b.dataset.ky; f.sebep = ''; ciz(); return; }
    if ((b = t('[data-df]'))) { f.ders = b.dataset.df; listeCiz(); return; }
    if ((b = t('[data-sf]'))) { const y = b.closest('#yna'); f.sebep = f.sebep === b.dataset.sf ? '' : b.dataset.sf; listeCiz(); if (y && f.sebep) $('#ynl', app).scrollIntoView({ behavior: kaydir(), block: 'start' }); return; }
    if (t('[data-kp]')) { f.kapali = !f.kapali; listeCiz(); return; }
    if ((b = t('[data-ata]'))) { e.preventDefault(); f.ders = f.sebep = ''; listeCiz(); const d = $$('.yn-d', app).find((x) => x.dataset.id === b.dataset.ata); if (d) { d.open = true; d.scrollIntoView({ behavior: kaydir(), block: 'start' }); } return; }
    if (t('[data-hepsi]')) { const ids = suz(liste()).filter((x) => x.q && x.acik).map((x) => x.id); coz(ids.slice(0, 20)); return; }
    if (t('[data-indir]')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await defterDisa(sebepOku)], { type: 'application/json' })); a.download = `tak-yanlis-${dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return; }
    // form
    if (t('[data-vaz]')) { kuyruk = []; siradaki(); return; }
    if (t('[data-cevir]')) { const x = taslak; x.cevir = (x.cevir + 1) % 4; x.F = await fotoHazirla(x.dosya, x.cevir); URL.revokeObjectURL(x.url); x.url = URL.createObjectURL(x.F.blob); $('.yn-fr img', app).src = x.url; return; }
    for (const [a, sec] of [['s', '[data-s]'], ['c', '[data-c]'], ['n', '[data-n]']]) if ((b = t('.yn-fo ' + sec))) { const al = a === 'n' ? 'sebep' : a; if (a === 'c' && taslak.yol) { toast('Bu sorunun çözümü yazılı, doğru cevabı değişmez.'); return; } taslak[al] = taslak[al] === b.dataset[a] ? undefined : b.dataset[a]; $('#ynh', app).textContent = ''; $$(sec, b.parentElement).forEach((z) => z.setAttribute('aria-pressed', String(z.dataset[a] === taslak[al]))); return; }
    if (t('[data-kaydet]')) { b = t('[data-kaydet]'); b.disabled = true; await formKaydet(); b.disabled = false; return; }
    // soru
    const S = bul(e.target); if (!S?.[1]) return; const [d, x] = S;
    if ((b = t('[data-sebep]'))) { const v = sebepSec(x.id, b.dataset.sebep); $$('[data-sebep]', d).forEach((z) => z.setAttribute('aria-pressed', String(z.dataset.sebep === v))); $('.yn-t', d).innerHTML = etiket({ ...x, sebep: v }); analizCiz(); return; }
    if (t('[data-benzer]')) { const iz = x.id + '-i', id = X.QM.has(iz) && !d._iz ? iz : (x.q.b && X.ikizi(x.q)) || ayniKonu(x); d._iz = 1; if (id) mini(d, [id]); else toast('Bu konuda başka soru yok.'); return; }
    if (t('[data-tekrar]')) { mini(d, [x.id]); return; }
    if (t('[data-duz]')) { duz = x.id; kuyruk = []; const { ...r } = x.r; taslak = { ...r, id: x.id, ders: x.ders, sebep: sebepOku(x.id) || undefined, s: r.s || (r.sy ? undefined : '-') }; formCiz(); $('#ynf', app).scrollIntoView({ behavior: kaydir(), block: 'start' }); return; }
    if ((b = t('[data-sil]'))) { if (!b.dataset.emin) { b.dataset.emin = 1; b.textContent = 'Emin misin? Yeniden bas'; return; } await defterSil(x.id); X.yenile(); ciz(); toast('Silindi.'); }
  };
  const degis = (e) => {
    const el = e.target;
    if (el.id === 'ynek') { kuyruk.push(...el.files); el.value = ''; if (!taslak || duz) siradaki(); else formCiz(); return; }
    if (el.id === 'ynyuk') { const d = el.files[0]; el.value = ''; d?.text().then((m) => yukle(m)).catch((h) => toast(h.message)); return; }
    const a = el.dataset.al; if (!a || !taslak) return; taslak[a] = el.value; $('#ynh', app).textContent = '';
    if (a === 'ders') { taslak.k = taslak.b = undefined; formCiz(); } if (a === 'k') { taslak.b = undefined; formCiz(); }
  };
  const ac = (e) => { const d = e.target; if (!d.open || !d.classList?.contains('yn-d')) return; const ic = $('.yn-i', d); if (ic.innerHTML) return; const x = liste().find((y) => y.id === d.dataset.id); if (x) ic.innerHTML = icHtml(x); };
  app.addEventListener('click', click); app.addEventListener('change', degis); app.addEventListener('toggle', ac, true);
  kur();
  yaziliVeri().then((v) => { V = v; if (!dead && $('#yna', app)) analizCiz(); }).catch(() => {});
  defterKlasor().then((m) => { if (!m || dead) return; let h = 0; for (let i = 0; i < m.length; i += 7) h = (h * 31 + m.charCodeAt(i)) | 0; const iz = m.length + ':' + h; if (Local.get('defterKl', '') !== iz) return yukle(m, true).then(() => Local.set('defterKl', iz)); }).catch((h) => console.warn('Defter dosyası', h));
  return () => { dead = true; $('#pl', app)?._off?.(); $$('.yn-m', app).forEach((m) => m._off?.()); if (taslak?.url) URL.revokeObjectURL(taslak.url); app.removeEventListener('click', click); app.removeEventListener('change', degis); app.removeEventListener('toggle', ac, true); };
}

// Asistan: eksik konu tespiti + kişisel kamp / tekrar planı (9–10 TAK bölümleri + 11. sınıf temaları).
// Kural tabanlı ve şeffaf: her önerinin gerekçesi gösterilir. Veri `profile/asistan` belgesinde (şema değişmez, buluta senkron).
import { esc, fmtDate, today0, dayKey, DAY, I, pct, toast } from '../util.js';
import { Store } from '../store.js';
import { D, grupKisa, denemeNet, loadVideos, loadK11 } from '../data.js';

const DOC = 'asistan';
const DURUM = [['yok', 'Başlamadım'], ['yarim', 'Yarım'], ['bitti', 'Bitti']];
const AGIRLIK = { mat: 1.3, geo: 1.1, fiz: 1, kim: 1, bio: 0.9, tr: 1.2, cog: 0.7, tar: 0.7, fel: 0.6, tde: 0.9 };
const DENEME_KEY = { mat: 'mat', geo: 'mat', fiz: 'fiz', kim: 'kim', bio: 'bio', tr: 'tr', cog: 'cog', tar: 'tar', fel: 'fel' };
const SAYISAL = new Set(['mat', 'geo', 'fiz', 'kim', 'bio']);
const ARALIK = [1, 3, 7, 21];
const DERS11 = ['mat', 'fiz', 'kim', 'bio', 'tde', 'tar', 'cog', 'fel'];
const GK11 = { mat: 'MAT', fiz: 'FİZ', kim: 'KİM', bio: 'BİY', tde: 'EDB', tar: 'TAR', cog: 'COĞ', fel: 'FEL' };

// Odak sayacı: görünümden bağımsız sürer (sekme değişse de); bitince dakika profile/asistan.odak[gün] alanına yazılır.
const TITLE = 'TAK · YKS Study OS';
const TIMER = { dk: 25, left: 25 * 60, run: false, end: 0, iv: 0, ne: null, onDone: null };
const clock = () => { const s = Math.max(0, Math.ceil(TIMER.left)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
function paintClock() { const c = document.getElementById('clk'); if (c) { c.textContent = clock(); c.classList.toggle('run', TIMER.run); } if (TIMER.run) document.title = `${clock()} · odak`; }
function tick() {
  if (!TIMER.run) return;
  TIMER.left = (TIMER.end - Date.now()) / 1000;
  if (TIMER.left > 0) return paintClock();
  timerAct('reset');
  const p = get();
  if (p) { p.odak ||= {}; p.odak[dayKey()] = (p.odak[dayKey()] || 0) + TIMER.dk; save(p); Store.bump(); }
  toast(`${TIMER.dk} dakikalık odak tamam. 5 dakika mola ver.`);
  TIMER.onDone?.();
}
function timerAct(a) {
  clearInterval(TIMER.iv);
  if (a === 'start') { TIMER.end = Date.now() + TIMER.left * 1000; TIMER.run = true; TIMER.iv = setInterval(tick, 500); }
  else { if (TIMER.run) TIMER.left = Math.max(0, (TIMER.end - Date.now()) / 1000); TIMER.run = false; document.title = TITLE; if (a === 'reset') TIMER.left = TIMER.dk * 60; }
  paintClock();
}

const sinifOf = (ch) => +(/(\d+)\.\s*Sınıf/.exec(ch.sinif || '')?.[1] || 9);
const get = () => Store.get('profile', DOC);
const save = (p) => Store.put('profile', DOC, { ...p, t: Date.now() });

// ── birimler: 9–10 bölümleri (TAK kitabı) + 11 temaları ──
function units(k11) {
  const u = [];
  for (const ch of D.ch.values()) u.push({ id: String(ch.no), tur: 'b', sinif: sinifOf(ch), grup: ch.grup, ders: ch.dersObj.key, ad: ch.ad, kisa: `${grupKisa[ch.grup] || ch.dersObj.kisa} ${ch.sira}`, renk: ch.renk, ch });
  for (const dk of DERS11) for (const t of k11?.dersler?.[dk]?.temalar || [])
    u.push({ id: `11-${dk}-${t.no}`, tur: '11', sinif: 11, grup: dk, ders: dk, ad: t.ad, kisa: `${GK11[dk]} 11·${t.no}`, renk: 'var(--dim)', tema: t, dersAd: k11.dersler[dk].ad });
  return u;
}

// Kitaptaki verilerden "bu konu nerede?" tahmini — sihirbazda ön seçim olarak gelir
function chStats(ch, ans) {
  let n = 0, bad = 0, bilgi = 0;
  for (const s of ch.sorular) { const a = ans[`b${ch.no}.${s.id}`]; if (!a) continue; n++; if (a.r !== 'D') { bad++; if (a.sebep === 'bilgi') bilgi++; } }
  const kz = ch.kazanim || [], kzDone = kz.filter(k => Store.get('kazanim', k.kod)).length;
  const watched = Store.all('watched').filter(([id]) => id.startsWith(ch.no + ':')).length;
  return { n, bad, bilgi, kz: kz.length, kzDone, watched, toplam: ch.sorular.length };
}
function tahmin(u, ans) {
  if (u.tur !== 'b') return null;
  const s = chStats(u.ch, ans);
  if ((s.kz && s.kzDone === s.kz) || (s.n >= 0.6 * s.toplam && s.bad / s.n < 0.3)) return 'bitti';
  if (s.n || s.kzDone || s.watched) return 'yarim';
  return null;
}

function denemeZayif() {
  const tyt = Store.all('denemeler').map(([, d]) => ({ ...d, ...denemeNet(d) })).filter(d => d.tur === 'TYT').sort((a, b) => b.tarih.localeCompare(a.tarih)).slice(0, 3);
  const o = {};
  for (const d of tyt) for (const [k, v] of Object.entries(d.ders)) { o[k] ||= { net: 0, n: 0 }; o[k].net += v.net; o[k].n += v.n; }
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.max(0, Math.min(1, v.net / v.n))]));
}

// Eksik puanı (0–100) + gerekçeler
export function teshis(p, us, ans) {
  const dz = denemeZayif();
  return us.filter(u => p.siniflar.includes(u.sinif)).map(u => {
    const durum = p.durum[u.id] || 'yok';
    let sk = { yok: 60, yarim: 35, bitti: 8 }[durum]; const neden = [{ yok: 'başlanmamış', yarim: 'yarım', bitti: '' }[durum]].filter(Boolean);
    if (u.tur === 'b') {
      const s = chStats(u.ch, ans);
      if (s.kz) { const eks = s.kz - s.kzDone; sk += (15 * eks) / s.kz; if (eks && durum !== 'yok') neden.push(`${eks}/${s.kz} kazanım işaretsiz`); }
      if (s.n >= 5) { const h = s.bad / s.n; sk += 30 * h; if (h >= 0.3) neden.push(`%${Math.round(h * 100)} hata`); }
      else if (durum !== 'yok') { sk += 6; neden.push('az soru çözülmüş'); }
      if (s.bilgi) { sk += Math.min(10, 2 * s.bilgi); neden.push(`${s.bilgi} bilgi eksiği`); }
      if (s.watched) sk -= Math.min(5, s.watched * 2);
      const dk = DENEME_KEY[u.grup];
      if (dk && dz[dk] !== undefined && dz[dk] < 0.6) { sk += (0.6 - dz[dk]) * 20; neden.push(`denemede ${{ mat: 'matematik', fiz: 'fizik', kim: 'kimya', bio: 'biyoloji', tr: 'Türkçe', cog: 'coğrafya', tar: 'tarih', fel: 'felsefe' }[dk]} zayıf`); }
    }
    sk = Math.max(0, Math.min(100, sk));
    return { ...u, durum, skor: Math.round(sk), oncelik: sk * (AGIRLIK[u.grup] || 1) * (u.tur === '11' ? 0.9 : 1), neden };
  }).sort((a, b) => b.oncelik - a.oncelik);
}

function testDurum(ch, ans) {
  return ch.testNos.map(t => { const qs = ch.sorular.filter(s => s.test === t); const n = qs.filter(s => ans[`b${ch.no}.${s.id}`]).length; return { t, n: qs.length, done: n >= 0.8 * qs.length }; });
}
const sureDk = (s) => { const p = String(s || '').split(':').map(Number); if (p.some(isNaN) || !p.length) return 0; return Math.round(p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p.length === 2 ? p[0] + p[1] / 60 : p[0]); };

// Plan: gün gün görevler. Kimlikler tarih + tür + birim → plan yeniden üretilince işaretler korunur.
export function planla(p, tes, ans) {
  const gun = p.kampHafta * 7, bas = new Date(p.baslangic + 'T00:00:00').getTime();
  const days = Array.from({ length: gun }, (_, i) => { const ts = bas + i * DAY; const dow = new Date(ts).getDay(); const hs = dow === 0 || dow === 6; return { ts, key: dayKey(new Date(ts)), dk: hs ? p.haftasonu : p.haftaici, kalan: 0, is: [] }; });
  for (const d of days) d.kalan = d.dk - 15;   // 1–3–7–21 hızlı tekrarları için pay
  const add = (d, t) => { d.is.push({ ...t, id: `${d.key}|${t.tur}|${t.birim}|${t.n || 0}` }); d.kalan -= t.dk; };
  for (const d of days) {                       // her gün: tekrar kuyruğu; pazar: deneme
    add(d, { tur: 'tekrar', birim: 'kuyruk', dk: Math.min(20, Math.round(d.dk * 0.15)), ad: 'Tekrar kuyruğu (1–3–7–21)', href: '#tekrar' });
    if (new Date(d.ts).getDay() === 0 && d.dk >= 165) add(d, { tur: 'deneme', birim: 'tyt', dk: 165, ad: 'TYT denemesi + yanlış analizi', href: '#denemeler' });
  }
  // iş kuyrukları: sayısal / sözel ayrı, 2:1 serpiştirme
  const isler = (u) => {
    const out = [];
    if (u.tur === 'b') {
      const v = D.videos?.bolumler?.[u.id]?.[0];
      if (u.durum !== 'bitti') out.push({ tur: 'konu', dk: Math.max(30, Math.min(75, sureDk(v?.sure) || 45)), ad: 'Konu: video + resimli özet', href: `#b${u.id}/konu` });
      const td = testDurum(u.ch, ans).filter(t => !t.done);
      for (const t of (u.durum === 'bitti' ? td.slice(0, 2) : td.slice(0, 4))) out.push({ tur: 'test', n: t.t, dk: Math.max(20, Math.round(t.n * 1.6)), ad: `Test ${t.t} (${t.n} soru)`, href: `#b${u.id}t${t.t}` });
    } else {
      if (u.durum !== 'bitti') out.push({ tur: 'konu', dk: 50, ad: '11. sınıf: konu özeti ve hoca videosu', href: '#11' });
      out.push({ tur: 'alistirma', dk: 40, ad: '11. sınıf: Tak tak çöz', href: ['mat', 'fiz', 'kim', 'bio'].includes(u.ders) ? '#11/coz/' + u.ders : '#11/coz' });
    }
    return out.map(x => ({ ...x, birim: u.id, u }));
  };
  const hedef = tes.filter(u => u.skor >= 20);
  const say = hedef.filter(u => SAYISAL.has(u.grup) || (u.tur === '11' && SAYISAL.has(u.ders))).flatMap(isler);
  const soz = hedef.filter(u => !(SAYISAL.has(u.grup) || (u.tur === '11' && SAYISAL.has(u.ders)))).flatMap(isler);
  let k = 0;
  const tekrarlar = [];
  for (let i = 0; i < days.length; i++) {
    const d = days[i]; let guard = 0;
    while (d.kalan >= 20 && (say.length || soz.length) && guard++ < 12) {
      const q = (k++ % 3 === 2 && soz.length) || !say.length ? soz : say;
      const t = q[0]; if (t.dk > d.kalan + 10) { if (d.kalan < 30) break; t.dk = d.kalan; }
      q.shift(); add(d, t);
      if (t.tur === 'konu') for (const a of ARALIK) if (i + a < days.length) tekrarlar.push([i + a, { tur: 'hizli', birim: t.birim, n: a, dk: 10, ad: `Hızlı tekrar (${a}. gün): özet + 5 soru`, href: t.href, u: t.u }]);
    }
  }
  for (const [i, t] of tekrarlar) add(days[i], t);
  return { days, kalanIs: say.length + soz.length };
}

// ── görünüm ──
export function asistan({ app, crumbs, route }) {
  crumbs.innerHTML = '<b>Asistan</b>';
  app.innerHTML = '<div class="boot"><div class="skeleton"></div><div class="skeleton"></div></div>';
  let alive = true, k11 = null, step = 0, draft = null, hafta = null, dersSec = null;
  Promise.all([loadK11(), loadVideos()]).then(([k]) => { if (!alive) return; k11 = k; start(); });

  function start() {
    const p = get();
    if (!p || route.sub === 'sihirbaz') wizard(p); else plan(p);
  }

  function wizard(p) {
    const ans = Store.map('answers'), us = units(k11);
    draft ||= p ? JSON.parse(JSON.stringify(p)) : {
      v: 1, sinif: 11, siniflar: [9, 10, 11], durum: {}, hedef: +(Store.get('profile', 'hedef')?.net) || 115,
      baslangic: dayKey(), kampHafta: 6, haftaici: 120, haftasonu: 240, sinav: '2028-06-17', bitti: {},
    };
    if (!p) for (const u of us) { const t = tahmin(u, ans); if (t) draft.durum[u.id] ||= t; }
    const STEPS = ['Sınıf', 'Kapsam', 'Konular', 'Zaman', 'Özet'];
    const opt = (name, val, lab, sub, on, type = 'radio') => `<label class="wz-opt${on ? ' on' : ''}"><input type="${type}" name="${name}" value="${val}" ${on ? 'checked' : ''}><span><b>${lab}</b>${sub ? `<small>${sub}</small>` : ''}</span></label>`;
    let body = '';
    if (step === 0) body = `<h2>Kaçıncı sınıftasın?</h2><p class="muted">Plan, okulda işlediğin konulara ve sınava kalan süreye göre kurulur.</p>
      <div class="wz-list">${[[9, '9. sınıf'], [10, '10. sınıf'], [11, '11. sınıf'], [12, '12. sınıf / mezun']].map(([v, l]) => opt('sinif', v, l, '', draft.sinif === v)).join('')}</div>`;
    else if (step === 1) body = `<h2>Plana hangi sınıfların konuları girsin?</h2><p class="muted">9–10 konuları TAK kitaplarındaki bölümlerle (QR testleri, video kampı, resimli özet) çalışılır; 11. sınıf temaları MEB programından gelir.</p>
      <div class="wz-list">${[[9, '9. sınıf konuları', 'TAK kitabı · TYT temeli'], [10, '10. sınıf konuları', 'TAK kitabı · TYT + AYT'], [11, '11. sınıf temaları', 'MEB Maarif programı · AYT']].map(([v, l, s]) => opt('siniflar', v, l, s, draft.siniflar.includes(v), 'checkbox')).join('')}</div>`;
    else if (step === 2) {
      const sec = us.filter(u => draft.siniflar.includes(u.sinif));
      const dersler = [...new Map(sec.map(u => [u.tur === 'b' ? u.grup : '11' + u.ders, { k: u.tur === 'b' ? u.grup : '11' + u.ders, ad: u.tur === 'b' ? (u.ch.grup_ad || u.ch.dersObj.ad) : `${u.dersAd} 11` }])).values()];
      dersSec = dersler.some(d => d.k === dersSec) ? dersSec : dersler[0]?.k;
      const list = sec.filter(u => (u.tur === 'b' ? u.grup : '11' + u.ders) === dersSec);
      body = `<h2>Konularda şu an neredesin?</h2><p class="muted">Kitapta çözdüğün sorular ve işaretlediğin kazanımlar ön seçim olarak geldi; düzeltebilirsin.</p>
        <div class="seg wz-ders" role="tablist">${dersler.map(d => { const us2 = sec.filter(u => (u.tur === 'b' ? u.grup : '11' + u.ders) === d.k); const b = us2.filter(u => draft.durum[u.id] === 'bitti').length; return `<button type="button" data-ders="${d.k}" aria-pressed="${d.k === dersSec}">${esc(d.ad)} <span class="mono muted">${b}/${us2.length}</span></button>`; }).join('')}</div>
        <div class="row" style="margin:12px 0 6px;gap:6px"><span class="muted" style="font-size:12.5px">Tümü:</span>${DURUM.map(([v, l]) => `<button type="button" class="btn btn-s" data-hepsi="${v}">${l}</button>`).join('')}</div>
        <div class="wz-konu">${list.map(u => `<div class="wz-k"><span class="nm"><span class="mono muted">${esc(u.kisa)}</span> ${esc(u.ad)}${u.tur === 'b' && tahmin(u, ans) ? '<i class="dot-auto" title="Kitaptaki çalışmana göre önerildi"></i>' : ''}</span>
          <span class="st3">${DURUM.map(([v, l]) => `<button type="button" data-u="${u.id}" data-v="${v}" aria-pressed="${(draft.durum[u.id] || 'yok') === v}">${l}</button>`).join('')}</span></div>`).join('')}</div>`;
    } else if (step === 3) body = `<h2>Zamanını ayarlayalım</h2><p class="muted">Her gün önce tekrar kuyruğu, pazarları TYT denemesi; kalan süre eksik konulara dağıtılır.</p>
      <div class="wz-form">
        <label>Kamp başlangıcı<input type="date" name="baslangic" value="${draft.baslangic}"></label>
        <label>Kamp süresi<select name="kampHafta">${[2, 4, 6, 8, 12, 16].map(h => `<option value="${h}" ${draft.kampHafta === h ? 'selected' : ''}>${h} hafta</option>`).join('')}</select></label>
        <label>Hafta içi günlük<select name="haftaici">${[45, 60, 90, 120, 150, 180, 240].map(m => `<option value="${m}" ${draft.haftaici === m ? 'selected' : ''}>${m} dk</option>`).join('')}</select></label>
        <label>Hafta sonu günlük<select name="haftasonu">${[60, 120, 180, 240, 300, 360].map(m => `<option value="${m}" ${draft.haftasonu === m ? 'selected' : ''}>${m} dk</option>`).join('')}</select></label>
        <label>Hedef TYT neti<input type="number" name="hedef" min="1" max="120" step="0.25" value="${draft.hedef}"></label>
        <label>YKS tarihi <small class="muted">(tahmini, değiştirilebilir)</small><input type="date" name="sinav" value="${draft.sinav}"></label>
      </div>`;
    else {
      const tes = teshis(draft, us, ans), eks = tes.filter(u => u.skor >= 20);
      body = `<h2>Hazır: ${eks.length} eksik konu tespit edildi</h2><p class="muted">${draft.kampHafta} haftalık kamp · hafta içi ${draft.haftaici} dk, hafta sonu ${draft.haftasonu} dk · sınava ${Math.max(0, Math.round((new Date(draft.sinav) - today0()) / DAY))} gün.</p>
        <div class="gap-list">${tes.slice(0, 8).map(gapRow).join('')}</div>`;
    }
    app.innerHTML = `<div class="page-head"><div><div class="kicker">Asistan · kamp sihirbazı</div><h1>Eksiklerini bulalım, kampını kuralım.</h1>
        <p>Beş kısa adım. Cevapların bu cihazda ve (açıksa) bulutta saklanır; istediğin zaman düzenleyebilirsin.</p></div></div>
      <section class="card wz"><div class="wz-steps">${STEPS.map((s, i) => `<span class="${i < step ? 'ok' : i === step ? 'on' : ''}"><i>${i + 1}</i>${s}</span>`).join('')}</div>
        <form id="wz">${body}</form>
        <div class="row wz-nav">${step ? '<button class="btn" type="button" data-nav="-1">Geri</button>' : p ? '<a class="btn" href="#asistan">Vazgeç</a>' : ''}<span class="spacer"></span>
          <button class="btn btn-p" type="button" data-nav="1">${step === STEPS.length - 1 ? 'Planı oluştur' : 'Devam'}${I.arrow}</button></div></section>`;
  }

  function readStep() {
    const f = app.querySelector('#wz'); if (!f) return;
    if (step === 0) { const v = f.querySelector('input[name=sinif]:checked'); if (v) { draft.sinif = +v.value; } }
    if (step === 1) draft.siniflar = [...f.querySelectorAll('input[name=siniflar]:checked')].map(x => +x.value);
    if (step === 3) {
      draft.baslangic = f.baslangic.value || dayKey(); draft.kampHafta = +f.kampHafta.value; draft.haftaici = +f.haftaici.value;
      draft.haftasonu = +f.haftasonu.value; draft.hedef = +f.hedef.value || 115; draft.sinav = f.sinav.value || draft.sinav;
    }
  }

  function gapRow(u) {
    return `<${u.tur === 'b' ? `a href="#b${u.id}/konu"` : 'div'} class="gap" style="--acc:${u.renk}"><span class="t"><b><span class="mono muted">${esc(u.kisa)}</span> ${esc(u.ad)}</b>
      <span class="why">${u.neden.length ? esc(u.neden.join(' · ')) : 'iyi durumda'}</span></span>
      <span class="gm"><i style="width:${u.skor}%;background:${u.skor >= 60 ? 'var(--bad)' : u.skor >= 35 ? 'var(--warn)' : 'var(--ok)'}"></i></span><span class="mono muted">${u.skor}</span></${u.tur === 'b' ? 'a' : 'div'}>`;
  }

  function plan(p) {
    const ans = Store.map('answers'), us = units(k11);
    const tes = teshis(p, us, ans), { days, kalanIs } = planla(p, tes, ans);
    const bitti = p.bitti || {};
    const tk = dayKey(), t0 = today0(), ti = Math.max(0, days.findIndex(d => d.key === tk));
    hafta ??= Math.floor(ti / 7);
    const haftalar = Math.ceil(days.length / 7), wk = days.slice(hafta * 7, hafta * 7 + 7);
    const bugun = days.find(d => d.key === tk);
    const tumIs = days.flatMap(d => d.is), yapilan = tumIs.filter(t => bitti[t.id]).length;
    const eks = tes.filter(u => u.skor >= 20);
    const geride = days.filter(d => d.ts < t0).flatMap(d => d.is.filter(t => !bitti[t.id] && t.tur !== 'tekrar').map(t => ({ ...t, gun: Math.round((t0 - d.ts) / DAY) })));
    const sinif = [9, 10, 11].filter(s => p.siniflar.includes(s)).map(s => { const x = tes.filter(u => u.sinif === s); return { s, n: x.length, b: x.filter(u => u.durum === 'bitti').length, y: x.filter(u => u.durum === 'yarim').length }; });
    const bDk = bugun ? bugun.is.reduce((s, t) => s + t.dk, 0) : 0, bYap = bugun ? bugun.is.filter(t => bitti[t.id]).reduce((s, t) => s + t.dk, 0) : 0;
    const sinavGun = Math.max(0, Math.round((new Date(p.sinav + 'T00:00:00') - t0) / DAY));
    const odakBugun = p.odak?.[tk] || 0, odakHafta = Object.entries(p.odak || {}).filter(([k]) => new Date(k + 'T00:00:00') > t0 - 7 * DAY).reduce((s, [, v]) => s + v, 0);
    TIMER.ne = bugun?.is.find(t => !bitti[t.id]) || null;
    const task = (t) => `<label class="task${bitti[t.id] ? ' done' : ''}" style="--acc:${t.u?.renk || 'var(--dim)'}"><input type="checkbox" data-task="${esc(t.id)}" ${bitti[t.id] ? 'checked' : ''}>
      <span class="tt"><b>${t.u ? `<span class="mono">${esc(t.u.kisa)}</span> ${esc(t.u.ad)}` : esc(t.ad)}</b>${t.u ? `<small>${esc(t.ad)}</small>` : ''}${t.gun ? `<span class="late">${t.gun} gün geride</span>` : ''}</span>
      <span class="mono muted">${t.dk} dk</span>${t.href ? `<a class="go" href="${t.href}" aria-label="Aç">${I.arrow}</a>` : ''}</label>`;
    app.innerHTML = `<div class="page-head"><div><div class="kicker">Asistan · ${p.kampHafta} haftalık kamp · ${fmtDate(days[0].ts)} – ${fmtDate(days.at(-1).ts)}</div>
        <h1>${eks.length} eksik konu, ${tumIs.length} görev.</h1>
        <p>Sıralama: eksik puanı × YKS ağırlığı. Konu çalıştığın gün 1–3–7–21. günlere hızlı tekrar eklenir; her gün tekrar kuyruğuyla başlar.${kalanIs ? ` <b>${kalanIs} görev</b> kamp süresine sığmadı. Süreyi uzatabilir veya günlük dakikayı artırabilirsin.` : ''}</p></div>
        <div class="row"><a class="btn" href="#asistan/sihirbaz">Sihirbazı düzenle</a></div></div>
      <div class="camp-bar"><span class="label">Kamp</span><span class="bar"><i style="width:${pct(yapilan, tumIs.length)}%"></i></span><span class="mono muted" style="font-size:12px">${yapilan}/${tumIs.length} görev · %${pct(yapilan, tumIs.length)}</span></div>

      <section class="card focus">
        <div class="f-main">
          <div class="f-head"><span class="ring" style="--p:${pct(bYap, bDk)};--sz:58px"><b>%${pct(bYap, bDk)}</b></span>
            <div><h2>Bugün</h2><div class="sub">${bugun ? `${esc(fmtDate(bugun.ts, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${bugun.is.filter(t => bitti[t.id]).length}/${bugun.is.length} görev · ${bDk} dk` : ''}</div></div></div>
          ${bugun ? `<div class="tasks">${bugun.is.map(task).join('')}</div>` : `<p class="muted">${t0 < days[0].ts ? `Kamp ${fmtDate(days[0].ts, { day: 'numeric', month: 'long' })} günü başlıyor.` : 'Kamp bitti. Sihirbazdan yeni dönem planı kurabilirsin.'}</p>`}
          ${geride.length ? `<div class="card-h" style="margin:22px 0 10px"><h2>Geride kalanlar</h2><span class="tag tag-warn">${geride.length}</span></div>
            <div class="tasks">${geride.slice(-6).reverse().map(task).join('')}</div>${geride.length > 6 ? `<p class="src" style="margin-top:8px">+${geride.length - 6} görev daha. Haftalık görünümden işaretleyebilir ya da sihirbazda kampı yeniden kurabilirsin.</p>` : ''}` : ''}
        </div>
        <aside class="f-side">
          <div class="timer"><span class="label">Odak sayacı</span>
            <div class="seg" role="group" aria-label="Süre">${[25, 50].map(m => `<button type="button" data-tmm="${m}" aria-pressed="${TIMER.dk === m}">${m} dk</button>`).join('')}</div>
            <div class="clock${TIMER.run ? ' run' : ''}" id="clk">${clock()}</div>
            <div class="what">${TIMER.ne ? `Sıradaki: ${esc(TIMER.ne.u ? TIMER.ne.u.kisa + ' · ' + TIMER.ne.ad : TIMER.ne.ad)}` : 'Bugünün görevleri tamam. İstersen serbest çalış.'}</div>
            <div class="row"><button class="btn btn-p" type="button" data-tm="${TIMER.run ? 'pause' : 'start'}">${TIMER.run ? 'Duraklat' : 'Başlat'}</button><button class="btn" type="button" data-tm="reset">Sıfırla</button></div></div>
          <div class="f-stats"><div><b>${odakBugun}</b><span>bugün dk</span></div><div><b>${odakHafta}</b><span>7 gün dk</span></div><div><b>${sinavGun}</b><span>sınava gün</span></div><div><b>${eks.length}</b><span>eksik konu</span></div></div>
          <p class="src">Sayaç bitince süre bugünün odak dakikasına yazılır. Telefonu başka odaya bırak.</p>
        </aside>
      </section>

      <div class="grid g-21" style="align-items:start;margin-top:16px">
        <section class="card"><div class="card-h"><h2>Eksik konu radarı</h2><span class="label">0–100</span></div><div class="gap-list">${tes.slice(0, 12).map(gapRow).join('')}</div>
          <p class="src" style="margin-top:12px">Puan: başlama durumu + işaretsiz kazanımlar + bölüm hata oranı + “Bilgi” etiketli yanlışlar + son 3 TYT denemesindeki ders neti. İzlenen videolar puanı düşürür.</p></section>
        <section class="card"><div class="card-h"><h2>Sınıf dağılımı</h2></div>${sinif.map(s => `<div class="subj" style="--acc:var(--text)"><span class="nm"><span>${s.s}. sınıf</span></span>
          <span class="bar" style="height:8px"><i class="ok" style="width:${pct(s.b, s.n)}%"></i><i style="width:${pct(s.y, s.n)}%;background:var(--warn)"></i></span><span class="st">${s.b} bitti · ${s.y} yarım · ${s.n - s.b - s.y} yok</span></div>`).join('')}
          ${p.siniflar.includes(11) ? `<p class="src" style="margin-top:12px">11. sınıf temaları: MEB Türkiye Yüzyılı Maarif Modeli öğretim programları (${esc(k11?.surum || '')}).</p>` : ''}</section>
      </div>
      <section class="card" style="margin-top:16px"><div class="card-h"><h2>Hafta ${hafta + 1} / ${haftalar}</h2>
              <div class="seg">${hafta ? '<button type="button" data-wk="-1" aria-label="Önceki hafta">‹</button>' : ''}${hafta < haftalar - 1 ? '<button type="button" data-wk="1" aria-label="Sonraki hafta">›</button>' : ''}</div></div>
            <div class="week">${wk.map(d => { const y = d.is.filter(t => bitti[t.id]).length; return `<div class="wd${d.key === tk ? ' today' : d.ts < t0 ? ' past' : ''}"><div class="wd-h"><b>${fmtDate(d.ts, { weekday: 'short' })}</b><span class="mono muted">${fmtDate(d.ts)}</span><span class="mono muted" style="margin-left:auto">${y}/${d.is.length}</span></div>
              <div class="wd-bar"><i style="width:${pct(y, d.is.length)}%"></i></div>
              ${d.is.map(t => `<div class="wt${bitti[t.id] ? ' done' : ''}" style="--acc:${t.u?.renk || 'var(--dim)'}"><i></i><span>${t.u ? esc(t.u.kisa) + ' · ' : ''}${esc(t.u ? (t.tur === 'test' ? 'Test ' + t.n : t.tur === 'hizli' ? 'tekrar' : t.tur === 'konu' ? 'konu' : 'alıştırma') : t.ad.split(' (')[0])}</span><span class="mono">${t.dk}</span></div>`).join('')}</div>`; }).join('')}</div></section>`;
  }

  const onClick = (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      readStep();
      if (step === 1 && !draft.siniflar.length) { toast('En az bir sınıf seç.'); return; }
      const nx = step + +nav.dataset.nav;
      if (nx > 4) { save(draft); Store.put('profile', 'hedef', { net: draft.hedef }); toast('Kamp planın hazır.'); draft = null; step = 0; if (location.hash !== '#asistan') location.hash = '#asistan'; else plan(get()); return; }
      step = Math.max(0, nx); wizard(get()); window.scrollTo(0, 0); return;
    }
    const d = e.target.closest('[data-ders]'); if (d) { dersSec = d.dataset.ders; wizard(get()); return; }
    const s3 = e.target.closest('[data-u]'); if (s3) { draft.durum[s3.dataset.u] = s3.dataset.v; for (const b of s3.parentElement.children) b.setAttribute('aria-pressed', b === s3); return; }
    const all = e.target.closest('[data-hepsi]');
    if (all) { for (const b of app.querySelectorAll(`.st3 [data-v="${all.dataset.hepsi}"]`)) { draft.durum[b.dataset.u] = b.dataset.v; for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b); } return; }
    const wk = e.target.closest('[data-wk]'); if (wk) { hafta += +wk.dataset.wk; plan(get()); return; }
    const tm = e.target.closest('[data-tm]'); if (tm) { timerAct(tm.dataset.tm); plan(get()); return; }
    const tmm = e.target.closest('[data-tmm]'); if (tmm) { if (!TIMER.run) { TIMER.dk = +tmm.dataset.tmm; TIMER.left = TIMER.dk * 60; } plan(get()); return; }
  };
  TIMER.onDone = () => { if (alive && get() && route.sub !== 'sihirbaz') plan(get()); };
  const onChange = (e) => {
    const cb = e.target.closest('[data-task]');
    if (cb) { const p = get(); p.bitti ||= {}; if (cb.checked) p.bitti[cb.dataset.task] = Date.now(); else delete p.bitti[cb.dataset.task]; save(p); if (cb.checked) Store.bump(); plan(get()); return; }
    const o = e.target.closest('.wz-opt input');
    if (o) for (const l of app.querySelectorAll('.wz-opt')) l.classList.toggle('on', l.querySelector('input').checked);
  };
  app.addEventListener('click', onClick); app.addEventListener('change', onChange);
  return () => { alive = false; TIMER.onDone = null; app.removeEventListener('click', onClick); app.removeEventListener('change', onChange); };
}

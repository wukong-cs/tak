// Kokpit: tek sahne. Bugünün tek işi büyük, yanında takıldığın noktalar ve yaklaşan yazılılar, altında yatık yıl planı.
// Sıra: vakti gelen tekrar varsa o; yoksa hiç bakılmamış noktalardan tarama. İlerleme ayrıntısı en altta kapalı durur.
import { $, esc, fmtNet, pct, today0, I, fmtDate } from '../util.js';
import { Store, SEBEP, Local } from '../store.js';
import { D, denemeNet, grupKisa } from '../data.js';
import { tumYanlislar } from '../yanlis.js';
import { due11, usVerisi } from './onbir.js';
import { SG } from '../simge.js';
import { planHtml, planTik } from '../plan.js';

const kisa = (ch) => `${grupKisa[ch.grup] || ch.dersObj.kisa} ${ch.sira}`;
const cetele = (y, b) => `<span class="cet" aria-hidden="true">${'<i></i>'.repeat(Math.min(5, y))}${'<i class="b"></i>'.repeat(Math.min(5 - Math.min(5, y), b))}</span>`;
let takvimP = null;
const takvim = () => takvimP ||= fetch('data/takvim.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : { yazili: [] })).catch(() => ({ yazili: [] }));

export function kokpit({ app, crumbs }) {
  let dead = false; crumbs.innerHTML = '<b>Kokpit</b>';
  const ans = Store.map('answers'), due = Store.due().filter(([k]) => D.q.has(k));
  app.innerHTML = `<div class="us"><div class="us-sol"><div class="skeleton" style="height:64px;max-width:520px"></div></div><aside class="us-sag"></aside></div><div id="pmy"></div>${ilerleme(ans)}`;
  Promise.all([usVerisi().catch((e) => { console.error(e); return null; }), takvim()]).then(([U, T]) => {
    if (dead) return;
    const d11 = due11(), bugun = new Date(today0()), gelen = T.yazili.filter(([t]) => new Date(t + 'T23:59:59') >= bugun);
    $('.us-sol', app).innerHTML = sahne(U, d11, due); $('.us-sag', app).innerHTML = bolmeler(U, gelen, ans);
    if (U) $('#pmy', app).innerHTML = planHtml({ konular: U.konular, H: U.hafta, dik: new Set(U.kayip.map((g) => g.k)), yazili: T.yazili, DERS: U.DERS });
  });
  const click = (e) => {
    if (planTik(e, app)) return;
    const t = e.target.closest('[data-tara]'); if (t) Local.set('depo', { ...Local.get('depo', {}), kapsam: 'simdi', ders: t.dataset.tara });
  };
  app.addEventListener('click', click);
  return () => { dead = true; app.removeEventListener('click', click); };
}

const plaka = (h, ic, ad, n, ek = '') => `<a href="${h}" ${ek}>${ic}<span>${esc(ad)}</span><b>${n}</b></a>`;
function sahne(U, d11, due) {
  const Z = U?.yazili?.gunler[0], HL = U?.yazili?.hatirla || [], n = d11.length + due.length, DE = U?.DERS || {}, anahtar = (ad) => Object.keys(DE).find((k) => DE[k][0] === ad);
  if (Z?.is.length || Z?.prova.length || HL.length || Z?.dolu) return yaziliSahne(U, Z, HL, d11.length);   // yazılı döneminde planın sırası tekrardan önce
  if (n) {
    const g = {}; for (const v of d11) g[v.ders] = (g[v.ders] || 0) + 1;
    const nere = d11.length && due.length ? `${d11.length} soruyu burada çözeceksin, ${due.length} soru kitabında.` : d11.length ? 'Hepsi burada çözülüyor.' : 'Hepsi kitabında, cevabını buraya işaretle.';
    return `<h1>Bugünün <b>${n}</b> tekrar sorusu</h1><p class="us-a">${nere} Unutmaya en yakın olduğun gün geldiler.</p>
      <div class="us-p">${Object.entries(g).map(([ad, m]) => plaka('#11/coz/tekrar', SG[anahtar(ad)] || SG.tyt, ad, m)).join('')}${due.length ? plaka('#tekrar', SG.tyt, 'Kitap', due.length) : ''}</div>
      <div class="row"><a class="btn btn-p on-basla" href="${d11.length ? '#11/coz/tekrar' : '#tekrar'}">Tekrara başla</a><a class="btn us-i" href="#11/depo">Eksik taraması</a></div>`;
  }
  if (!U) return '<h1>Kokpit</h1><p class="us-a">11. sınıf verisi yüklenemedi. İnternetini kontrol edip sayfayı yenile.</p>';
  const yok = U.noktalar.filter((x) => x.durum === 'yok'), g = {}; for (const x of yok) g[x.ders] = (g[x.ders] || 0) + 1;
  if (yok.length) {
    return `<h1>Bugün <b>${Math.min(15, yok.length)}</b> noktaya bak</h1><p class="us-a">Tekrar borcun yok. Bu haftaya kadar işlenen konularda hiç bakmadığın ${yok.length} nokta duruyor; her birinden bir soru, hangisinde eksiğin olduğunu gösterir.</p>
      <div class="us-p">${Object.entries(g).map(([d, m]) => plaka('#11/depo', SG[d], DE[d][0], m, `data-tara="${d}"`)).join('')}</div>
      <div class="row"><a class="btn btn-p on-basla" href="#11/depo/tara" data-tara="hepsi">Taramayı başlat</a><a class="btn us-i" href="#11/coz">Tak tak çöz</a></div>`;
  }
  return `<h1>Bugün borcun yok</h1><p class="us-a">Tekrarların bitti, bu haftaya kadarki bütün noktalara da baktın. İstersen yeni konuya geç ya da karışık bir tur çöz.</p><div class="row"><a class="btn btn-p on-basla" href="#11/coz">Tak tak çöz</a><a class="btn us-i" href="#11">Konulara git</a></div>`;
}

function yaziliSahne(U, Z, HL, tekrar) {
  const DE = U.DERS, P = U.yazili, son = P.gunler.find((x) => x.sinav.length), kac = son && Math.round((Date.parse(son.gun) - Date.parse(Z.gun)) / 864e5), ad = (d) => DE[d]?.[0] || 'Din Kültürü', K = new Map(U.konular.map((k) => [k.id, k]));
  const git = (k) => (k.anla ? `#11/${k.id}/anla-1` : `#11/${k.id}`), ilk = Z.is[0] ? git(K.get(Z.is[0].k)) : HL[0] ? `#11/yazili/hatirla-${HL[0].k}` : Z.prova[0] ? `#11/yazili/${Z.prova[0]}-prova` : '#11/yazili';
  const bas = Z.is.length ? `Bugün <b>${Z.is.length}</b> konu` : Z.prova.length ? 'Bugün prova günü' : HL.length ? 'Bugün kısa bir hatırlama' : 'Bugün dolu gün', ne = son ? `${son.sinav.map(ad).join(' ve ')} yazılısı ${kac === 0 ? 'bugün' : kac === 1 ? 'yarın' : `${kac} gün sonra`}.` : '';
  return `<h1>${bas}</h1><p class="us-a">${Z.dolu && P.dolu.get(Z.gun) ? `${esc(P.dolu.get(Z.gun))}. ` : ''}${ne}${Z.is.length ? ' Sıradaki konular, senaryolarda en çok çıkanlar.' : ''}</p>
    <div class="us-p us-py">${Z.is.map((x) => { const k = K.get(x.k); return plaka(git(k), SG[x.ders], k.ad, ''); }).join('')}${Z.prova.map((d) => plaka(`#11/yazili/${d}-prova`, SG[d] || SG.tyt, `${ad(d)} provası`, '')).join('')}${HL.map((x) => plaka(`#11/yazili/hatirla-${x.k}`, SG[x.ders], `Hatırla: ${K.get(x.k).ad}`, '')).join('')}${tekrar ? plaka('#11/coz/tekrar', SG.tyt, `${tekrar} tekrar sorusu`, '') : ''}</div>
    <div class="row"><a class="btn btn-p on-basla" href="${ilk}">Başla</a><a class="btn us-i" href="#11/yazili">Bütün plan</a><a class="btn us-i" href="#11/depo">Eksik taraması</a></div>`;
}
function bolmeler(U, gelen, ans) {
  const bol = (ad, ic) => `<details class="us-b" open><summary>${ad}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5.500 8 4.500 4.500L14.500 8"/></svg></summary>${ic}</details>`, g = (t) => fmtDate(t + 'T00:00:00', { day: 'numeric', month: 'long' });
  const kayip = (U?.kayip || []).slice(0, 5), tyt = Store.all('denemeler').map(([, d]) => ({ ...d, ...denemeNet(d) })).filter((d) => d.tur === 'TYT').sort((a, b) => a.tarih.localeCompare(b.tarih)), son = tyt.at(-1), hedef = +(Store.get('profile', 'hedef')?.net) || 115;
  return `${bol('Takıldığın noktalar', kayip.length ? `<div class="us-k">${kayip.map((x) => `<a href="#11/nokta/${x.b}" title="${x.yanlis} yanlış, ${x.bos} boş"><b>${esc(x.ad)}</b>${cetele(x.yanlis, x.bos)}</a>`).join('')}</div>` : '<p class="us-y">Henüz açık yanlışın yok. Yanlış yaptığın her sorunun noktası burada birikir, başka bir gün doğru yapınca silinir.</p>').replace('</details>', '<a class="us-zp" href="#11/yanlis">Bütün yanlışlarım</a></details>')}
    ${gelen.length && U ? bol('Yaklaşan yazılılar', `<ul class="us-z">${gelen.slice(0, 5).map(([t, d]) => `<li><span>${g(t)}</span><span>${d.map((x) => `<a href="#11/yazili/${x}">${U.DERS[x][0]}</a>`).join(', ')}</span></li>`).join('')}</ul><a class="us-zp" href="#11/yazili">Gün gün plan</a>`) : ''}
    ${son ? bol('Son TYT denemen', `<a class="us-n" href="#denemeler"><b>${fmtNet(son.net)}</b><span>${son.net >= hedef ? `hedefin ${fmtNet(son.net - hedef)} net üstünde` : `hedefe ${fmtNet(hedef - son.net)} net`}</span></a>`) : ''}`;
}

// ── İlerleme: kapalı durur, isteyen açar ──
function ilerleme(ans) {
  const t = Object.values(ans).length, per = new Map(), cnt = {};
  for (const [k, a] of Object.entries(ans)) { const q = D.q.get(k); if (!q) continue; const p = per.get(q.ch.no) || { ch: q.ch, n: 0, bad: 0 }; p.n++; if (a.r !== 'D') p.bad++; per.set(q.ch.no, p); }
  for (const y of tumYanlislar()) if (y.acik && y.sebep in SEBEP) cnt[y.sebep] = (cnt[y.sebep] || 0) + 1;
  const zayif = [...per.values()].filter((p) => p.n >= 5 && p.bad).sort((a, b) => b.bad / b.n - a.bad / a.n).slice(0, 5), seb = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
  return `<details class="card us-g"><summary><h2>İlerleme</h2><span class="label">9–10 kitaplarında ${t} / ${D.q.size} soru</span></summary>${D.dersler.map((d) => subj(d, ans)).join('')}
    ${zayif.length ? `<h3>En çok zorlandığın kitap bölümleri</h3><div class="weak">${zayif.map((p) => `<a href="#b${p.ch.no}" style="--acc:${p.ch.renk}"><span class="t"><b>${esc(kisa(p.ch))} · ${esc(p.ch.ad)}</b></span><span class="mono muted">${p.bad} / ${p.n} yanlış ya da boş</span></a>`).join('')}</div>` : ''}
    ${seb.length ? `<h3>Yanlışlarının sebebi</h3><p class="muted">${seb.map(([k, n]) => `${SEBEP[k]} ${n}`).join(', ')}.</p>` : ''}</details>`;
}
function subj(d, ans) {
  let n = 0; const c = { D: 0, Y: 0, B: 0 };
  for (const no of d.bolumler) { const ch = D.ch.get(no); n += ch.sorular.length; for (const s of ch.sorular) { const a = ans[`b${no}.${s.id}`]; if (a) c[a.r]++; } }
  const done = c.D + c.Y + c.B;
  return `<a class="subj" href="#dersler/${d.key}" style="--acc:${d.renk}"><span class="nm"><span>${esc(d.ad)}</span></span><span class="bar" style="height:6px"><i style="width:${(100 * c.D) / n}%"></i><i class="bad" style="width:${(100 * c.Y) / n}%"></i></span><span class="st">${done ? `%${pct(done, n)} · %${pct(c.D, done)} isabet` : `${n} soru`}</span></a>`;
}

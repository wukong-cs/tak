// TAK Study OS — açılış, kabuk ve hash yönlendirici.
// QR geriye uyumluluğu: kitaplara basılı #bNNN (bölüm) ve #bNNNtN (test) rotaları doğrudan Kitap Testleri sekmesini açar.
import { $, $$, esc, I } from './util.js';
import { Store } from './store.js';
import { Cloud } from './cloud.js';
import { D, loadCore, validKey } from './data.js';
import { hazirla } from './tekrar-plan.js';
import { mebAc } from './meb.js';
import { yaziliVeri } from './views/yazili.js';
import { araKur } from './ara.js';
import { sepetKur } from './sepet.js';
import { kokpit } from './views/kokpit.js';
import { dersler } from './views/dersler.js';
import { bolum } from './views/bolum.js';
import { tekrar } from './views/tekrar.js';
import { denemeler } from './views/denemeler.js';
import { ayarlar } from './views/ayarlar.js';
import { asistan } from './views/asistan.js';
import { onbir, due11 } from './views/onbir.js';
import { hocalar } from './views/hocalar.js';
import { anla } from './views/anla.js';

const NAV = [
  ['kokpit', 'Kokpit'], ['onbir', '11. Sınıf'], ['asistan', 'Asistan'], ['dersler', '9–10 Kitap'], ['tekrar', 'Tekrar'], ['denemeler', 'Denemeler'], ['ayarlar', 'Ayarlar'],
];

export function parseRoute(hash = location.hash) {
  let h = hash.replace(/^#\/?/, '');
  try { h = decodeURIComponent(h); } catch { }
  const m = /^b(\d{3})(?:t([1-9]\d*))?(?:\/(konu|video|test|not))?$/.exec(h);
  if (m) return { view: 'bolum', no: +m[1], test: +(m[2] || 0), tab: m[3] || 'test', nav: 'dersler' };
  const [a, b] = h.split('/');
  if (!a || a === 'kokpit') return { view: 'kokpit', nav: 'kokpit' };
  if (a === '11' || a === 'onbir') return { view: 'onbir', sub: b, arg: h.split('/')[2], nav: b === 'tyt' || b === 'yanlis' ? 'denemeler' : 'onbir' };
  const an = /^anla\/b(\d{3})(?:\/(\d+))?$/.exec(h);   // 9–10 bölümünün konu anlatımı
  if (an) return { view: 'anla', no: +an[1], adim: +(an[2] || 1), nav: 'dersler' };
  if (a === 'sepet') return { view: 'onbir', sub: 'sepet', nav: '' };
  if (a === 'hocalar') return { view: 'hocalar', nav: 'onbir' };
  if (a === 'dersler') return { view: 'dersler', ders: b, nav: 'dersler' };
  if (a === 'asistan') return { view: 'asistan', sub: b, nav: 'asistan' };
  if (a === 'tekrar') return { view: 'tekrar', nav: 'tekrar' };
  if (a === 'denemeler') return { view: 'denemeler', nav: 'denemeler' };
  if (a === 'ayarlar' || a === 'yedek') return { view: 'ayarlar', nav: 'ayarlar' };
  return { view: '404', nav: '' };
}

const KISA = { dersler: 'Kitap', denemeler: 'Deneme' };   // alt menüye sığan adlar
function navHtml(cur, mobile) {
  const due = Store.due().length + due11().length;
  return NAV.map(([k, lab]) => `<a href="#${k}" ${cur === k ? 'aria-current="page"' : ''}>${I[k]}<span>${mobile && KISA[k] || lab}</span>${k === 'tekrar' && due ? `<b class="badge">${due > 99 ? '99+' : due}</b>${mobile ? '' : '<i class="dotbadge"></i>'}` : ''}</a>`).join('');
}
function paintNav(cur) { $('#nav').innerHTML = navHtml(cur, false); $('#tabbar').innerHTML = navHtml(cur, true); }

let cleanup = null, lastRoute = null;
export function render() {
  if (!D.kitap) return;
  const r = parseRoute();
  const app = $('#app');
  cleanup?.(); cleanup = null;
  paintNav(r.nav);
  const ctx = { app, crumbs: $('#crumbs'), route: r };
  const sameChapter = lastRoute?.view === 'bolum' && r.view === 'bolum' && lastRoute.no === r.no;
  try {
    if (r.view === 'kokpit') cleanup = kokpit(ctx);
    else if (r.view === 'onbir') cleanup = onbir(ctx);
    else if (r.view === 'hocalar') cleanup = hocalar(ctx);
    else if (r.view === 'anla' && D.ch.has(r.no)) {
      const ch = D.ch.get(r.no), geri = `#b${r.no}/konu`; ctx.crumbs.innerHTML = `<a href="#dersler/${ch.ders}">${esc(ch.dersObj.ad)}</a><span class="sep">/</span><a href="${geri}">${esc(ch.ad)}</a><span class="sep">/</span><b>Konu anlatımı</b>`;
      cleanup = anla(app, { id: 'b' + r.no, ad: ch.ad, geri, yol: (n) => `#anla/b${r.no}/${n}` }, r.adim);
    }
    else if (r.view === 'dersler') cleanup = dersler(ctx);
    else if (r.view === 'bolum' && D.ch.has(r.no)) cleanup = bolum(ctx);
    else if (r.view === 'asistan') cleanup = asistan(ctx);
    else if (r.view === 'tekrar') cleanup = tekrar(ctx);
    else if (r.view === 'denemeler') cleanup = denemeler(ctx);
    else if (r.view === 'ayarlar') cleanup = ayarlar(ctx);
    else { ctx.crumbs.innerHTML = '<b>Bulunamadı</b>'; app.innerHTML = `<div class="card empty"><h3>Bölüm veya test bulunamadı</h3><p>Bu bağlantı TAK kitaplarındaki bir bölüme karşılık gelmiyor.</p><p style="margin-top:14px"><a class="btn" href="#dersler">Derslere dön</a></p></div>`; }
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="card empty"><h3>Bir şeyler ters gitti</h3><p class="mono">${esc(e.message)}</p></div>`;
  }
  if (!sameChapter) window.scrollTo(0, 0);
  lastRoute = r;
}

function paintTheme() {
  const t = document.documentElement.dataset.theme;
  $('#themeBtn').innerHTML = t === 'light' ? I.moon : I.sun;
  $('#themeBtn').setAttribute('aria-label', t === 'light' ? 'Koyu temaya geç' : 'Açık temaya geç');
  document.querySelector('meta[name="theme-color"]').content = t === 'light' ? '#eceff2' : '#0c0e12';
}
export function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('tak.os.theme', t); } catch { }
  paintTheme();
}
function paintSync(s) {
  const dot = $('#syncDot');
  const map = { off: ['', 'Yalnız bu cihaz (bulut kapalı)'], auth: ['', 'Bulut: giriş bekleniyor'], busy: ['busy', 'Senkronlanıyor…'], ok: ['ok', 'Bulutla senkron'], err: ['err', 'Senkron hatası: ' + Cloud.error] };
  const [k, t] = map[s] || map.off; dot.dataset.s = k; dot.title = t;
}

async function boot() {
  Store.init();
  paintTheme();
  $('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  $('#railToggle').onclick = () => {
    const on = document.documentElement.classList.toggle('rail-collapsed');
    try { localStorage.setItem('tak.os.rail', on ? '1' : '0'); } catch { }
    $('#railToggle').setAttribute('aria-label', on ? 'Menüyü genişlet' : 'Menüyü daralt');
  };
  araKur(); sepetKur();
  Cloud.on(paintSync); paintSync('off');
  try { await Promise.all([loadCore(), hazirla(), mebAc(), yaziliVeri().catch(() => null)]); }
  catch (e) {
    $('#app').innerHTML = `<div class="card empty"><h3>Veri yüklenemedi</h3><p>İnternet bağlantını kontrol edip sayfayı yenile.</p></div>`;
    return;
  }
  window.TAK = { D, Store, Cloud, parseRoute, validKey };   // hata ayıklama ve QR doğrulama testi için
  render();
  addEventListener('hashchange', render);
  Store.on((col, id) => {
    if (col === '*') render();                               // bulut/yedekten gelen toplu değişiklik
    else if (col === 'review' || (col === 'hints' && id?.startsWith('11:q:'))) paintNav(parseRoute().nav);
  });
  Cloud.init();
}
boot();

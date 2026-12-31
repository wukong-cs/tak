// Sahne: ekranda tek görsel, yanında o anki adım, sonda puansız tek soru. Veri data/sahne/<konu>.json (kaynağı icerik/sahne/, araclar/derle.py).
// Şekil ya hesapla çizilir (sekil/ciz.js, sekil/cember.js) ya da MEB kitabından gelir; kitap görselinde anlatılan yer aydınlık kalır, gerisi kararır.
import { $, $$, esc, mdToHtml, kaydir } from '../util.js';
import { mebUrl, mebVar } from '../meb.js';
import { cember, cemberHtml, cemberKontrol } from '../sekil/cember.js';
import { ciz, cizHtml, cizKontrol, cizRenk } from '../sekil/ciz.js';

const md = (t) => (window.katex ? mdToHtml(t) : `<p>${esc(t)}</p>`);
// {{v}} ve {{w|ω}}: şekildeki parçayla aynı renkte harf
const renkli = (t) => md(t).replace(/\{\{(\w+)(?:\|([^}]*))?\}\}/g, (_, k, ad) => `<i class="rk r-${k}">${ad || k}</i>`);
// Bağıntıdaki \htmlClass{r-v}{v} yalnız renk sınıfı verebilir
const tex = (t) => (window.katex ? window.katex.renderToString(t, { displayMode: true, throwOnError: false, strict: 'ignore', trust: (c) => c.command === '\\htmlClass' && /^r-\w+$/.test(c.class) }) : esc(t));
const yuzde = ([x, y, w, h]) => `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;

const mebHtml = (s) => (mebVar()
  ? s.g.map((g, i) => `<figure class="sh-f" style="--o:${(g.w / g.h).toFixed(4)}">${s.yazi ? `<figcaption>${esc(s.yazi[i])}</figcaption>` : ''}<div class="sh-m" style="--o:${(g.w / g.h).toFixed(4)}"><img src="${esc(mebUrl('k/' + g.s))}" width="${g.w}" height="${g.h}" alt="${esc(g.b)}">${s.ort?.[i] ? `<b style="${yuzde(s.ort[i])}"></b>` : ''}<i></i></div></figure>`).join('')
  : `<p class="al-kit">Bu sahnenin görseli kitabında: ${s.g.map((g) => esc(g.k)).join(' ve ')}. Ayarlar'dan MEB paketini yüklersen burada açılır.</p>`);

// Hesaplanan şemanın üstünde adıma göre değişen kitap görseli (s.foto). Paket yoksa yalnız şema kalır.
const fotoHtml = (s) => (s.foto && mebVar() ? `<div class="sh-ft">${s.foto.map((g) => `<figure><img src="${esc(mebUrl('k/' + g.s))}" width="${g.w}" height="${g.h}" alt="${esc(g.b)}"><figcaption>${esc(g.b)}</figcaption></figure>`).join('')}</div>` : '');

export const resimHtml = (q) => `<figure class="mq"><button type="button" data-buyut style="background:${esc(q.zm || '#fff')}" aria-pressed="false" aria-label="Soruyu büyüt ya da küçült"><img src="${esc(q.src || mebUrl(q.g))}" width="${q.w}" height="${q.h}" alt="Soru, kitaptaki hâliyle"></button><figcaption>${esc(q.kay)}<span class="mq-i">. Büyütmek için soruya dokun.</span></figcaption></figure>`;
// soru: kontrol sorusunun şıkları, tıklaması anla.js içinde
export function sahneHtml(S, soru, resim) {
  const s = S.sekil, n = S.adim.length, hes = s.svg || s.ciz, cr = s.ciz ? cizRenk(s.ciz) : [], renk = Object.entries(s.renk || {}).map(([k, v]) => `--rk-${k}:${v}`).join(';');
  return `${cr.length ? `<style>${cr.map(([k, r]) => `.sh .r-${k}{color:var(--rk-${r})}`).join('')}</style>` : ''}<div class="sh">
    <div class="sh-p ${hes ? '' : mebVar() ? 'ak' : 'yok'} ${s.g?.length > 1 ? (s.tek && mebVar() ? 'tek' : 'iki') : ''} ${s.foto && mebVar() ? 'fotolu' : ''} ${s.g?.length === 2 && !s.tek && mebVar() && s.g[0].w / s.g[0].h + s.g[1].w / s.g[1].h < 3 ? 'yan' : ''}" style="${renk}">${fotoHtml(s)}${s.ciz ? cizHtml(s) : s.svg ? cemberHtml(s) : mebHtml(s)}${S.baginti ? `<div class="sh-b">${S.baginti.map(tex).join('')}</div>` : ''}</div>
    <div class="sh-y"><div class="sh-a" aria-live="polite">${S.adim.map((a) => `<div class="md">${renkli(a.m)}</div>`).join('')}</div>
      <div class="sh-g"><button type="button" class="btn" data-git="-1" aria-label="Önceki adım">Geri</button><span>${S.adim.map((_, i) => `<button type="button" data-ad="${i}" aria-label="${i + 1}. adım, toplam ${n}"></button>`).join('')}</span><button type="button" class="btn btn-p" data-git="1" >İleri</button></div>
      ${hes ? `<div class="sh-k">${s.ciz ? cizKontrol(s) : cemberKontrol(s)}</div>` : ''}
      ${S.not || (s.g || s.foto) && mebVar() ? `<p class="sh-n">${S.not ? esc(S.not) + ' ' : ''}<small>${[...new Set((s.g || s.foto || []).map((g) => esc(g.k)))].join('<br>')}</small></p>` : ''}</div></div>
    <section class="al-kart al-kon sh-s"><h2>Kendini yokla</h2>${resim ? resimHtml(resim) : `<div class="md al-s">${md(S.yokla.s)}</div>`}${soru}</section>`;
}

// Son adımdan sonra soru gelir, ondan sonra git(1) ile sıradaki sahne. İlk adımdan geri: git(-1).
export function sahneKur(app, S, git) {
  const el = $('.sh', app), C = S.sekil.svg || S.sekil.ciz ? (S.sekil.ciz ? ciz : cember)($('.sh-p', el), $('.sh-k', el), S.sekil) : null, N = S.adim.length; let n = 0, soruda = false;
  function goster(i) {
    n = i; soruda = false; const a = S.adim[n];
    $$('.sh-a>div', el).forEach((d, j) => d.classList.toggle('on', j === n)); $$('[data-ad]', el).forEach((b, j) => (j === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    $('[data-git="-1"]', el).disabled = !n; $('[data-git="1"]', el).textContent = n === N - 1 ? 'Soruya geç' : 'İleri';
    C?.adim(a, n); $$('.sh-ft figure', el).forEach((f, j) => f.classList.toggle('on', j === a.foto));
    $$('.tek .sh-f', el).forEach((f, j) => f.classList.toggle('on', j === (a.g || 0)));   // tek: yalnız anlatılan görsel, tam boyda
    $$('.sh-m', el).forEach((m, j) => {
      const k = a.odak && (a.g || 0) === j ? a.odak : null, p = $('i', m); m.classList.toggle('kara', !!a.odak);
      const [x, y, w, h] = k || (a.odak ? [50, 50, 0, 0] : [0, 0, 100, 100]);
      p.style.clipPath = `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${x}% ${y}%,${x + w}% ${y}%,${x + w}% ${y + h}%,${x}% ${y + h}%,${x}% ${y}%)`;
    });
  }
  const adimla = (d) => {
    if (n + d >= N && !soruda) { soruda = true; $('.sh-s', app).scrollIntoView({ behavior: kaydir(), block: 'center' }); } else if (n + d < 0 || n + d >= N) git(d); else goster(n + d);
  };
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-git],[data-ad]'); if (!b) return; if (b.dataset.ad) goster(+b.dataset.ad); else { if (n === N - 1) soruda = false; adimla(+b.dataset.git); } });
  const tus = (e) => {
    if (!/^Arrow(Left|Right)$/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest?.('input,textarea,select,dialog')) return;
    e.preventDefault(); adimla(e.key === 'ArrowRight' ? 1 : -1);
  };
  document.addEventListener('keydown', tus); goster(0);
  return () => { document.removeEventListener('keydown', tus); C?.kapat(); };
}

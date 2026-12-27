// Ortak yardımcılar: kaçış, tarih, ikonlar, tembel CDN yükleme, Markdown + KaTeX
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad2 = (n) => String(n).padStart(2, '0');
export const DAY = 864e5;

export function dayKey(d = new Date()) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
export function today0() { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
export function addDays(n) { const d = new Date(today0()); d.setDate(d.getDate() + n); return d.getTime(); }
export function fmtDate(v, opt = { day: 'numeric', month: 'short' }) { return new Date(v).toLocaleDateString('tr-TR', opt); }
export function relDays(ts) {
  const d = Math.round((ts - today0()) / DAY);
  return d <= 0 ? 'bugün' : d === 1 ? 'yarın' : `${d} gün sonra`;
}
export const fmtNet = (n) => (Math.round(n * 100) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
export const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
export function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

// Hareketi azalt ayarı açıksa sayfa kaydırması da anında olur
export const kaydir = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

let toastT;
export function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600);
}

const P = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const I = {
  kokpit: P('<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>'),
  onbir: P('<path d="M22 9 12 4 2 9l10 5z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5M22 9v6"/>'),
  dersler: P('<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H19"/><path d="M9 7h6"/>'),
  tekrar: P('<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>'),
  denemeler: P('<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>'),
  ayarlar: P('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
  asistan: P('<path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.4z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),
  konu: P('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
  video: P('<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>'),
  qr: P('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>'),
  not: P('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4z"/>'),
  sun: P('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>'),
  moon: P('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  down: P('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),
  up: P('<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>'),
  cloud: P('<path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.78A6 6 0 0 0 4.5 12.5 3.5 3.5 0 0 0 6 19z"/>'),
  arrow: P('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  eye: P('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  trash: P('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'),
};

const loaded = new Map();
export function loadScript(src) {
  if (!loaded.has(src)) loaded.set(src, new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src; s.async = true; s.crossOrigin = 'anonymous';
    s.onload = ok; s.onerror = () => { loaded.delete(src); no(new Error('yüklenemedi: ' + src)); };
    document.head.appendChild(s);
  }));
  return loaded.get(src);
}
export function loadCss(href) {
  if (document.querySelector(`link[href="${href}"]`)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.crossOrigin = 'anonymous'; document.head.appendChild(l);
}

const CDN = {
  katexCss: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css',
  katex: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js',
  marked: 'https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js',
  purify: 'https://cdn.jsdelivr.net/npm/dompurify@3.1.6/dist/purify.min.js',
};
export async function mdReady() {
  loadCss(CDN.katexCss);
  await Promise.all([loadScript(CDN.katex), loadScript(CDN.marked), loadScript(CDN.purify)]);
}
// Markdown + KaTeX: matematik önce yer tutuculara alınır, Markdown/DOMPurify sonrası KaTeX çıktısı geri konur.
export function mdToHtml(src) {
  const math = [];
  const keep = (tex, display) => { math.push({ tex, display }); return `KTXMATH${math.length - 1}X`; };
  let s = String(src ?? '')
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => '\n\n' + keep(t, true) + '\n\n')
    .replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_, p, t) => p + keep(t, false));
  let html = window.marked.parse(s, { gfm: true, breaks: true });
  html = window.DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
  return html.replace(/KTXMATH(\d+)X/g, (_, i) => {
    const m = math[+i];
    try { return window.katex.renderToString(m.tex, { displayMode: m.display, throwOnError: false, strict: 'ignore', trust: false }); }
    catch { return esc(m.tex); }
  });
}

// YouTube bağlantı çözümleyici: video, youtu.be, shorts, embed, playlist
export function parseYouTube(raw) {
  let u; try { u = new URL(String(raw).trim()); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\./, '');
  const idOk = (x) => /^[\w-]{11}$/.test(x || '') ? x : null;
  const listOk = (x) => /^[\w-]{10,64}$/.test(x || '') ? x : null;
  let vid = null, list = listOk(u.searchParams.get('list'));
  if (host === 'youtu.be') vid = idOk(u.pathname.slice(1));
  else if (/(^|\.)youtube(-nocookie)?\.com$/.test(host)) {
    if (u.pathname === '/watch') vid = idOk(u.searchParams.get('v'));
    else { const m = /^\/(shorts|embed|live|v)\/([\w-]{11})/.exec(u.pathname); if (m) vid = m[2]; }
  } else return null;
  if (!vid && !list) return null;
  return { vid, list };
}
export function embedUrl({ vid, list }) {
  const q = 'rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&autoplay=1';
  return vid ? `https://www.youtube-nocookie.com/embed/${vid}?${q}${list ? '&list=' + list : ''}`
    : `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&${q}`;
}

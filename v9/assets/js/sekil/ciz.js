// Hesaplanan ders şekli: her nokta icerik/sahne/<konu>.json içindeki ifadeden bulunur, elle konmuş koordinat yoktur. Biçim: calisma/ders-is/SAHNE.md
// s.ciz = { kutu: [x0, y0, x1, y1], esit?, oran?, eksen?, p: { ad: {...sürgü} }, h: [[ad, ifade]], parca: [...], oku: [...], oynat? }
import { $, $$, esc } from '../util.js';

const G = 600, tr = (x, n = 0) => (Math.abs(x) < 0.5 * 10 ** -n ? 0 : x).toFixed(n).replace('.', ',').replace('-', '−');
// İfade dili: + - * / ** ( ) < > <= >= ve aşağıdaki adlar. Aynı ifadeyi derle.py de hesaplar.
const F = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log10: Math.log10, min: Math.min, max: Math.max, floor: Math.floor, pi: Math.PI, der: (x) => x * Math.PI / 180, sec: (k, a, b) => (k ? a : b) };
const Fk = Object.keys(F), Fv = Object.values(F), onbellek = new Map();
function hesapla(i, D) {
  if (typeof i === 'number') return i;
  if (!/^[\w\s+\-*/().,<>=]+$/.test(i)) throw new Error('ifade: ' + i);
  const ad = Object.keys(D), k = i + '|' + ad;
  if (!onbellek.has(k)) onbellek.set(k, new Function(...Fk, ...ad, `return +(${i})`));
  return onbellek.get(k)(...Fv, ...Object.values(D));
}
// "a = {a:1} m/s²" → sayı yerine konur
const metin = (m, D) => m.replace(/\{([^{}:]+)(?::(\d))?\}/g, (_, i, n) => tr(hesapla(i, D), +(n || 0)));

export const cizRenk = (c) => c.parca.filter((q) => q.id && q.renk).map((q) => [q.id, q.renk]);
export function cizHtml(s) {
  const c = s.ciz, [x0, y0, x1, y1] = c.kutu, kn = c.eksen ? 46 : 14, H = Math.round(c.esit ? (G - 2 * kn) * (y1 - y0) / (x1 - x0) + 2 * kn : G / (c.oran || 1.5));
  return `<div class="cm cz"><svg viewBox="0 0 ${G} ${H}" data-h="${H}" role="img" aria-label="${esc(c.alt)}"><g class="cz-e"></g>${c.parca.map((q, i) => `<g data-i="${i}" ${q.id ? `data-p="${q.id}"` : ''} style="${q.renk ? `color:var(--rk-${q.renk})` : ''}"></g>`).join('')}</svg></div>`;
}
export const cizKontrol = (s) => { const c = s.ciz; return `${Object.entries(c.p || {}).filter(([, q]) => !q.gizli).map(([k, q]) => `<label class="sh-r"><span>${esc(q.ad)}</span><input type="range" data-sur="${k}" min="${q.ara[0]}" max="${q.ara[1]}" step="${q.adim}" aria-label="${esc(q.ad)}"><output></output></label>`).join('')}<div class="sh-o"></div>${c.oynat ? '<button type="button" class="btn btn-s sh-dur" data-dur></button>' : ''}`; };

export function ciz(el, kon, s) {
  const c = s.ciz, svg = $('svg', el), H = +svg.dataset.h, [x0, y0, x1, y1] = c.kutu, kn = c.eksen ? 46 : 14, az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const X = (x) => kn + (x - x0) / (x1 - x0) * (G - 2 * kn), Y = (y) => H - kn - (y - y0) / (y1 - y0) * (H - 2 * kn);
  const P = Object.fromEntries(Object.entries(c.p || {}).map(([k, q]) => [k, q.ilk])); let D = {}, no = 1, don = false, son = 0, ty = 0, git = null, bitti = false, kareNo = 0;
  const h = (i) => hesapla(i, D), n1 = (v) => v.toFixed(1), nk = (a) => [X(h(a[0])), Y(h(a[1]))];
  const cizgi = ([a, b], [x, y], ek = '') => `<line x1="${n1(a)}" y1="${n1(b)}" x2="${n1(x)}" y2="${n1(y)}"${ek}/>`;
  const yaz = (x, y, m, yer = [0, 0]) => `<text x="${n1(x + yer[0])}" y="${n1(y + yer[1])}">${esc(metin(m, D))}</text>`;
  const CIZ = {
    cizgi: (q, a = nk(q.a), b = nk(q.b)) => [cizgi(a, b), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    ok(q) {
      const a = nk(q.a), b = nk(q.b), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1.5) return ['', ...a];
      const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, u = Math.min(15, L * 0.6), x = b[0] - ux * u, y = b[1] - uy * u, w = u * 0.5;
      return [`${cizgi(a, [x, y])}<polygon points="${n1(b[0])},${n1(b[1])} ${n1(x - uy * w)},${n1(y + ux * w)} ${n1(x + uy * w)},${n1(y - ux * w)}"/>`, ...b];
    },
    nokta: (q, a = nk(q.a)) => [`<circle class="cz-n" cx="${n1(a[0])}" cy="${n1(a[1])}" r="${q.boy || 7}"/>`, ...a],
    daire: (q, a = nk(q.a)) => [`<ellipse cx="${n1(a[0])}" cy="${n1(a[1])}" rx="${n1(Math.abs(X(h(q.r)) - X(0)))}" ry="${n1(Math.abs(Y(h(q.r)) - Y(0)))}"/>`, ...a],
    cokgen(q) { const N = q.n.map(nk); return [`<path d="M${N.map((a) => a.map(n1).join(' ')).join('L')}Z"/>`, N.reduce((t, a) => t + a[0], 0) / N.length, N.reduce((t, a) => t + a[1], 0) / N.length]; },
    egri(q) {                                                          // y = f(x) ya da (fx(u), fy(u)); kutunun dışına çıkan parça çizilmez
      const [a, b] = q.ara.map(h), N = 160, v = q.f ? 'x' : 'u'; let d = '', acik = false, sn = [0, 0];
      for (let i = 0; i <= N; i++) {
        const t = a + (b - a) * i / N, E = { ...D, [v]: t }, x = q.f ? t : hesapla(q.fx, E), y = hesapla(q.f || q.fy, E), pay = (y1 - y0) * 0.02;
        if (!Number.isFinite(y) || y < y0 - pay || y > y1 + pay) { acik = false; continue; }
        sn = [X(x), Y(y)]; d += `${acik ? 'L' : 'M'}${n1(sn[0])} ${n1(sn[1])}`; acik = true;
      }
      if (q.dolu && d) d += `L${n1(sn[0])} ${n1(Y(0))}L${n1(X(a))} ${n1(Y(0))}Z`;
      return [`<path d="${d}"/>`, ...sn];
    },
    yay(q) {                                                           // açı yayı; ara derece, r piksel
      const [x, y] = nk(q.a), [a, b] = q.ara.map((i) => h(i) * Math.PI / 180), r = q.r || 40, k = (t, R = r) => [x + R * Math.cos(t), y - R * Math.sin(t)], u = k(a), w = k(b), o = k((a + b) / 2, r + 20);
      return [`<path d="M${u.map(n1).join(' ')}A${r} ${r} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${b > a ? 0 : 1} ${w.map(n1).join(' ')}${q.dolu ? `L${n1(x)} ${n1(y)}Z` : ''}"/>`, ...o];
    },
    dik(q) { const [x, y] = nk(q.a), u = [q.b, q.c].map((b) => { const [m, n] = nk(b), L = Math.hypot(m - x, n - y) || 1; return [(m - x) / L * 15, (n - y) / L * 15]; }); return [`<path d="M${n1(x + u[0][0])} ${n1(y + u[0][1])}l${n1(u[1][0])} ${n1(u[1][1])}L${n1(x + u[1][0])} ${n1(y + u[1][1])}"/>`, x, y]; },
    yazi: (q, a = nk(q.a)) => ['', ...a],
  };
  function eksen() {
    const e = c.eksen; if (!e) return;
    const ox = Math.min(Math.max(0, x0), x1), oy = Math.min(Math.max(0, y0), y1), L = [], ad = (v, d) => tr(v, (String(d).split('.')[1] || '').length);
    if (e.dx) for (let v = Math.ceil(x0 / e.dx - 1e-9) * e.dx; v <= x1 + 1e-9; v += e.dx) { L.push(cizgi([X(v), Y(y0)], [X(v), Y(y1)], ' class="cz-i"')); if (Math.abs(v - ox) > 1e-9 || oy === y0) L.push(`<text class="cz-s" x="${n1(X(v))}" y="${n1(Y(oy) + 20)}">${ad(v, e.dx)}</text>`); }
    if (e.dy) for (let v = Math.ceil(y0 / e.dy - 1e-9) * e.dy; v <= y1 + 1e-9; v += e.dy) { L.push(cizgi([X(x0), Y(v)], [X(x1), Y(v)], ' class="cz-i"')); if (Math.abs(v - oy) > 1e-9) L.push(`<text class="cz-s cz-sy" x="${n1(X(ox) - 9)}" y="${n1(Y(v))}">${ad(v, e.dy)}</text>`); }
    L.push(cizgi([X(x0), Y(oy)], [X(x1) + 8, Y(oy)], ' class="cz-k"'), cizgi([X(ox), Y(y0)], [X(ox), Y(y1) - 8], ' class="cz-k"'), `<text class="cz-a cz-ax" x="${G - 4}" y="${n1(oy === y0 ? Y(oy) + 40 : Y(y0) + 26)}">${esc(e.x)}</text>`, `<text class="cz-a cz-ay" x="${n1(X(ox) - 30)}" y="14">${esc(e.y)}</text>`);
    $('.cz-e', svg).innerHTML = L.join('');
  }
  function kur() {
    D = { ...P }; for (const [a, i] of c.h || []) D[a] = hesapla(i, D);
    c.parca.forEach((q, i) => {
      const g = $(`[data-i="${i}"]`, svg); if (no < (q.bas || 1) || no > (q.son || 99) || q.kos && !h(q.kos)) { g.innerHTML = ''; return; }
      const [d, x, y] = CIZ[q.t](q); g.innerHTML = d + (q.yazi ? yaz(x, y, q.yazi, q.yer) : ''); g.classList.toggle('cz-d', !!q.dolu); g.classList.toggle('cz-kk', !!q.kesik); g.classList.toggle('cz-ince', !!q.ince);
    });
    for (const i of $$('[data-sur]', kon)) { const q = c.p[i.dataset.sur]; i.value = P[i.dataset.sur]; $('output', i.parentElement).textContent = `${tr(P[i.dataset.sur], (String(q.adim).split('.')[1] || '').length)} ${q.birim || ''}`; }
    const o = $('.sh-o', kon); if (o) o.innerHTML = (c.oku || []).filter((q) => no >= (q[4] || 1)).map(([ad, i, b, n]) => `<span>${esc(ad)} = ${tr(h(i), n || 0)} ${esc(b || '')}</span>`).join('');
  }
  const dugme = () => { const b = $('[data-dur]', kon); if (b) b.textContent = don ? 'Durdur' : c.oynat.ad || 'Oynat'; };
  // Tek saat: hem adım geçişindeki yumuşama hem oynatma buradan yürür
  function kare(t) {
    kareNo = 0; if (bitti) return; const dt = son ? Math.min(0.1, (t - son) / 1000) : 0; son = t;
    if (git) { git.u = Math.min(1, git.u + dt / (c.tempo || 0.8)); const e = 1 - (1 - git.u) ** 3; for (const [k, [a, b]] of Object.entries(git.k)) P[k] = a + (b - a) * e; if (git.u === 1) git = null; kur(); }
    if (don) {
      const { p, sure, tekrar } = c.oynat, [a, b] = c.p[p].ara; ty += dt / sure; P[p] = Math.min(b, a + (b - a) * ty); kur();
      if (ty >= 1) { if (tekrar) ty = 0; else { don = false; ty = 0; dugme(); } }
    }
    if (git || don) ist(); else son = 0;
  }
  const ist = () => { if (!kareNo && !bitti) kareNo = requestAnimationFrame(kare); };
  kon.oninput = (e) => { const k = e.target.dataset.sur; if (k) { git = null; if (c.oynat?.p === k) { don = false; dugme(); } P[k] = +e.target.value; kur(); } };
  kon.onclick = (e) => { if (e.target.closest('[data-dur]')) { don = !don; if (don) { const [a, b] = c.p[c.oynat.p].ara, u = (P[c.oynat.p] - a) / (b - a); ty = u >= 0.999 ? 0 : u; ist(); } dugme(); } };
  eksen(); dugme(); kur();
  return {
    adim(a, i = 0) {
      no = i + 1; const hedef = a.p || {};
      if (az) Object.assign(P, hedef); else if (Object.keys(hedef).length) { don = false; git = { u: 0, k: Object.fromEntries(Object.entries(hedef).map(([k, v]) => [k, [P[k], v]])) }; ist(); }
      if (a.oynat && !az && c.oynat) { ty = 0; don = true; ist(); }
      kur(); dugme(); $$('[data-p]', svg).forEach((g) => g.classList.toggle('sol', !!a.odak && !a.odak.includes(g.dataset.p)));
    },
    kapat: () => { bitti = true; cancelAnimationFrame(kareNo); },
  };
}

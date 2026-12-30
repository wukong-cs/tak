// Düzgün çembersel hareket şekli. Her nokta hesapla konur; v, a, F oklarının boyu değerle doğru orantılıdır.
// parca: r ip, v hız, a ivme, F kuvvet, T turun çizilen kısmı, w taranan açı, ic diskin yarı uzaklığındaki nokta.
// mod 'T': periyot sabit, sürat r ile değişir. mod 'v': sürat sabit, periyot r ile değişir.
import { $, $$ } from '../util.js';

const PI = Math.PI, M = 200, RP = 62, VP = 17, AP = 7, KG = 0.5;          // merkez, 1 m, 1 m/s, 1 m/s² kaç birim; topun kütlesi
const ARALIK = { r: [1.2, 2.5], T: [3, 4.5], v: [2.2, 3.5] };
const BIRIM = { r: 'm', T: 's', v: 'm/s', a: 'm/s²', F: 'N', w: 'rad/s' }, AD = { r: 'yarıçap', T: 'periyot', v: 'sürat' };
const tr = (x, n = 1) => x.toFixed(n).replace('.', ',');
const kis = (x, [a, b]) => Math.min(b, Math.max(a, x));
// r (m) ile sabit tutulan büyüklükten ötekiler
export function hesap(mod, r, sabit) {
  const v = mod === 'T' ? 2 * PI * r / sabit : sabit, T = mod === 'T' ? sabit : 2 * PI * r / sabit, a = v * v / r;
  return { r, v, T, a, F: KG * a, w: 2 * PI / T };
}

const ok = (p) => `<g data-p="${p}" class="r-${p}"><line/><polygon/><text>${p}</text></g>`;
export const cemberHtml = (s) => {
  const P = new Set(s.parca), ic = P.has('ic');
  return `<div class="cm ${s.mod ? 'cm-2' : ''}"><svg class="cm-c" viewBox="0 0 400 400" role="img" aria-label="Çemberde dönen top. Hız oku teğet, ivme ve kuvvet okları merkeze doğru.">
    <circle class="cm-y" cx="${M}" cy="${M}"/>${ic ? `<circle class="cm-y cm-yi" cx="${M}" cy="${M}"/>` : ''}
    ${P.has('w') ? '<g data-p="w" class="r-w"><path class="cm-w"/><text>ω</text></g>' : ''}${P.has('T') ? '<g data-p="T" class="r-T"><path class="cm-t"/><text>T</text></g>' : ''}
    <g data-p="r" class="r-r"><line class="cm-r"/><text>r</text></g><circle class="cm-o" cx="${M}" cy="${M}" r="4"/><circle class="cm-b" r="10"/>
    ${ic ? `<g data-p="ic"><circle class="cm-b cm-bi" r="7"/><g data-ok="vi" class="r-v"><line/><polygon/></g><g data-ok="ai" class="r-a"><line/><polygon/></g></g>` : ''}
    ${P.has('F') ? ok('F') : ''}${P.has('a') ? ok('a') : ''}${ok('v')}</svg>
    ${s.mod ? '<svg class="cm-g" viewBox="0 0 240 240" role="img" aria-label="İvmenin yarıçapa göre grafiği"><path class="cm-e" d="M36 14V204H232"/><text class="r-a" x="14" y="26">a</text><text class="r-r" x="222" y="232">r</text><path class="cm-i"/><path class="cm-d"/><circle class="cm-n" r="7"/></svg>' : ''}</div>`;
};
export const cemberKontrol = (s) => (s.sur ? `${s.mod ? `<div class="seg sh-mod" role="group" aria-label="Ne sabit kalsın?"><button type="button" data-mod="T">Periyot (T) sabit</button><button type="button" data-mod="v">Sürat (v) sabit</button></div>` : ''}
  ${['r', 'x'].map((k) => `<label class="sh-r"><span></span><input type="range" step="0.1" data-sur="${k}"><output></output></label>`).join('')}
  <div class="sh-o"></div>` : '') + '<button type="button" class="btn btn-s sh-dur" data-dur></button>';

export function cember(el, kon, s) {
  const P = new Set(s.parca), S = { mod: 'T', r: s.sur ? 1.8 : 2.5, T: s.sur ? 3.5 : 3.2, v: 3 }, az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let aci = 0.7, don = !az, son = 0, bitti = false, H;
  const g = (p) => $(`.cm-c [data-p="${p}"]`, el);
  // Kuyruğu (x, y), boyu L olan ok; (ux, uy) birim yön. Kısa okta uç da küçülür.
  function okCiz(e, x, y, ux, uy, L) {
    const u = Math.min(12, L * 0.6), bx = x + ux * (L - u), by = y + uy * (L - u), w = u * 0.52;
    const l = $('line', e); l.setAttribute('x1', x); l.setAttribute('y1', y); l.setAttribute('x2', bx); l.setAttribute('y2', by);
    $('polygon', e).setAttribute('points', `${x + ux * L},${y + uy * L} ${bx - uy * w},${by + ux * w} ${bx + uy * w},${by - ux * w}`);
  }
  const yaz = (e, x, y) => { const t = $('text', e); t.setAttribute('x', x); t.setAttribute('y', y); };
  const yay = (R, t) => { const d = t % (2 * PI); return `M${M + R} ${M}A${R} ${R} 0 ${d > PI ? 1 : 0} 0 ${M + R * Math.cos(d)} ${M - R * Math.sin(d)}`; };
  function ciz() {
    const c = Math.cos(aci), n = Math.sin(aci), R = H.r * RP, x = M + R * c, y = M - R * n, ix = -c, iy = n, tx = -n, ty = -c;   // i: merkeze, t: teğet (saat yönünün tersi)
    const top = $('.cm-b:not(.cm-bi)', el); top.setAttribute('cx', x); top.setAttribute('cy', y);
    const ip = $('.cm-r', el); ip.setAttribute('x1', M); ip.setAttribute('y1', M); ip.setAttribute('x2', x); ip.setAttribute('y2', y);
    yaz(g('r'), M - ix * 22 + tx * 20, M - iy * 22 + ty * 20);
    okCiz(g('v'), x, y, tx, ty, H.v * VP); yaz(g('v'), x + tx * (H.v * VP) - ix * 18, y + ty * (H.v * VP) - iy * 18);
    if (P.has('a')) { okCiz(g('a'), x, y, ix, iy, H.a * AP); yaz(g('a'), x + ix * H.a * AP * 0.62 - tx * 19, y + iy * H.a * AP * 0.62 - ty * 19); }
    if (P.has('F')) { const k = 10, L = H.F * AP * 2; okCiz(g('F'), x + tx * k, y + ty * k, ix, iy, L); yaz(g('F'), x + tx * 29 + ix * L * 0.5, y + ty * 29 + iy * L * 0.5); }
    if (P.has('w')) { $('.cm-w', el).setAttribute('d', `${yay(38, aci)}L${M} ${M}Z`); yaz(g('w'), M + 54 * Math.cos((aci % (2 * PI)) / 2), M - 54 * Math.sin((aci % (2 * PI)) / 2)); }
    if (P.has('T')) { $('.cm-t', el).setAttribute('d', yay(R, aci)); yaz(g('T'), M + R + 18, M + 22); }
    if (P.has('ic')) {
      const X = M + R / 2 * c, Y = M - R / 2 * n, b = $('.cm-bi', el); b.setAttribute('cx', X); b.setAttribute('cy', Y);
      okCiz($('[data-ok="vi"]', el), X, Y, tx, ty, H.v * VP / 2); okCiz($('[data-ok="ai"]', el), X, Y, ix, iy, H.a * AP / 2);
    }
  }
  // Sürgü ya da düğme değişince: sayılar, çemberin boyu, grafik
  function guncelle() {
    H = hesap(S.mod, S.r, S[S.mod]); $('.cm-y', el).setAttribute('r', H.r * RP); $('.cm-yi', el)?.setAttribute('r', H.r * RP / 2);
    if (s.sur) {
      for (const [k, b] of [['r', 'r'], ['x', S.mod]]) {
        const i = $(`[data-sur="${k}"]`, kon), l = i.parentElement; [i.min, i.max] = ARALIK[b]; i.value = S[b];
        $('span', l).innerHTML = `<i class="rk ${P.has(b) ? 'r-' + b : ''}">${b}</i> ${AD[b]}`; $('output', l).textContent = `${tr(S[b])} ${BIRIM[b]}`; i.setAttribute('aria-label', AD[b]);
      }
      const o = (k, ad = k, ek = '') => `<span><i class="rk r-${k}">${ad}</i> = ${tr(H[k])} ${BIRIM[k]}${ek}</span>`, ic = P.has('ic');
      $('.sh-o', kon).innerHTML = [S.mod === 'T' ? o('v', 'v', ic ? `, içteki ${tr(H.v / 2)}` : '') : `<span><i class="rk">T</i> = ${tr(H.T)} s</span>`, ic ? o('w', 'ω', ', ikisinde de') : '', o('a', 'a', ic ? `, içteki ${tr(H.a / 2)}` : ''), P.has('F') ? o('F', 'F', ' (0,5 kg)') : ''].join('');
    }
    if (s.mod) {
      $$('[data-mod]', kon).forEach((b) => b.setAttribute('aria-pressed', b.dataset.mod === S.mod));
      const X = (r) => 36 + r * 72, Y = (a) => 204 - a * 14.2, [r0, r1] = ARALIK.r, N = [...Array(31)].map((_, i) => r0 + (r1 - r0) * i / 30);
      $('.cm-i', el).setAttribute('d', 'M' + N.map((r) => `${X(r)} ${Y(hesap(S.mod, r, S[S.mod]).a)}`).join('L'));
      $('.cm-d', el).setAttribute('d', `M${X(H.r)} 204V${Y(H.a)}H36`); const n = $('.cm-n', el); n.setAttribute('cx', X(H.r)); n.setAttribute('cy', Y(H.a));
    }
    ciz();
  }
  function mod(m) {                                                    // geçişte top aynı yerde ve aynı hızda kalır (aralığın içindeyse)
    if (m === S.mod) return;
    S[m] = kis(H[m], ARALIK[m]); S.mod = m; guncelle();
  }
  const dugme = () => { $('[data-dur]', kon).textContent = don ? 'Durdur' : 'Döndür'; };
  function kare(t) {
    if (bitti) return;
    if (don && son) { aci = (aci + H.w * Math.min(0.1, (t - son) / 1000)) % (2 * PI); ciz(); }
    son = t; requestAnimationFrame(kare);
  }
  kon.oninput = (e) => { const k = e.target.dataset.sur; if (k) { S[k === 'r' ? 'r' : S.mod] = +e.target.value; guncelle(); } };
  kon.onclick = (e) => { const b = e.target.closest('button'); if (b?.dataset.mod) mod(b.dataset.mod); else if (b && 'dur' in b.dataset) { don = !don; dugme(); } };
  guncelle(); dugme(); requestAnimationFrame(kare);
  return {
    adim: (a) => { $$('.cm-c [data-p]', el).forEach((e) => e.classList.toggle('sol', !!a.odak && !a.odak.includes(e.dataset.p))); $$('[data-ok]', el).forEach((e) => e.classList.toggle('sol', !!a.odak && !a.odak.includes(e.dataset.ok[0]))); if (a.mod) mod(a.mod); },
    kapat: () => { bitti = true; },
  };
}

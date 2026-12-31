// Denemelerim & Net Radarı: TYT/AYT kayıt, otomatik net (D − Y/4), trend grafiği, ders bazlı net kaybı
import { $, $$, esc, fmtNet, fmtDate, dayKey, toast, kaydir, I } from '../util.js';
import { Store, Local } from '../store.js';
import { DENEME, denemeNet } from '../data.js';

const COL = { TYT: 'var(--info)', AYT: 'var(--fen)' };

export function denemeler({ app, crumbs }) {
  crumbs.innerHTML = '<b>Denemeler</b>';
  let tur = Local.get('dnTur', 'TYT'), edit = null;
  const hedef = () => +(Store.get('profile', 'hedef')?.net) || 115;
  const list = () => Store.all('denemeler').map(([id, d]) => ({ id, ...d, ...denemeNet(d) })).sort((a, b) => a.tarih.localeCompare(b.tarih) || a.t - b.t);

  function paint() {
    const all = list(), xs = all.filter(d => d.tur === tur);
    const last = xs.at(-1), best = xs.reduce((m, d) => Math.max(m, d.net), -Infinity), last3 = xs.slice(-3);
    const avg3 = last3.length ? last3.reduce((s, d) => s + d.net, 0) / last3.length : null;
    const max = DENEME[tur].reduce((s, sec) => s + sec.alt.reduce((a, x) => a + x[2], 0), 0);
    app.innerHTML = `
    <div class="page-head"><div><div class="kicker">Net radarı</div><h1>Denemelerim</h1><p>Her denemeden sonra ders bazında doğru ve yanlışlarını gir; net (D − Y/4), trend ve en çok net kaybettiğin dersler otomatik hesaplanır.</p></div>
      <div class="seg" role="group" aria-label="Sınav türü">${['TYT', 'AYT'].map(t => `<button type="button" data-tur="${t}" aria-pressed="${t === tur}">${t}</button>`).join('')}</div></div>
    <a class="today-strip" href="#11/tyt">${I.denemeler}<span class="tx"><b>Gerçek TYT çöz: 2018-2026</b><span>Dokuz çıkmış sınav, tam ya da bölüm bölüm. Tam sınavın sonucu buraya kendiliğinden yazılır.</span></span>${I.arrow}</a>
    <a class="today-strip" href="#11/yanlis">${I.tekrar}<span class="tx"><b>Yanlışlarım</b><span>Denemede yapamadığın sorunun fotoğrafını ekle. Neden kaçtığını ve hangi konuya çalışacağını burada gör.</span></span>${I.arrow}</a>
    <div class="grid g-kpi">
      <section class="card"><div class="card-h"><h2>Son ${tur} neti</h2><span class="label">${last ? esc(last.yayin || '') + ' · ' + fmtDate(last.tarih) : '—'}</span></div>
        <div class="row"><span class="big num">${last ? fmtNet(last.net) : '—'}</span><span class="muted">/ ${max}</span>${tur === 'TYT' ? `<span class="spacer"></span><span class="tag tag-warn">hedef ${hedef()}</span>` : ''}</div></section>
      <section class="card"><div class="card-h"><h2>Son 3 ortalama</h2></div><span class="mid num">${avg3 === null ? '—' : fmtNet(avg3)}</span></section>
      <section class="card"><div class="card-h"><h2>En iyi</h2><span class="label">${xs.length} deneme</span></div><span class="mid num">${xs.length ? fmtNet(best) : '—'}</span></section>
    </div>
    <div class="grid g-21">
      <section class="card" style="position:relative"><div class="card-h"><h2>Net trendi</h2><span class="label">${tur}</span></div>${chart(xs, tur === 'TYT' ? hedef() : null, max)}<div class="tip" id="tip"></div></section>
      <section class="card"><div class="card-h"><h2>Ders bazlı net kaybı</h2><span class="label">son ${Math.min(3, xs.length) || 0} deneme ort.</span></div>${loss(last3, tur)}</section>
    </div>
    <section class="card" id="formCard"><div class="card-h"><h2>${edit ? 'Denemeyi düzenle' : 'Yeni deneme'}</h2>${edit ? '<button class="btn btn-ghost btn-s" data-cancel type="button">Vazgeç</button>' : ''}</div>${form(edit || { tur, tarih: dayKey(), sure: tur === 'TYT' ? 165 : 180, ders: {} })}</section>
    <section class="card"><div class="card-h"><h2>Kayıtlı denemeler</h2><span class="label">${all.length}</span></div>
      ${all.length ? `<div class="dn-list">${[...all].reverse().map(d => `<div class="dn-item"><span class="tag" style="color:${COL[d.tur]}">${d.tur}</span>
        <div style="min-width:0"><b>${esc(d.yayin || 'Deneme')}</b><div class="src">${fmtDate(d.tarih, { day: 'numeric', month: 'long', year: 'numeric' })}${d.sure ? ' · ' + d.sure + ' dk' : ''}</div></div>
        <span class="nt num">${fmtNet(d.net)}</span><span class="row" style="gap:4px"><button class="btn btn-ghost btn-s" data-edit="${d.id}" type="button">Düzenle</button><button class="btn btn-ghost btn-s" data-del="${d.id}" type="button" aria-label="Sil">${I.trash}</button></span></div>`).join('')}</div>`
        : '<p class="muted">Henüz deneme yok. Yukarıdaki formla ilkini ekle.</p>'}</section>`;
    bindChart();
    recalc();
  }

  function form(d) {
    return `<form id="dnf" autocomplete="off">
      <div class="dn-form"><label class="f">Tür<select name="tur">${['TYT', 'AYT'].map(t => `<option ${d.tur === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="f">Tarih<input type="date" name="tarih" value="${esc(d.tarih)}" required></label>
        <label class="f">Yayın<input type="text" name="yayin" value="${esc(d.yayin || '')}" placeholder="ör. Özdebir, 3D, Limit" maxlength="60"></label>
        <label class="f">Süre (dk)<input type="number" name="sure" value="${esc(d.sure || '')}" min="1" max="300"></label></div>
      <div style="overflow-x:auto;margin-top:14px"><table class="dn-table"><thead><tr><th>Ders</th><th style="text-align:center">Soru</th><th style="text-align:center">D</th><th style="text-align:center">Y</th><th style="text-align:center">B</th><th style="text-align:right">Net</th></tr></thead><tbody>
      ${DENEME[d.tur].map(sec => `<tr class="dn-sec"><td colspan="6">${esc(sec.ad)}</td></tr>` + sec.alt.map(([k, ad, n]) => `<tr data-k="${k}" data-n="${n}"><td>${esc(ad)}</td><td class="n muted">${n}</td>
        <td class="n"><input type="number" inputmode="numeric" name="d_${k}" min="0" max="${n}" value="${d.ders?.[k]?.d ?? ''}" aria-label="${esc(ad)} doğru"></td>
        <td class="n"><input type="number" inputmode="numeric" name="y_${k}" min="0" max="${n}" value="${d.ders?.[k]?.y ?? ''}" aria-label="${esc(ad)} yanlış"></td>
        <td class="n muted" data-b>—</td><td class="net" data-net>—</td></tr>`).join('')).join('')}
      </tbody><tfoot><tr><td colspan="5" style="padding-top:12px"><b>Toplam net</b></td><td class="net" style="font-size:var(--y4);padding-top:12px" id="tot">0</td></tr></tfoot></table></div>
      <p class="src" id="dnerr" style="color:var(--bad);min-height:18px;margin-top:6px"></p>
      <div class="row"><button class="btn btn-p" type="submit">${edit ? 'Kaydet' : 'Denemeyi ekle'}</button><span class="src">Boş bıraktığın dersler hesaba katılmaz (ör. AYT'de girmediğin testler).</span></div></form>`;
  }
  function recalc() {
    const f = $('#dnf', app); if (!f) return;
    let tot = 0, err = '';
    for (const tr of $$('tr[data-k]', f)) {
      const n = +tr.dataset.n, d = f['d_' + tr.dataset.k].value, y = f['y_' + tr.dataset.k].value;
      if (d === '' && y === '') { $('[data-b]', tr).textContent = '—'; $('[data-net]', tr).textContent = '—'; continue; }
      const dv = +d || 0, yv = +y || 0, b = n - dv - yv;
      if (b < 0 || dv < 0 || yv < 0) err = `${tr.cells[0].textContent}: doğru + yanlış ${n} soruyu geçemez.`;
      const net = dv - yv / 4; tot += net;
      $('[data-b]', tr).textContent = b; $('[data-net]', tr).textContent = fmtNet(net);
    }
    $('#tot', f).textContent = fmtNet(tot); $('#dnerr', f).textContent = err;
    return !err;
  }

  app.addEventListener('input', onInput); app.addEventListener('click', onClick); app.addEventListener('submit', onSubmit); app.addEventListener('change', onChange);
  function onInput(e) { if (e.target.closest('#dnf')) recalc(); }
  function onChange(e) {
    if (e.target.name === 'tur' && e.target.closest('#dnf')) {
      const f = $('#dnf', app); const cur = { tur: e.target.value, tarih: f.tarih.value, yayin: f.yayin.value, sure: e.target.value === 'TYT' ? 165 : 180, ders: {} };
      $('#formCard', app).lastElementChild.outerHTML = form(cur); recalc();
    }
  }
  function onClick(e) {
    const t = e.target.closest('[data-tur]'); if (t) { tur = t.dataset.tur; Local.set('dnTur', tur); edit = null; paint(); return; }
    const ed = e.target.closest('[data-edit]'); if (ed) { const d = Store.get('denemeler', ed.dataset.edit); edit = { id: ed.dataset.edit, ...d }; tur = d.tur; paint(); $('#formCard', app).scrollIntoView({ behavior: kaydir() }); return; }
    if (e.target.closest('[data-cancel]')) { edit = null; paint(); return; }
    const del = e.target.closest('[data-del]'); if (del && confirm('Bu deneme silinsin mi?')) { Store.del('denemeler', del.dataset.del); toast('Deneme silindi.'); paint(); }
  }
  function onSubmit(e) {
    if (e.target.id !== 'dnf') return; e.preventDefault();
    if (!recalc()) return;
    const f = e.target, ders = {};
    for (const tr of $$('tr[data-k]', f)) { const k = tr.dataset.k, d = f['d_' + k].value, y = f['y_' + k].value; if (d !== '' || y !== '') ders[k] = { d: +d || 0, y: +y || 0 }; }
    if (!Object.keys(ders).length) { $('#dnerr', f).textContent = 'En az bir dersin doğru/yanlış sayısını gir.'; return; }
    const id = edit?.id || 'd' + Date.now().toString(36);
    Store.put('denemeler', id, { tur: f.tur.value, tarih: f.tarih.value, yayin: f.yayin.value.trim(), sure: +f.sure.value || null, ders, t: edit?.t || Date.now() });
    Store.bump(); tur = f.tur.value; Local.set('dnTur', tur); edit = null; toast('Deneme kaydedildi.'); paint();
  }

  function bindChart() {
    const tip = $('#tip', app), svg = $('.chart', app); if (!svg) return;
    const show = (pt) => {
      const r = svg.getBoundingClientRect(), pr = svg.parentElement.getBoundingClientRect(), b = pt.getBoundingClientRect();
      tip.innerHTML = `<b>${esc(pt.dataset.net)} net</b> · ${esc(pt.dataset.d)}<br>${esc(pt.dataset.y)}`;
      tip.style.left = (b.left + b.width / 2 - pr.left) + 'px'; tip.style.top = (b.top - pr.top) + 'px'; tip.classList.add('on');
    };
    for (const pt of $$('.pt', svg)) { pt.addEventListener('mouseenter', () => show(pt)); pt.addEventListener('click', () => show(pt)); pt.addEventListener('mouseleave', () => tip.classList.remove('on')); }
  }
  paint();
  return () => { app.removeEventListener('input', onInput); app.removeEventListener('click', onClick); app.removeEventListener('submit', onSubmit); app.removeEventListener('change', onChange); };
}

function chart(xs, hedef, max) {
  if (xs.length < 1) return '<div class="empty"><h3>Grafik için deneme ekle</h3><p>İlk denemeden itibaren net çizgin burada çizilir.</p></div>';
  const W = 640, H = 240, L = 34, R = 24, T = 14, B = 26;
  const vals = xs.map(d => d.net);
  let lo = Math.min(...vals, hedef ?? Infinity), hi = Math.max(...vals, hedef ?? -Infinity);
  lo = Math.max(0, Math.floor((lo - 8) / 10) * 10); hi = Math.min(max, Math.ceil((hi + 6) / 10) * 10); if (hi - lo < 20) hi = Math.min(max, lo + 20);
  const x = (i) => L + (xs.length === 1 ? (W - L - R) / 2 : (i / (xs.length - 1)) * (W - L - R)), y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks = []; for (let v = lo; v <= hi; v += (hi - lo) / 4) ticks.push(v);
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const color = xs[0].tur === 'TYT' ? COL.TYT : COL.AYT;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Net trend grafiği">
    ${ticks.map(v => `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 3.5}" text-anchor="end">${Math.round(v)}</text>`).join('')}
    ${hedef && hedef >= lo && hedef <= hi ? `<line class="tl" x1="${L}" x2="${W - R}" y1="${y(hedef)}" y2="${y(hedef)}"/><text x="${W - R}" y="${y(hedef) - 6}" text-anchor="end" style="fill:var(--muted)">hedef ${hedef}</text>` : ''}
    ${xs.length > 1 ? `<path class="ar" d="${d}L${x(xs.length - 1)} ${H - B}L${x(0)} ${H - B}Z" style="fill:${color}"/><path class="ln" d="${d}" style="stroke:${color}"/>` : ''}
    ${xs.map((dd, i) => `<circle class="pt" cx="${x(i)}" cy="${y(dd.net)}" r="5" style="fill:${color}" tabindex="0" data-net="${fmtNet(dd.net)}" data-d="${fmtDate(dd.tarih)}" data-y="${esc(dd.yayin || 'Deneme')}"/>`).join('')}
    ${xs.map((dd, i) => (xs.length <= 8 || i % Math.ceil(xs.length / 8) === 0 || i === xs.length - 1) ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${fmtDate(dd.tarih)}</text>` : '').join('')}
  </svg>`;
}

function loss(last3, tur) {
  if (!last3.length) return '<p class="muted">Deneme ekledikçe hangi derste kaç net bıraktığın burada sıralanır.</p>';
  const rows = [];
  for (const sec of DENEME[tur]) for (const [k, ad, n] of sec.alt) {
    const xs = last3.filter(d => d.ders[k]); if (!xs.length) continue;
    const net = xs.reduce((s, d) => s + d.ders[k].net, 0) / xs.length;
    rows.push({ ad, n, net, kayip: n - net });
  }
  rows.sort((a, b) => b.kayip - a.kayip);
  const top = Math.max(...rows.map(r => r.n));
  return `<div class="loss">${rows.map(r => `<div class="lr"><span>${esc(r.ad)}</span><span class="bar" title="${fmtNet(r.net)} / ${r.n}"><i class="bad" style="width:${(100 * r.kayip) / top}%;opacity:.85"></i></span><b>−${fmtNet(r.kayip)}</b></div>`).join('')}</div>
    <p class="src" style="margin-top:12px">Çubuk: soru sayısı − ortalama net. En üstteki ders, en hızlı net kazanacağın yer.</p>`;
}

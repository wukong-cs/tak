// Ana kokpit: hedef net, bugünkü tekrar, ilerleme, ısı haritası, zayıf konu radarı
import { esc, fmtNet, pct, dayKey, today0, DAY, I, fmtDate } from '../util.js';
import { Store, SEBEP } from '../store.js';
import { ARAL } from '../tekrar-plan.js';
import { D, denemeNet, grupKisa } from '../data.js';
import { tumYanlislar } from '../yanlis.js';
import { due11, dersDokum } from './onbir.js';
const kisa = (ch) => `${grupKisa[ch.grup] || ch.dersObj.kisa} ${ch.sira}`;

export function kokpit({ app, crumbs }) {
  crumbs.innerHTML = '<b>Kokpit</b>';
  const ans = Store.map('answers');
  const hedef = +(Store.get('profile', 'hedef')?.net) || 115;
  const tyt = Store.all('denemeler').map(([id, d]) => ({ id, ...d, ...denemeNet(d) })).filter(d => d.tur === 'TYT').sort((a, b) => a.tarih.localeCompare(b.tarih));
  const last = tyt.at(-1), prev = tyt.at(-2);
  const due = Store.due(), d11 = due11(), dueN = due.length + d11.length;
  const act = Store.activityByDay();
  const todayN = act[dayKey()] || 0;
  let streak = 0; const sd = new Date(today0());
  if (!act[dayKey(sd)]) sd.setDate(sd.getDate() - 1);          // bugün henüz çalışılmadıysa seri dünden sayılır
  while (act[dayKey(sd)]) { streak++; sd.setDate(sd.getDate() - 1); }
  const totals = { D: 0, Y: 0, B: 0 }; for (const a of Object.values(ans)) totals[a.r] = (totals[a.r] || 0) + 1;
  const solved = totals.D + totals.Y + totals.B;
  const hour = new Date().getHours();
  const selam = hour < 6 ? 'İyi geceler' : hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi çalışmalar' : 'İyi akşamlar';

  const asis = Store.get('profile', 'asistan');
  const sinav = asis?.sinav || '2028-06-17';
  const kalan = Math.max(0, Math.round((new Date(sinav + 'T00:00:00') - today0()) / DAY));
  const bugunBitti = asis ? Object.keys(asis.bitti || {}).filter(k => k.startsWith(dayKey() + '|')).length : 0;
  const odak = asis?.odak?.[dayKey()] || 0;

  app.innerHTML = `
  <header class="mast"><div><div class="kicker">${esc(fmtDate(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' }))}</div><h1>${selam}.</h1>
    <p>${dueN ? `Bugün <b>${dueN}</b> soru tekrar bekliyor. Önce onları bitir, sonra yeni teste geç.` : 'Bugün tekrar borcun yok. Yeni bir test açmanın tam zamanı.'}</p>
    <div class="row"><a class="btn btn-p" href="${dueN ? '#tekrar' : '#dersler'}">${dueN ? 'Tekrara başla' : 'Derslere git'}${I.arrow}</a><a class="btn" href="#denemeler">${I.plus}Deneme ekle</a></div></div>
    <div class="count"><span class="big num">${kalan}</span><span class="label">gün kaldı · YKS 2028</span><small>${esc(fmtDate(sinav + 'T00:00:00', { day: 'numeric', month: 'long', year: 'numeric' }))}${asis?.sinav ? '' : ' · tahmini'}</small></div></header>

  <a class="today-strip" href="#11">${I.onbir}<span class="tx"><b>11. sınıf: konular, Tak tak çöz, deneme gecesi</b><span>Yıllık plana göre konular; yapamadığın soruda gerçek hoca videosu açılır.</span></span>${I.arrow}</a>
  <a class="today-strip" href="#asistan">${I.asistan}<span class="tx">${asis
    ? `<b>Kamp planın hazır · bugün ${bugunBitti} görev tamamlandı${odak ? ` · ${odak} dk odak` : ''}</b><span>Asistan'da bugünkü görevlerin, geride kalanlar ve odak sayacı seni bekliyor.</span>`
    : `<b>Asistanla 5 adımda kampını kur</b><span>Eksik konularını bulur, sınava kalan süreye göre gün gün plan çıkarır.</span>`}</span>${I.arrow}</a>

  <div class="grid g-kpi">
    <section class="card goal">
      <div class="card-h"><h2>Hedef ${hedef} net · TYT</h2><span class="label">${last ? esc(last.yayin || 'deneme') + ' · ' + fmtDate(last.tarih) : 'henüz deneme yok'}</span></div>
      <div class="row"><span class="big num">${last ? fmtNet(last.net) : '—'}</span><span class="muted" style="margin-bottom:4px">/ 120</span>
        ${last && prev ? `<span class="delta ${last.net >= prev.net ? 'up' : 'down'}" style="margin-bottom:6px">${last.net >= prev.net ? '▲' : '▼'} ${fmtNet(Math.abs(last.net - prev.net))}</span>` : ''}
        <span class="spacer"></span><span class="mono muted" style="margin-bottom:6px">${last ? (last.net >= hedef ? 'hedefin üstünde' : `hedefe ${fmtNet(hedef - last.net)} net`) : ''}</span></div>
      <div class="goal-meter" aria-hidden="true"><i style="width:${last ? Math.min(100, (last.net / 120) * 100) : 0}%"></i><b style="left:${(hedef / 120) * 100}%"></b></div>
      ${tyt.length > 1 ? spark(tyt.slice(-12).map(d => d.net), hedef) : `<p class="muted" style="font-size:var(--y2)">${last ? 'İkinci denemeden sonra burada trend çizgisi belirir.' : '<a href="#denemeler">Denemelerim</a> sekmesinden ilk TYT denemeni ekle; net ve hedef açığı burada izlenir.'}</p>`}
    </section>
    <section class="card">
      <div class="card-h"><h2>Bugün tekrar et</h2></div>
      <div class="row"><span class="big num">${dueN}</span><span class="muted">soru</span></div>
      <div class="stages">${ARAL.map((g, i) => `<div><b>${due.filter(([, v]) => v.asama === i).length + d11.filter(v => v.asama === i).length}</b><span>${['1–2', '3–6', '7–20', '21+'][i]} gün</span></div>`).join('')}</div>
      <div class="due-list">${d11.length ? `<a href="#11/coz/tekrar" style="--acc:var(--text)"><i class="sw"></i><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">11. sınıf · ${esc(dersDokum(d11))}</span><span class="mono muted">${d11.length}</span></a>` : ''}${dueGroups(due).slice(0, 3).map(g => `<a href="#tekrar" style="--acc:${g.ch.renk}"><i class="sw"></i><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(kisa(g.ch))} · ${esc(g.ch.ad)}</span><span class="mono muted">${g.n}</span></a>`).join('')}</div>
    </section>
    <section class="card">
      <div class="card-h"><h2>Çalışma</h2><span class="label">bugün</span></div>
      <div class="row"><span class="big num">${todayN}</span><span class="muted">işlem</span></div>
      <div class="stages" style="grid-template-columns:repeat(2,1fr)"><div><b>${streak}</b><span>gün seri</span></div><div><b>${solved}</b><span>çözülen</span></div></div>
      <div class="bar" style="margin-top:14px;height:8px" title="Doğru / yanlış / boş">${solved ? `<i class="ok" style="width:${pct(totals.D, solved)}%"></i><i class="bad" style="width:${pct(totals.Y, solved)}%"></i><i style="width:${pct(totals.B, solved)}%;background:var(--warn)"></i>` : ''}</div>
      <div class="legend" style="margin-top:8px"><span><i style="background:var(--ok)"></i>D ${totals.D}</span><span><i style="background:var(--bad)"></i>Y ${totals.Y}</span><span><i style="background:var(--warn)"></i>B ${totals.B}</span></div>
    </section>
  </div>

  <div class="grid g-21" style="align-items:start">
    <div class="stack">
      <section class="card"><div class="card-h"><h2>Kitap ilerlemesi</h2><span class="label">${solved} / ${D.q.size} soru</span></div>${subjects(ans)}</section>
      <section class="card">
        <div class="card-h"><h2>Çalışma ısı haritası</h2><div class="heat-legend">az <i></i><i style="background:color-mix(in srgb,var(--text) 22%,var(--heat-0))"></i><i style="background:color-mix(in srgb,var(--text) 45%,var(--heat-0))"></i><i style="background:color-mix(in srgb,var(--text) 70%,var(--heat-0))"></i><i style="background:var(--text)"></i> çok</div></div>
        ${heatmap(act)}
      </section>
    </div>
    <section class="card"><div class="card-h"><h2>En zayıf konular radarı</h2><span class="label">hata sebebi</span></div>${radar(ans)}</section>
  </div>`;
  const hw = app.querySelector('.heat-wrap'); if (hw) hw.scrollLeft = hw.scrollWidth;
}

function dueGroups(due) {
  const m = new Map();
  for (const [k] of due) { const q = D.q.get(k); if (!q) continue; const g = m.get(q.ch.no) || { ch: q.ch, n: 0 }; g.n++; m.set(q.ch.no, g); }
  return [...m.values()].sort((a, b) => b.n - a.n);
}

function spark(vals, hedef) {
  const W = 300, H = 44, lo = Math.min(...vals, hedef) - 4, hi = Math.max(...vals, hedef) + 4;
  const x = (i) => (i / (vals.length - 1)) * W, y = (v) => H - ((v - lo) / (hi - lo)) * H;
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="TYT net trendi"><line x1="0" x2="${W}" y1="${y(hedef)}" y2="${y(hedef)}"/><path class="a" d="${d}L${W} ${H}L0 ${H}Z"/><path class="l" d="${d}" vector-effect="non-scaling-stroke"/></svg>`;
}

function subjects(ans) {
  return D.dersler.map(d => {
    let n = 0, c = { D: 0, Y: 0, B: 0 };
    for (const no of d.bolumler) { const ch = D.ch.get(no); n += ch.sorular.length; for (const s of ch.sorular) { const a = ans[`b${no}.${s.id}`]; if (a) c[a.r]++; } }
    const done = c.D + c.Y + c.B;
    return `<a class="subj" href="#dersler/${d.key}" style="--acc:${d.renk}"><span class="nm"><i></i><span>${d.kitap} · ${esc(d.ad)}</span></span>
      <span class="bar" style="height:8px"><i style="width:${(100 * c.D) / n}%"></i><i class="bad" style="width:${(100 * c.Y) / n}%;opacity:.8"></i><i style="width:${(100 * c.B) / n}%;background:var(--warn);opacity:.8"></i></span>
      <span class="st">%${pct(done, n)} · ${done ? '%' + pct(c.D, done) + ' isabet' : n + ' soru'}</span></a>`;
  }).join('');
}

function radar(ans) {
  const keys = Object.keys(SEBEP), cnt = Object.fromEntries(keys.map(k => [k, 0])); let untag = 0;
  const per = new Map();
  for (const [k, a] of Object.entries(ans)) {
    const q = D.q.get(k); if (!q) continue;
    const p = per.get(q.ch.no) || { ch: q.ch, n: 0, bad: 0, s: {} }; p.n++;
    if (a.r !== 'D') { p.bad++; if (a.sebep) p.s[a.sebep] = (p.s[a.sebep] || 0) + 1; }
    per.set(q.ch.no, p);
  }
  for (const y of tumYanlislar()) if (y.acik && (y.kaynak === '11' || D.q.has(y.id))) { if (y.sebep in cnt) cnt[y.sebep]++; else untag++; }
  const total = keys.reduce((s, k) => s + cnt[k], 0);
  const max = Math.max(1, ...keys.map(k => cnt[k]));
  const R = 92, C = 130, ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / keys.length;
  const pt = (i, r) => [C + Math.cos(ang(i)) * r, C + Math.sin(ang(i)) * r];
  const rings = [0.25, 0.5, 0.75, 1].map(f => `<polygon class="grid-l" points="${keys.map((_, i) => pt(i, R * f).join(',')).join(' ')}"/>`).join('');
  const axes = keys.map((_, i) => `<line class="ax" x1="${C}" y1="${C}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}"/>`).join('');
  const poly = `<polygon class="poly" points="${keys.map((k, i) => pt(i, Math.max(6, (cnt[k] / max) * R)).join(',')).join(' ')}"/>`;
  const labels = keys.map((k, i) => { const c = Math.cos(ang(i)), [x, y] = pt(i, Math.abs(c) < 0.1 ? R + 20 : R + 10), an = Math.abs(c) < 0.1 ? 'middle' : c > 0 ? 'start' : 'end'; return `<text x="${x}" y="${y - 2}" text-anchor="${an}">${SEBEP[k]}</text><text class="v" x="${x}" y="${y + 12}" text-anchor="${an}">${cnt[k]}</text>`; }).join('');
  const weak = [...per.values()].filter(p => p.n >= 5 && p.bad).map(p => ({ ...p, score: p.bad / p.n })).sort((a, b) => b.score - a.score).slice(0, 5);
  return `<svg class="radar" viewBox="-18 -8 296 276" role="img" aria-label="Hata sebebi dağılımı">${rings}${axes}${total ? poly : ''}${labels}</svg>
    ${!total ? `<p class="muted" style="text-align:center;font-size:var(--y2);margin-top:4px">${untag ? `${untag} yanlış/boş sorunun sebebi etiketlenmemiş. Testlerde yanlışın altındaki <b>${Object.values(SEBEP).join(' · ')}</b> etiketleri radarı besler.` : 'Yanlış ve boşlarını etiketledikçe radar şekillenir.'}</p>` : untag ? `<p class="src" style="text-align:center">+${untag} etiketsiz yanlış/boş</p>` : ''}
    <hr class="sep">
    ${weak.length ? `<div class="weak">${weak.map((p, i) => `<a href="#b${p.ch.no}" style="--acc:${p.ch.renk}"><span class="rk">${i + 1}</span><span class="t"><b>${esc(kisa(p.ch))} · ${esc(p.ch.ad)}</b>
      <span class="stack-bar">${keys.map(k => p.s[k] ? `<i class="c-${k}" style="width:${(100 * p.s[k]) / p.bad}%"></i>` : '').join('')}<i class="c-yok" style="flex:1"></i></span></span><span class="mono muted" style="font-size:var(--y1)">%${Math.round(p.score * 100)} hata</span></a>`).join('')}</div>
      <div class="legend" style="margin-top:10px">${keys.map(k => `<span><i class="c-${k}"></i>${SEBEP[k]}</span>`).join('')}</div>`
      : '<p class="muted" style="font-size:var(--y2)">Bir bölümde en az 5 soru çözünce en zayıf konuların burada sıralanır.</p>'}`;
}

function heatmap(act) {
  const weeks = 53, end = new Date(today0());
  const dow = (end.getDay() + 6) % 7;                        // Pazartesi = 0
  const start = new Date(end); start.setDate(end.getDate() - dow - (weeks - 1) * 7);
  const lvl = (n) => !n ? 0 : n < 6 ? 1 : n < 16 ? 2 : n < 31 ? 3 : 4;
  let cells = '', months = '', lastM = -1, total = 0, days = 0;
  for (let w = 0; w < weeks; w++) {
    const wd = new Date(start); wd.setDate(start.getDate() + w * 7);
    months += `<span>${wd.getMonth() !== lastM && wd.getDate() <= 7 ? wd.toLocaleDateString('tr-TR', { month: 'short' }) : ''}</span>`;
    if (wd.getDate() <= 7) lastM = wd.getMonth();
    for (let d = 0; d < 7; d++) {
      const day = new Date(start); day.setDate(start.getDate() + w * 7 + d);
      if (day > end) { cells += '<i class="fut"></i>'; continue; }
      const n = act[dayKey(day)] || 0; total += n; if (n) days++;
      cells += `<i data-l="${lvl(n)}" title="${day.toLocaleDateString('tr-TR')} · ${n} işlem"></i>`;
    }
  }
  return `<div class="heat-wrap"><div class="heat-months">${months}</div><div class="heat">${cells}</div></div>
    <p class="src" style="margin-top:10px">Son 12 ayda ${days} çalışma günü · ${total} işlem (soru işaretleme, tekrar, video)</p>`;
}

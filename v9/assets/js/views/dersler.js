// Ders & Bölüm Stüdyosu: 4 ders sekmesi + bölüm kartları (Fen ve Türkçe-Sosyal alt derslere gruplanır)
import { esc, pct } from '../util.js';
import { Store } from '../store.js';
import { D, grupKisa } from '../data.js';
import { chapterStats } from '../questions.js';

export function dersler({ app, crumbs, route }) {
  const cur = D.dersler.find(d => d.key === route.ders) || D.dersler.find(d => d.key === lastDers()) || D.dersler[0];
  try { localStorage.setItem('tak.os.ders', cur.key); } catch { }
  crumbs.innerHTML = `<a href="#dersler">Dersler</a><span class="sep">/</span><b>${esc(cur.ad)}</b>`;
  const chs = cur.bolumler.map(no => D.ch.get(no));
  const groups = [];
  for (const ch of chs) { const g = groups.at(-1); if (g && g.key === ch.grup) g.items.push(ch); else groups.push({ key: ch.grup, ad: D.meta.gruplar[ch.grup], items: [ch] }); }
  const total = chs.reduce((s, c) => s + c.sorular.length, 0);
  const st = chs.map(c => chapterStats(c)); const done = st.reduce((s, x) => s + x.done, 0), dog = st.reduce((s, x) => s + x.D, 0);

  app.innerHTML = `
  <div class="page-head"><div><div class="kicker">Kitap ${cur.kitap} · ${chs.length} bölüm · ${total} soru</div><h1>Ders stüdyosu</h1>
    <p>Bölüm seç; içinde konu özeti, video kampı, kitap testleri ve notların seni bekliyor. Kitaptaki QR kodları da doğrudan buraya açılır.</p></div><a class="btn" href="#11/depo">Soru deposu</a></div>
  <nav class="seg" aria-label="Dersler">${D.dersler.map(d => `<a href="#dersler/${d.key}" style="--acc:${d.renk}" ${d.key === cur.key ? 'aria-current="page"' : ''}><i class="sw"></i>${esc(d.ad)}</a>`).join('')}</nav>
  <div class="row" style="margin-top:14px;gap:16px;font-size:var(--y2)"><span class="mono muted">%${pct(done, total)} çözüldü</span><span class="mono muted">${done ? '%' + pct(dog, done) + ' isabet' : ''}</span></div>
  ${groups.map(g => `${groups.length > 1 ? `<div class="sub-head">${esc(g.ad)}</div>` : ''}<div class="ch-grid">${g.items.map(card).join('')}</div>`).join('')}`;
}

function card(ch) {
  const s = chapterStats(ch);
  const watched = Store.all('watched').filter(([id]) => id.startsWith(ch.no + ':')).length;
  const kz = ch.kazanim?.length || 0, kzDone = (ch.kazanim || []).filter(k => Store.get('kazanim', k.kod)).length;
  return `<a class="ch-card" href="#b${ch.no}/konu" style="--acc:${ch.renk}">
    <div class="top"><span class="no">${esc(ch.sira)}</span><div style="min-width:0"><h3>${esc(ch.ad)}</h3><div class="meta">${esc(ch.sinif || '')}</div></div></div>
    <div class="bar"><i class="ok" style="width:${(100 * s.D) / s.n}%"></i><i class="bad" style="width:${(100 * s.Y) / s.n}%"></i><i style="width:${(100 * s.B) / s.n}%;background:var(--warn)"></i></div>
    <div class="foot"><span class="tag tag-acc">${esc(grupKisa[ch.grup] || '')} ${esc(ch.sira)}</span><span>${s.done}/${s.n}</span>
      <span class="spacer"></span>${kz ? `<span title="Kazanım">✓ ${kzDone}/${kz}</span>` : ''}${watched ? `<span title="İzlenen video">▶ ${watched}</span>` : ''}${s.due ? `<span class="tag tag-bad">${s.due} tekrar</span>` : ''}</div></a>`;
}
function lastDers() { try { return localStorage.getItem('tak.os.ders'); } catch { return null; } }

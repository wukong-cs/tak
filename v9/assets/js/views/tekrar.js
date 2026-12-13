// Bugünkü tekrar kuyruğu (1–3–7–21)
import { esc, relDays, I } from '../util.js';
import { Store, ARAL } from '../store.js';
import { D, grupKisa } from '../data.js';
import { qRow, bindQuestions } from '../questions.js';

export function tekrar({ app, crumbs }) {
  crumbs.innerHTML = '<b>Tekrar</b>';
  const due = Store.due().filter(([k]) => D.q.has(k));
  const all = Store.all('review').filter(([k]) => D.q.has(k));
  const later = all.filter(([, v]) => v.vade > Date.now()).sort((a, b) => a[1].vade - b[1].vade);
  const next = later[0];
  const groups = new Map();
  for (const [k] of due) { const { ch } = D.q.get(k); const g = groups.get(ch.no) || { ch, ks: [] }; g.ks.push(k); groups.set(ch.no, g); }

  app.innerHTML = `
  <div class="page-head"><div><div class="kicker">Aralıklı tekrar · ${ARAL.join(' → ')} gün</div><h1>Bugünkü tekrar${due.length ? ` · ${due.length} soru` : ''}</h1>
    <p>Soruyu kitapta bul ve yeniden çöz. İlk denemede doğruysa bir sonraki aralığa geçer; yanlışsa 1. güne döner. Dördüncü doğru tekrarda listeden çıkar.</p></div>
    <div class="row"><span class="tag">bekleyen ${all.length}</span>${next ? `<span class="tag">sıradaki ${relDays(next[1].vade)}</span>` : ''}</div></div>
  ${due.length ? [...groups.values()].map(g => `<section class="card" style="margin-bottom:14px;--acc:${g.ch.renk}">
      <div class="card-h"><h2><a href="#b${g.ch.no}" style="text-decoration:none">${esc(grupKisa[g.ch.grup] || g.ch.dersObj.kisa)} ${esc(g.ch.sira)} · ${esc(g.ch.ad)}</a></h2><span class="tag tag-acc">${g.ks.length} soru</span></div>
      <div class="qs">${g.ks.map(k => qRow(k, 'tekrar')).join('')}</div></section>`).join('')
    : `<section class="card empty"><h3>Bugün tekrar yok</h3><p>${all.length ? `İleri tarihli ${all.length} soru bekliyor; ilki ${relDays(next[1].vade)}.` : 'Yanlış ya da boş bıraktığın sorular burada birikir.'}</p>
      <p style="margin-top:14px"><a class="btn btn-p" href="#dersler">Yeni test aç${I.arrow}</a></p></section>`}`;
  for (const el of app.querySelectorAll('.qs')) bindQuestions(el);
}

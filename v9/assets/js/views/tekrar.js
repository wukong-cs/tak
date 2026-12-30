// Bugünkü tekrar kuyruğu
import { esc, relDays, I } from '../util.js';
import { Store } from '../store.js';
import { D, grupKisa } from '../data.js';
import { qRow, bindQuestions } from '../questions.js';
import { tekrar11, due11, dersDokum, yaziliDonemi } from './onbir.js';

export function tekrar({ app, crumbs }) {
  crumbs.innerHTML = '<b>Tekrar</b>';
  const due = Store.due().filter(([k]) => D.q.has(k));
  const d11 = due11(), n = due.length + d11.length;
  const all = [...Store.all('review').filter(([k]) => D.q.has(k)).map(([, v]) => v), ...tekrar11()];
  const later = all.filter(v => v.vade > Date.now()).sort((a, b) => a.vade - b.vade);
  const next = later[0];
  const groups = new Map();
  for (const [k] of due) { const { ch } = D.q.get(k); const g = groups.get(ch.no) || { ch, ks: [] }; g.ks.push(k); groups.set(ch.no, g); }

  app.innerHTML = `
  <div class="page-head"><div><div class="kicker">Aralıklı tekrar</div><h1>Bugünkü tekrar${n ? ` · ${n} soru` : ''}</h1>
    <p>Kitap sorusunu kitapta bul, 11. sınıf ve MEB sorularını sitede çöz. İlk denemede doğruysa bir dahaki gelişi uzar, yanlışsa yarın yeniden gelir. YKS’ye kadar unutmayacağın soru listeden çıkar.</p>${yaziliDonemi() ? '<p>Yazılılar bitene kadar 11. sınıftan yalnız üç gün içinde yazılısı olan derslerin soruları gelir, günde en çok 10. Kalanlar yerinde bekler.</p>' : ''}</div>
    <div class="row"><span class="tag">bekleyen ${all.length}</span>${next ? `<span class="tag">sıradaki ${relDays(next.vade)}</span>` : ''}</div></div>
  ${d11.length ? `<section class="card" data-t11><div class="card-h"><h2>Sitede çözülecekler</h2><span class="tag">${d11.length} soru</span></div>
      <div class="row"><span class="muted">${esc(dersDokum(d11))}</span><span class="spacer"></span><a class="btn btn-p" href="#11/coz/tekrar">Çözmeye başla${I.arrow}</a></div></section>` : ''}
  ${due.length ? [...groups.values()].map(g => `<section class="card" style="--acc:${g.ch.renk}">
      <div class="card-h"><h2><a href="#b${g.ch.no}" style="text-decoration:none">${esc(grupKisa[g.ch.grup] || g.ch.dersObj.kisa)} ${esc(g.ch.sira)} · ${esc(g.ch.ad)}</a></h2><span class="tag tag-acc">${g.ks.length} soru</span></div>
      <div class="qs">${g.ks.map(k => qRow(k, 'tekrar')).join('')}</div></section>`).join('')
    : n ? '' : `<section class="card empty"><h3>Bugün tekrar yok</h3><p>${all.length ? `İleri tarihli ${all.length} soru bekliyor; ilki ${relDays(next.vade)}.` : 'Yanlış ya da boş bıraktığın sorular burada birikir.'}</p>
      <p style="margin-top:14px"><a class="btn btn-p" href="#dersler">Yeni test aç${I.arrow}</a></p></section>`}`;
  for (const el of app.querySelectorAll('.qs')) bindQuestions(el);
}

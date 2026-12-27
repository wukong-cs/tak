// Soru satırı: A–E işaretleme (cevap anahtarıyla D/Y), Boş, hata sebebi, spoiler korumalı ilk hamle, tekrar modu
import { esc, $, $$, relDays, mdToHtml, mdReady } from './util.js';
import { Store, SEBEP, ARAL } from './store.js';
import { D, qKey, grupKisa } from './data.js';

const LET = ['A', 'B', 'C', 'D', 'E'];

export function qRow(k, mode = 'test') {
  const { ch, s } = D.q.get(k);
  const a = Store.get('answers', k);
  const rv = Store.get('review', k);
  const showPrev = mode === 'test' && a;
  const stars = parseFloat(s.kural) || 0;
  return `<div class="q" data-k="${k}" data-mode="${mode}" ${showPrev ? `data-r="${a.r}"` : ''} style="--acc:${ch.renk}">
    <div class="qid"><b>${esc(s.id)}</b><span class="star" title="Zorluk ${esc(s.kural)}">${'★'.repeat(Math.round(stars))}<span class="dim">${'★'.repeat(Math.max(0, 5 - Math.round(stars)))}</span></span>
      ${s.tip && !/^Test/.test(s.tip) ? `<span class="twin">${esc(s.tip)}</span>` : ''}</div>
    <div class="qb">
      ${mode === 'tekrar' ? `<div class="src" style="margin-bottom:8px">${esc(grupKisa[ch.grup] || ch.dersObj.kisa)} ${esc(ch.sira)} · ${esc(ch.ad || ch.baslik)} · Test ${String(s.test).padStart(2, '0')} · aşama ${rv ? rv.asama + 1 : 1}/4</div>` : ''}
      <div class="opts" role="group" aria-label="${esc(s.id)} cevabı">
        ${LET.map(L => `<button class="opt${showPrev && a.secim === L ? (a.r === 'D' ? ' ok' : ' no') : ''}" data-h="${L}" type="button" ${showPrev ? 'disabled' : ''}>${L}</button>`).join('')}
        <button class="opt bos${showPrev && a.r === 'B' ? ' sel' : ''}" data-h="bos" type="button" ${showPrev ? 'disabled' : ''}>Boş</button>
      </div>
      <div class="fb">${showPrev ? prevFb(k, a, rv, s) : ''}</div>
    </div></div>`;
}

function prevFb(k, a, rv, s) {
  const lab = a.r === 'D' ? '<span class="ok">Doğru</span>' : a.r === 'Y' ? '<span class="no">Yanlış</span>' : '<span class="bs">Boş</span>';
  return `<div class="line">${lab}<span class="src">${a.secim && a.r !== 'D' ? `işaretin ${a.secim} · ` : ''}${rv ? `tekrar ${relDays(rv.vade)}` : a.ogrenildi ? 'tekrarlar tamamlandı' : ''}${s.cozum ? ' · ' + esc(s.cozum) : ''}</span>
    <span class="spacer"></span><button class="btn btn-ghost btn-s" data-act="again" type="button">Yeniden çöz</button></div>
    ${a.r !== 'D' ? reasonChips(a) + reveal(s) : ''}${hintSlot(k)}`;
}
export const reasonChips = (a) => `<div class="chips"><span class="src">Hata sebebi:</span>${Object.entries(SEBEP).map(([key, lab]) =>
  `<button class="chip c-${key}" data-sebep="${key}" type="button" aria-pressed="${a.sebep === key}">${lab}</button>`).join('')}</div>`;
const reveal = (s) => `<div class="spoiler" data-sp><div class="sp-body"><b>Cevap ${esc(s.cevap)}</b>${s.cozum ? ` · kaynak: ${esc(s.cozum)}` : ''}</div><button class="sp-cover" type="button" data-act="open">Cevabı göster</button></div>`;

function hintSlot(k) {
  const h = Store.get('hints', k);
  if (h?.md) return `<div class="spoiler" data-sp data-hint><div class="sp-body md" data-md="${esc(h.md)}">${esc(h.md)}</div><button class="sp-cover" type="button" data-act="open">İlk hamle ipucunu aç</button></div>`;
  return `<div class="hint-row"><button class="btn btn-ghost btn-s" data-act="hint" type="button">+ İlk hamle ipucu yaz</button></div>`;
}

export function bindQuestions(root, onChange) {
  root.addEventListener('click', async (e) => {
    const q = e.target.closest('.q'); if (!q || !root.contains(q)) return;
    const k = q.dataset.k, mode = q.dataset.mode, { s } = D.q.get(k);
    const fb = $('.fb', q);
    const opt = e.target.closest('.opt');
    if (opt && !opt.disabled) {
      const h = opt.dataset.h;
      q.dataset.tries = (+q.dataset.tries || 0) + 1;
      const first = q.dataset.tries === '1';
      if (mode === 'tekrar') return reviewClick(q, k, s, h, first, fb, onChange);
      if (h === 'bos') {
        Store.answer(k, { r: 'B', secim: null });
        $$('.opt', q).forEach(b => (b.disabled = true)); opt.classList.add('sel'); q.dataset.r = 'B';
        fb.innerHTML = `<div class="line"><span class="bs">Boş bırakıldı.</span><span class="src">Tekrar listesine eklendi (yarın).</span></div>${reasonChips(Store.get('answers', k))}${reveal(s)}${hintSlot(k)}`;
      } else if (h === s.cevap) {
        $$('.opt', q).forEach(b => (b.disabled = true)); opt.classList.add('ok');
        if (first) { Store.answer(k, { r: 'D', secim: h }); q.dataset.r = 'D'; }
        fb.innerHTML = `<div class="line"><span class="ok">Doğru.</span><span class="src">${first ? '' : 'İlk denemede bulamadığın için tekrar listende kalıyor. '}${s.cozum ? esc(s.cozum) : ''}</span></div>${first ? '' : reasonChips(Store.get('answers', k) || {})}${hintSlot(k)}`;
      } else {
        opt.classList.add('no'); opt.disabled = true;
        if (first) {
          Store.answer(k, { r: 'Y', secim: h }); q.dataset.r = 'Y';
          fb.innerHTML = `<div class="line"><span class="no">Olmadı.</span><span class="src">Tekrar listene eklendi (yarın). İstersen yeniden dene.</span></div>${reasonChips(Store.get('answers', k))}${reveal(s)}${hintSlot(k)}`;
        }
      }
      onChange?.(k);
      return;
    }
    const chip = e.target.closest('[data-sebep]');
    if (chip) {
      Store.setReason(k, chip.dataset.sebep);
      const cur = Store.get('answers', k)?.sebep;
      $$('[data-sebep]', q).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.sebep === cur)));
      onChange?.(k); return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'open') {
      const sp = e.target.closest('[data-sp]'); sp.classList.add('open');
      const md = $('[data-md]', sp);
      if (md) { await mdReady(); md.innerHTML = mdToHtml(md.dataset.md); md.removeAttribute('data-md'); }
    } else if (act === 'again') {
      q.removeAttribute('data-r'); q.dataset.tries = 0;
      $$('.opt', q).forEach(b => { b.disabled = false; b.classList.remove('ok', 'no', 'sel'); });
      fb.innerHTML = `<div class="src">Kitaptaki soruyu yeniden çöz. Yeni ilk denemen kaydı günceller.</div>`;
    } else if (act === 'hint') {
      const row = e.target.closest('.hint-row');
      row.outerHTML = `<div class="stack" data-hint-ed style="gap:8px"><textarea rows="3" placeholder="Bu soruda ilk hamle ne olmalı? (Markdown + $formül$)"></textarea>
        <div class="row"><button class="btn btn-s" data-act="hint-save" type="button">Kaydet</button><button class="btn btn-ghost btn-s" data-act="hint-cancel" type="button">Vazgeç</button></div></div>`;
      $('[data-hint-ed] textarea', q)?.focus();
    } else if (act === 'hint-save') {
      const ta = $('[data-hint-ed] textarea', q); const v = ta.value.trim();
      if (v) Store.put('hints', k, { md: v });
      $('[data-hint-ed]', q).outerHTML = hintSlot(k);
    } else if (act === 'hint-cancel') {
      $('[data-hint-ed]', q).outerHTML = hintSlot(k);
    }
  });
}

function reviewClick(q, k, s, h, first, fb, onChange) {
  const opt = $(`.opt[data-h="${h}"]`, q);
  if (h === s.cevap) {
    $$('.opt', q).forEach(b => (b.disabled = true)); opt.classList.add('ok');
    const r = Store.reviewResult(k, first);
    const msg = r?.done ? 'Dört tekrarı da tamamladın; soru listeden çıktı.' : first ? `Sıradaki tekrar ${ARAL[r.asama]} gün sonra.` : 'İlk denemede olmadığı için 1. aşamaya döndü (yarın).';
    fb.innerHTML = `<div class="line"><span class="ok">Doğru.</span><span class="src">${msg}</span></div>`;
  } else {
    opt.classList.add('no'); opt.disabled = true;
    if (h === 'bos') $$('.opt', q).forEach(b => (b.disabled = true));
    if (first) { Store.reviewResult(k, false); fb.innerHTML = `<div class="line"><span class="no">${h === 'bos' ? 'Boş.' : 'Olmadı.'}</span><span class="src">1. aşamaya döndü; yarın yeniden gelecek.</span></div>${reveal(s)}`; }
  }
  onChange?.(k);
}

export function chapterStats(ch, test = 0) {
  let D_ = 0, Y = 0, B = 0, due = 0; const t0 = Date.now();
  for (const s of ch.sorular) {
    if (test && s.test !== test) continue;
    const k = qKey(ch.no, s.id), a = Store.get('answers', k);
    if (a?.r === 'D') D_++; else if (a?.r === 'Y') Y++; else if (a?.r === 'B') B++;
    const rv = Store.get('review', k); if (rv && rv.vade <= t0) due++;
  }
  const n = test ? ch.sorular.filter(s => s.test === test).length : ch.sorular.length;
  return { D: D_, Y, B, n, done: D_ + Y + B, net: D_ - Y / 4, due };
}

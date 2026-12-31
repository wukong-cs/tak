// Ctrl+K: sayfa, nokta, konu ve bölümlere tek yerden gitme. Veri ilk açılışta yüklenir.
import { $, esc, I } from './util.js';
import { D, loadS11, loadNokta } from './data.js';
import { SG } from './simge.js';

const HARF = { ı: 'i', ğ: 'g', ü: 'u', ş: 's', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' };
export const kat = (s) => s.toLocaleLowerCase('tr').replace(/[ığüşöçâîû]/g, (c) => HARF[c]);
// Bütün sözcükler geçmeli; adı aranan sözcükle başlayan, sonra kısa olan önce
export function bul(liste, q, en = 30) {
  const t = kat(q.trim()).split(/\s+/).filter(Boolean); if (!t.length) return liste.filter((x) => x.g === 'Git').slice(0, 9);
  const puan = (x) => (kat(x.ad).startsWith(t[0]) ? 0 : kat(x.ad).includes(' ' + t[0]) ? 1 : 2);
  return liste.filter((x) => t.every((y) => x.a.includes(y))).map((x) => [puan(x), x]).sort((a, b) => a[0] - b[0] || a[1].ad.length - b[1].ad.length).slice(0, en).map((x) => x[1]);
}
const GIT = [['Kokpit', '#kokpit', I.kokpit], ['Eksik taraması', '#11/depo', I.konu], ['Yazılılar', '#11/yazili', I.onbir], ['Sepet', '#sepet', I.down], ['Tak tak çöz', '#11/coz', I.onbir], ['Bugünkü tekrar', '#tekrar', I.tekrar], ['11. sınıf konuları', '#11', I.onbir], ['9–10 kitapları', '#dersler', I.dersler], ['Son bakış: formül ve tuzaklar', '#11/sonbakis', I.eye], ['Deneme gecesi', '#11/deneme', I.moon], ['Hocaları karşılaştır', '#hocalar', I.video],
  ['Denemelerim', '#denemeler', I.denemeler], ['Çıkmış TYT’ler (2018-2026)', '#11/tyt', I.denemeler], ['Yanlışlarım, deneme fotoğrafları', '#11/yanlis', I.tekrar], ['Asistan ve çalışma planı', '#asistan', I.asistan], ['Resmî program, öğrenme çıktıları', '#11/program', I.konu], ['Ayarlar, yedek ve MEB paketi', '#ayarlar', I.ayarlar]];
let L = null, bulunan = [], sec = 0, kutu = null;
async function yukle() {
  const [d, N] = await Promise.all([loadS11(), loadNokta()]), K = new Map(d.konular.map((k) => [k.id, k])), AD = (g) => D.meta.gruplar?.[g] || '';
  const x = (g, ad, ek, h, ic) => ({ g, ad, ek, h, ic, a: kat(ad + ' ' + ek) });
  return [...GIT.map(([ad, h, ic]) => x('Git', ad, '', h, ic)), ...d.konular.map((k) => x('11. sınıf konuları', k.ad, AD(k.ders) || k.ders, `#11/${k.id}`, SG[k.ders])),
    ...Object.entries(N).filter(([, n]) => n[2]).map(([b, n]) => { const k = K.get(n[1]), c = D.ch.get(+n[1].slice(1)), g = k?.ders || c?.grup; return x('Noktalar', n[0], k?.ad || c?.ad || '', `#11/nokta/${b}`, SG[g] || SG.tyt); }),
    ...[...D.ch.values()].map((c) => x('9–10 bölümleri', c.ad, AD(c.grup), `#b${c.no}/konu`, SG[c.grup] || SG.tyt))];
}
function ciz() {
  let g = ''; const s = ['Git', '11. sınıf konuları', 'Noktalar', '9–10 bölümleri']; bulunan.sort((a, b) => s.indexOf(a.g) - s.indexOf(b.g));
  $('.ar-s', kutu).innerHTML = bulunan.length ? bulunan.map((k, i) => `${k.g !== g ? `<h3 role="presentation">${(g = k.g)}</h3>` : ''}<a role="option" id="ar${i}" data-i="${i}" href="${k.h}" aria-selected="${i === sec}"><i>${k.ic}</i><b>${esc(k.ad)}</b><span>${esc(k.ek)}</span></a>`).join('') : '<p class="muted">Eşleşen bir şey yok. Daha kısa yaz: sürtünme, denge, yamuk.</p>';
  $('input', kutu).setAttribute('aria-activedescendant', bulunan.length ? 'ar' + sec : ''); $('#ar' + sec, kutu)?.scrollIntoView({ block: 'nearest' });
}
const isle = () => { bulunan = bul(L || [], $('input', kutu).value); sec = 0; ciz(); };
export async function araAc() {
  if (!kutu) {
    kutu = document.createElement('dialog'); kutu.className = 'ar'; kutu.setAttribute('aria-label', 'Ara');
    kutu.innerHTML = `<div class="ar-g"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.500 4.500"/></svg><input type="text" role="combobox" aria-expanded="true" aria-controls="arL" aria-label="Konu, nokta ya da sayfa ara" placeholder="Konu, nokta ya da sayfa" autocomplete="off" spellcheck="false"></div><div class="ar-s" id="arL" role="listbox"></div>`;
    document.body.appendChild(kutu);
    kutu.addEventListener('click', (e) => { if (e.target === kutu || e.target.closest('a')) kutu.close(); });
    kutu.addEventListener('mousemove', (e) => { const a = e.target.closest('[data-i]'); if (a && +a.dataset.i !== sec) { sec = +a.dataset.i; kutu.querySelectorAll('[role=option]').forEach((x, i) => x.setAttribute('aria-selected', String(i === sec))); } });
    $('input', kutu).addEventListener('input', isle);
    $('input', kutu).addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (bulunan.length) { sec = (sec + (e.key === 'ArrowDown' ? 1 : -1) + bulunan.length) % bulunan.length; ciz(); } }
      else if (e.key === 'Enter' && bulunan[sec]) { e.preventDefault(); kutu.close(); location.hash = bulunan[sec].h; }
    });
  }
  if (!kutu.open) kutu.showModal(); $('input', kutu).value = ''; $('input', kutu).focus(); L ||= await yukle().catch(() => null) || GIT.map(([ad, h, ic]) => ({ g: 'Git', ad, ek: '', h, ic, a: kat(ad) })); isle();
}
export function araKur() {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'ar-ac'; b.setAttribute('aria-label', 'Ara (Ctrl K)');
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.500 4.500"/></svg><span>Ara</span><kbd>Ctrl K</kbd>'; b.onclick = araAc; $('.top-actions').before(b);
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); kutu?.open ? kutu.close() : araAc(); } });
}

// Hoca karşılaştırması: ders seç, hangi durumda kimi açacağını gör, anlatım / izlenme / beğeniye göre sırala.
import { $, esc } from '../util.js';
import { hocalarYukle, puan } from '../hocalar.js';

const OLC = { neden: 'Kuralın nedenini kuruyor', zincir: 'Adımlar arasında boşluk yok', soru_secimi: 'Yolu neden seçtiğini söylüyor', tuzak: 'Düşülecek yanlışı gösteriyor', katilim: 'Durdurup düşündürüyor', odak: 'Ders dışına çıkmıyor', maarif: 'Bağlam ve yorum sorusu var' };
const SIRA = { anlatim: 'Anlatım', izlenme: 'İzlenme', begeni: 'Beğeni oranı' };
const KEY = 'tak.os.hocalar';
const oku = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const bin = (n) => n.toLocaleString('tr-TR');

export function hocalar({ app, crumbs }) {
  crumbs.innerHTML = '<a href="#11">11. Sınıf</a><span class="sep">/</span><b>Hocalar</b>';
  app.innerHTML = '<div class="skeleton" style="height:260px"></div>';
  let H = null, dead = false, st = { ders: 'mat', sira: 'anlatim', ...oku() };
  const yaz = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* tercih zorunlu değil */ } };
  const satir = (h) => `<details class="ho-h"><summary><span class="ho-ad"><b>${esc(h.kanal)}</b><small>${esc(h.tur)}, ${esc(h.tempo)} tempo${h.n < 2 ? ', tek video incelendi' : ''}</small></span>
      <span class="ho-p" title="Anlatım puanı, 5 üzerinden"><i style="width:${h.anlatim * 20}%"></i></span><span class="ho-s">${st.sira === 'anlatim' ? puan(h.anlatim) : st.sira === 'izlenme' ? bin(h.izlenme) : '%' + puan(h.begeni)}</span></summary>
    <div class="ho-ic"><p>${esc(h.kime)}</p><p class="muted">${esc(h.kimeDegil)}</p>
      <ul class="ho-o">${Object.entries(OLC).map(([k, ad]) => `<li><span>${ad}</span><b>${h.olcut[k] ? puan(h.olcut[k]) : 'görülmedi'}</b></li>`).join('')}</ul>
      <p class="src">Günde ${bin(h.izlenme)} izlenme, beğeni oranı %${puan(h.begeni)}, ${h.n} video incelendi${h.cift ? ', iki ayrı model puanladı' : ''}.</p>
      ${h.ovgu ? `<p><b>Yorumlarda övülen:</b> ${esc(h.ovgu)}</p>` : ''}${h.sikayet ? `<p><b>Yorumlarda şikâyet:</b> ${esc(h.sikayet)}</p>` : ''}</div></details>`;
  function paint() {
    const d = H.dersler.find(x => x.key === st.ders) || H.dersler[0], l = [...d.hocalar].sort((a, b) => b[st.sira] - a[st.sira] || b.n - a.n);
    app.innerHTML = `<div class="page-head"><div><h1>Hangi hocadan dinlemeli?</h1><p>Çok izlenen hoca ile iyi anlatan hoca aynı kişi olmayabiliyor. İkisini ayrı ayrı görebilirsin.</p></div></div>
      <div class="seg" role="group" aria-label="Ders">${H.dersler.map(x => `<button type="button" data-ho-ders="${x.key}" aria-pressed="${x === d}">${esc(x.ad)}</button>`).join('')}</div>
      <section class="card ho-kart"><div class="card-h"><h2>Hangi durumda kimi aç</h2></div><ul class="ho-sec">${d.secim.map(s => `<li><span>${esc(s.durum)}</span><div><b>${esc(s.kanal)}</b><p>${esc(s.neden)}</p></div></li>`).join('')}</ul></section>
      <section class="card ho-kart"><div class="card-h"><h2>${l.length} hoca</h2><div class="seg" role="group" aria-label="Sıralama">${Object.entries(SIRA).map(([k, ad]) => `<button type="button" data-ho-sira="${k}" aria-pressed="${k === st.sira}">${ad}</button>`).join('')}</div></div>
        <div class="ho-l">${l.map(satir).join('')}</div></section>
      <p class="src">Puan hocanın bütün dersleri için değil, incelenen videolardan alınan bölümler için. Yapay zekâ ders dökümünü hoca adını görmeden yedi ölçütle puanladı; tahtadaki çizim dökümde görünmediği için hesaba katılmadı. İzlenme ve beğeni 28 Aralık 2026 verisi.</p>`;
  }
  app.onclick = (e) => {
    const b = e.target.closest('[data-ho-ders],[data-ho-sira]'); if (!b) return;
    if (b.dataset.hoDers) st.ders = b.dataset.hoDers; else st.sira = b.dataset.hoSira; yaz(); const s = b.dataset.hoDers ? `[data-ho-ders="${st.ders}"]` : `[data-ho-sira="${st.sira}"]`; paint(); $(s, app)?.focus({ preventScroll: true });
  };
  hocalarYukle().then(d => { if (dead) return; if (!d) { app.innerHTML = '<div class="card empty"><h3>Karşılaştırma yüklenemedi</h3><p>İnternetini kontrol edip sayfayı yenile.</p></div>'; return; } H = d; paint(); });
  return () => { dead = true; app.onclick = null; };
}

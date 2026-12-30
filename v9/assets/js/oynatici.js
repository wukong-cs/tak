// YouTube oynatıcısı: hız, 10 sn geri/ileri, kaldığın yerden devam ve "yalnız şu bölüm" (bas–son) oynatma.
// Resmî gömme çerçevesine postMessage ile konuşur; ayrı bir YouTube betiği yüklenmez.
import { $, esc, embedUrl } from './util.js';
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`;

const HIZ = [1, 1.25, 1.5, 1.75, 2], HK = 'tak.os.hiz', YK = 'tak.os.yer', EN = 60;   // yer: { video: [saniye, kayıt anı] }, en yeni 60 video
const oku = (k, y) => { try { return JSON.parse(localStorage.getItem(k)) ?? y; } catch { return y; } };
const yazK = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* kolaylık kaydı, yazılamazsa da video oynar */ } };
export const yerOku = (id) => oku(YK, {})[id]?.[0] || 0;
export function yerYaz(id, t, sure) {
  const o = oku(YK, {}); if (t < 20 || (sure && t > sure - 25)) delete o[id]; else o[id] = [Math.floor(t), Date.now()];
  yazK(YK, Object.fromEntries(Object.entries(o).sort((a, b) => b[1][1] - a[1][1]).slice(0, EN)));
}

// v: { id, baslik, sn }. bas/son: bölüm sınırı (sn). bitti: video ya da bölüm bitince çalışır; { bolum } alır.
export function oynat(el, v, { bas = 0, son = 0, bitti } = {}) {
  let t = bas, sure = v.sn || 0, duydu = false, n = 0, iv = 0, kay = 0, hiz = oku(HK, 1), bitik = false, yukler = 1;
  const kaynak = (s) => `${embedUrl({ vid: v.id })}&start=${Math.floor(s)}&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  el.innerHTML = `<div class="player"><iframe src="${kaynak(bas)}" sandbox="allow-scripts allow-same-origin allow-presentation" title="${esc(v.baslik)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <div class="oy" role="group" aria-label="Oynatma"><button type="button" class="btn btn-s" data-oy="-10">10 sn geri</button><button type="button" class="btn btn-s" data-oy="10">10 sn ileri</button><button type="button" class="btn btn-s" data-oy="hiz" aria-label="Oynatma hızı"></button><span class="oy-t mono" aria-hidden="true"></span></div>`;
  const kutu = $('.player', el), fr = () => $('iframe', kutu), yolla = (func, args = []) => fr()?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 1, channel: 'widget' }), '*');
  const boya = () => { $('[data-oy="hiz"]', el).textContent = `Hız ${String(hiz).replace('.', ',')}×`; $('.oy-t', el).textContent = son ? `${mmss(Math.max(0, t - bas))} / ${mmss(son - bas)}` : `${mmss(t)}${sure ? ' / ' + mmss(sure) : ''}`; };
  const bit = (bolum) => {
    if (bitik) return; bitik = true; if (bolum) yolla('pauseVideo'); else yerYaz(v.id, 0);
    if (bitti?.({ bolum }) === false) return;
    kutu.innerHTML = `<div class="on-vbit"><b>${bolum ? 'Bu bölüm bitti.' : 'Video bitti.'}</b>${bolum ? '<button class="btn btn-p" type="button" data-oy="surdur">Videonun devamını izle</button>' : ''}<button class="btn" type="button" data-oy="bastan">Baştan izle</button></div>`;
  };
  const msg = (e) => {
    if (!el.isConnected) return kapat();
    const f = fr(); if (!f || e.source !== f.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    let d; try { d = JSON.parse(e.data); } catch { return; }
    if (!duydu) { duydu = true; if (hiz !== 1) yolla('setPlaybackRate', [hiz]); }
    const i = d.info || {}; if (i.duration) sure = i.duration;
    if (typeof i.currentTime === 'number') {
      t = i.currentTime; boya();
      if (!son && Math.abs(t - kay) > 5) { kay = t; yerYaz(v.id, t, sure); }
      if (son && t >= son) return bit(true);
    }
    if ((d.event === 'onStateChange' && d.info === 0) || i.playerState === 0 || (sure > 5 && i.currentTime > sure - 0.8)) bit(false);   // YouTube'un öneri ekranı görünmesin
  };
  const dinle = () => {
    clearInterval(iv); n = 0; duydu = false;
    iv = setInterval(() => {
      if (!el.isConnected) return kapat();
      if (duydu || !fr()) return clearInterval(iv);
      if (++n % 16 === 0) {   // 8 sn yanıt yoksa kendiliğinden yeniden bağlan, 40 sn sonra vazgeç
        if (yukler++ >= 5) { clearInterval(iv); kutu.innerHTML = '<div class="on-vbit"><b>Video yüklenemedi.</b><span>Bağlantı koptu ya da çok yavaş.</span><button class="btn btn-p" type="button" data-oy="bastan">Tekrar dene</button></div>'; return; }
        fr().src = kaynak(t);
      }
      fr()?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
    }, 500);
  };
  const tik = (e) => {
    const b = e.target.closest('[data-oy]'); if (!b) return; e.stopPropagation(); const k = b.dataset.oy;
    if (k === 'hiz') { hiz = HIZ[(HIZ.indexOf(hiz) + 1) % HIZ.length]; yazK(HK, hiz); yolla('setPlaybackRate', [hiz]); boya(); return; }
    if (k === 'surdur') { const s = son; kapat(); oynat(el, v, { bas: s, bitti }); return; }
    if (k === 'bastan') { kapat(); oynat(el, v, { bas, son, bitti }); return; }
    t = Math.max(0, t + +k); yolla('seekTo', [t, true]); boya();
  };
  function kapat() { clearInterval(iv); removeEventListener('message', msg); el.removeEventListener('click', tik); }
  addEventListener('message', msg); el.addEventListener('click', tik); boya(); dinle();
  return { kapat };
}

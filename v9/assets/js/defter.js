// Yanlış defteri: kâğıt denemeden fotoğrafı eklenen sorular.
// Soru kaydı hints '11:f:<id>': { k: konu, b?: nokta, c: doğru şık, s: işaretlenen şık, d: deneme adı, no: soru no, t: eklenme,
//   not?: öğrencinin notu, w, h: fotoğraf ölçüsü, m?: soru metni, o?: şıklar, yol?: adımlar, kt?: kontrol, n?: { şık: neden olmaz }, kural?, sy?: 1 işaretlenen şık fotoğrafta okunmuyor, iz?: [metin, şıklar, cevap, çözüm], dy?: 1 doğru yapıldı ama sorusu vardı }
// Yanlışın kendisi, sebebi ve tekrarı öteki sorularla aynı yerde durur (yanlis.js '11:y:', onbir.js '11:q:').
// Fotoğraflar IndexedDB'de, yalnız bu cihazda: '<id>' sorunun fotoğrafı, '<id>:s' sorunun şekli (işaretsiz).
import { Store } from './store.js';

const ON = '11:f:', yerel = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(globalThis.location?.hostname || '');
const URLS = new Map(); let acP = null;

function islem(mod, f) {
  return new Promise((ok, no) => {
    const r = indexedDB.open('tak-defter', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction('f', mod), x = f(t.objectStore('f')); t.oncomplete = () => { r.result.close(); ok(x?.result); }; t.onerror = t.onabort = () => { r.result.close(); no(t.error); }; };
  });
}
const ekle = (k, blob) => { if (URLS.has(k)) URL.revokeObjectURL(URLS.get(k)); URLS.set(k, URL.createObjectURL(blob)); };

// Fotoğraf adresleri bir kez hazırlanır. Depo açılamazsa (gizli pencere) kayıtlar fotoğrafsız görünür.
export const defterAc = () => acP ||= (async () => {
  try {
    const d = {}; await islem('readonly', (s) => { const r = s.openCursor(); r.onsuccess = () => { const c = r.result; if (c) { d[c.key] = c.value; c.continue(); } }; return r; });
    for (const [k, b] of Object.entries(d)) ekle(k, b);
  } catch (e) { console.warn('Defter fotoğrafları açılamadı', e); }
})();
export const defterUrl = (k) => URLS.get(k) || '';
export const defterKayit = () => Store.all('hints').filter(([id, d]) => id.startsWith(ON) && d?.k).map(([id, d]) => ({ id: id.slice(ON.length), ...d }));
export const defterYeniId = (k, ders) => `${/^b\d{3}$/.test(k) ? k + '~' : ders + '-'}f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export async function defterYaz(id, kayit, foto) {   // foto: { '': Blob, ':s'?: Blob }
  for (const [ek, b] of Object.entries(foto || {})) { await islem('readwrite', (s) => s.put(b, id + ek)); ekle(id + ek, b); }
  navigator.storage?.persist?.(); Store.put('hints', ON + id, kayit, { silent: true });
}
export async function defterSil(id) {
  for (const on of [ON, '11:y:', '11:q:']) Store.del('hints', on + id);
  await islem('readwrite', (s) => { s.delete(id); return s.delete(id + ':s'); }).catch(() => {});
  for (const k of [id, id + ':s']) { if (URLS.has(k)) URL.revokeObjectURL(URLS.get(k)); URLS.delete(k); }
}

// Fotoğrafı küçültür (uzun kenar 1600), istenirse 90 derece çevirir
export async function fotoHazirla(dosya, cevir = 0) {
  const r = await createImageBitmap(dosya, { imageOrientation: 'from-image' }), o = Math.min(1, 1600 / Math.max(r.width, r.height)), w = Math.round(r.width * o), h = Math.round(r.height * o), yan = cevir % 2;
  const c = document.createElement('canvas'); c.width = yan ? h : w; c.height = yan ? w : h;
  const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate((cevir * Math.PI) / 2); x.drawImage(r, -w / 2, -h / 2, w, h); r.close?.();
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82)); if (!blob) throw new Error('Fotoğraf okunamadı.');
  return { blob, w: c.width, h: c.height };
}

// ── Dosya: { app: 'tak-defter', v: 1, kayit: { id: { ...kayıt, sebep? } }, foto: { anahtar: dataURL } } ──
const veriUrl = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
export async function defterDisa(sebepOku) {
  const kayit = {}, foto = {};
  for (const { id, ...d } of defterKayit()) {
    const sebep = sebepOku(id); kayit[id] = { ...d, ...(sebep && { sebep }) };
    for (const k of [id, id + ':s']) if (URLS.has(k)) foto[k] = await veriUrl(await (await fetch(URLS.get(k))).blob());
  }
  return JSON.stringify({ app: 'tak-defter', v: 1, kayit, foto });
}
// Var olan soruda çözüm tazelenir, öğrencinin ilerlemesine dokunulmaz. yeni(id, kayıt): ilk kez gelen sorunun yanlış ve tekrar kaydını açar.
export async function defterIce(metin, konuVar, yeni) {
  let d; try { d = JSON.parse(metin); } catch { d = null; }
  if (d?.app !== 'tak-defter' || !d.kayit) throw new Error('Bu dosya bir yanlış defteri değil.');
  let n = 0, atla = 0;
  for (const [id, { sebep, ...r }] of Object.entries(d.kayit)) {
    if (!/^[a-z0-9~-]{4,60}$/i.test(id) || !konuVar(r.k)) { atla++; continue; }
    const foto = {}; for (const ek of ['', ':s']) { const u = d.foto?.[id + ek]; if (/^data:image\/(jpeg|png|webp);base64,/.test(u || '')) foto[ek] = await (await fetch(u)).blob(); }
    const ilk = !Store.get('hints', ON + id); await defterYaz(id, r, foto); if (ilk) { yeni(id, r, sebep); n++; }
  }
  return { n, atla, toplam: Object.keys(d.kayit).length };
}
// Bu bilgisayardaki sitede assets/meb/defter.json (git dışı) varsa ve yenilenmişse metnini verir
export async function defterKlasor() {
  if (!yerel) return null;
  try { const r = await fetch('assets/meb/defter.json', { cache: 'no-cache' }); return r.ok ? await r.text() : null; } catch { return null; }
}

// ── Analiz: ekrandan bağımsız, sayım. L: [{ id, k, ders, sebep, tur: 'yanlis' | 'bos', acik }] ──
export const KACAN = ['islem', 'okuma', 'tuzak', 'sure'], EKSIK = ['bilgi', 'yontem'];
export function analiz(L) {
  const say = (f) => { const m = new Map(); for (const x of L) { const a = f(x); if (a) m.set(a, (m.get(a) || 0) + 1); } return m; };
  const sebep = say((x) => x.sebep), top = (S) => S.reduce((a, s) => a + (sebep.get(s) || 0), 0);
  return { n: L.length, acik: L.filter((x) => x.acik).length, sebep, konu: say((x) => x.k), ders: say((x) => x.ders), kacan: top(KACAN), eksik: top(EKSIK), belirsiz: L.filter((x) => !x.sebep).length, net: L.reduce((a, x) => a + (x.tur === 'bos' ? 1 : 1.25), 0) };
}

// MEB paketi: ders kitaplarından kesilen şekiller ve sorular. Kitapların künyesi yayımlamayı yasakladığı için
// site deposunda yoktur. İki yerden okunur: bu bilgisayardaki sitede assets/meb/ klasörü, yayındaki sitede
// kullanıcının Ayarlar'dan kendi cihazına bir kez yüklediği paket dosyası (IndexedDB'de durur, hiçbir yere gitmez).
// Paket biçimi: 'TAKMEB1\n' + dizin boyu (4 bayt, küçük uçlu) + dizin JSON { surum, dosya: { yol: [başlangıç, boy] } } + dosyalar uç uca.
const IMZA = 'TAKMEB1\n', yerel = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(globalThis.location?.hostname || '');
const TUR = { json: 'application/json', webp: 'image/webp' };
let K = null, sozP = null;                            // K: { json(yol), url(yol), bilgi }

function db() {
  return new Promise((ok, no) => { const r = indexedDB.open('tak-meb', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
}
async function islem(mod, f) {
  const d = await db();
  try { return await new Promise((ok, no) => { const t = d.transaction('p', mod), r = f(t.objectStore('p')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); }
  finally { d.close(); }
}
// Dosyayı açar, dizini okur. Bozuk ya da yarım dosyada anlaşılır hata verir.
export async function paketAc(blob) {
  const bas = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  if (new TextDecoder().decode(bas.slice(0, 8)) !== IMZA) throw new Error('Bu dosya bir MEB paketi değil.');
  const boy = new DataView(bas.buffer).getUint32(8, true), sifir = 12 + boy, dz = JSON.parse(await blob.slice(12, sifir).text()), son = Math.max(0, ...Object.values(dz.dosya).map(([a, b]) => a + b));
  if (blob.size < sifir + son) throw new Error('Paket dosyası yarım kalmış, yeniden indir.');
  const url = new Map(), al = (yol) => { const x = dz.dosya[yol]; return x && blob.slice(sifir + x[0], sifir + x[0] + x[1], TUR[yol.split('.').pop()] || ''); };
  return {
    json: async (yol) => { const b = al(yol); return b ? JSON.parse(await b.text()) : null; },
    url: (yol) => { if (!url.has(yol)) { const b = al(yol); url.set(yol, b ? URL.createObjectURL(b) : ''); } return url.get(yol); },
    bilgi: { tur: 'paket', surum: dz.surum, boy: blob.size },
  };
}
const klasor = {
  json: (yol) => fetch('assets/meb/' + yol, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
  url: (yol) => 'assets/meb/' + yol, bilgi: { tur: 'klasor' },
};
// Bir kez bakılır; paket yoksa null. Hata olursa site paketsiz çalışmaya devam eder.
export function mebAc() {
  return sozP ||= (async () => {
    if (yerel && await klasor.json('konular.json')) return (K = klasor);
    try { const b = await islem('readonly', (s) => s.get('paket')); if (b) K = await paketAc(b); } catch (e) { console.warn('MEB paketi açılamadı', e); }
    return K;
  })();
}
export const mebVar = () => !!K;
export const mebBilgi = () => K?.bilgi || null;
export const mebUrl = (yol) => (K ? K.url(yol) : '');
export const mebJson = (yol) => mebAc().then((k) => (k ? k.json(yol) : null)).catch(() => null);
export async function mebYukle(dosya) {
  const k = await paketAc(dosya); await k.json('sorular.json');
  await islem('readwrite', (s) => s.put(dosya, 'paket')); navigator.storage?.persist?.(); K = k; sozP = Promise.resolve(k); return k.bilgi;
}
export async function mebSil() { await islem('readwrite', (s) => s.delete('paket')); K = null; sozP = null; }

// Yanlış deposu. 11. sınıf: soru başına bir belge, hints '11:y:<soru>'. 9–10: 'answers' içinden yalnız okunur, kopyalanmaz.
// 11 belgesi:
// { k: konu, tur: 'yanlis'|'bos' (son hata), ny, nb: toplam yanlış ve boş, s: son işaretlenen şık, t: son hata,
//   sebep?: SEBEP anahtarı, kap?: başka bir gün doğru yapıldığı an, q?: [metin, şıklar, cevap, çözüm], b?: beceri }
// q ve b yalnız üreteç sorusunda durur; ötekilerin metni ve becerisi sinif11.json'dadır.
import { Store } from './store.js';
import { today0 } from './util.js';

const ON = '11:y:';
const SINIR = 4096;   // bayt. Bulutta belge sınırı 65536; üreteç sorusu bugün en çok ~330 bayt
const govde = (q) => {
  const g = [q.s, q.o, q.c, q.z];
  if (new TextEncoder().encode(JSON.stringify(g)).length <= SINIR) return g;
  console.warn('Soru metni sınırı aşıyor, yalnız sayaç yazıldı', q.id); return null;
};

// r: 'D' doğru, 'Y' yanlış, 'B' boş. Kayıt kapandı mı (ya da hiç yok mu) onu döndürür.
export function yanlisIsle(q, konu, r, s) {
  const id = ON + q.id, p = Store.get('hints', id);
  if (r === 'D') {
    if (!p || p.kap) return true;
    if (p.t >= today0()) return false;          // çözümü bugün gördü, öğrendiğini göstermez
    Store.put('hints', id, { ...p, kap: Date.now() }, { silent: true }); return true;
  }
  const g = q.uret ? p?.q || govde(q) : null;
  Store.put('hints', id, { k: konu, tur: r === 'B' ? 'bos' : 'yanlis', ny: (p?.ny || 0) + (r === 'Y'), nb: (p?.nb || 0) + (r === 'B'), s: s || null, t: Date.now(), ...(p?.sebep && { sebep: p.sebep }), ...(g && { q: g }), ...(q.uret && q.b && { b: q.b }) }, { silent: true });
  return false;
}

export const sebepOku = (id) => Store.get('hints', ON + id)?.sebep || null;
// Aynı sebebe ikinci dokunuş seçimi kaldırır. Son durumu döndürür.
export function sebepSec(id, sebep) {
  const { sebep: eski, ...p } = Store.get('hints', ON + id) || {}; if (!p.t) return null;
  const yeni = eski === sebep ? null : sebep;
  Store.put('hints', ON + id, { ...p, ...(yeni && { sebep: yeni }) }, { silent: true }); return yeni;
}

// İki kaynağın ortak görünümü: [{ id, kaynak, konu, tur, sebep, t, acik }]
export const tumYanlislar = () => [
  ...Store.all('hints').filter(([id, d]) => id.startsWith(ON) && d?.tur).map(([id, d]) => ({ id: id.slice(ON.length), kaynak: '11', konu: d.k, tur: d.tur, sebep: d.sebep || null, t: d.t, acik: !d.kap })),
  ...Store.all('answers').filter(([, a]) => a?.r === 'Y' || a?.r === 'B').map(([id, a]) => ({ id, kaynak: '9-10', konu: id.split('.')[0], tur: a.r === 'B' ? 'bos' : 'yanlis', sebep: a.sebep || null, t: a.t, acik: true })),
];

// Saklanan üreteç soruları: [{ q, k: konu kimliği, acik }]
export const uretecYanlislari = () => Store.all('hints').filter(([id, d]) => id.startsWith(ON) && d?.q?.[1]?.length === 5)
  .map(([id, d]) => ({ q: { id: id.slice(ON.length), s: d.q[0], o: d.q[1], c: d.q[2], z: d.q[3], b: d.b, uret: 1 }, k: d.k, acik: !d.kap }));

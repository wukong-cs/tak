// 11. sınıf yanlış deposu. Soru başına bir belge: hints '11:y:<soru>'
// { k: konu, tur: 'yanlis'|'bos' (son hata), ny, nb: toplam yanlış ve boş, s: son işaretlenen şık, t: son hata,
//   kap?: başka bir gün doğru yapıldığı an, q?: [metin, şıklar, cevap, çözüm] }
// q yalnız üreteç sorusunda durur; ötekilerin metni sinif11.json'dadır.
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
  Store.put('hints', id, { k: konu, tur: r === 'B' ? 'bos' : 'yanlis', ny: (p?.ny || 0) + (r === 'Y'), nb: (p?.nb || 0) + (r === 'B'), s: s || null, t: Date.now(), ...(g && { q: g }) }, { silent: true });
  return false;
}

// Saklanan üreteç soruları: [{ q, k: konu kimliği, acik }]
export const uretecYanlislari = () => Store.all('hints').filter(([id, d]) => id.startsWith(ON) && d?.q?.[1]?.length === 5)
  .map(([id, d]) => ({ q: { id: id.slice(ON.length), s: d.q[0], o: d.q[1], c: d.q[2], z: d.q[3], uret: 1 }, k: d.k, acik: !d.kap }));

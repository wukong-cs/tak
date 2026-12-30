// Nokta: öğrencinin takılabileceği tek bir beceri. Durumu cevap kayıtlarından okunur, ayrıca saklanmaz.
// soru: { id, b: nokta, k: konu, ders, meb: MEB sorusu mu }, kayit(id): '11:q:' belgesi, acik: açık yanlışı ya da boşu olan noktalar

// → Map nokta → { b, k, ders, n: soru, gor: çözülen, t: son çözüm, durum: 'eksik' | 'saglam' | 'yok' }
export function noktalar(sorular, kayit, acik) {
  const M = new Map();
  for (const q of sorular) {
    if (!q.b) continue;
    const n = M.get(q.b) || { b: q.b, k: q.k, ders: q.ders, n: 0, gor: 0, D: 0, t: 0 }, r = kayit(q.id);
    n.n++; if (r?.r) { n.gor++; n.t = Math.max(n.t, r.t || 0); if (r.r === 'D') n.D++; }
    M.set(q.b, n);
  }
  for (const n of M.values()) n.durum = acik.has(n.b) || n.gor > n.D ? 'eksik' : n.D ? 'saglam' : 'yok';
  return M;
}

const karis = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Anahtara göre sırayla dağıtır: aynı dersten, aynı konudan iki soru üst üste gelmesin
const dagit = (a, ...ks) => {
  if (!ks.length) return a;
  const [k, ...kalan] = ks, g = new Map(); for (const x of a) g.set(k(x), [...(g.get(k(x)) || []), x]);
  const L = [...g.values()].map((x) => dagit(x, ...kalan)), o = []; for (let i = 0; L.some((x) => i < x.length); i++) for (const x of L) if (i < x.length) o.push(x[i]); return o;
};

// Eksik taraması: her noktadan bir soru. Önce hiç bakılmamış noktalar, sonra eksikler, en son sağlamlar (en eskiden).
// Noktanın sorusu: çözülmemiş MEB sorusu, çözülmemiş başka soru, yanlış yapılmış soru, en eski çözülen.
export function tara(sorular, kayit, acik, adet, rnd = Math.random) {
  const M = noktalar(sorular, kayit, acik), by = new Map(); for (const q of sorular) if (q.b) by.set(q.b, [...(by.get(q.b) || []), q]);
  const puan = (q) => { const r = kayit(q.id); return !r?.r ? (q.meb ? 0 : 1) : r.r !== 'D' ? 2 : 3 + (r.t || 0) / 1e14; };
  const grup = (d) => { const L = [...M.values()].filter((n) => n.durum === d); return d === 'saglam' ? L.sort((a, b) => a.t - b.t) : dagit(karis(L, rnd), (n) => n.ders, (n) => n.k); };
  return [...grup('yok'), ...grup('eksik'), ...grup('saglam')].slice(0, adet).map((n) => karis(by.get(n.b), rnd).sort((a, b) => puan(a) - puan(b))[0].id);
}

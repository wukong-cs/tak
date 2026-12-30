// Yazılı hazırlığının hesabı: senaryo tablosundan konu sırası, gün gün plan, prova sorusu seçimi. Ekran ve kayıt yok.
// Veri data/yazili.json: ders: { gun, toplam: [senaryo başına soru], cikti: [{ kod, ad, s: [senaryo başına soru], k: [konular] }] }. sen: senaryo sırası, bilinmiyorsa null.
const GUN = 864e5;
export const gunNo = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / GUN);
export const gunAdi = (n) => new Date(n * GUN).toISOString().slice(0, 10);

// Ders saatine göre iki tablosu olan ders (Coğrafya): seçilen tür, seçilmemişse ilki
export const ac = (d, tur) => (d.tur ? { gun: d.gun, ...(d.tur[tur] || Object.values(d.tur)[0]) } : d);

const pay = (s, sen) => (sen == null ? { kac: s.filter(Boolean).length, p: s.filter(Boolean).length / s.length, n: s.reduce((a, b) => a + b, 0) / s.length } : { kac: +!!s[sen], p: +!!s[sen], n: s[sen] });
// Öğrenme çıktıları, çıkma olasılığına göre. Seçili senaryoda sorusu olmayan düşer.
export const satirlar = (d, sen) => d.cikti.map((c, i) => ({ ...c, i, ...pay(c.s, sen) })).filter((c) => c.n).sort((a, b) => b.p - a.p || b.n - a.n || a.i - b.i);
// Aynısı konu başına: bir konu birden çok çıktıyı taşıyabilir
export function konuSirasi(d, sen) {
  const M = new Map();
  for (const c of d.cikti) for (const k of c.k || []) { const x = M.get(k) || { k, s: c.s.map(() => 0) }; x.s = x.s.map((v, i) => v + c.s[i]); M.set(k, x); }
  return [...M.values()].map((x) => ({ k: x.k, s: x.s, ...pay(x.s, sen) })).filter((x) => x.n).sort((a, b) => b.p - a.p || b.n - a.n);
}

// isler: [{ k, ders, son: sınav günü, p }], sinav: [[gün, [ders]]], kap(gün): o gün kaç konu, dolu: çalışılamayan günler.
// Prova sınavdan önceki üç günden, provası en az olan boş güne konur; günde en çok iki. Konu kadar yer tutar.
// Yer yetmezse en az çıkan konu düşer. Yakın sınavın konuları önce, aynı sınavda çok çıkan konu önce gelir.
export function planla({ isler, sinav, bugun, kap, dolu = new Set(), provali = () => true }) {
  const S = sinav.filter(([g]) => g >= bugun).sort((a, b) => a[0].localeCompare(b[0])); if (!S.length) return { gunler: [], sigmayan: [], provasiz: [] };
  const b = gunNo(bugun), G = []; for (let n = b; n <= gunNo(S.at(-1)[0]); n++) { const gun = gunAdi(n); G.push({ gun, is: [], prova: [], sinav: S.find(([g]) => g === gun)?.[1] || [], dolu: dolu.has(gun) }); }
  const provasiz = [];
  for (const [g, D] of S) for (const d of D.filter(provali)) {
    const i = gunNo(g) - b, A = G.slice(Math.max(0, i - 3), i).filter((x) => !x.dolu && x.prova.length < 2).sort((x, y) => x.prova.length - y.prova.length || gunNo(y.gun) - gunNo(x.gun));
    if (A[0]) A[0].prova.push(d); else if (i > 0) provasiz.push(d);
  }
  const yer = (g) => (g.dolu ? 0 : Math.max(0, kap(g.gun) - g.prova.length)); let L = isler.filter((x) => x.son > bugun); const at = [];
  for (const [g] of S) {
    const bos = G.filter((x) => x.gun < g).reduce((a, x) => a + yer(x), 0);
    for (;;) { const D = L.filter((x) => x.son <= g); if (D.length <= bos) break; const z = D.reduce((a, x) => (x.p < a.p || (x.p === a.p && x.son >= a.son) ? x : a)); L = L.filter((x) => x !== z); at.push(z); }
  }
  // Sondan başa doldurulur: böylece hiçbir konu kendi sınavından sonraya kalmaz
  for (const g of [...G].reverse()) for (let n = yer(g); n > 0; n--) {
    const D = L.filter((x) => x.son > g.gun); if (!D.length) break;
    const z = D.reduce((a, x) => (x.son > a.son || (x.son === a.son && x.p <= a.p) ? x : a)); L = L.filter((x) => x !== z); g.is.unshift(z);
  }
  // Sınavdan önceki günler boş kaldıysa işler başa çekilir, boşluk sona kalır
  const D = G.flatMap((g) => g.is); for (const g of G) g.is = []; let i = 0;
  for (const g of G) for (let n = yer(g); n > 0 && i < D.length && D[i].son > g.gun; n--) g.is.push(D[i++]);
  return { gunler: G, sigmayan: at.sort((x, y) => y.p - x.p), provasiz };
}

const karis = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Prova kâğıdı: senaryodaki soru dağılımı. havuz: [{ id, kod?, k }]; önce o çıktının sorusu, yetmezse aynı konudan; görülmemişler öne. Senaryo bilinmiyorsa biri çekilir.
export function provaSec(d, sen, havuz, gorulen, rnd = Math.random) {
  if (sen == null) sen = Math.floor(rnd() * d.toplam.length);
  const al = new Set(), L = [], H = karis(havuz, rnd).sort((a, b) => gorulen.has(a.id) - gorulen.has(b.id));
  const ek = (c, n, uy) => { for (const q of H) { if (!n) break; if (al.has(q.id) || !uy(q)) continue; al.add(q.id); L.push({ ...q, c }); n--; } return n; };
  const kalan = d.cikti.map((c) => [c, ek(c, c.s[sen], (q) => q.kod === c.kod)]);
  for (const [c, n] of kalan) { const r = ek(c, n, (q) => !q.kod && (c.k || []).includes(q.k)); if (r) ek(c, r, (q) => (c.k || []).includes(q.k)); }
  return L.sort((a, b) => d.cikti.indexOf(a.c) - d.cikti.indexOf(b.c)).map(({ c, ...q }) => ({ ...q, kod: q.kod || c.kod }));
}
// Tekrar yükünün sınırı. Yazılı döneminde yalnız önündeki 3 günde yazılısı olan dersler, günde en çok 10 soru; dönem dışında günde 15. En çok geciken önce.
// L: [{ ders, v: vade }], yapilan: bugün yapılmış tekrar
export function tekrarSec(L, { bugun, sinav, yapilan = 0 }) {
  const b = gunNo(bugun), G = sinav.filter(([g]) => g >= bugun).sort((x, y) => x[0].localeCompare(y[0])), donem = !!G.length && gunNo(G[0][0]) - b <= 14;
  const D = new Set(G.filter(([g]) => gunNo(g) - b <= 3).flatMap(([, d]) => d)), H = L.filter((x) => !donem || D.has(x.ders)).sort((x, y) => x.v - y.v);
  return { L: H.slice(0, Math.max(0, (donem ? 10 : 15) - yapilan)), donem };
}
// İkinci dokunuş: dersi biten konudan kısa bir açık uçlu soru. Sınava 4 gün ve fazlası varsa 2 gün sonra, 2-3 gün varsa ertesi gün; sınavı olmayan konuda 7 gün sonra.
// L: [{ k, ders, bit: dersin bittiği gün, son: sınav günü ya da null, h: { n, s, gec, bitti, t } }], acik(ders): hiç açılmamış konusu var mı. Günde en çok 2, aynı dersten 1.
export function hatirlat(L, { bugun, acik = () => false }) {
  const b = gunNo(bugun), vade = (x) => { if (x.h?.bitti) return 0; if (x.h?.s) return gunNo(x.h.s); const g = gunNo(x.bit); if (!x.son) return g + 7; const f = gunNo(x.son) - g; return f >= 4 ? g + 2 : f >= 2 ? g + 1 : 0; };
  const hafta = L.filter((x) => !x.son && x.h?.t && b - gunNo(x.h.t) < 7).length, al = []; let serbest = Math.max(0, 3 - hafta);
  const A = L.map((x) => ({ ...x, v: vade(x) })).filter((x) => x.v && x.v <= b && (!x.son || (bugun < x.son && !(gunNo(x.son) - b <= 2 && acik(x.ders))))).sort((x, y) => (x.son || '9').localeCompare(y.son || '9') || x.v - y.v);
  for (const x of A) { if (al.length === 2) break; if (al.some((y) => y.ders === x.ders) || (!x.son && !serbest--)) continue; al.push(x); }
  return al;
}
// Dokunuşun sonucu: 'tam' biter; 'eksik' sınavdan önce bir kez daha gelir; 'gec' bir gün erteler, ikincisinde silinir
export function hatirlaSonuc(h, r, { bugun, son }) {
  const y = { ...h, t: bugun }, yarin = gunAdi(gunNo(bugun) + 1), sigar = !son || yarin < son;
  if (r === 'gec') { y.gec = (h?.gec || 0) + 1; if (y.gec > 1 || !sigar) y.bitti = 1; else y.s = yarin; return y; }
  y.n = (h?.n || 0) + 1; if (r === 'tam' || y.n > 1 || !sigar) y.bitti = 1; else y.s = yarin; return y;
}
// [[alınan, puan]] → 100 üzerinden
export const yuzluk = (L) => { const t = L.reduce((a, [, p]) => a + p, 0); return t ? Math.round((100 * L.reduce((a, [x]) => a + x, 0)) / t) : 0; };

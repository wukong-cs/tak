// Statik veri: kitap1.json (QR ile basılı 3.507 soru — biçimi değişmez) + bölüm meta + video + konu özeti
export const D = { kitap: null, meta: null, videos: null, ozet: null, ch: new Map(), q: new Map(), dersler: [] };

const j = (p) => fetch(p, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); });

// Ders rengi temaya göre değişsin diye sabit renk yerine CSS değişkeni (app.css)
const RENK = { '#C8323A': 'var(--mat)', '#2577A8': 'var(--geo)', '#248F68': 'var(--fen)', '#C96B2B': 'var(--ts)' };
export async function loadCore() {
  const [kitap, meta] = await Promise.all([j('data/kitap1.json'), j('data/bolum_meta.json')]);
  D.kitap = kitap; D.meta = meta; D.dersler = meta.dersler;
  for (const d of D.dersler) d.renk = RENK[d.renk] || d.renk;
  for (const b of kitap.bolumler) {
    const m = meta.bolumler[b.no] || {};
    const ders = meta.dersler.find(d => d.key === m.ders) || meta.dersler[Math.floor(b.no / 100) - 1];
    const ch = { ...m, no: b.no, sira: b.sira, baslik: b.baslik, sorular: b.sorular, dersObj: ders, renk: ders.renk };
    ch.testNos = [...new Set(b.sorular.map(s => s.test))];
    D.ch.set(b.no, ch);
    for (const s of b.sorular) D.q.set(qKey(b.no, s.id), { ch, s });
  }
}
let vp, op, kp, sp, np;
export function loadS11() { return sp ||= j('data/sinif11.json').catch(() => { sp = null; return { konular: [] }; }); }
export function loadNokta() { return np ||= j('data/nokta.json').catch(() => ({})); }
export function loadK11() { return kp ||= j('data/konu_11.json').catch(() => ({ dersler: {} })); }
export function loadVideos() { return vp ||= j('data/videos.json').then(v => (D.videos = v)).catch(() => (D.videos = { bolumler: {} })); }
export function loadOzet() { return op ||= j('data/konu_ozet.json').then(v => (D.ozet = v)).catch(() => (D.ozet = { bolumler: {} })); }

export const qKey = (no, id) => `b${no}.${id}`;
export const validKey = (k) => /^b[1-4]\d{2}\.S\d+$/.test(k) && D.q.has(k);
export const grupKisa = { mat: 'MAT', geo: 'GEO', fiz: 'FİZ', kim: 'KİM', bio: 'BİY', tr: 'TR', cog: 'COĞ', tar: 'TAR', fel: 'FEL' };

// TYT / AYT oturum yapısı (net = D − Y/4)
export const DENEME = {
  TYT: [
    { ad: 'Türkçe', alt: [['tr', 'Türkçe', 40]] },
    { ad: 'Sosyal Bilimler', alt: [['tar', 'Tarih', 5], ['cog', 'Coğrafya', 5], ['fel', 'Felsefe', 5], ['din', 'Din Kültürü', 5]] },
    { ad: 'Temel Matematik', alt: [['mat', 'Matematik', 40]] },
    { ad: 'Fen Bilimleri', alt: [['fiz', 'Fizik', 7], ['kim', 'Kimya', 7], ['bio', 'Biyoloji', 6]] },
  ],
  AYT: [
    { ad: 'Matematik', alt: [['mat', 'Matematik', 40]] },
    { ad: 'Fen Bilimleri', alt: [['fiz', 'Fizik', 14], ['kim', 'Kimya', 13], ['bio', 'Biyoloji', 13]] },
    { ad: 'Edebiyat – Sosyal 1', alt: [['ede', 'Edebiyat', 24], ['tar1', 'Tarih-1', 10], ['cog1', 'Coğrafya-1', 6]] },
    { ad: 'Sosyal Bilimler 2', alt: [['tar2', 'Tarih-2', 11], ['cog2', 'Coğrafya-2', 11], ['felg', 'Felsefe Grubu', 12], ['din', 'Din Kültürü', 6]] },
  ],
};
export function denemeNet(d) {
  let net = 0, soru = 0; const ders = {};
  for (const sec of DENEME[d.tur]) for (const [k, ad, n] of sec.alt) {
    const r = d.ders?.[k]; if (!r) continue;
    const dn = (+r.d || 0) - (+r.y || 0) / 4;
    ders[k] = { ad, n, net: dn }; net += dn; soru += n;
  }
  return { net, soru, ders };
}

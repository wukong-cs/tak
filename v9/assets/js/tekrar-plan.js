// Tekrar takvimi: 9–10 ve 11. sınıfın bütün tarih hesabı burada.
// FSRS-6, günlük aralık (vendor/ts-fsrs-6.0.1.mjs). Kütüphane yüklenmezse eski 1-3-7-21 merdiveni.
//
// Kayıt: { a: aşama 0–3 (4 = bitti), v: vade, gün başı ms (0 = listede değil),
//          f?: [kalıcılık, zorluk, son tekrar günü ms, tekrar, unutma, f'nin yazıldığı vade] }
// a ve v eski sürümün okuduğu alanlardır, hep birlikte yazılır. f'nin son elemanı v ile tutmuyorsa kaydı
// eski sürüm ilerletmiştir: f bayattır, kart a ve v'den yeniden kurulur.
import { addDays, today0, DAY } from './util.js';

export const ARAL = [1, 3, 7, 21];
const YKS = '2028-06-17';                          // tahmini
let F = null;                                      // { s: planlayıcı, R: Rating }

export async function hazirla() {
  if (F) return true;
  try {
    const { DefaultScheduler, Rating, State } = await import('./vendor/ts-fsrs-6.0.1.mjs');
    // Sürüm açıkça sabit: varsayılan FSRS-7 aynı gün içinde tekrar ister
    F = { R: Rating, S: State, s: await DefaultScheduler({ version: 'FSRS-6', desiredRetention: 0.9, enableShortTerm: false, enableFuzz: false }) };
  } catch (e) { console.warn('FSRS yüklenemedi, 1-3-7-21 kullanılıyor', e); }
  return !!F;
}

export const vakti = (v) => !!v && v <= today0();

// Sınır yalnız YKS 2028. Asistan'daki tarih 2028 içindeyse o; okul yazılısı gibi yakın bir tarih takvimi sıkıştırmaz.
const yksGunu = (sinav) => new Date((/^2028-\d\d-\d\d$/.test(sinav) ? sinav : YKS) + 'T00:00:00').getTime();
const asamaOf = (gun) => (gun < 3 ? 0 : gun < 7 ? 1 : gun < 21 ? 2 : 3);
const ogle = (gun) => new Date(gun + DAY / 2);     // gün farkı hep tam sayı çıksın

function kart({ a, v, f }, bugun) {
  const { s, R, S } = F, yeni = s.newCard({ now: ogle(bugun) });
  const kur = (stability, difficulty, son, reps, lapses) => ({ ...yeni, stability, difficulty, state: S.Review, scheduleStatus: 'review', reps, lapses,
    lastReviewAt: ogle(son), dueAt: ogle(v || bugun), scheduledDays: Math.max(0, Math.round(((v || bugun) - son) / DAY)) });
  if (Array.isArray(f) && f.length === 6 && f.every(Number.isFinite) && f[0] > 0 && f[1] > 0 && f[5] === (v || 0)) return kur(...f);
  if (!v) return yeni;
  const g = ARAL[a] || 1, ilk = s.review({ card: yeni, grade: R.Again, now: ogle(bugun) }).card;
  return kur(g, ilk.difficulty, v - g * DAY, (a || 0) + 1, 0);
}

// not: 'yanlis' (yanlış, boş, yapamadım) | 'zor' (Zorlandım) | 'normal'
export function ilerlet(k, not, sinav) {
  const bugun = today0(), yks = yksGunu(sinav); let gun, f;
  if (F) {
    const { s, R } = F, c = s.review({ card: kart(k, bugun), grade: { yanlis: R.Again, zor: R.Hard, normal: R.Good }[not], now: ogle(bugun) }).card;
    gun = Math.max(1, Math.round(c.scheduledDays)); f = [+c.stability.toFixed(4), +c.difficulty.toFixed(4), bugun, c.reps, c.lapses];
  } else {
    const a = k.v ? k.a || 0 : -1, y = not === 'normal' ? a + 1 : Math.max(0, a);
    gun = ARAL[y] || 0;
  }
  if (not === 'yanlis') gun = 1;
  const v = gun && addDays(gun);
  // Sıradaki tekrar sınavı aşıyorsa soru biter: o güne kadar unutulması beklenmiyor, sınav arifesine de yığılmaz
  if (!gun || (not !== 'yanlis' && bugun < yks && v >= yks)) return { a: ARAL.length, v: 0, f: f && [...f, 0], gun: 0, bitti: true };
  return { a: asamaOf(gun), v, f: f && [...f, v], gun, bitti: false };
}

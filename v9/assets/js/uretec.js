// Sınırsız mod: sayıları her seferinde değişen sorular. Cevap ve çeldiriciler kodla hesaplanır.
// Her üreteç { k: konu kimliği, b: beceri anahtarı (icerik/beceri.txt), y: () => ({ s, d: doğru değer, x: [tipik hatalı değerler], z, a: adım }) } biçimindedir.
const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const sec = (a) => a[r(0, a.length - 1)];
const f = (x) => String(Math.round(x * 1e6) / 1e6).replace('.', ',');       // düz metin sayı
const t = (x) => f(x).replace(',', '{,}');                                   // TeX içinde sayı
const UC = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]];

export const URETEC = [
  { k: 'mat-1', b: 'bso', y() { const a = r(5, 12), c = r(4, 11), b = r(1, 4), d = r(1, 4), n = a + b + c + d; if (n % 5 && n % 4) return this.y();
    return { s: `Bir serpme diyagramında ortalama eksenlerinin ayırdığı bölgelerdeki nokta sayıları sırasıyla 1. bölge: ${a}, 2. bölge: ${b}, 3. bölge: ${c}, 4. bölge: ${d}. BSO kaçtır?`, d: (a + c - b - d) / n, x: [(a + b - c - d) / n, (a + c) / n, (b + d) / n, (a - c) / n], a: 0.1, z: `$\\dfrac{(${a}+${c})-(${b}+${d})}{${n}}=${t((a + c - b - d) / n)}$` }; } },
  { k: 'mat-2', b: 'komsu-aciortay', y() { const c = 2 * r(35, 60), d = 2 * r(35, 60);
    return { s: `$ABCD$ dörtgeninde $m(\\widehat{C})=${c}^\\circ$ ve $m(\\widehat{D})=${d}^\\circ$ olarak veriliyor. $A$ ve $B$ açılarının iç açıortayları $E$ noktasında kesiştiğine göre $m(\\widehat{AEB})$ kaç derecedir?`, d: (c + d) / 2, x: [180 - (c + d) / 2, Math.abs(c - d) / 2, 360 - c - d], a: 5, z: `Diğer iki açının toplamının yarısı: $\\frac{${c}+${d}}{2}=${(c + d) / 2}^\\circ$` }; } },
  { k: 'mat-2', b: 'kosegen-sinus-alan', y() { const e = 2 * r(4, 10), g = 2 * r(3, 9), A = e * g / 4;
    return { s: `Köşegen uzunlukları ${e} cm ve ${g} cm, köşegenleri arasındaki açı $30^\\circ$ olan dışbükey dörtgenin alanı kaç cm²'dir?`, d: A, x: [2 * A, 4 * A, A / 2, e + g], a: 3, z: `$\\frac12\\cdot${e}\\cdot${g}\\cdot\\sin30^\\circ=${t(A)}$` }; } },
  { k: 'mat-3', b: 'yamuk-yukseklik', y() { const [p, h, y] = sec(UC), c = r(3, 9), a = c + 2 * p, A = (a + c) * h / 2;
    return { s: `Taban uzunlukları ${a} cm ve ${c} cm, yan kenarlarının her biri ${y} cm olan ikizkenar yamuğun alanı kaç cm²'dir?`, d: A, x: [(a + c) * y / 2, a * h, c * h, 2 * A], a: h, z: `$\\frac{${a}-${c}}{2}=${p}$, $h=\\sqrt{${y}^2-${p}^2}=${h}$. Alan $\\frac{(${a}+${c})\\cdot${h}}{2}=${t(A)}$` }; } },
  { k: 'mat-3', b: 'yamuk-kosegen-alan', y() { const m = r(1, 5), n = m + r(1, 4), A = (m + n) ** 2;
    return { s: `$ABCD$ yamuğunda $AB\\parallel DC$ ve köşegenler $E$ noktasında kesişiyor. $A(DEC)=${m * m}$ cm² ve $A(AEB)=${n * n}$ cm² ise yamuğun alanı kaç cm²'dir?`, d: A, x: [m * m + n * n, m * m + n * n + m * n, 2 * (m * m + n * n), A + m * n], a: 2, z: `Yan üçgenlerin her biri $\\sqrt{${m * m}\\cdot${n * n}}=${m * n}$. Toplam $${m * m}+${n * n}+2\\cdot${m * n}=${A}$` }; } },
  { k: 'mat-4', b: 'eskenar-kosegen', y() { const [p, q, c] = sec(UC);
    return { s: `Köşegen uzunlukları ${2 * p} cm ve ${2 * q} cm olan eşkenar dörtgenin çevresi kaç cm'dir?`, d: 4 * c, x: [2 * (p + q), 4 * (p + q), 2 * p * q, 2 * c], a: 4, z: `Yarım köşegenler $${p}$ ve $${q}$, kenar $${c}$. Çevre $4\\cdot${c}=${4 * c}$` }; } },
  { k: 'mat-4', b: 'paralelkenar-aciortay', y() { const b = r(5, 10), a = b + r(2, 9);
    return { s: `$ABCD$ paralelkenarında $|AB|=${a}$ ve $|AD|=${b}$ birimdir. $A$ açısının iç açıortayı $[DC]$ kenarını $E$ noktasında kesiyorsa $|EC|$ kaç birimdir?`, d: a - b, x: [b, a / 2, a, a - b + 2], a: 1, z: `$|DE|=|AD|=${b}$ olur (ikizkenar üçgen). $|EC|=${a}-${b}=${a - b}$` }; } },
  { k: 'mat-5', b: 'cokgen-kenar-sayisi', y() { const n = sec([9, 10, 12, 15, 18, 20, 24, 30, 36]), i = 180 - 360 / n;
    return { s: `Bir iç açısının ölçüsü $${i}^\\circ$ olan düzgün çokgenin toplam kaç köşegeni vardır?`, d: n * (n - 3) / 2, x: [n - 3, n, n * (n - 3), n * (n - 1) / 2], a: n, z: `Dış açı $${360 / n}^\\circ$, $n=${n}$. Köşegen $\\frac{${n}\\cdot${n - 3}}{2}=${n * (n - 3) / 2}$` }; } },
  { k: 'mat-5', b: 'cokgen-kenar-sayisi', y() { const n = r(6, 14);
    return { s: `İç açılarının ölçüleri toplamı $${(n - 2) * 180}^\\circ$ olan dışbükey çokgenin bir köşesinden kaç köşegen çizilebilir?`, d: n - 3, x: [n, n - 2, n * (n - 3) / 2, n - 1], a: 1, z: `$n-2=${n - 2}$, $n=${n}$. Bir köşeden $n-3=${n - 3}$ köşegen çizilir.` }; } },
  { k: 'mat-6', b: 'donme-dis-aci', y() { const n = sec([5, 6, 8, 9, 10, 12, 15, 18]), m = r(3, 9);
    return { s: `Bir robot ${m} m ilerleyip $${360 / n}^\\circ$ sola dönüyor ve bunu tekrarlıyor. Başladığı noktaya ilk kez döndüğünde kaç metre yol almış olur?`, d: n * m, x: [(n - 1) * m, (n + 1) * m, 360 / n, n * m / 2], a: m, z: `Dönme açısı dış açıdır: $n=${n}$. Yol $${n}\\cdot${m}=${n * m}$ m` }; } },
  { k: 'mat-7', b: 'trig-goruntu', y() { const k = r(2, 6), s = r(-3, 5);
    return { s: `$f(x)=${k}\\sin(${r(2, 5)}x)${s < 0 ? s : '+' + s}$ fonksiyonunun görüntü kümesinde kaç tam sayı vardır?`, d: 2 * k + 1, x: [2 * k, k + s, k, 2 * k + 2], a: 1, z: `Görüntü kümesi $[${s - k},${s + k}]$; tam sayı sayısı $2\\cdot${k}+1=${2 * k + 1}$` }; } },
  { k: 'fiz-1', b: 'dusme-yukseklik', y() { const n = r(2, 7);
    return { s: `Sürtünmesiz ortamda serbest bırakılan bir cisim yere ${10 * n} m/s süratle çarpıyor. Cisim kaç m yükseklikten bırakılmıştır? ($g=10$ m/s²)`, d: 5 * n * n, x: [10 * n * n, 10 * n, 5 * n, 5 * (n - 1) ** 2 || 3], a: 5, z: `$t=${n}$ s, $h=5\\cdot${n}^2=${5 * n * n}$ m` }; } },
  { k: 'fiz-1', b: 'son-saniye', y() { const n = r(3, 8);
    return { s: `Serbest bırakılan bir cisim, yere çarpmadan önceki **son 1 saniyede** ${10 * n - 5} m yol alıyor. Cismin bırakıldığı yükseklik kaç m'dir? ($g=10$ m/s², sürtünme yok)`, d: 5 * n * n, x: [5 * (n - 1) ** 2, 5 * (n + 1) ** 2, 10 * n - 5, 10 * n * n], a: 10, z: `$t$. saniyede alınan yol $10t-5=${10 * n - 5}$, $t=${n}$ s. $h=5\\cdot${n}^2=${5 * n * n}$ m` }; } },
  { k: 'fiz-2', b: 'yatay-atis-menzil', y() { const n = r(2, 6), v = 5 * r(2, 9);
    return { s: `${5 * n * n} m yükseklikten yatay ${v} m/s süratle atılan cisim, atıldığı noktanın düşeyinden kaç m uzağa düşer? ($g=10$ m/s²)`, d: v * n, x: [v * 2 * n, v * n / 2, 5 * n * n, v * (n + 1)], a: v, z: `$${5 * n * n}=5t^2$, $t=${n}$ s. $x=${v}\\cdot${n}=${v * n}$ m` }; } },
  { k: 'fiz-2', b: 'egik-atis', y() { const v = 10 * r(3, 10), A = sec([[37, 0.6, 0.8], [53, 0.8, 0.6]]), vy = v * A[1], vx = v * A[2];
    return { s: `Yerden yatayla $${A[0]}^\\circ$ açıyla ${v} m/s süratle atılan cisim en çok kaç m yükselir? ($\\sin${A[0]}^\\circ=${t(A[1])}$, $g=10$ m/s²)`, d: vy * vy / 20, x: [vx * vx / 20, vy * vy / 10, v * v / 20, vy * 2], a: 5, z: `$v_{0y}=${t(vy)}$ m/s, $h=\\frac{${t(vy)}^2}{20}=${t(vy * vy / 20)}$ m` }; } },
  { k: 'fiz-3', b: 'temas-kuvveti', y() { const a = r(2, 6), m = r(1, 5), n = r(1, 6), F = a * (m + n);
    return { s: `Sürtünmesiz yatay düzlemde yan yana duran ${m} kg'lık K ve ${n} kg'lık L cisimleri, K'ye uygulanan yatay ${F} N kuvvetle birlikte hareket ediyor. K'nin L'ye uyguladığı kuvvet kaç N'dur?`, d: n * a, x: [m * a, F, F / 2, a], a: a, z: `$a=\\frac{${F}}{${m + n}}=${a}$ m/s². L'yi iten kuvvet $${n}\\cdot${a}=${n * a}$ N` }; } },
  { k: 'fiz-3', b: 'asansor', y() { const m = 10 * r(4, 9), a = r(1, 4), y = sec([1, -1]);
    return { s: `${m} kg kütleli bir kişi, ${a} m/s² ivmeyle ${y > 0 ? 'yukarı yönde hızlanan' : 'aşağı yönde hızlanan'} asansördeki baskülün üzerindedir. Baskülün uyguladığı normal kuvvet kaç N'dur? ($g=10$ m/s²)`, d: m * (10 + y * a), x: [m * (10 - y * a), m * 10, m * a, m * (10 + y * a) + m], a: m, z: `$N=m(g${y > 0 ? '+' : '-'}a)=${m}\\cdot${10 + y * a}=${m * (10 + y * a)}$ N` }; } },
  { k: 'fiz-4', b: 'surtunmeyle-ivme', y() { const m = r(2, 8), mu = sec([0.2, 0.25, 0.3, 0.4, 0.5]), a = r(1, 5), fk = mu * m * 10, F = fk + m * a;
    return { s: `${m} kg kütleli cisim yatay düzlemde ${f(F)} N'luk yatay kuvvetle çekilirken kayıyor. Kinetik sürtünme katsayısı ${f(mu)} ise cismin ivmesi kaç m/s²'dir? ($g=10$ m/s²)`, d: a, x: [F / m, fk / m, a + 1, (F + fk) / m], a: 1, z: `$f_k=${t(mu)}\\cdot${10 * m}=${t(fk)}$ N, $a=\\frac{${t(F)}-${t(fk)}}{${m}}=${a}$ m/s²` }; } },
  { k: 'fiz-6', b: 'merkezcil-kuvvet', y() { const m = r(1, 4), R = r(1, 5), w = r(2, 5);
    return { s: `${m} kg kütleli cisim ${R} m yarıçaplı yatay yörüngede ${w} rad/s açısal süratle düzgün çembersel hareket yapıyor. Merkezcil kuvvet kaç N'dur?`, d: m * w * w * R, x: [m * w * R, w * w * R + m, m * w * w, m * w * R * R], a: m * w, z: `$F=m\\omega^2r=${m}\\cdot${w * w}\\cdot${R}=${m * w * w * R}$ N` }; } },
  { k: 'fiz-6', b: 'yatay-viraj', y() { const [mu, R, v] = sec([[0.4, 100, 20], [0.5, 80, 20], [0.2, 50, 10], [0.5, 20, 10], [0.6, 150, 30], [0.3, 75, 15], [0.5, 125, 25]]);
    return { s: `Yarıçapı ${R} m olan yatay virajda statik sürtünme katsayısı ${f(mu)}. Aracın kaymadan dönebileceği en büyük sürat kaç m/s'dir? ($g=10$ m/s²)`, d: v, x: [mu * R, v / 2, v + 10, v * 1.5], a: 5, z: `$v=\\sqrt{\\mu gr}=\\sqrt{${t(mu * 10 * R)}}=${v}$ m/s` }; } },
  { k: 'fiz-7', b: 'coulomb', y() { const a = r(2, 9), b = r(1, 6), d = sec([0.1, 0.3]), F = 9e-3 * a * b / (d * d);
    return { s: `Yükleri ${a} μC ve ${b} μC olan iki noktasal cisim arasındaki uzaklık ${f(d)} m'dir. Aralarındaki elektriksel kuvvet kaç N'dur? ($k=9\\cdot10^9$ N·m²/C²)`, d: F, x: [F * d, F * 10, F / 2, F * 2], a: F / 4, z: `$F=\\frac{9\\cdot10^9\\cdot${a}\\cdot10^{-6}\\cdot${b}\\cdot10^{-6}}{${t(d)}^2}=${t(F)}$ N` }; } },
  { k: 'kim-2', b: 'bag-enerjisi', y() { const [a, x, b, y, s, n, z] = sec([['H_2', 436, 'Cl_2', 242, 'HCl', 2, 431], ['H_2', 436, 'F_2', 155, 'HF', 2, 567], ['H_2', 436, 'Br_2', 193, 'HBr', 2, 366], ['H_2', 436, 'I_2', 151, 'HI', 2, 299]]), D = x + y - n * z, kk = r(1, 3);
    return { s: `$${a}(g)+${b}(g)\\to2${s}(g)$ tepkimesinde ${kk === 1 ? '1 mol' : kk + ' mol'} $${a}$ harcandığında entalpi değişimi kaç kJ olur? (Bağ enerjileri, kJ/mol: $${a}$: ${x}, $${b}$: ${y}, ${s}: ${z})`, d: D * kk, x: [-D * kk, (x + y - z) * kk, D * kk * 2, (x + y) * kk], a: 40, z: `Kırılan $${x + y}$, oluşan $2\\cdot${z}=${2 * z}$. Fark $${D}$ kJ${kk > 1 ? `; $${kk}$ mol için $${D * kk}$ kJ` : ''}` }; } },
  { k: 'kim-3', b: 'olusum-entalpisi', y() { const [q, d] = sec([['C_3H_8(g)+5O_2(g)\\to3CO_2(g)+4H_2O(s)', [3, 4, -104, 'C_3H_8']], ['C_2H_4(g)+3O_2(g)\\to2CO_2(g)+2H_2O(s)', [2, 2, 52, 'C_2H_4']], ['C_2H_5OH(s)+3O_2(g)\\to2CO_2(g)+3H_2O(s)', [2, 3, -278, 'C_2H_5OH']], ['CH_4(g)+2O_2(g)\\to CO_2(g)+2H_2O(s)', [1, 2, -75, 'CH_4']]]), u = d[0] * -394 + d[1] * -286, D = u - d[2];
    return { s: `$${q}$ tepkimesinin standart entalpisi kaç kJ'dür? ($\\Delta H^\\circ_f$, kJ/mol: $CO_2=-394$, $H_2O(s)=-286$, $${d[3]}=${d[2]}$)`, d: D, x: [u + d[2], u, -394 - 286 - d[2], -D], a: 60, z: `$[${d[0]}(-394)+${d[1]}(-286)]-(${d[2]})=${u}-(${d[2]})=${D}$ kJ` }; } },
  { k: 'kim-4', b: 'aktivasyon-enerjisi', y() { const i = 10 * r(4, 15), D = 10 * sec([-6, -5, -4, -3, 2, 3]);
    return { s: `İleri aktivasyon enerjisi ${i} kJ, entalpi değişimi $${D > 0 ? '+' : ''}${D}$ kJ olan tepkimenin geri aktivasyon enerjisi kaç kJ'dür?`, d: i - D, x: [i + D, i, Math.abs(D), i - D + 20], a: 10, z: `$\\Delta H=E_{a(i)}-E_{a(g)}$ ise $E_{a(g)}=${i}-(${D})=${i - D}$ kJ` }; } },
  { k: 'kim-5', b: 'ortalama-hiz', y() { const V = sec([1, 2, 4, 5]), h = r(1, 6), dt = 10 * r(1, 6), son = r(1, 5) * V / 10, dn = h * V * dt / 100;
    return { s: `${V} L'lik kapta A gazının miktarı ${dt} saniyede ${f(son + dn)} molden ${f(son)} mole düşüyor. A'nın ortalama harcanma hızı kaç M/s'dir?`, d: h / 100, x: [V === 1 ? h / 10 : dn / dt, h / 100 * 2, h / 200, h / 1000], a: 0.01, z: `Derişim değişimi $\\frac{${t(dn)}}{${V}}=${t(dn / V)}$ M. Hız $\\frac{${t(dn / V)}}{${dt}}=${t(h / 100)}$ M/s` }; } },
  { k: 'kim-7', b: 'hiz-derisim', y() { const a = sec([1, 2]), b = sec([1, 2]), p = sec([2, 3]), q = sec([1, 2]), d = p ** a * q ** b;
    return { s: `Hız denklemi $r=k[A]${a > 1 ? '^' + a : ''}[B]${b > 1 ? '^' + b : ''}$ olan tepkimede sabit sıcaklıkta $[A]$ ${p} katına çıkarılıyor${q > 1 ? ` ve $[B]$ ${q} katına çıkarılıyor` : ', $[B]$ değiştirilmiyor'}. Hız kaç katına çıkar?`, d, x: [p * q, p + q, p ** b * q ** a, d * 2], a: 1, z: `$${p}^${a}\\cdot${q}^${b}=${d}$` }; } },
  { k: 'kim-9', b: 'denge-sabiti', y() { const V = sec([1, 2, 5]), a = r(1, 5), b = r(1, 6), K = b * b / a / 10;
    return { s: `${V} L'lik kapta $N_2O_4(g)\\rightleftharpoons2NO_2(g)$ dengesinde ${f(a * V / 10)} mol $N_2O_4$ ve ${f(b * V / 10)} mol $NO_2$ bulunuyor. Denge sabiti $K_c$ kaçtır?`, d: K, x: [b / a, K * V === K ? K * 2 : K * V, a / b, K * 10], a: K / 2, z: `Derişimler $${t(a / 10)}$ M ve $${t(b / 10)}$ M. $K_c=\\frac{${t(b / 10)}^2}{${t(a / 10)}}=${t(Math.round(K * 1000) / 1000)}$` }; }, tam: 1 },
];

// Çeldiricileri tekilleştirir, eksik kalanı adım kadar kaydırarak tamamlar, küçükten büyüğe dizer.
export const ikiziVar = (beceri) => URETEC.some(u => u.b === beceri);

export function uret(konular, beceri) {
  const L = URETEC.filter(u => (!konular || konular.has(u.k)) && (!beceri || u.b === beceri)); if (!L.length) return null;
  for (let tur = 0; tur < 60; tur++) {
    const u = sec(L), q = u.y(), yuv = (x) => Math.round(x * 1000) / 1000, d = yuv(q.d);
    if (!isFinite(d) || Math.abs(d - q.d) > 1e-9 || (u.tam && Math.abs(q.d * 100 - Math.round(q.d * 100)) > 1e-9)) continue;
    const neg = d < 0, S = new Set([d]);
    for (const x of q.x.map(yuv)) if (S.size < 5 && isFinite(x) && x !== 0 && (neg || x > 0) && Math.abs(x) < 1e5) S.add(x);
    const ad = Math.abs(yuv(q.a)) || 1; for (let n = 1; S.size < 5 && n < 30; n++) for (const x of [d + n * ad, d - n * ad]) if (S.size < 5 && (neg || x > 0)) S.add(yuv(x));
    if (S.size < 5) continue;
    const o = [...S].sort((a, b) => a - b);
    return { k: u.k, q: { id: 'g:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), s: q.s, o: o.map(f), c: 'ABCDE'[o.indexOf(d)], z: q.z, b: u.b, uret: 1 } };
  }
  return null;
}

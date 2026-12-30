// Ayarlar: tema, hedef, JSON yedek, Supabase bulut senkronu, veri yönetimi
import { $, esc, toast, I, fmtDate } from '../util.js';
import { Store, COLS } from '../store.js';
import { Cloud } from '../cloud.js';
import { validKey } from '../data.js';
import { setTheme } from '../main.js';
import { mebAc, mebBilgi, mebYukle, mebSil } from '../meb.js';

const ADLAR = { answers: 'Cevaplar', review: 'Tekrar kuyruğu', kazanim: 'Kazanımlar', videos: 'Eklenen videolar', watched: 'İzlenenler', notes: 'Notlar', hints: 'İlk hamle ipuçları', denemeler: 'Denemeler', activity: 'Etkinlik günleri', profile: 'Profil' };

export function ayarlar({ app, crumbs }) {
  crumbs.innerHTML = '<b>Ayarlar</b>';
  const paint = () => {
    const c = Cloud.config, u = Cloud.user;
    const theme = document.documentElement.dataset.theme;
    app.innerHTML = `
    <div class="page-head"><div><div class="kicker">Veri asla kaybolmaz</div><h1>Ayarlar</h1><p>Kayıtların önce bu cihazda tutulur (çevrimdışı çalışır). İstersen tek tıkla JSON yedek al ya da ücretsiz Supabase ile PC ve telefon arasında canlı senkronla.</p></div></div>
    <section class="card">
      <div class="set"><div><h3>Görünüm</h3><p>Koyu tema varsayılan.</p></div>
        <div class="seg" role="group">${[['dark', 'Koyu'], ['light', 'Açık']].map(([k, l]) => `<button type="button" data-set-theme="${k}" aria-pressed="${theme === k}">${l}</button>`).join('')}</div></div>
      <div class="set"><div><h3>Hedef net</h3><p>Kokpitteki TYT hedef çizgisi.</p></div>
        <form class="row" id="goal"><input type="number" name="net" min="1" max="120" step="0.25" value="${+(Store.get('profile', 'hedef')?.net) || 115}" style="width:110px"><button class="btn" type="submit">Kaydet</button></form></div>
      <div class="set"><div><h3>JSON yedek</h3><p>Tüm cevaplar, tekrarlar, notlar, videolar ve denemeler tek dosyada. Eski v9 sayfasının <code class="inline">tak-v9-yedek.json</code> dosyası da yüklenebilir.</p></div>
        <div class="row"><button class="btn btn-p" id="dl" type="button">${I.down}Yedek indir</button><label class="btn">${I.up}Yedek yükle<input type="file" id="ul" accept=".json,application/json" hidden></label></div></div>
      <div class="set"><div><h3>MEB paketi</h3><p>Ders kitaplarının şekilleri ve seçilmiş soruları. Kitaplar internette yayımlanmaya izin vermiyor, o yüzden paket bu siteyle gelmez: dosyayı bir kez seçersin, yalnız bu cihazda durur.</p></div>
        <div class="stack" style="gap:10px">${mebKutu()}</div></div>
      <div class="set"><div><h3>Bulut senkron · Supabase</h3><p>supabase.com'da ücretsiz proje aç → SQL Editor'a <a href="supabase_schema.sql" target="_blank" rel="noopener">supabase_schema.sql</a> içeriğini yapıştırıp çalıştır → Project Settings › API'den URL ve anon key'i buraya gir. Aynı hesapla telefonda da giriş yap.</p></div>
        <div class="stack">${cloudBox(c, u)}</div></div>
      <div class="set"><div><h3>Bu cihazdaki veri</h3><p>Koleksiyon başına kayıt sayısı.</p></div>
        <div><dl class="kv">${COLS.map(k => `<dt>${ADLAR[k]}</dt><dd class="mono">${Store.count(k)}</dd>`).join('')}</dl>
          <div class="row" style="margin-top:14px"><button class="btn btn-danger" id="reset" type="button">Bu cihazdaki her şeyi sıfırla</button></div></div></div>
      <div class="set"><div><h3>QR uyumluluğu</h3><p>Kitaplara basılı 306 QR kodu bu sürümde aynı adreslere açılır.</p></div>
        <dl class="kv"><dt>Bölüm</dt><dd class="mono">…/tak/v9/#b101</dd><dt>Test</dt><dd class="mono">…/tak/v9/#b101t1</dd><dt>Cihaz</dt><dd class="mono">${esc(Store.device)}</dd></dl></div>
    </section>`;
  };
  function mebKutu() {
    const m = mebBilgi();
    if (m?.tur === 'klasor') return '<p class="muted">Bu bilgisayarda hazır, bir şey yüklemen gerekmiyor.</p>';
    return `${m ? `<p class="muted">Yüklü: ${esc(m.surum)}, ${Math.round(m.boy / 1e6)} MB.</p>` : ''}<div class="row"><label class="btn${m ? '' : ' btn-p'}">${I.up}${m ? 'Yenisini yükle' : 'Paket dosyasını seç'}<input type="file" id="mebUl" hidden></label>${m ? '<button class="btn btn-ghost" type="button" id="mebSil">Kaldır</button>' : ''}</div>`;
  }
  function cloudBox(c, u) {
    if (!c) return `<form class="stack" id="cfg" style="gap:10px"><label class="f">SUPABASE_URL<input type="url" name="url" placeholder="https://xxxx.supabase.co" required></label>
      <label class="f">SUPABASE_ANON_KEY<input type="text" name="key" placeholder="eyJhbGciOi… / sb_publishable_…" required autocomplete="off" spellcheck="false"></label>
      <div class="row"><button class="btn btn-p" type="submit">${I.cloud}Bağlan</button><span class="src">Anon key herkese açık anahtardır; verini satır düzeyi güvenlik (RLS) korur.</span></div></form>`;
    const st = { off: 'kapalı', auth: 'giriş bekleniyor', busy: 'senkronlanıyor…', ok: 'senkron', err: 'hata' }[Cloud.state];
    const head = `<dl class="kv"><dt>Proje</dt><dd class="mono">${esc(c.url.replace('https://', ''))}</dd><dt>Durum</dt><dd>${st}${Cloud.error ? ` — <span style="color:var(--bad)">${esc(Cloud.error)}</span>` : ''}</dd>${u ? `<dt>Hesap</dt><dd>${esc(u.email || u.id)}</dd>` : ''}${Cloud.lastSync ? `<dt>Son senkron</dt><dd>${fmtDate(Cloud.lastSync, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</dd>` : ''}</dl>`;
    if (!u) return head + `<form class="stack" id="auth" style="gap:10px"><label class="f">E-posta<input type="email" name="email" required autocomplete="email"></label>
      <label class="f">Şifre<input type="password" name="pw" minlength="6" required autocomplete="current-password"></label>
      <div class="row"><button class="btn btn-p" type="submit" name="act" value="in">Giriş yap</button><button class="btn" type="submit" name="act" value="up">Hesap oluştur</button><span class="spacer"></span><button class="btn btn-ghost btn-s" type="button" id="forget">Bağlantıyı kaldır</button></div></form>`;
    return head + `<div class="row"><button class="btn btn-p" id="syncNow" type="button">${I.tekrar}Şimdi senkronla</button><button class="btn" id="out" type="button">Çıkış yap</button><span class="spacer"></span><button class="btn btn-ghost btn-s" type="button" id="forget">Bağlantıyı kaldır</button></div>`;
  }

  const onClick = async (e) => {
    const th = e.target.closest('[data-set-theme]'); if (th) { setTheme(th.dataset.setTheme); paint(); return; }
    const id = e.target.closest('button')?.id;
    if (id === 'dl') {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Store.exportJson()], { type: 'application/json' }));
      a.download = `tak-os-yedek-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } else if (id === 'mebSil') { await mebSil(); await mebAc(); paint(); toast('MEB paketi kaldırıldı.');
    } else if (id === 'reset') {
      if (confirm('Bu cihazdaki bütün cevaplar, tekrarlar, notlar ve denemeler silinsin mi? (Bulut verisi silinmez.)')) { Store.reset(); toast('Sıfırlandı.'); paint(); }
    } else if (id === 'syncNow') { await Cloud.sync(); paint(); toast(Cloud.state === 'ok' ? 'Senkron tamam.' : 'Senkron hatası.'); }
    else if (id === 'out') { await Cloud.signOut(); paint(); }
    else if (id === 'forget') { if (confirm('Supabase bağlantısı bu cihazdan kaldırılsın mı? Yerel verin kalır.')) { await Cloud.forget(); paint(); } }
  };
  const onChange = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    if (e.target.id === 'mebUl') { toast('Paket yükleniyor.'); mebYukle(f).then(() => { paint(); toast('MEB paketi hazır.'); }).catch((err) => toast(err.name === 'QuotaExceededError' ? 'Bu cihazda yeterli yer yok.' : err.message)); return; }
    if (e.target.id !== 'ul') return;
    f.text().then(t => { try { const n = Store.importJson(t, validKey); toast(`Yedek yüklendi · ${n} kayıt güncellendi.`); paint(); } catch (err) { toast(err.message || 'Bu dosya bir TAK yedeği değil.'); } });
  };
  const onSubmit = async (e) => {
    e.preventDefault(); const f = e.target;
    try {
      if (f.id === 'goal') { const v = +f.net.value; if (v > 0 && v <= 120) { Store.put('profile', 'hedef', { net: v }); toast('Hedef kaydedildi.'); } }
      else if (f.id === 'cfg') { await Cloud.configure(f.url.value, f.key.value); paint(); }
      else if (f.id === 'auth') {
        const act = e.submitter?.value || 'in';
        if (act === 'up') { const wait = await Cloud.signUp(f.email.value, f.pw.value); toast(wait ? 'Onay e-postası gönderildi; onaylayıp giriş yap.' : 'Hesap oluşturuldu.'); }
        else { await Cloud.signIn(f.email.value, f.pw.value); toast('Giriş yapıldı, senkron başlıyor.'); }
        setTimeout(paint, 300);
      }
    } catch (err) { toast(err.message || String(err)); }
  };
  const off = Cloud.on(() => { if (!app.contains(document.activeElement) || document.activeElement === document.body) paint(); });
  app.addEventListener('click', onClick); app.addEventListener('change', onChange); app.addEventListener('submit', onSubmit);
  paint();
  return () => { off(); app.removeEventListener('click', onClick); app.removeEventListener('change', onChange); app.removeEventListener('submit', onSubmit); };
}

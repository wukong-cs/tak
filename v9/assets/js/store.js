// StorageAdapter — katman 1: offline-first localStorage (her zaman), katman 2: bulut (cloud.js bağlanınca).
// Her koleksiyon { id: { d: veri, u: değişiklik zamanı ms, x?: 1 silindi } } biçiminde tutulur;
// cihazlar arası birleştirme belge başına "son yazan kazanır" (u) ile yapılır.
import { dayKey, today0 } from './util.js';
import { ilerlet, vakti } from './tekrar-plan.js';

const KEY = 'tak.os.v1';
const OLD_KEY = 'tak.v9.2028';            // eski v9 sayfasının kaydı: silinmez, yalnız okunur
export const COLS = ['answers', 'review', 'kazanim', 'videos', 'watched', 'notes', 'hints', 'denemeler', 'activity', 'profile'];
export const SEBEP = { bilgi: 'Bilgi', tuzak: 'Tuzak', sure: 'Süre-İnat', islem: 'İşlem', yontem: 'Yöntem', okuma: 'Okuma' };   // anahtarlar kayıtlarda durur, değişmez

const listeners = new Set();
let S = null;

function blank() {
  return { v: 1, device: 'd' + Math.random().toString(36).slice(2, 10), cols: Object.fromEntries(COLS.map(c => [c, {}])), dirty: {}, sync: {} };
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { console.warn('localStorage yazılamadı', e); }
}
function emit(col, id) { for (const fn of listeners) { try { fn(col, id); } catch (e) { console.error(e); } } }

export const Store = {
  init() {
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch { S = null; }
    if (!S || S.v !== 1 || !S.cols) S = blank();
    for (const c of COLS) S.cols[c] ||= {};
    S.dirty ||= {}; S.sync ||= {};
    if (!S.migratedOld) { this.migrateOld(); S.migratedOld = Date.now(); }
    persist();
  },
  get device() { return S.device; },
  get(col, id) { const r = S.cols[col][id]; return r && !r.x ? r.d : undefined; },
  all(col) { return Object.entries(S.cols[col]).filter(([, r]) => !r.x).map(([id, r]) => [id, r.d]); },
  map(col) { const o = {}; for (const [id, r] of Object.entries(S.cols[col])) if (!r.x) o[id] = r.d; return o; },
  count(col) { let n = 0; for (const r of Object.values(S.cols[col])) if (!r.x) n++; return n; },
  put(col, id, d, { silent = false } = {}) {
    S.cols[col][id] = { d, u: Date.now() };
    S.dirty[col + '\u0001' + id] = 1;
    persist(); if (!silent) emit(col, id);
  },
  del(col, id) {
    if (!S.cols[col][id]) return;
    S.cols[col][id] = { x: 1, u: Date.now() };
    S.dirty[col + '\u0001' + id] = 1;
    persist(); emit(col, id);
  },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  // ── bulut katmanı için ──
  dirtyRows() {
    return Object.keys(S.dirty).map(k => { const [col, id] = k.split('\u0001'); const r = S.cols[col]?.[id]; return r && { col, id, r }; }).filter(Boolean);
  },
  clearDirty(rows) { for (const { col, id, r } of rows) { const cur = S.cols[col]?.[id]; if (cur && cur.u === r.u) delete S.dirty[col + '\u0001' + id]; } persist(); },
  markAllDirty() { for (const c of COLS) for (const id of Object.keys(S.cols[c])) S.dirty[c + '\u0001' + id] = 1; persist(); },
  mergeRemote(rows) {               // rows: {col,id,data,deleted,updated_at}
    let changed = 0;
    for (const row of rows) {
      if (!COLS.includes(row.col)) continue;
      const cur = S.cols[row.col][row.id], u = Number(row.updated_at);
      if (cur && cur.u >= u) continue;
      S.cols[row.col][row.id] = row.deleted ? { x: 1, u } : { d: row.data, u };
      delete S.dirty[row.col + '\u0001' + row.id];
      changed++;
    }
    if (changed) { persist(); emit('*', null); }
    return changed;
  },
  syncMeta(k, v) { if (v === undefined) return S.sync[k]; S.sync[k] = v; persist(); },

  // ── etkinlik (ısı haritası): cihaz başına gün belgesi → cihazlar arası çakışmaz ──
  bump(n = 1) {
    const id = dayKey() + ':' + S.device;
    this.put('activity', id, (this.get('activity', id) || 0) + n, { silent: true });
  },
  activityByDay() {
    const o = {};
    for (const [id, n] of this.all('activity')) { const d = id.slice(0, 10); o[d] = (o[d] || 0) + (+n || 0); }
    return o;
  },

  // ── soru cevapları ve tekrar (tarih hesabı tekrar-plan.js'te) ──
  sinav() { return this.get('profile', 'asistan')?.sinav; },
  // review belgesi { asama, vade, f } ↔ plan kaydı { a, v, f }. t yoksa soru ilk kez listeye girer.
  planla(k, t, not) {
    const y = ilerlet(t ? { a: t.asama, v: t.vade, f: t.f } : {}, not, this.sinav());
    const { ogrenildi, ...a } = this.get('answers', k) || {};
    if (y.bitti) { this.del('review', k); this.put('answers', k, { ...a, r: 'D', ogrenildi: Date.now(), t: Date.now() }); }
    else {
      const { f, ...d } = t || { ek: Date.now() };
      this.put('review', k, { ...d, asama: y.a, vade: y.v, ...(y.f && { f: y.f }) });
      if (ogrenildi) this.put('answers', k, a);
    }
    return y;
  },
  answer(k, rec) {              // rec: {r:'D'|'Y'|'B', secim, sebep}
    const prev = this.get('answers', k) || {};
    this.put('answers', k, { ...prev, ...rec, t: Date.now() });
    if (rec.r === 'Y' || rec.r === 'B') this.planla(k, this.get('review', k), 'yanlis');
    this.bump();
  },
  setReason(k, sebep) {
    const a = this.get('answers', k); if (!a) return;
    this.put('answers', k, { ...a, sebep: a.sebep === sebep ? null : sebep });
  },
  reviewResult(k, firstTry) {
    const t = this.get('review', k); if (!t) return null;
    const y = this.planla(k, t, firstTry ? 'normal' : 'yanlis'); this.bump();
    return { ...y, once: t };
  },
  due() { return this.all('review').filter(([, v]) => vakti(v.vade)).sort((a, b) => a[1].vade - b[1].vade); },

  // ── yedek ──
  exportJson() {
    return JSON.stringify({ app: 'tak-os', v: 1, exported: new Date().toISOString(), device: S.device, cols: S.cols });
  },
  importJson(text, validKey) {
    const d = JSON.parse(text);
    if (d.app === 'tak-os' && d.cols) {
      const rows = [];
      for (const col of COLS) for (const [id, r] of Object.entries(d.cols[col] || {})) {
        if (col === 'answers' || col === 'review') { if (!validKey(id)) continue; }
        rows.push({ col, id, data: r.d, deleted: !!r.x, updated_at: r.u });
      }
      const n = this.mergeRemote(rows); this.markAllDirty(); return n;
    }
    if (d.kitap === OLD_KEY && d.cevap && d.tekrar) return this.migrateOld(d, validKey);
    throw new Error('Bu dosya bir TAK yedeği değil.');
  },
  migrateOld(src, validKey = () => true) {
    let old = src;
    if (!old) { try { old = JSON.parse(localStorage.getItem(OLD_KEY)); } catch { old = null; } }
    if (!old || !old.cevap) return 0;
    let n = 0;
    for (const [k, v] of Object.entries(old.cevap)) {
      if (!validKey(k) || this.get('answers', k)) continue;
      this.put('answers', k, { r: v === 'dogru' ? 'D' : 'Y', t: Date.now(), eski: 1 }, { silent: true }); n++;
    }
    for (const [k, v] of Object.entries(old.tekrar || {})) {
      if (!validKey(k) || this.get('review', k)) continue;
      this.put('review', k, { asama: v.asama || 0, vade: v.vade || today0(), eski: 1 }, { silent: true }); n++;
    }
    return n;
  },
  reset() { const dev = S.device; S = blank(); S.device = dev; S.migratedOld = Date.now(); persist(); emit('*', null); },
};

// Yalnız bu cihaza ait küçük ayarlar (senkronlanmaz)
export const Local = {
  get(k, def) { try { const v = localStorage.getItem('tak.os.' + k); return v === null ? def : JSON.parse(v); } catch { return def; } },
  set(k, v) { try { localStorage.setItem('tak.os.' + k, JSON.stringify(v)); } catch { } },
};

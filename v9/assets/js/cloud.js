// StorageAdapter katman 2: Supabase (PostgreSQL) senkronu.
// Ayarlar'da SUPABASE_URL + ANON KEY + e-posta/şifre girilince açılır. Tablo: public.tak_docs (supabase_schema.sql).
import { Store, Local, COLS } from './store.js';

const SB_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
let sb = null, user = null, channel = null, timer = null, busy = false, again = false;
const subs = new Set();
export const Cloud = {
  state: 'off', error: '', lastSync: null,
  get user() { return user; },
  get config() { return Local.get('cloud', null); },
  on(fn) { subs.add(fn); return () => subs.delete(fn); },

  async init() {
    const c = this.config; if (!c?.url || !c?.key) return set('off');
    try {
      const { createClient } = await import(SB_CDN);
      sb = createClient(c.url, c.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tak.os.sb' } });
      const { data } = await sb.auth.getSession();
      user = data.session?.user || null;
      sb.auth.onAuthStateChange((_e, s) => { const was = user?.id; user = s?.user || null; if (user && user.id !== was) start(); if (!user) stop(); });
      if (user) start(); else set('auth');
    } catch (e) { set('err', 'Supabase istemcisi yüklenemedi: ' + e.message); }
  },
  async configure(url, key) {
    url = String(url).trim().replace(/\/+$/, ''); key = String(key).trim();
    if (!/^https:\/\/[\w.-]+\.supabase\.(co|in)$/.test(url) && !/^https:\/\/[\w.-]+(:\d+)?$/.test(url)) throw new Error('SUPABASE_URL https://xxxx.supabase.co biçiminde olmalı.');
    if (key.split('.').length !== 3 && !/^sb_publishable_/.test(key)) throw new Error('ANON KEY bir JWT ya da sb_publishable_ anahtarı olmalı.');
    Local.set('cloud', { url, key }); stop(); sb = null; await this.init();
  },
  async forget() { try { await sb?.auth.signOut(); } catch { } stop(); sb = null; user = null; Local.set('cloud', null); set('off'); },
  async signIn(email, password) { need(); const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; },
  async signUp(email, password) {
    need(); const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) throw error; return !data.session;   // true → e-posta onayı bekleniyor
  },
  async signOut() { need(); await sb.auth.signOut(); stop(); set('auth'); },
  syncSoon() { if (!user) return; clearTimeout(timer); timer = setTimeout(() => this.sync(), 1500); },
  async sync() {
    if (!sb || !user) return;
    if (busy) { again = true; return; }
    busy = true; set('busy');
    try {
      // 1) gönder: kirli belgeler (500'lük paketler)
      const rows = Store.dirtyRows();
      for (let i = 0; i < rows.length; i += 500) {
        const chunk = rows.slice(i, i + 500);
        const { error } = await sb.from('tak_docs').upsert(chunk.map(({ col, id, r }) => ({
          user_id: user.id, col, id, data: r.x ? null : r.d, deleted: !!r.x, updated_at: r.u,
        })), { onConflict: 'user_id,col,id' });
        if (error) throw error;
        Store.clearDirty(chunk);
      }
      // 2) çek: sunucu zamanına göre artımlı
      const key = 'pull:' + user.id;
      let since = Store.syncMeta(key) || '1970-01-01T00:00:00Z';
      for (;;) {
        const { data, error } = await sb.from('tak_docs').select('col,id,data,deleted,updated_at,server_at')
          .gt('server_at', since).order('server_at', { ascending: true }).limit(1000);
        if (error) throw error;
        if (!data.length) break;
        Store.mergeRemote(data);
        since = data[data.length - 1].server_at; Store.syncMeta(key, since);
        if (data.length < 1000) break;
      }
      this.lastSync = Date.now(); set('ok');
    } catch (e) { set('err', e.message || String(e)); }
    finally { busy = false; if (again) { again = false; this.sync(); } }
  },
};
function need() { if (!sb) throw new Error('Önce SUPABASE_URL ve ANON KEY kaydet.'); }
function set(s, err = '') { Cloud.state = s; Cloud.error = err; for (const f of subs) f(s); }
function start() {
  if (!Store.syncMeta('pushed:' + user.id)) { Store.markAllDirty(); Store.syncMeta('pushed:' + user.id, Date.now()); }
  Cloud.sync();
  channel?.unsubscribe();
  channel = sb.channel('tak_docs_' + user.id)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tak_docs', filter: 'user_id=eq.' + user.id }, () => Cloud.syncSoon())
    .subscribe();
}
function stop() { channel?.unsubscribe(); channel = null; clearTimeout(timer); }

Store.on((col) => { if (col !== '*' && COLS.includes(col)) Cloud.syncSoon(); });
addEventListener('online', () => Cloud.syncSoon());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Cloud.syncSoon(); });
setInterval(() => { if (document.visibilityState === 'visible') Cloud.sync(); }, 60000);

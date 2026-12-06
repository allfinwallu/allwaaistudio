/* supabaseClient.js - koneksi Supabase untuk Allwa AI Studio.
   Publishable key aman ada di browser karena data dilindungi RLS (lihat supabase.sql).
   Data hanya tersimpan di Supabase kalau pengguna sudah login; selain itu tetap pakai localStorage. */
(function () {
  const SUPABASE_URL = 'https://wcemldxtmrgydlzpkqzn.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_1k4OC09_1cTjnoUE5CswKQ_sjeTSIeD';

  const ready = !!(window.supabase && /^https:\/\/.+\.supabase\.co/.test(SUPABASE_URL));
  const sb = ready ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
  if (!ready) console.warn('Supabase belum aktif: isi SUPABASE_URL di supabaseClient.js');

  const user = async () => {
    if (!sb) return null;
    try { return (await sb.auth.getUser()).data.user || null; } catch (e) { return null; }
  };

  window.AllwaDB = {
    ready,
    client: sb,
    user,
    /* ---- login ---- */
    signUp: (email, password) => sb.auth.signUp({ email, password }),
    signIn: (email, password) => sb.auth.signInWithPassword({ email, password }),
    signInGoogle: () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } }),
    signOut: () => sb.auth.signOut(),
    onAuth: cb => sb && sb.auth.onAuthStateChange((_e, s) => cb(s && s.user || null)),
    /* ---- kuota Veo ---- */
    async loadQuota() {
      if (!(await user())) return null;
      const { data, error } = await sb.from('user_quota').select('data').maybeSingle();
      if (error) { console.warn('loadQuota', error.message); return null; }
      return data ? data.data : null;
    },
    async saveQuota(q) {
      const u = await user();
      if (!u) return false;
      const { error } = await sb.from('user_quota').upsert({ user_id: u.id, data: q, updated_at: new Date().toISOString() });
      if (error) console.warn('saveQuota', error.message);
      return !error;
    },
    /* ---- pengaturan AI per karakter (TANPA API key; key hanya di browser) ---- */
    async loadAISettings() {
      if (!(await user())) return null;
      const { data, error } = await sb.from('user_ai_settings').select('data').maybeSingle();
      if (error) { console.warn('loadAISettings', error.message); return null; }
      return data ? data.data : null;
    },
    async saveAISettings(cfg) {
      const u = await user();
      if (!u) return false;
      const { error } = await sb.from('user_ai_settings').upsert({ user_id: u.id, data: cfg, updated_at: new Date().toISOString() });
      if (error) console.warn('saveAISettings', error.message);
      return !error;
    }
  };
})();

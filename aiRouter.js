/* aiRouter.js v1 - Pengaturan AI per karakter: penyedia, model, API key sendiri, dan cadangan otomatis.
   - Tiap karakter punya "otak" (chat & teks) dan, untuk Ikhsan/Syifa/Bima, satu keahlian khusus (gambar/suara/video).
   - Tiap bagian punya 2 slot: Utama dan Cadangan. Kalau Utama gagal (key salah / kredit habis), pindah ke Cadangan.
   - Kalau semua slot gagal atau kosong, dipakai AI gratis bawaan (Puter / Pollinations) bila opsinya aktif.
   - API key disimpan di browser ini saja. Panggilan lewat /api/proxy (Vercel) bila tersedia, kalau tidak langsung dari browser.
*/
(() => {
  const STORE = 'allza-ai-v1';
  const BASES = { classai: 'https://router.classai.id/v1', openai: 'https://api.openai.com/v1' };
  const PNAME = {
    classai: 'ClassAI Router', openai: 'OpenAI (ChatGPT)', anthropic: 'Anthropic (Claude)',
    gemini: 'Google Gemini', elevenlabs: 'ElevenLabs', custom: 'Kustom (OpenAI-compatible)'
  };
  const PROVIDERS = {
    text: ['classai', 'openai', 'anthropic', 'gemini', 'custom'],
    image: ['classai', 'openai', 'custom'],
    voice: ['elevenlabs', 'classai', 'openai', 'custom'],
    video: ['classai', 'custom']
  };
  const SKILL_TITLE = { image: 'Keahlian: membuat gambar', voice: 'Keahlian: suara narasi', video: 'Keahlian: klip video' };
  // [id, nama, tugas, jenis keahlian khusus]
  const CAST = [
    ['allfin', 'Allfin', 'Koordinator & chat', null],
    ['rida', 'Rida', 'Mencari ide konten', null],
    ['ayi', 'Ayi', 'Menulis naskah', null],
    ['sarmain', 'Sarmain', 'Sutradara animasi, storyboard & prompt visual', null],
    ['nurma', 'Nurma', 'Revisi naskah', null],
    ['dewi', 'Dewi', 'Admin kuota Veo', null],
    ['ikhsan', 'Ikhsan', 'Gambar latar', 'image'],
    ['syifa', 'Syifa', 'Suara narasi natural', 'voice'],
    ['bima', 'Bima', 'Klip video & render', 'video']
  ];
  const SKILL = {};
  CAST.forEach(c => { SKILL[c[0]] = c[3]; });

  const emptySlot = () => ({ p: '', model: '', key: '', base: '', vf: '', vm: '', size: '' });
  const defaults = () => {
    const roles = {};
    CAST.forEach(([id, , , sk]) => {
      roles[id] = { text: [emptySlot(), emptySlot()], skill: sk ? [emptySlot(), emptySlot()] : [] };
    });
    return { settings: { remember: true, useProxy: true, free: true }, roles };
  };

  let cfg = defaults();
  const ST = {}; // status terakhir tiap slot (hanya di memori)
  const ML = {}; // daftar model hasil 📥 Muat model: { p, list } per slot (hanya di memori)

  function readStore() {
    for (const s of [() => localStorage, () => sessionStorage]) {
      try { const v = s().getItem(STORE); if (v) return JSON.parse(v); } catch (e) { /* abaikan */ }
    }
    return null;
  }
  function mergeInto(target, src) {
    if (!src || typeof src !== 'object') return;
    if (src.settings) ['remember', 'useProxy', 'free'].forEach(k => { if (typeof src.settings[k] === 'boolean') target.settings[k] = src.settings[k]; });
    CAST.forEach(([id]) => {
      const r = src.roles && src.roles[id];
      if (!r) return;
      ['text', 'skill'].forEach(sec => {
        (target.roles[id][sec] || []).forEach((slot, i) => {
          const o = r[sec] && r[sec][i];
          if (!o) return;
          ['p', 'model', 'key', 'base', 'vf', 'vm', 'size'].forEach(f => { if (typeof o[f] === 'string') slot[f] = o[f]; });
        });
      });
    });
  }
  function persist() {
    const s = JSON.stringify(cfg);
    try {
      if (cfg.settings.remember) { localStorage.setItem(STORE, s); sessionStorage.removeItem(STORE); }
      else { sessionStorage.setItem(STORE, s); localStorage.removeItem(STORE); }
    } catch (e) { /* penyimpanan diblokir: tetap jalan di memori */ }
    cloudPush();
  }
  mergeInto(cfg, readStore());

  /* ---------- sinkron ke Supabase (hanya bila login). API key TIDAK ikut dikirim ---------- */
  const noKeys = c => {
    const o = JSON.parse(JSON.stringify(c));
    CAST.forEach(([id]) => ['text', 'skill'].forEach(sec => (o.roles[id][sec] || []).forEach(s => { s.key = ''; })));
    delete o.settings.remember; // pilihan "ingat key" khusus perangkat ini
    return o;
  };
  let syncT = null, pulling = false;
  const cloudPush = () => {
    if (pulling || !(window.AllwaDB && AllwaDB.ready && AllwaDB.saveAISettings)) return;
    clearTimeout(syncT);
    syncT = setTimeout(() => { AllwaDB.saveAISettings(noKeys(cfg)).catch(() => {}); }, 1200);
  };
  async function cloudPull() {
    if (!(window.AllwaDB && AllwaDB.ready && AllwaDB.loadAISettings)) return;
    let r = null;
    try { r = await AllwaDB.loadAISettings(); } catch (e) { return; }
    if (!r) { cloudPush(); return; } // akun belum punya data: unggah pengaturan perangkat ini
    pulling = true;
    try {
      const fresh = defaults();
      mergeInto(fresh, r);
      fresh.settings.remember = cfg.settings.remember;
      // key tetap dari browser ini; dipertahankan hanya bila penyedianya sama
      CAST.forEach(([id]) => ['text', 'skill'].forEach(sec => fresh.roles[id][sec].forEach((s, i) => {
        const old = cfg.roles[id][sec][i];
        s.key = old && old.p === s.p ? old.key : '';
      })));
      cfg = fresh; persist();
      if (typeof built !== 'undefined' && built && dlg) syncUI();
    } finally { pulling = false; }
  }

  /* ---------- util ---------- */
  const base = s => (s.base || BASES[s.p] || '').replace(/\/+$/, '');
  function ready(s, kind) {
    if (!s || !s.p || !s.key) return false;
    if ((s.p === 'custom') && !s.base) return false; // video: model boleh kosong (bawaan kling-2.6)
    if ((kind === 'text' || kind === 'image') && !s.model) return false;
    return true;
  }
  const kindOf = (role, sec) => (sec === 'text' ? 'text' : SKILL[role]);
  const stKey = (role, sec, i) => role + '.' + sec + '.' + i;
  const setSt = (role, sec, i, t, msg) => { ST[stKey(role, sec, i)] = { t, msg: msg || '', at: Date.now() }; };
  function mkErr(status, text) {
    let msg = String(text || '').slice(0, 300);
    try { const j = JSON.parse(text); msg = (j.error && (j.error.message || j.error)) || j.message || j.detail || msg; } catch (e) { /* teks biasa */ }
    if (typeof msg !== 'string') msg = JSON.stringify(msg).slice(0, 300);
    return Object.assign(new Error('HTTP ' + status + ': ' + msg), { status });
  }
  function classify(e) {
    const s = e && e.status, m = String((e && e.message) || '');
    if (s === 401 || s === 403) return 'bad';
    if (s === 402 || s === 429 || /credit|quota|balance|insufficient|kredit|kuota/i.test(m)) return 'quota';
    return 'err';
  }
  const note = msg => { const el = document.getElementById('stat'); if (el) el.textContent = msg; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const b64ToBuf = b64 => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };

  /* ---------- HTTP: lewat /api/proxy bila ada, kalau tidak langsung ---------- */
  async function http(url, o = {}) {
    const method = o.method || 'POST', type = o.type || 'json';
    const bodyStr = o.body == null ? null : (typeof o.body === 'string' ? o.body : JSON.stringify(o.body));
    const headers = Object.assign({}, o.headers || {});
    if (bodyStr != null && !headers['content-type'] && !headers['Content-Type']) headers['content-type'] = 'application/json';

    if (cfg.settings.useProxy && /^(https?|app):$/.test(location.protocol)) {
      let j = null;
      try {
        const r = await fetch('/api/proxy', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ url, method, headers, body: bodyStr, responseType: type })
        });
        if (r.ok) j = await r.json();
      } catch (e) { j = null; }
      if (j && typeof j.status === 'number') {
        if (j.status >= 400) throw mkErr(j.status, j.text);
        if (type === 'binary') return b64ToBuf(j.b64 || '');
        if (type === 'text') return j.text || '';
        try { return JSON.parse(j.text); } catch (e) { throw new Error('Balasan bukan JSON: ' + String(j.text).slice(0, 120)); }
      }
      // proxy tidak tersedia -> lanjut langsung dari browser
    }
    const h = Object.assign({}, headers);
    if (/^https:\/\/api\.anthropic\.com\//.test(url)) h['anthropic-dangerous-direct-browser-access'] = 'true';
    const r = await fetch(url, { method, headers: h, body: bodyStr == null ? undefined : bodyStr });
    if (!r.ok) throw mkErr(r.status, await r.text());
    if (type === 'binary') return await r.arrayBuffer();
    if (type === 'text') return await r.text();
    return await r.json();
  }

  /* ---------- adapter penyedia ---------- */
  const A = {
    async models(s, kind) {
      let items = [];
      if (s.p === 'anthropic') {
        const d = await http('https://api.anthropic.com/v1/models?limit=1000', {
          method: 'GET', headers: { 'x-api-key': s.key, 'anthropic-version': '2023-06-01' }
        });
        items = (d.data || []).map(m => ({ id: m.id, name: m.display_name || '' }));
      } else if (s.p === 'gemini') {
        const d = await http('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', {
          method: 'GET', headers: { 'x-goog-api-key': s.key }
        });
        items = (d.models || [])
          .filter(m => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
          .map(m => ({ id: String(m.name || '').replace(/^models\//, ''), name: m.displayName || '' }));
      } else if (s.p === 'elevenlabs') {
        const d = await http('https://api.elevenlabs.io/v1/models', {
          method: 'GET', headers: { 'xi-api-key': s.key }
        });
        items = (Array.isArray(d) ? d : []).filter(m => m.can_do_text_to_speech !== false).map(m => ({ id: m.model_id, name: m.name || '' }));
      } else {
        // classai, openai, kustom: format OpenAI (GET /models)
        let d;
        try {
          d = await http(base(s) + '/models', { method: 'GET', headers: { Authorization: 'Bearer ' + s.key } });
        } catch (e) {
          // ClassAI: bila daftar online gagal (bukan karena key ditolak / kredit habis), pakai katalog bawaan
          const keyProblem = e.status === 401 || e.status === 402 || e.status === 403;
          if (s.p === 'classai' && !keyProblem && kind === 'text' && window.CLASSAI_MODELS) d = { data: window.CLASSAI_MODELS.map(m => ({ id: m.id })) };
          else throw e;
        }
        const arr = Array.isArray(d) ? d : (d.data || d.models || []);
        items = arr.map(m => typeof m === 'string' ? { id: m, name: '' } : { id: m.id || m.name || m.model, name: '' });
        const rx = {
          image: /image|dall|flux|sdxl|stable|imagen|midjourney/i,
          voice: /tts|speech|voice|audio/i,
          video: /kling|video|veo|sora|wan|hailuo|runway|luma|seedance|pika|vidu|minimax/i
        };
        const skip = /embed|whisper|moderation|rerank|tts|dall|image|transcri|speech|audio|realtime|sora|video/i;
        const f = items.filter(m => m.id && (kind === 'text' ? !skip.test(m.id) : (rx[kind] || /./).test(m.id)));
        if (f.length) items = f; // kalau penyaring terlalu ketat, tampilkan semua
      }
      const seen = new Set();
      return items.filter(m => m.id && !seen.has(m.id) && seen.add(m.id)).sort((a, b) => a.id.localeCompare(b.id));
    },
    async text(s, prompt) {
      if (s.p === 'anthropic') {
        const d = await http('https://api.anthropic.com/v1/messages', {
          headers: { 'x-api-key': s.key, 'anthropic-version': '2023-06-01' },
          body: { model: s.model, max_tokens: 2048, messages: [{ role: 'user', content: prompt }] }
        });
        return (d.content || []).map(c => c.text || '').join('').trim();
      }
      if (s.p === 'gemini') {
        const d = await http('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(s.model) + ':generateContent', {
          headers: { 'x-goog-api-key': s.key },
          body: { contents: [{ parts: [{ text: prompt }] }] }
        });
        return (((d.candidates || [])[0] || {}).content || { parts: [] }).parts.map(p => p.text || '').join('').trim();
      }
      const d = await http(base(s) + '/chat/completions', {
        headers: { Authorization: 'Bearer ' + s.key },
        body: { model: s.model, messages: [{ role: 'user', content: prompt }] }
      });
      const c = d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
      return (Array.isArray(c) ? c.map(x => x.text || '').join('') : (c || '')).trim();
    },
    async voice(s, text, fem) {
      let ab;
      if (s.p === 'elevenlabs') {
        const v = (fem ? s.vf : s.vm) || (fem ? '21m00Tcm4TlvDq8ikWAM' : 'pNInz6obpgDQGcFmaJgB');
        ab = await http('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(v) + '?output_format=mp3_44100_128', {
          headers: { 'xi-api-key': s.key, accept: 'audio/mpeg' },
          body: { text, model_id: s.model || 'eleven_multilingual_v2' }, type: 'binary'
        });
      } else {
        ab = await http(base(s) + '/audio/speech', {
          headers: { Authorization: 'Bearer ' + s.key },
          body: { model: s.model || 'tts-1', input: text, voice: (fem ? s.vf : s.vm) || (fem ? 'nova' : 'onyx'), response_format: 'mp3' }, type: 'binary'
        });
      }
      return await AIPipeline.audioCtx().decodeAudioData(ab);
    },
    async image(s, prompt) {
      const d = await http(base(s) + '/images/generations', {
        headers: { Authorization: 'Bearer ' + s.key },
        body: { model: s.model, prompt, n: 1, size: s.size || '1024x1536' }
      });
      const it = d.data && d.data[0];
      if (!it) throw new Error('Balasan gambar kosong');
      const src = it.b64_json ? 'data:image/png;base64,' + it.b64_json : it.url;
      return await new Promise((res, rej) => {
        const im = new Image(); im.crossOrigin = 'anonymous';
        im.onload = () => res(im); im.onerror = () => rej(new Error('Gambar tidak bisa dimuat'));
        im.src = src;
      });
    },
    /* Video (ClassAI Router): POST /videos -> polling GET /videos/{id} tiap 10 dtk -> GET /videos/{id}/content.
       Mengembalikan elemen <video> siap pakai sebagai latar adegan (senyap, berulang).
       Gagal tidak ditagih. 402 = kredit habis, 422 = ditolak filter keamanan, 429 = coba lagi nanti. */
    async video(s, prompt, o = {}) {
      const B = base(s), H = { Authorization: 'Bearer ' + s.key };
      const secs = parseInt(o.seconds || s.vm, 10) || 5;
      let v = await http(B + '/videos', {
        headers: H,
        body: {
          model: s.model || 'kling-2.6', prompt,
          aspect_ratio: o.aspect || s.size || '9:16',
          resolution: o.resolution || s.vf || '720p',
          seconds: secs
        }
      });
      const id = v && v.id;
      if (!id) throw new Error('Balasan video tidak berisi id');
      const ACTIVE = /^(in_progress|queued|pending|processing|running|submitted)$/i;
      const t0 = Date.now(), LIMIT = 9.5 * 60 * 1000;
      let bad = 0;
      while (ACTIVE.test(String(v.status || ''))) {
        if (Date.now() - t0 > LIMIT) throw new Error('Video terlalu lama diproses (lebih dari 9 menit)');
        if (o.onProgress) o.onProgress(v.progress, Math.round((Date.now() - t0) / 1000));
        await sleep(10000);
        try {
          v = await http(B + '/videos/' + encodeURIComponent(id), { method: 'GET', headers: H });
          bad = 0;
        } catch (e) {
          // gangguan sesaat (jaringan / 5xx / 429) boleh diulang; key salah, kredit habis dsb. langsung berhenti
          const transient = !e.status || e.status >= 500 || e.status === 429 || e.status === 408;
          if (!transient || ++bad >= 4) throw e;
        }
      }
      if (v.status !== 'completed') {
        const er = v.error;
        const why = (er && (er.message || er.code)) || (typeof er === 'string' ? er : '') || v.status || 'tidak diketahui';
        throw new Error('Video gagal (tidak ditagih): ' + why);
      }
      // Unduh langsung dari browser (file besar melewati batas respons Vercel); kalau diblokir CORS, lewat /api/proxy
      const cu = B + '/videos/' + encodeURIComponent(id) + '/content';
      let ab;
      try {
        const r = await fetch(cu, { headers: H });
        if (!r.ok) throw mkErr(r.status, await r.text());
        ab = await r.arrayBuffer();
      } catch (e) {
        if (e.status) throw e;
        ab = await http(cu, { method: 'GET', headers: H, type: 'binary' });
      }
      const el = document.createElement('video');
      el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto';
      el.src = URL.createObjectURL(new Blob([ab], { type: 'video/mp4' }));
      await new Promise(res => { el.onloadeddata = res; el.onerror = res; setTimeout(res, 15000); });
      if (!(el.readyState >= 2)) { URL.revokeObjectURL(el.src); throw new Error('Klip video terunduh tetapi tidak bisa diputar'); }
      return el;
    }
  };

  /* ---------- eksekusi dengan cadangan otomatis ---------- */
  async function run(role, sec, kind, fn) {
    const slots = (cfg.roles[role] && cfg.roles[role][sec]) || [];
    const name = (CAST.find(c => c[0] === role) || [role, role])[1];
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (!ready(s, kind)) continue;
      try {
        const r = await fn(s);
        if (r != null && r !== '') { setSt(role, sec, i, 'ok', 'Berhasil'); return r; }
        setSt(role, sec, i, 'err', 'Balasan kosong');
      } catch (e) {
        const t = classify(e);
        setSt(role, sec, i, t, e.message);
        console.warn('[AIRouter]', role, sec, i, e);
        const nxt = slots.slice(i + 1).some(x => ready(x, kind));
        const why = t === 'quota' ? 'kredit/kuota habis' : t === 'bad' ? 'API key ditolak' : 'error';
        note(name + ': ' + PNAME[s.p] + ' ' + why + (nxt ? ', pindah ke cadangan…' : '.'));
        if (window.off && off.say) off.say(role, nxt ? 'Pindah ke cadangan' : 'Penyedia gagal');
      }
    }
    return null;
  }
  const activeCount = (role, sec) => ((cfg.roles[role] && cfg.roles[role][sec]) || []).filter(s => ready(s, kindOf(role, sec))).length;

  const AIRouter = {
    text: (role, prompt) => run(role, 'text', 'text', s => A.text(s, prompt)),
    image: (role, prompt) => run(role, 'skill', 'image', s => A.image(s, prompt)),
    voice: (role, text, fem) => run(role, 'skill', 'voice', s => A.voice(s, text, fem)),
    video: (role, prompt, opt) => run(role, 'skill', 'video', s => A.video(s, prompt, opt)),
    // true bila boleh memakai AI gratis bawaan (selalu true kalau belum ada penyedia berbayar yang siap)
    freeAllowed: (role, sec = 'text') => cfg.settings.free || activeCount(role, sec) === 0,
    label(role, sec, fallback) {
      const s = ((cfg.roles[role] && cfg.roles[role][sec]) || []).find(x => ready(x, kindOf(role, sec)));
      return s ? PNAME[s.p].replace(/ \(.*\)$/, '') : fallback;
    },
    _cfg: () => cfg, _http: http, _adapters: A
  };
  window.AIRouter = AIRouter;

  /* ---------- panel pengaturan ---------- */
  let built = false, dlg = null;
  const q = (el, sel) => el.querySelector(sel);

  function chipText(role) {
    const R = cfg.roles[role];
    const act = [];
    ['text', 'skill'].forEach(sec => (R[sec] || []).forEach((s, i) => { if (ready(s, kindOf(role, sec))) act.push([sec, i]); }));
    if (!act.length) return '⚪ gratis';
    const bad = act.map(([sec, i]) => ST[stKey(role, sec, i)]).filter(Boolean).find(x => x.t === 'bad' || x.t === 'quota');
    if (bad) return bad.t === 'bad' ? '🔴 key ditolak' : '🟠 kredit habis';
    return '🟢 ' + act.length + ' penyedia';
  }
  function refreshChips() {
    if (!dlg) return;
    CAST.forEach(([id]) => { const c = q(dlg, '[data-chip="' + id + '"]'); if (c) c.textContent = chipText(id); });
  }
  function hint(kind, p) {
    if (kind === 'voice') return p === 'elevenlabs' ? 'eleven_multilingual_v2 (boleh kosong)' : 'tts-1 (boleh kosong)';
    if (kind === 'video') return 'kling-2.6 (boleh kosong)';
    if (p === 'classai') return 'ID model, mis. claude-sonnet-5 (lihat Model catalog)';
    return 'nama model';
  }

  function slotHTML(role, sec, i, kind) {
    const opts = '<option value="">— tidak dipakai —</option>' + PROVIDERS[kind].map(p => '<option value="' + p + '">' + PNAME[p] + '</option>').join('');
    const voice = kind === 'voice'
      ? '<label>Voice ID putri<input data-f="vf" placeholder="kosong = bawaan"></label><label>Voice ID putra<input data-f="vm" placeholder="kosong = bawaan"></label>' : '';
    const size = kind === 'image' ? '<label>Ukuran gambar<input data-f="size" placeholder="1024x1536"></label>' : '';
    const vid = kind === 'video'
      ? '<label>Rasio (aspect_ratio)<input data-f="size" placeholder="9:16"></label><label>Resolusi<input data-f="vf" placeholder="720p"></label><label>Durasi per klip (detik)<input data-f="vm" placeholder="5"></label>' : '';
    const note = kind === 'video' ? '<div class="full aiOut">Satu klip dibuat per adegan dan memakai kredit (kosong = 9:16 · 720p · 5 detik). Klip yang gagal tidak ditagih; adegan itu memakai gambar latar.</div>' : '';
    return '<div class="aiSlot" data-role="' + role + '" data-sec="' + sec + '" data-i="' + i + '" data-kind="' + kind + '">' +
      '<label class="full">' + (i === 0 ? 'Utama' : 'Cadangan') + ' · Penyedia<select data-f="p">' + opts + '</select></label>' +
      '<label>Model<input data-f="model" autocomplete="off"></label>' +
      '<label>API key<span class="aiKey"><input data-f="key" type="password" autocomplete="off" spellcheck="false"><button type="button" class="s" data-act="eye" title="Lihat/sembunyikan">👁</button></span></label>' +
      '<label class="full" data-wrap="base">Base URL (alamat API)<input data-f="base" placeholder="https://contoh.com/v1"></label>' +
      voice + size + vid + note +
      '<div class="full"><button type="button" class="s" data-act="models" style="margin:0">📥 Muat model</button> <button type="button" class="s" data-act="test" style="margin:0">Tes koneksi</button> <span class="aiOut" data-out></span></div>' +
      '<div class="full aiMList" data-wrap="mlist" style="display:none"><input data-msearch placeholder="Cari model…" autocomplete="off"><select data-mpick size="6"></select><span class="aiOut" data-mcount></span></div>' +
      '</div>';
  }

  function fillSlot(el) {
    const role = el.dataset.role, sec = el.dataset.sec, i = +el.dataset.i, kind = el.dataset.kind;
    const s = cfg.roles[role][sec][i];
    el.querySelectorAll('[data-f]').forEach(inp => { inp.value = s[inp.dataset.f] || ''; });
    const w = q(el, '[data-wrap="base"]'); if (w) w.style.display = s.p === 'custom' ? '' : 'none';
    const m = q(el, '[data-f="model"]'); if (m) m.placeholder = hint(kind, s.p);
    renderModels(el);
    const st = ST[stKey(role, sec, i)], out = q(el, '[data-out]');
    if (out && st && st.t !== 'ok') out.textContent = '⚠️ ' + st.msg; else if (out && st) out.textContent = '✅ terakhir berhasil';
  }

  function renderModels(el) {
    const wrap = q(el, '[data-wrap="mlist"]');
    if (!wrap) return;
    const role = el.dataset.role, sec = el.dataset.sec, i = +el.dataset.i;
    const s = cfg.roles[role][sec][i], c = ML[stKey(role, sec, i)];
    if (!c || c.p !== s.p) { wrap.style.display = 'none'; return; }
    const term = q(el, '[data-msearch]').value.trim().toLowerCase();
    const sel = q(el, '[data-mpick]');
    const list = c.list.filter(m => !term || (m.id + ' ' + (m.name || '')).toLowerCase().includes(term));
    sel.innerHTML = '';
    list.forEach(m => sel.add(new Option(m.name && m.name !== m.id ? m.id + ' — ' + m.name : m.id, m.id)));
    if (s.model && list.some(m => m.id === s.model)) sel.value = s.model; else sel.selectedIndex = -1;
    q(el, '[data-mcount]').textContent = c.list.length + ' model' + (term ? ' (cocok: ' + list.length + ')' : '') + ' · klik untuk memilih';
    wrap.style.display = '';
  }

  async function loadModels(el) {
    const role = el.dataset.role, sec = el.dataset.sec, i = +el.dataset.i, kind = el.dataset.kind;
    const s = cfg.roles[role][sec][i], out = q(el, '[data-out]');
    if (!s.p) { out.textContent = 'Pilih penyedia dulu.'; return; }
    if (!s.key) { out.textContent = 'Isi API key dulu.'; return; }
    if (s.p === 'custom' && !s.base) { out.textContent = 'Isi Base URL dulu.'; return; }
    const btn = q(el, '[data-act="models"]');
    btn.disabled = true; out.textContent = 'Memuat daftar model…';
    try {
      const list = await A.models(s, kind);
      if (!list.length) { out.textContent = 'Penyedia tidak mengembalikan model apa pun.'; return; }
      ML[stKey(role, sec, i)] = { p: s.p, list };
      q(el, '[data-msearch]').value = '';
      renderModels(el);
      out.textContent = '✅ ' + list.length + ' model dimuat. Pilih salah satu dari daftar.';
      setSt(role, sec, i, 'ok', 'Berhasil');
    } catch (e) {
      if (s.p === 'elevenlabs' && e.status === 401 && /missing_permissions|models_read/i.test(e.message)) {
        // key ElevenLabs dibatasi tanpa izin models_read: pakai daftar bawaan, key tetap bisa dipakai untuk suara
        const list = ['eleven_multilingual_v2', 'eleven_flash_v2_5', 'eleven_turbo_v2_5', 'eleven_v3', 'eleven_monolingual_v1'].map(id => ({ id, name: '' }));
        ML[stKey(role, sec, i)] = { p: s.p, list };
        q(el, '[data-msearch]').value = '';
        renderModels(el);
        out.textContent = 'ℹ️ Key ini tidak punya izin models_read, jadi ditampilkan daftar bawaan. Tes koneksi tetap bisa dipakai.';
      } else {
        setSt(role, sec, i, classify(e), e.message);
        out.textContent = '❌ ' + e.message;
      }
    } finally { btn.disabled = false; }
    refreshChips();
  }

  async function testSlot(el) {
    const role = el.dataset.role, sec = el.dataset.sec, i = +el.dataset.i, kind = el.dataset.kind;
    const s = cfg.roles[role][sec][i], out = q(el, '[data-out]');
    if (!ready(s, kind)) { out.textContent = 'Lengkapi penyedia, model, dan API key dulu.'; return; }
    out.textContent = 'Menguji…';
    try {
      if (kind === 'video') {
        // Membuat video memakai kredit, jadi tes hanya memeriksa API key (gratis)
        const list = await A.models(s, 'video');
        const want = s.model || 'kling-2.6', has = list.some(m => m.id === want);
        out.textContent = '✅ API key valid (' + list.length + ' model). ' + (has ? 'Model ' + want + ' tersedia. ' : 'Model ' + want + ' tidak ada di daftar, cek ID-nya. ') + 'Video tidak dibuat saat tes agar kredit tidak terpakai.';
        setSt(role, sec, i, 'ok', 'Berhasil');
        refreshChips();
        return;
      }
      if (kind === 'text') {
        const r = await A.text(s, 'Balas hanya dengan satu kata: OK');
        out.textContent = '✅ Balasan: ' + String(r).slice(0, 60);
      } else if (kind === 'voice') {
        const b = await A.voice(s, 'Halo, ini tes suara.', true);
        const c = AIPipeline.audioCtx(), src = c.createBufferSource();
        src.buffer = b; src.connect(c.destination); src.start();
        out.textContent = '✅ Suara berhasil (' + b.duration.toFixed(1) + ' detik)';
      } else if (kind === 'image') {
        if (!confirm('Tes gambar memakai kredit penyedia. Lanjut?')) { out.textContent = 'Dibatalkan.'; return; }
        const im = await A.image(s, 'a red apple on a wooden table, simple flat illustration');
        out.textContent = '✅ Gambar berhasil (' + im.width + '×' + im.height + ')';
      }
      setSt(role, sec, i, 'ok', 'Berhasil');
    } catch (e) {
      setSt(role, sec, i, classify(e), e.message);
      out.textContent = '❌ ' + e.message;
    }
    refreshChips();
  }

  function build() {
    const css = document.createElement('style');
    css.textContent =
      '#dAI{width:min(780px,96vw);max-height:94vh}' +
      '#dAI .aiNote{margin:0 0 10px;font-size:12.5px;color:var(--mut);line-height:1.5}' +
      '#dAI .aiGlobal{display:grid;gap:7px;padding:10px 12px;border-radius:12px;background:var(--bg);border:1px solid var(--bd);font-size:13px;margin-bottom:10px}' +
      '#dAI .aiGlobal label{display:flex;gap:8px;align-items:center;font-weight:600}' +
      '#dAI input[type=checkbox]{width:auto;padding:0;flex:none}' +
      '#aiCards{max-height:50vh;overflow:auto;display:grid;gap:8px;padding-right:2px}' +
      '.aiCard{border:1px solid var(--bd);border-radius:14px;background:var(--bg)}' +
      '.aiCard>summary{cursor:pointer;padding:10px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;list-style:none}' +
      '.aiCard>summary::-webkit-details-marker{display:none}' +
      '.aiDesc{font-size:12px;color:var(--mut);flex:1;min-width:120px}' +
      '.aiChip{font-size:11px;font-weight:800;padding:3px 8px;border-radius:999px;border:1px solid var(--bd);background:var(--card);white-space:nowrap}' +
      '.aiBody{padding:0 12px 12px;display:grid;gap:8px}' +
      '.aiBody h4{margin:6px 0 2px;font-size:11.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--mut)}' +
      '.aiSlot{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px;border:1px dashed var(--bd);border-radius:10px}' +
      '.aiSlot .full{grid-column:1/-1}' +
      '.aiSlot label{font-size:11px;font-weight:700;color:var(--mut);display:grid;gap:3px}' +
      '.aiSlot input,.aiSlot select{padding:7px 9px;font-size:12.5px;width:100%}' +
      '.aiKey{display:flex;gap:4px}.aiKey button{margin:0;padding:6px 9px}' +
      '.aiOut{font-size:12px;color:var(--mut);word-break:break-word}' +
      '.aiMList{display:grid;gap:5px}.aiMList select{height:auto;min-height:120px}' +
      '.aiFoot{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center}' +
      '@media(max-width:560px){.aiSlot{grid-template-columns:1fr}}';
    document.head.appendChild(css);

    dlg = document.createElement('dialog');
    dlg.id = 'dAI';
    const cards = CAST.map(([id, nm, desc, sk]) => {
      const sections = '<h4>Otak (chat &amp; teks)</h4>' + [0, 1].map(i => slotHTML(id, 'text', i, 'text')).join('') +
        (sk ? '<h4>' + SKILL_TITLE[sk] + '</h4>' + [0, 1].map(i => slotHTML(id, 'skill', i, sk)).join('') : '');
      return '<details class="aiCard"><summary><b>' + nm + '</b><span class="aiDesc">' + desc + '</span><span class="aiChip" data-chip="' + id + '"></span></summary><div class="aiBody">' + sections + '</div></details>';
    }).join('');
    dlg.innerHTML =
      '<h2>⚙️ Pengaturan AI per Karakter</h2>' +
      '<p class="aiNote">Tiap karakter bisa memakai AI dan API key sendiri. Kalau penyedia <b>Utama</b> gagal (key salah atau kredit habis), otomatis pindah ke <b>Cadangan</b>. Kosongkan semua untuk memakai AI gratis bawaan.</p>' +
      '<div class="aiGlobal">' +
      '<label><input type="checkbox" id="aiRemember"> Ingat key di browser ini (kalau mati: hanya selama tab terbuka)</label>' +
      '<label><input type="checkbox" id="aiProxy"> Lewat server Vercel (/api/proxy), disarankan</label>' +
      '<label><input type="checkbox" id="aiFree"> Pakai AI gratis (Puter / Pollinations) sebagai cadangan terakhir</label>' +
      '</div>' +
      '<div id="aiCards">' + cards + '</div>' +
      '<div class="aiFoot"><button type="button" class="s" id="aiExp">⬇️ Ekspor (tanpa key)</button><button type="button" class="s" id="aiImp">⬆️ Impor</button>' +
      '<input type="file" id="aiImpF" accept=".json,application/json" hidden><button type="button" class="s" id="aiWipe">🗑️ Hapus semua key</button><button type="button" id="aiClose">Selesai</button></div>' +
      '<p class="aiNote" style="margin:8px 0 0">🔒 Key hanya tersimpan di browser ini, tidak di kode dan tidak di server. Jangan dipakai di komputer bersama.</p>';
    document.body.appendChild(dlg);

    dlg.addEventListener('input', ev => {
      const f = ev.target.dataset && ev.target.dataset.f;
      const slot = ev.target.closest && ev.target.closest('.aiSlot');
      if (!f || !slot) return;
      cfg.roles[slot.dataset.role][slot.dataset.sec][+slot.dataset.i][f] = ev.target.value.trim();
      if (f === 'p') fillSlot(slot);
      persist(); refreshChips();
    });
    dlg.addEventListener('click', ev => {
      const b = ev.target.closest && ev.target.closest('[data-act]');
      if (!b) return;
      const slot = b.closest('.aiSlot');
      if (b.dataset.act === 'eye') { const k = q(slot, '[data-f="key"]'); k.type = k.type === 'password' ? 'text' : 'password'; }
      if (b.dataset.act === 'test') testSlot(slot);
      if (b.dataset.act === 'models') loadModels(slot);
    });
    dlg.addEventListener('input', ev => {
      if (ev.target.matches && ev.target.matches('[data-msearch]')) renderModels(ev.target.closest('.aiSlot'));
    });
    dlg.addEventListener('change', ev => {
      if (!(ev.target.matches && ev.target.matches('[data-mpick]'))) return;
      const slot = ev.target.closest('.aiSlot'), v = ev.target.value;
      if (!v) return;
      cfg.roles[slot.dataset.role][slot.dataset.sec][+slot.dataset.i].model = v;
      q(slot, '[data-f="model"]').value = v;
      q(slot, '[data-out]').textContent = '✅ Model dipilih: ' + v;
      persist(); refreshChips();
    });

    const g = id => dlg.querySelector('#' + id);
    g('aiRemember').onchange = e => { cfg.settings.remember = e.target.checked; persist(); };
    g('aiProxy').onchange = e => { cfg.settings.useProxy = e.target.checked; persist(); };
    g('aiFree').onchange = e => { cfg.settings.free = e.target.checked; persist(); };
    g('aiClose').onclick = () => dlg.close();
    g('aiWipe').onclick = () => {
      if (!confirm('Hapus semua API key yang tersimpan di browser ini?')) return;
      CAST.forEach(([id]) => ['text', 'skill'].forEach(sec => cfg.roles[id][sec].forEach(s => { s.key = ''; })));
      persist(); syncUI();
    };
    g('aiExp').onclick = () => {
      const c = JSON.parse(JSON.stringify(cfg));
      CAST.forEach(([id]) => ['text', 'skill'].forEach(sec => c.roles[id][sec].forEach(s => { s.key = ''; })));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(c, null, 2)], { type: 'application/json' }));
      a.download = 'allza-pengaturan-ai.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    g('aiImp').onclick = () => g('aiImpF').click();
    g('aiImpF').onchange = async e => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      try {
        const src = JSON.parse(await f.text());
        const fresh = defaults();
        mergeInto(fresh, src);
        // key tidak ikut di berkas ekspor: pertahankan key lama bila penyedianya sama
        CAST.forEach(([id]) => ['text', 'skill'].forEach(sec => fresh.roles[id][sec].forEach((s, i) => {
          const old = cfg.roles[id][sec][i];
          if (!s.key && old && old.p === s.p) s.key = old.key;
        })));
        cfg = fresh; persist(); syncUI();
      } catch (err) { alert('Berkas tidak valid: ' + err.message); }
    };
    built = true;
  }

  function syncUI() {
    dlg.querySelector('#aiRemember').checked = cfg.settings.remember;
    dlg.querySelector('#aiProxy').checked = cfg.settings.useProxy;
    dlg.querySelector('#aiFree').checked = cfg.settings.free;
    dlg.querySelectorAll('.aiSlot').forEach(fillSlot);
    refreshChips();
  }
  function open() {
    if (!built) build();
    syncUI();
    dlg.showModal();
  }
  AIRouter.open = open;

  const btn = document.getElementById('aiSetBtn');
  if (btn) btn.onclick = open;

  if (window.AllwaDB && AllwaDB.ready) {
    cloudPull();
    AllwaDB.onAuth(u => { if (u) cloudPull(); });
  }
})();

/* aiPipeline.js v4.0 (+ Mode Narasi "In This Town..." Roblox Story + Suara Natural + Pemutus Sirkuit) */
const CFG = {
  textUrl: 'https://text.pollinations.ai/',
  imgUrl: 'https://image.pollinations.ai/prompt/',
  imgW: 768,
  imgH: 1344,
  imgTimeout: 60000,
  imgTries: 3,
  scenes: 5
};

const STYLES = {
  'In This Town (Roblox Story)': 'blocky Roblox R6 character style, expressive anime face, dramatic dark town lighting, vibrant contrast, no text',
  'Animasi 2D hidup (gratis)': 'flat 2D cartoon illustration, thick black outlines, simple geometric shapes, solid flat colors, no text',
  'Kartun flat 2D (Shorts)': 'flat 2D cartoon illustration, thick black outlines, simple geometric shapes, solid flat colors, same cartoon character with round head and dot eyes in every scene, plain teal classroom wall background, minimal details, no text',
  'Kartun 3D': 'cartoon 3d illustration, vibrant colors, expressive characters, no text',
  'Anime': 'anime style illustration, vivid colors, clean linework, no text',
  'Realistis': 'cinematic realistic photo, dramatic lighting, no text',
  'Flat minimalis': 'flat vector illustration, clean minimal shapes, no text'
};

function makeFallbackCanvas(label, style) {
  const cv = document.createElement('canvas');
  cv.width = CFG.imgW;
  cv.height = CFG.imgH;
  const g = cv.getContext('2d');
  const pal = {
    'In This Town (Roblox Story)': ['#09090b', '#ef4444', '#14b8a6'],
    'Kartun 3D': ['#1e1b4b', '#f97316', '#38bdf8'],
    'Anime': ['#1f1635', '#ec4899', '#a78bfa'],
    'Realistis': ['#111827', '#d97706', '#94a3b8'],
    'Flat minimalis': ['#0f172a', '#10b981', '#fef08a']
  }[style] || ['#1e1b4b', '#fb923c', '#7dd3fc'];

  const gr = g.createLinearGradient(0, 0, cv.width, cv.height);
  gr.addColorStop(0, pal[0]);
  gr.addColorStop(0.55, '#2b2540');
  gr.addColorStop(1, '#120f24');
  g.fillStyle = gr;
  g.fillRect(0, 0, cv.width, cv.height);

  g.fillStyle = pal[1];
  g.globalAlpha = 0.22;
  g.beginPath();
  g.arc(cv.width * 0.78, cv.height * 0.24, 210, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = pal[2];
  g.beginPath();
  g.arc(cv.width * 0.22, cv.height * 0.76, 240, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;

  g.strokeStyle = 'rgba(255,255,255,0.22)';
  g.lineWidth = 4;
  g.strokeRect(36, 36, cv.width - 72, cv.height - 72);

  g.fillStyle = '#ffedd5';
  g.font = '800 28px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('ALLZA STUDIO AI', cv.width / 2, cv.height * 0.36);

  g.fillStyle = '#ffffff';
  g.font = '600 24px system-ui, sans-serif';
  const words = String(label || 'Adegan Visual').split(/\s+/);
  let line = '', y = cv.height * 0.46;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > cv.width - 140) {
      g.fillText(line, cv.width / 2, y);
      line = w;
      y += 36;
    } else line = test;
  }
  if (line) g.fillText(line, cv.width / 2, y);

  g.fillStyle = 'rgba(255,255,255,0.65)';
  g.font = '500 18px system-ui, sans-serif';
  g.fillText('Latar Cadangan Otomatis (' + (style || 'Kartun 3D') + ')', cv.width / 2, cv.height - 84);
  return cv;
}

const NET = {
  routerTimeout: { text: 50000, image: 90000, voice: 50000, video: 600000 },
  freeTimeout: { text: 40000, voice: 30000 },
  textTries: 2,
  backoff: 1200,
  failThreshold: 2,
  cooldown: 60000
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errMsg = e => String((e && (e.message || (e.error && e.error.message))) || e || 'error');
const retryable = s => s === 408 || s === 425 || s === 429 || s >= 500;
const looksBad = t => /^\s*(\{\s*"error"|<!doctype|<html|error\b|50[0-9]\b)/i.test(String(t).slice(0, 80));

function withTimeout(p, ms, label) {
  let t;
  return Promise.race([
    Promise.resolve(p),
    new Promise((_, rej) => {
      t = setTimeout(() => rej(Object.assign(new Error((label || 'Proses') + ' tidak merespons (' + Math.round(ms / 1000) + ' dtk)'), { timeout: true })), ms);
    })
  ]).finally(() => clearTimeout(t));
}

async function fetchT(url, ms, opt) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, Object.assign({}, opt, { signal: ctl.signal })); }
  finally { clearTimeout(t); }
}

const Health = {
  s: {},
  isOpen(k) { const b = this.s[k]; return !!(b && b.until > Date.now()); },
  ok(k) { delete this.s[k]; },
  fail(k, why, threshold) {
    const b = this.s[k] || (this.s[k] = { n: 0, until: 0, why: '' });
    b.n++;
    b.why = String(why || '');
    if (b.n >= (threshold || NET.failThreshold)) {
      const ms = NET.cooldown * Math.min(b.n - (threshold || NET.failThreshold) + 1, 5);
      b.until = Date.now() + ms;
      const nm = { router: 'Router AI', puter: 'Puter', poll: 'Pollinations' }[k.split(':')[0]] || k;
      const el = typeof document !== 'undefined' && document.getElementById('stat');
      if (el) el.textContent = nm + ' (' + k.split(':').slice(1).join(' ') + ') bermasalah, pakai cadangan ±' + Math.round(ms / 1000) + ' dtk.';
    }
  },
  reset() { this.s = {}; }
};

const freeOK = (role, sec) => !(window.AIRouter && typeof AIRouter.freeAllowed === 'function') || AIRouter.freeAllowed(role, sec);

async function routed(kind, role, fn) {
  const R = window.AIRouter;
  if (!R || typeof R[kind] !== 'function') return null;
  const sec = kind === 'text' ? 'text' : 'skill';
  if (typeof R.label === 'function' && !R.label(role, sec, null)) return null;
  const k = 'router:' + kind + ':' + role;
  if (Health.isOpen(k)) return null;
  try {
    const r = await withTimeout(fn(R), NET.routerTimeout[kind], 'Router ' + kind);
    if (r != null && r !== '') { Health.ok(k); return r; }
    Health.fail(k, 'balasan kosong');
  } catch (e) {
    Health.fail(k, errMsg(e));
  }
  return null;
}

function loadImg(src, ms) {
  return new Promise(res => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const t = setTimeout(() => { img.onload = img.onerror = null; res(null); }, ms);
    img.onload = () => { clearTimeout(t); res(img.naturalWidth > 0 ? img : null); };
    img.onerror = () => { clearTimeout(t); res(null); };
    img.src = src;
  });
}

const AIPipeline = {
  ctx: null,
  audioCtx() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  },

  health() { return JSON.parse(JSON.stringify(Health.s)); },
  resetHealth() { Health.reset(); },

  async chat(prompt, role = 'allfin') {
    const rt = await routed('text', role, R => R.text(role, prompt));
    if (rt && String(rt).trim()) return String(rt);
    if (!freeOK(role, 'text')) return null;

    if (window.puter && puter.ai && typeof puter.ai.chat === 'function' && !Health.isOpen('puter:text')) {
      try {
        const r = await withTimeout(puter.ai.chat(prompt), NET.freeTimeout.text, 'Puter chat');
        const t = typeof r === 'string' ? r : (r?.message?.content?.[0]?.text ?? r?.message?.content ?? r?.text);
        if (t && String(t).trim()) { Health.ok('puter:text'); return String(t); }
        Health.fail('puter:text', 'balasan kosong');
      } catch (e) {
        Health.fail('puter:text', errMsg(e));
      }
    }

    if (!Health.isOpen('poll:text')) {
      let why = 'gagal';
      for (let k = 0; k < NET.textTries; k++) {
        try {
          const r = await fetchT(CFG.textUrl + encodeURIComponent(prompt), NET.freeTimeout.text);
          if (r.ok) {
            const txt = await r.text();
            if (txt && txt.trim() && !looksBad(txt)) { Health.ok('poll:text'); return txt; }
            why = 'balasan kosong/tidak valid';
          } else {
            why = 'HTTP ' + r.status;
            if (!retryable(r.status)) break;
          }
        } catch (e) {
          why = e && e.name === 'AbortError' ? 'timeout' : errMsg(e);
        }
        if (k < NET.textTries - 1) await sleep(NET.backoff * (k + 1));
      }
      Health.fail('poll:text', why);
    }
    return null;
  },

  parse(t) {
    try {
      if (!t) return null;
      const m = String(t).match(/\[[\s\S]*\]/);
      if (!m) return null;
      const a = JSON.parse(m[0]);
      return Array.isArray(a) && a.length ? a : null;
    } catch (e) {
      return null;
    }
  },

  async ideas(topic, isInThisTown = false) {
    const prompt = isInThisTown
      ? `Beri 5 premis cerita pendek viral bergaya "In This Town..." (Roblox R6 Story) tentang "${topic}". Tiap ide harus memakai pola "Di Kota Ini, [HAL NORMAL] Dilarang..." disertai satu kalimat plot twist mengejutkan. Balas HANYA array JSON berisi 5 string.`
      : `Beri 5 judul ide video pendek berbahasa Indonesia tentang "${topic}". Balas HANYA array JSON berisi 5 string.`;
    const raw = await this.chat(prompt, 'rida');
    const a = this.parse(raw || '');
    if (a) return a.map(String).slice(0, 5);
    if (isInThisTown) {
      return [
        `Di Kota Ini, TIDUR Dilarang... (Yang tertidur digantikan bayangan)`,
        `Di Kota Ini, BERSUARA di Malam Hari Dilarang... (Mereka mendengar napasmu)`,
        `Di Kota Ini, BERCERMIN Dilarang... (Pantulanmu punya rencana sendiri)`,
        `Di Kota Ini, MENOLEH KE BELAKANG Dilarang... (Langkah kaki itu bukan temanmu)`,
        `Di Kota Ini, TERSENYUM Dilarang... (Senyum palsu menarik perhatian Watcher)`
      ];
    }
    return [
      `5 fakta mengejutkan tentang ${topic}`,
      `Kesalahan pemula soal ${topic}`,
      `Cara mudah mulai ${topic} dalam sehari`,
      `Mitos vs fakta ${topic}`,
      `Kisah sukses di balik ${topic}`
    ];
  },

  async script(idea, topic = '', isInThisTown = false) {
    if (isInThisTown) {
      const q = `Tulis naskah cerita pendek orang pertama ("Aku") bergaya "In This Town..." (Roblox Story) berjudul "${idea}" dalam bahasa Indonesia yang menegangkan dan cepat.
Aturan wajib:
- Baris 1 HARUS dimulai dengan "Di kota ini, ..." sebagai Hook.
- Bagi menjadi 12 frasa pendek (1 kalimat singkat per baris, 5-10 kata per baris) mengikuti alur: Hook -> Aturan kota -> Hidup di bawah aturan -> Seseorang melanggar -> Penemuan mengerikan -> Plot Twist mengejutkan -> CTA Subscribe.
- Balas HANYA array JSON berisi 12 string.`;
      const raw = await this.chat(q, 'ayi');
      const a = this.parse(raw || '');
      return (a || [
        `Di kota ini, tidur adalah hal yang dilarang.`,
        `Setiap tengah malam, para Watcher berpatroli di jalanan.`,
        `Kami bertahan hidup dengan kopi pekat setiap jam.`,
        `Sudah tiga tahun aku tidak pernah memejamkan mata.`,
        `Sampai malam ini, adikku Milo ketiduran di sofa.`,
        `Pintu kamar berderit terbuka perlahan dari lorong gelap.`,
        `Sosok abu-abu tinggi dengan mata putih menyala masuk.`,
        `Aku menarik lengannya dan melihat syal biru familiar.`,
        `Itu Theo, sahabatku yang hilang bulan lalu.`,
        `Lalu aku sadar sebuah kenyataan yang mengerikan.`,
        `Bukan tidur yang mengubahmu, tapi terus terjaga.`,
        `Subscribe sekarang, sebelum tanganku berubah abu-abu.`
      ]).map(String);
    }

    const raw = await this.chat(
      `Tulis naskah narasi video pendek ${CFG.scenes} adegan berjudul "${idea}" dalam bahasa Indonesia santai. Tiap adegan 1-2 kalimat pendek. Balas HANYA array JSON berisi ${CFG.scenes} string.`,
      'ayi'
    );
    const a = this.parse(raw || '');
    return (a || [
      `Pernah kepikiran soal ${topic || idea}? Ini yang jarang dibahas.`,
      `${idea}. Kita mulai dari dasarnya.`,
      'Banyak orang salah di bagian awal, jadi perhatikan baik-baik.',
      'Mulai dari langkah kecil dan lakukan konsisten setiap hari.',
      'Kalau bermanfaat, simpan dan bagikan ke temanmu!'
    ]).map(String);
  },

  /* Rencana Shot otomatis untuk gaya "In This Town..." */
  async inThisTownPlan(texts, ctx = '') {
    const SETS = ['malam', 'kamar', 'dapur', 'jalan', 'void'];
    const ICONS = ['bedX', 'coffee', 'zzz', 'years', 'glow', 'warn', 'door', 'sub', ''];
    const raw = await this.chat(
      `Kamu sutradara video pendek "In This Town..." (Roblox R6). Topik: "${ctx}".
Untuk tiap frasa narasi di bawah, tentukan:
- set: salah satu dari ${JSON.stringify(SETS)}
- emo: "kaget", "horror", "sedih", atau "netral"
- icon: salah satu dari ${JSON.stringify(ICONS)} ("sub" khusus baris terakhir jika ada kata subscribe)
- watcher: true jika ada ancaman/monster di belakang hero, selain itu false
- flash: "red", "white", atau "" (untuk momen kejutan/twist)
- keywords: array maksimal 2 kata penting dari frasa itu beserta warnanya ("#ef4444" merah bahaya, "#facc15" kuning penekanan, "#22c55e" hijau twist).
Frasa: ${JSON.stringify(texts)}.
Balas HANYA array JSON berisi ${texts.length} objek.`,
      'sarmain'
    );
    const a = this.parse(raw || '');
    return texts.map((txt, i) => {
      const o = a && a[i] && typeof a[i] === 'object' ? a[i] : {};
      const isLast = i === texts.length - 1;
      const autoKw = txt.split(/\s+/).filter(w => w.length >= 5).slice(0, 2).map((w, idx) => ({
        word: w,
        color: idx === 0 ? '#ef4444' : '#facc15'
      }));
      return {
        set: SETS.includes(o.set) ? o.set : (i === 0 || i > 5 ? 'malam' : 'kamar'),
        emo: o.emo || (i > 4 ? 'horror' : 'kaget'),
        icon: isLast ? 'sub' : (ICONS.includes(o.icon) ? o.icon : (i === 0 ? 'warn' : '')),
        watcher: typeof o.watcher === 'boolean' ? o.watcher : (i === 0 || i === 6 || i === 7),
        flash: o.flash === 'red' || o.flash === 'white' ? o.flash : (i === 6 || i === 9 ? 'white' : ''),
        keywords: Array.isArray(o.keywords) && o.keywords.length ? o.keywords : autoKw
      };
    });
  },

  async revise(scenes, ins) {
    const raw = await this.chat(
      `Revisi naskah video ini sesuai instruksi "${ins}". Naskah: ${JSON.stringify(scenes)}. Balas HANYA array JSON string, satu per adegan.`,
      'nurma'
    );
    const a = this.parse(raw || '');
    return a ? a.map(String) : null;
  },

  async reviseScene(text, ins) {
    const t = await this.chat(
      `Tulis ulang narasi satu adegan video ini sesuai instruksi "${ins}". Narasi: "${text}". Balas HANYA teks narasi barunya, 1-2 kalimat.`,
      'nurma'
    );
    return t ? t.trim().replace(/^["'\[]+|["'\]]+$/g, '') : null;
  },

  async storyboard(texts, ctx = '') {
    const q = `Kamu sutradara video pendek. Topik video: "${ctx}". Untuk TIAP adegan narasi di bawah, tulis satu prompt gambar dalam bahasa Inggris (20-35 kata) yang menggambarkan PERSIS apa yang diceritakan narasi itu: subjek utama, tempat, suasana, sudut kamera. Jaga dunia visual dan tokoh tetap konsisten antar adegan. Tanpa teks, tanpa logo, tanpa watermark. Narasi: ${JSON.stringify(texts)}. Balas HANYA array JSON berisi ${texts.length} string.`;
    let a = null;
    for (let k = 0; k < 2 && !a; k++) {
      a = this.parse(await this.chat(q, 'sarmain') || '');
    }
    return texts.map((s, i) =>
      a && a[i] ? String(a[i]) : `${ctx}, scene ${i + 1} of ${texts.length}, cinematic composition, dramatic lighting`
    );
  },

  async toonPlan(texts, ctx = '') {
    if (window.AnimDirector) return AnimDirector.plan(texts, ctx);
    const BG = ['kamar', 'kantor', 'jalan', 'malam', 'abstrak'], EM = ['senang', 'sedih', 'kaget', 'marah', 'mikir', 'netral'];
    const raw = await this.chat(
      `Kamu sutradara video kartun pendek. Topik: "${ctx}". Untuk TIAP adegan narasi di bawah, pilih latar (${BG.map(x => '"' + x + '"').join(', ')}), ekspresi tokoh (${EM.map(x => '"' + x + '"').join(', ')}) yang cocok dengan isi narasi, dan SATU emoji yang mewakili inti adegan. Variasikan latar dan ekspresi antar adegan. Narasi: ${JSON.stringify(texts)}. Balas HANYA array JSON berisi ${texts.length} objek {"bg":"","emo":"","prop":""}.`,
      'sarmain'
    );
    const a = this.parse(raw || '');
    const fb = (s, i) => {
      const emo = /sedih|gagal|lelah|capek|bingung|tidak ada|nggak ada|belum|cuma/i.test(s) ? 'sedih' : /kaget|ternyata|mengejutkan|\?/.test(s) ? 'kaget' : /marah|kesal/i.test(s) ? 'marah' : /berhasil|sukses|senang|bahagia|tersenyum|!/.test(s) ? 'senang' : 'mikir';
      return { bg: BG[i % 4], emo, prop: { sedih: '😢', kaget: '😲', marah: '😡', senang: '🎉', mikir: '🤔' }[emo] };
    };
    return texts.map((s, i) => {
      const o = a && a[i] && typeof a[i] === 'object' ? a[i] : {}, f = fb(s, i);
      return {
        bg: BG.includes(o.bg) ? o.bg : f.bg,
        emo: EM.includes(o.emo) ? o.emo : f.emo,
        prop: typeof o.prop === 'string' && o.prop.trim() && o.prop.trim().length <= 8 ? o.prop.trim() : f.prop
      };
    });
  },

  async image(prompt, style = 'Kartun 3D') {
    const full = `${prompt}, ${STYLES[style] || ''}, vertical composition, highly detailed, sharp focus`;
    const ri = await routed('image', 'ikhsan', R => R.image('ikhsan', full));
    if (ri) return ri;

    if (freeOK('ikhsan', 'skill')) {
      const models = ['flux', 'turbo'], tries = CFG.imgTries || 1;
      for (let k = 0; k < tries && !Health.isOpen('poll:image'); k++) {
        const url = `${CFG.imgUrl}${encodeURIComponent(full)}?width=${CFG.imgW}&height=${CFG.imgH}&model=${models[k % models.length]}&nologo=true&seed=${(Math.random() * 99999) | 0}`;
        const im = await loadImg(url, CFG.imgTimeout);
        if (im) { Health.ok('poll:image'); return im; }
        Health.fail('poll:image', 'gambar gagal dimuat/timeout', tries);
        if (k < tries - 1) await sleep(NET.backoff * (k + 1));
      }
    }
    return makeFallbackCanvas(prompt, style);
  },

  async clip(prompt, style = 'Kartun 3D', opt = {}) {
    const full = `${prompt}, ${STYLES[style] || ''}, vertical 9:16 video, smooth cinematic camera movement, natural motion, no on-screen text, no speech`;
    return await routed('video', 'bima', R => R.video('bima', full, opt));
  },
  hasClip() { return !!(window.AIRouter && typeof AIRouter.label === 'function' && AIRouter.label('bima', 'skill', null)); },

  async veoPrompts(texts, style = 'Kartun 3D') {
    const raw = await this.chat(
      `Untuk tiap adegan narasi berikut, tulis satu prompt Inggris untuk membuat klip video vertikal 9:16 berdurasi 8 detik, gaya "${style}", gerakan kamera sinematik, tanpa teks di layar dan tanpa dialog. Narasi: ${JSON.stringify(texts)}. Balas HANYA array JSON string.`,
      'sarmain'
    );
    const a = this.parse(raw || '');
    return texts.map((s, i) =>
      a && a[i] ? String(a[i]) : `${s} - cinematic vertical 9:16 video, 8 seconds, ${style}, smooth camera movement, no on-screen text, no speech`
    );
  },

  VOICES: {
    allfin: 'ash', rida: 'echo', ayi: 'onyx', sarmain: 'sage', ikhsan: 'alloy', bima: 'ash',
    nurma: 'nova', syifa: 'shimmer', dewi: 'coral', kai: 'onyx', watcher: 'echo'
  },

  async ttsRaw(text, who, emo) {
    const ctx = this.audioCtx();
    const fem = window.PRESENTERS && PRESENTERS[who] && PRESENTERS[who].f;
    const voice = this.VOICES[who] || (fem ? 'nova' : 'onyx');
    const dec = async ab => await ctx.decodeAudioData(ab);

    const rb = await routed('voice', 'syifa', R => R.voice('syifa', text, !!fem));
    if (rb) return rb;
    if (!freeOK('syifa', 'skill')) return null;

    if (window.puter && puter.ai && typeof puter.ai.txt2speech === 'function' && !Health.isOpen('puter:voice')) {
      const ins = window.NaturalVoice ? NaturalVoice.instructions(emo) : undefined;
      const opts = [
        { provider: 'openai', model: 'gpt-4o-mini-tts', voice, instructions: ins },
        { provider: 'openai', voice },
        { language: 'id-ID' }
      ];
      for (const o of opts) {
        try {
          const au = await withTimeout(puter.ai.txt2speech(text, o), NET.freeTimeout.voice, 'Puter suara');
          const r = await fetchT(au.src, NET.freeTimeout.voice);
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const buf = await dec(await r.arrayBuffer());
          Health.ok('puter:voice');
          return buf;
        } catch (e) {}
      }
      Health.fail('puter:voice', 'semua opsi suara gagal');
    }

    if (!Health.isOpen('poll:voice')) {
      try {
        const u = CFG.textUrl + encodeURIComponent(text) + '?model=openai-audio&voice=' + voice;
        const r = await fetchT(u, NET.freeTimeout.voice * 2);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const ct = r.headers.get('content-type') || '';
        if (!/audio|octet/i.test(ct)) throw new Error('bukan audio: ' + ct);
        const buf = await dec(await r.arrayBuffer());
        Health.ok('poll:voice');
        return buf;
      } catch (e) {
        Health.fail('poll:voice', errMsg(e));
      }
    }
    return null;
  },

  async voiceScene(text, who, emo = 'netral') {
    const NV = window.NaturalVoice;
    const toks = String(text).split(/\s+/).filter(Boolean);
    if (!toks.length) return null;
    if (!NV) { const b = await this.ttsRaw(text, who, emo); return b ? { buf: b, words: null } : null; }
    const spoken = toks.map(NV.speakToken), groups = NV.splitSentences(toks), parts = [];
    for (const ids of groups) {
      const sp = ids.map(i => spoken[i]).filter(x => x !== '').join(' ').replace(/\s+([,.!?;:…])/g, '$1');
      if (!/[\p{L}\p{N}]/u.test(sp)) continue;
      const b = await this.ttsRaw(sp, who, emo);
      if (!b) continue;
      const n = b.numberOfChannels, len = b.length, pcm = new Float32Array(len);
      for (let c = 0; c < n; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) pcm[i] += d[i] / n; }
      const segs = NV.analyze(pcm, b.sampleRate);
      if (!segs.length) continue;
      parts.push({ pcm, sr: b.sampleRate, segs, ids, lastTok: toks[ids[ids.length - 1]], times: NV.timeWords(ids.map(i => spoken[i]), segs) });
    }
    if (!parts.length) return null;
    const sr = parts[0].sr;
    const r = NV.stitch(parts, sr);
    const ctx = this.audioCtx(), buf = ctx.createBuffer(1, r.pcm.length, sr);
    buf.copyToChannel(r.pcm, 0);
    const words = toks.map((w, i) => Object.assign({ w }, r.words[i] || null));
    let last = 0;
    words.forEach(x => { if (x.t0 == null) { x.t0 = last; x.t1 = last; } else last = x.t1; });
    return { buf, words, dur: r.duration };
  },

  async voiceOne(text, who, emo) {
    const r = await this.voiceScene(text, who, emo);
    return r ? r.buf : null;
  }
};

window.AIPipeline = AIPipeline;
window.CFG = CFG;
window.STYLES = STYLES;

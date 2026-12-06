/* aiPipeline.js v4.3 (+ Script-Driven 3D Action Director untuk Semua Gaya Bawaan + Multi-Episode + In This Town 3D) */
const CFG = {
  textUrl: 'https://text.pollinations.ai/',
  imgUrl: 'https://image.pollinations.ai/prompt/',
  imgW: 768,
  imgH: 1344,
  imgTimeout: 60000,
  imgTries: 3,
  scenes: 6
};

// Gaya bawaan pertama sekarang langsung memakai Panggung 3D Sinematik Bergerak mengikuti naskah (gratis & langsung gerak)
const STYLES = {
  '3D Animasi Bergerak (Bawaan · Ikut Naskah)': 'script_driven_3d_stage',
  'In This Town 3D (Roblox Story)': 'in_this_town_3d_stage',
  'Gambar AI 3D Stylized (Pollinations/Router)': 'stylized 3D Pixar-Roblox hybrid animation, expressive 3D characters, dynamic camera angles, volumetric cinematic lighting, no text',
  'Gambar AI 3D Semi-Realistis': 'unreal engine 5 stylized 3D render, dramatic rim lighting, depth of field, vibrant colors, no text',
  'Animasi 2D hidup (gratis)': 'flat 2D cartoon illustration, thick black outlines, simple geometric shapes, solid flat colors, no text',
  'Anime 3D Cel-Shaded': '3D cel-shaded anime style illustration, vivid colors, dynamic perspective, clean linework, no text'
};

function makeFallbackCanvas(label, style) {
  const cv = document.createElement('canvas');
  cv.width = CFG.imgW;
  cv.height = CFG.imgH;
  const g = cv.getContext('2d');
  const pal = ['#1e1b4b', '#f97316', '#38bdf8'];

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

  g.fillStyle = '#ffedd5';
  g.font = '800 28px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('ALLZA STUDIO AI 3D', cv.width / 2, cv.height * 0.36);

  g.fillStyle = '#ffffff';
  g.font = '600 24px system-ui, sans-serif';
  const words = String(label || 'Adegan Visual 3D').split(/\s+/);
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
  return cv;
}

const NET = {
  routerTimeout: { text: 55000, image: 90000, voice: 50000, video: 600000 },
  freeTimeout: { text: 45000, voice: 30000 },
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
      ? `Beri 5 premis cerita serial viral bergaya "In This Town..." (Roblox R6 3D Story) tentang "${topic}". Tiap ide memakai pola "Di Kota Ini, [HAL NORMAL] Dilarang..." disertai plot twist mengejutkan yang cocok untuk serial berepisode. Balas HANYA array JSON berisi 5 string.`
      : `Beri 5 judul ide video cerita/narasi visual 3D berbahasa Indonesia tentang "${topic}". Balas HANYA array JSON berisi 5 string.`;
    const raw = await this.chat(prompt, 'rida');
    const a = this.parse(raw || '');
    if (a) return a.map(String).slice(0, 5);
    if (isInThisTown) {
      return [
        `Di Kota Ini, TIDUR Dilarang... (Serial Misteri Kota Malam)`,
        `Di Kota Ini, BERSUARA Setelah Jam 9 Dilarang... (Mereka Mendengar Napasmu)`,
        `Di Kota Ini, BERCERMIN Dilarang... (Pantulanmu Mengambil Alih Tubuhmu)`,
        `Di Kota Ini, MENOLEH KE BELAKANG Dilarang... (Langkah Kaki Itu Bukan Temanmu)`,
        `Di Kota Ini, TERSENYUM Dilarang... (Senyum Palsu Menarik Watcher)`
      ];
    }
    return [
      `Kisah nyata di balik ${topic} yang jarang orang tahu`,
      `5 kesalahan fatal saat memulai ${topic}`,
      `Dari nol sampai berhasil di bidang ${topic}`,
      `Misteri dan fakta mengejutkan seputar ${topic}`,
      `Rahasia sukses membangun ${topic} dalam 30 hari`
    ];
  },

  async script(idea, topic = '', isInThisTown = false, lenMode = 'short') {
    const targetCount = lenMode === 'ep3' ? 24 : (lenMode === 'medium' ? 14 : (isInThisTown ? 10 : 6));
    const epNote = lenMode === 'ep3'
      ? 'Bagi cerita menjadi 3 babak/episode berkesinambungan (Episode 1: Awal & Masalah, Episode 2: Konflik & Penyelidikan, Episode 3: Plot Twist & Klimaks). Awali kalimat pertama tiap episode dengan penanda singkat seperti "Episode satu...", "Episode dua...", "Episode tiga...".'
      : (lenMode === 'medium' ? 'Buat cerita panjang berdurasi 60-90 detik dengan alur lengkap dan aksi karakter yang hidup.' : '');

    if (isInThisTown) {
      const q = `Tulis naskah cerita orang pertama ("Aku") bergaya "In This Town..." (Roblox 3D Story) berjudul "${idea}" dalam bahasa Indonesia yang menegangkan.
${epNote}
Aturan wajib:
- Kalimat pertama HARUS dimulai dengan "Di kota ini, ..." sebagai Hook.
- Bagi menjadi ${targetCount} frasa/adegan pendek (1 kalimat singkat per baris, 6-12 kata per baris).
- Baris terakhir ajak penonton Subscribe untuk episode berikutnya.
- Balas HANYA array JSON berisi ${targetCount} string.`;
      const raw = await this.chat(q, 'ayi');
      const a = this.parse(raw || '');
      if (a && a.length) return a.map(String);

      const base = [
        `Di kota ini, tidur adalah hal yang dilarang.`,
        `Setiap tengah malam, para Watcher berpatroli di jalanan kota.`,
        `Kami bertahan hidup dengan kopi pekat setiap jam.`,
        `Sudah tiga tahun aku tidak pernah memejamkan mata.`,
        `Sampai malam ini, adikku Milo ketiduran di sofa.`,
        `Pintu kamar berderit terbuka perlahan dari lorong gelap.`,
        `Sosok abu-abu tinggi dengan mata putih menyala masuk.`,
        `Aku menarik lengannya dan melihat syal biru familiar.`,
        `Itu Theo, sahabatku yang menghilang bulan lalu.`,
        `Lalu aku sadar sebuah kenyataan yang mengerikan.`,
        `Bukan tidur yang mengubahmu, tapi terus terjaga.`,
        `Subscribe sekarang untuk Episode 2, sebelum tanganku berubah abu-abu!`
      ];
      return base.slice(0, targetCount);
    }

    const q = `Tulis naskah narasi video visual 3D berjudul "${idea}" dalam bahasa Indonesia santai, sinematik, dan penuh aksi (ada adegan karakter berjalan, berbincang, terkejut, atau bekerja).
${epNote}
Tiap adegan 1-2 kalimat pendek. Balas HANYA array JSON berisi ${targetCount} string.`;
    const raw = await this.chat(q, 'ayi');
    const a = this.parse(raw || '');
    if (a && a.length) return a.map(String);

    const fb = [
      `Suatu hari aku berjalan menyusuri kota memikirkan ${topic || idea}.`,
      `Bersama sahabatku, kami mulai menyusun rencana besar dari awal.`,
      `Awalnya banyak rintangan yang membuat kami hampir menyerah.`,
      `Namun setelah menemukan strategi yang tepat, semuanya berubah drastis.`,
      `Sekarang hasilnya mulai terlihat nyata dan terus berkembang.`,
      `Subscribe sekarang untuk mengikuti episode perjalanan berikutnya!`
    ];
    while (fb.length < targetCount) {
      fb.splice(fb.length - 1, 0, `Langkah ke-${fb.length}: kami terus bergerak maju menyelesaikan tantangan ${topic || idea}.`);
    }
    return fb.slice(0, targetCount);
  },

  async nextEpisode(prevScenes, topic = '', isInThisTown = false, epNum = 2) {
    const lastContext = prevScenes.slice(-4).join(' ');
    const q = `Kamu penulis serial bersambung ${isInThisTown ? '"In This Town..." (Roblox 3D Story)' : 'animasi 3D'}.
Ringkasan akhir episode sebelumnya: "${lastContext}".
Tulis EPISODE ${epNum} (lanjutan langsung dari cliffhanger tersebut) dengan konflik baru yang lebih seru dalam bahasa Indonesia.
Awali baris pertama dengan "Episode ${epNum}: ..." dan akhiri dengan ajakan Subscribe untuk Episode ${epNum + 1}.
Balas HANYA array JSON berisi 10 string kalimat pendek.`;
    const raw = await this.chat(q, 'ayi');
    const a = this.parse(raw || '');
    return (a || [
      `Episode ${epNum}: Perjalanan kami ternyata baru saja dimulai.`,
      `Setelah kejadian kemarin, tantangan baru muncul di depan mata.`,
      `Aku dan rekanku berjalan cepat memeriksa situasi di lapangan.`,
      `Tiba-tiba sesuatu yang mengejutkan muncul dari balik bayangan.`,
      `Kami harus mengambil keputusan cepat sebelum terlambat.`,
      `Subscribe sekarang untuk menyaksikan Episode ${epNum + 1}!`
    ]).map(String);
  },

  /* ===== SUTRADARA 3D OTOMATIS UNTUK SEMUA GAYA BAWAAN (Membaca Naskah -> Aksi, Karakter, Kamera, Pencahayaan) ===== */
  async direct3DScenes(texts, ctx = '', isInThisTown = false, epNum = 1) {
    const SETS = ['malam', 'kamar', 'kafe', 'taman', 'void'];
    const ACTIONS = ['walk', 'run', 'talk', 'look_back', 'point', 'panic', 'sneak', 'sit'];
    const CASTS = ['solo', 'duo_friend', 'duo_kid', 'trio', 'chase'];
    const CAMERAS = ['follow_walk', 'orbit_two', 'low_angle', 'over_shoulder', 'closeup'];
    const LIGHTS = ['night_horror', 'golden_sunset', 'bright_day', 'neon_cyber', 'dramatic_red'];
    const ICONS = ['bedX', 'coffee', 'zzz', 'years', 'glow', 'warn', 'door', 'idea', 'fire', 'money', 'sub', ''];

    const q = `Kamu Sutradara Animasi 3D (Three.js R6). Topik: "${ctx}". Mode: ${isInThisTown ? 'Horror Misteri In This Town' : 'Cerita/Edukasi Sinematik 3D'}.
Untuk SETIAP kalimat naskah di bawah, tentukan koreografi adegan 3D yang cocok dengan isi kalimat:
- set: pilih dari ${JSON.stringify(SETS)}
- action: pilih dari ${JSON.stringify(ACTIONS)} ("walk"/"run" jika bergerak/pergi, "talk" jika berdiskusi/menjelaskan, "look_back"/"panic" jika curiga/takut, "point" jika menunjukkan sesuatu, "sit" jika di meja/kamar)
- cast: pilih dari ${JSON.stringify(CASTS)} ("duo_friend" atau "trio" jika melibatkan teman/pelanggan/tim, "chase" jika dikejar ancaman)
- emo: "senang", "sedih", "kaget", "marah", "horror", "mikir", atau "netral"
- camera: pilih bervariasi dari ${JSON.stringify(CAMERAS)}
- lighting: pilih dari ${JSON.stringify(LIGHTS)} sesuai suasana kalimat
- watcher: true hanya jika ada monster/ancaman mengintai di belakang, selain itu false
- icon: pilih dari ${JSON.stringify(ICONS)} ("sub" khusus baris terakhir)
- flash: "red", "white", atau ""
- keywords: array maksimal 2 kata penting dari kalimat beserta warna ("#ef4444", "#facc15", "#22c55e").
Naskah: ${JSON.stringify(texts)}.
Balas HANYA array JSON berisi ${texts.length} objek.`;

    const raw = await this.chat(q, 'sarmain');
    const a = this.parse(raw || '');
    let curEp = epNum;

    return texts.map((txt, i) => {
      const mEp = txt.match(/episode\s*(\d+|satu|dua|tiga|empat|lima)/i);
      if (mEp) {
        const mapN = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5 };
        curEp = mapN[mEp[1].toLowerCase()] || parseInt(mEp[1], 10) || curEp;
      }

      const o = a && a[i] && typeof a[i] === 'object' ? a[i] : {};
      const isLast = i === texts.length - 1;

      // Heuristik cerdas berbasis kata kunci naskah jika AI cadangan dipakai
      const low = txt.toLowerCase();
      const autoAction = /lari|kabur|kejar|cepat/i.test(low) ? 'run'
        : /jalan|pergi|menyusuri|berangkat|datang/i.test(low) ? 'walk'
        : /menoleh|belakang|curiga|langkah/i.test(low) ? 'look_back'
        : /panik|takut|terkejut|astaga|bahaya/i.test(low) ? 'panic'
        : /lihat|tunjuk|ini dia|perhatikan/i.test(low) ? 'point'
        : /duduk|kamar|tidur|meja|kopi/i.test(low) ? 'sit'
        : 'talk';

      const autoCast = /teman|sahabat|rekan|pelanggan|kami|kita|berdua/i.test(low) ? 'duo_friend'
        : /adik|anak|kecil/i.test(low) ? 'duo_kid'
        : /kejar|watcher|bayangan|monster/i.test(low) ? 'chase'
        : (i % 3 === 1 ? 'duo_friend' : 'solo');

      const autoSet = /kamar|tidur|kasur|pintu/i.test(low) ? 'kamar'
        : /kopi|kafe|barber|toko|meja|kantor/i.test(low) ? 'kafe'
        : /taman|pagi|siang|matahari|pohon/i.test(low) ? 'taman'
        : (isInThisTown ? 'malam' : ['taman', 'kafe', 'malam'][i % 3]);

      const autoLight = isInThisTown
        ? (i % 4 === 3 ? 'dramatic_red' : 'night_horror')
        : (autoSet === 'taman' ? 'bright_day' : autoSet === 'kafe' ? 'golden_sunset' : 'neon_cyber');

      const autoEmo = /takut|horror|mengerikan|panik|hilang/i.test(low) ? 'horror'
        : /kaget|ternyata|mengejutkan|tiba-tiba/i.test(low) ? 'kaget'
        : /sedih|gagal|menyerah|sulit/i.test(low) ? 'sedih'
        : /berhasil|sukses|senang|hebat|untung|cuan/i.test(low) ? 'senang'
        : 'netral';

      const autoKw = txt.split(/\s+/).filter(w => w.length >= 5).slice(0, 2).map((w, idx) => ({
        word: w,
        color: idx === 0 ? '#ef4444' : '#facc15'
      }));

      return {
        set: SETS.includes(o.set) ? o.set : autoSet,
        action: ACTIONS.includes(o.action) ? o.action : autoAction,
        cast: CASTS.includes(o.cast) ? o.cast : autoCast,
        emo: o.emo || autoEmo,
        camera: CAMERAS.includes(o.camera) ? o.camera : CAMERAS[i % CAMERAS.length],
        lighting: LIGHTS.includes(o.lighting) ? o.lighting : autoLight,
        watcher: typeof o.watcher === 'boolean' ? o.watcher : (isInThisTown && (i === 0 || i % 3 === 0)),
        icon: isLast ? 'sub' : (ICONS.includes(o.icon) ? o.icon : (i === 0 && isInThisTown ? 'warn' : '')),
        flash: o.flash === 'red' || o.flash === 'white' ? o.flash : '',
        epLabel: (isInThisTown || texts.length >= 12) ? `EPISODE ${curEp}` : '',
        keywords: Array.isArray(o.keywords) && o.keywords.length ? o.keywords : autoKw
      };
    });
  },

  async inThisTownPlan(texts, ctx = '', epNum = 1) {
    return this.direct3DScenes(texts, ctx, true, epNum);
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
    const CAM_ANGLES = [
      'wide establishing 3D shot, dramatic volumetric lighting',
      'low-angle dynamic 3D perspective, vibrant rim light',
      'over-the-shoulder 3D cinematic shot, shallow depth of field',
      'close-up expressive 3D character focus, glowing atmosphere',
      'bird-eye isometric 3D diorama view, rich textures',
      'dutch-angle action 3D shot, energetic color contrast'
    ];
    const q = `Kamu sutradara animasi 3D. Topik video: "${ctx}". Untuk TIAP adegan narasi di bawah, tulis satu prompt gambar 3D dalam bahasa Inggris (22-38 kata) yang menggambarkan PERSIS isi narasi dengan latar, pencahayaan, dan sudut kamera 3D yang BERVARIASI antar adegan. Tanpa teks, tanpa watermark. Narasi: ${JSON.stringify(texts)}. Balas HANYA array JSON berisi ${texts.length} string.`;
    let a = null;
    for (let k = 0; k < 2 && !a; k++) {
      a = this.parse(await this.chat(q, 'sarmain') || '');
    }
    return texts.map((s, i) =>
      a && a[i]
        ? `${String(a[i])}, ${CAM_ANGLES[i % CAM_ANGLES.length]}`
        : `${ctx}, 3D stylized environment for scene ${i + 1}, ${CAM_ANGLES[i % CAM_ANGLES.length]}`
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

  async image(prompt, style = 'Gambar AI 3D Stylized (Pollinations/Router)') {
    const full = `${prompt}, ${STYLES[style] || ''}, vertical 9:16 composition, highly detailed 3D render, sharp focus`;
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

  async clip(prompt, style = 'Gambar AI 3D Stylized (Pollinations/Router)', opt = {}) {
    const full = `${prompt}, ${STYLES[style] || ''}, vertical 9:16 video, smooth cinematic 3D camera movement, natural motion, no on-screen text, no speech`;
    return await routed('video', 'bima', R => R.video('bima', full, opt));
  },
  hasClip() { return !!(window.AIRouter && typeof AIRouter.label === 'function' && AIRouter.label('bima', 'skill', null)); },

  async veoPrompts(texts, style = 'Gambar AI 3D Stylized (Pollinations/Router)') {
    const raw = await this.chat(
      `Untuk tiap adegan narasi berikut, tulis satu prompt Inggris untuk membuat klip video 3D vertikal 9:16 berdurasi 8 detik, gaya "${style}", gerakan kamera sinematik bervariasi, tanpa teks di layar dan tanpa dialog. Narasi: ${JSON.stringify(texts)}. Balas HANYA array JSON string.`,
      'sarmain'
    );
    const a = this.parse(raw || '');
    return texts.map((s, i) =>
      a && a[i] ? String(a[i]) : `${s} - cinematic 3D vertical 9:16 video, 8 seconds, ${style}, smooth camera movement, no on-screen text, no speech`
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

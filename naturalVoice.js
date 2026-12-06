/* naturalVoice.js v1 - Alat suara narasi yang tidak kaku (skill Syifa), murni tanpa jaringan sehingga bisa diuji.
   - speakToken: ejaan lisan bahasa Indonesia (angka -> kata, %, Rp, singkatan chat) per kata, tanpa mengubah subtitle
   - splitSentences: potong naskah per kalimat agar intonasi TTS natural (bukan satu tarikan napas)
   - analyze/trim: cari bagian bersuara & jeda dalam audio, buang hening berlebih di ujung
   - timeWords: waktu mulai-selesai tiap kata (dipakai animasi: mulut, gestur, subtitle karaoke)
   - stitch: gabung kalimat dengan jeda manusiawi (koma/titik/tanya), HPF, normalisasi, pembatas halus */
(() => {
  const SATUAN = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function terbilang(n) {
    n = Math.floor(n);
    if (n < 0) return 'minus ' + terbilang(-n);
    if (n < 12) return SATUAN[n];
    if (n < 20) return terbilang(n - 10) + ' belas';
    if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh' + (n % 10 ? ' ' + terbilang(n % 10) : '');
    if (n < 200) return 'seratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 2000) return 'seribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
    if (n < 1e6) return terbilang(Math.floor(n / 1000)) + ' ribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
    if (n < 1e9) return terbilang(Math.floor(n / 1e6)) + ' juta' + (n % 1e6 ? ' ' + terbilang(n % 1e6) : '');
    if (n < 1e12) return terbilang(Math.floor(n / 1e9)) + ' miliar' + (n % 1e9 ? ' ' + terbilang(n % 1e9) : '');
    if (n < 1e15) return terbilang(Math.floor(n / 1e12)) + ' triliun' + (n % 1e12 ? ' ' + terbilang(n % 1e12) : '');
    return String(n).split('').map(d => SATUAN[+d]).join(' ');
  }
  const ABBR = {
    yg: 'yang', dgn: 'dengan', utk: 'untuk', tdk: 'tidak', krn: 'karena', sbg: 'sebagai', jg: 'juga', dr: 'dari', dlm: 'dalam',
    dll: 'dan lain-lain', dsb: 'dan sebagainya', dst: 'dan seterusnya', tsb: 'tersebut', pd: 'pada', sdh: 'sudah', blm: 'belum',
    bgt: 'banget', bs: 'bisa', gk: 'enggak', gak: 'enggak', ga: 'enggak', nggak: 'enggak', hp: 'ha pe', ai: 'ey ay', ok: 'oke',
    vs: 'versus', no: 'nomor', tv: 'ti vi', usd: 'dolar', wib: 'we i be', 'p.s.': ''
  };
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;

  /* Satu token tampilan -> ucapan. Titik pemisah ribuan (1.500) & desimal koma (2,5) ditangani. */
  function speakToken(tok) {
    let t = String(tok).replace(EMOJI, '');
    const lead = (t.match(/^[("'“‘\[]+/) || [''])[0], tail = (t.match(/[)"'”’\].,!?;:…]+$/) || [''])[0];
    let core = t.slice(lead.length, t.length - tail.length);
    if (!core) return tail.replace(/[^,.!?;:…]/g, '');
    const low = core.toLowerCase();
    let out;
    const rp = low.match(/^rp\.?(\d[\d.]*)(,\d+)?$/);
    if (rp) out = terbilang(parseInt(rp[1].replace(/\./g, ''), 10)) + ' rupiah';
    else if (/^\d{1,3}(\.\d{3})+(,\d+)?%?$|^\d+(,\d+)?%?$/.test(core)) {
      const pct = core.endsWith('%');
      const c = pct ? core.slice(0, -1) : core, [ip, dp] = c.split(',');
      out = terbilang(parseInt(ip.replace(/\./g, ''), 10));
      if (dp) out += ' koma ' + dp.split('').map(d => SATUAN[+d]).join(' ');
      if (pct) out += ' persen';
    } else if (/^\d+(\.\d+)?%$/.test(core)) {
      const [ip, dp] = core.slice(0, -1).split('.');
      out = terbilang(+ip) + (dp ? ' koma ' + dp.split('').map(d => SATUAN[+d]).join(' ') : '') + ' persen';
    } else if (/^\d+x$/i.test(core)) out = terbilang(parseInt(core, 10)) + ' kali';
    else if (core === '&') out = 'dan';
    else if (core === '+') out = 'tambah';
    else if (core === '=') out = 'sama dengan';
    else if (core === '/') out = 'per';
    else if (Object.prototype.hasOwnProperty.call(ABBR, low)) out = ABBR[low];
    else out = core.replace(/(\d+)/g, m => ' ' + terbilang(+m) + ' ').replace(/\s+/g, ' ').trim();
    return out + tail;
  }

  /* Pecah token per kalimat (. ! ? …), gabungkan potongan terlalu pendek (<3 kata) ke tetangganya. */
  function splitSentences(tokens) {
    const out = []; let cur = [];
    tokens.forEach((tk, i) => {
      cur.push(i);
      if (/[.!?…]+["')\]]*$/.test(tk) && i < tokens.length - 1) { out.push(cur); cur = []; }
    });
    if (cur.length) out.push(cur);
    for (let i = 0; i < out.length; i++) {
      if (out[i].length < 3 && out.length > 1) {
        if (i + 1 < out.length) { out[i + 1] = out[i].concat(out[i + 1]); out.splice(i, 1); i--; }
        else { out[i - 1] = out[i - 1].concat(out[i]); out.splice(i, 1); }
      }
    }
    return out;
  }

  function syllables(w) {
    const s = String(w).toLowerCase().replace(/[^a-z]/g, '');
    if (!s) return 0;
    const m = s.replace(/ng(?=[aiueo])/g, 'n').match(/[aiueo]+/g);
    return Math.max(1, (m ? m.reduce((a, g) => a + (g.length > 1 && !/^(ai|au|oi|ia|io|ua)$/.test(g) ? g.length : 1), 0) : 1));
  }

  /* RMS per jendela 10 ms. Mengembalikan area bersuara [{a,b}] (detik), jeda <min dianggap satu napas. */
  function analyze(data, sr, minPause = 0.09) {
    const win = Math.max(1, Math.round(sr * 0.01)), n = Math.floor(data.length / win), r = new Float32Array(n);
    for (let i = 0; i < n; i++) { let a = 0; for (let k = i * win; k < (i + 1) * win; k++) a += data[k] * data[k]; r[i] = Math.sqrt(a / win); }
    const sorted = Array.from(r).sort((x, y) => x - y), p95 = sorted[Math.floor(n * 0.95)] || 0;
    const thr = Math.max(p95 * 0.07, 0.003), segs = []; let st = -1;
    for (let i = 0; i < n; i++) {
      if (r[i] > thr) { if (st < 0) st = i; }
      else if (st >= 0) { segs.push([st, i]); st = -1; }
    }
    if (st >= 0) segs.push([st, n]);
    const merged = [];
    segs.forEach(s => {
      const l = merged[merged.length - 1];
      if (l && (s[0] - l[1]) * 0.01 < minPause) l[1] = s[1]; else merged.push(s.slice());
    });
    return merged.map(s => ({ a: s[0] * 0.01, b: s[1] * 0.01 })).filter(s => s.b - s.a > 0.04);
  }

  /* Waktu tiap kata di dalam satu kalimat. segs = area bersuara (detik, relatif awal rekaman kalimat).
     Bobot kata = jumlah suku kata ucapan (+ sedikit untuk kata panjang). Waktu dipetakan di sumbu "bersuara"
     lalu dikembalikan ke waktu nyata, jadi jeda koma di audio otomatis jatuh di antara kata yang benar. */
  function timeWords(spoken, segs) {
    const W = spoken.map(s => Math.max(0.6, String(s).split(/\s+/).reduce((a, x) => a + syllables(x), 0) + (/[,;:]$/.test(s) ? 0.0 : 0)));
    const tot = W.reduce((a, b) => a + b, 0), voiced = segs.reduce((a, s) => a + (s.b - s.a), 0);
    const toReal = v => {
      let acc = 0;
      for (const s of segs) { const d = s.b - s.a; if (v <= acc + d + 1e-9) return s.a + (v - acc); acc += d; }
      return segs[segs.length - 1].b;
    };
    let c = 0;
    return W.map(w => { const a = toReal(c / tot * voiced); c += w; const b = toReal(c / tot * voiced); return { t0: a, t1: b }; });
  }

  const gapFor = tk => (/[?]["')\]]*$/.test(tk) ? 0.36 : /[!]["')\]]*$/.test(tk) ? 0.30 : /[.…]["')\]]*$/.test(tk) ? 0.34 : 0.20);

  /* Gabung potongan [{pcm:Float32Array, sr, segs, ids:[indeks kata], lastTok}] menjadi satu rekaman mono. */
  function stitch(parts, sr, lead = 0.05, tailKeep = 0.07) {
    const chunks = parts.map((p, pi) => {
      const a = Math.max(0, p.segs[0].a - lead), b = Math.min(p.pcm.length / sr, p.segs[p.segs.length - 1].b + tailKeep);
      return { p, a, b, gap: pi < parts.length - 1 ? gapFor(p.lastTok) : 0.25 };
    });
    const total = 0.08 + chunks.reduce((s, c) => s + (c.b - c.a) + c.gap, 0);
    const out = new Float32Array(Math.ceil(total * sr) + 16), words = []; let pos = 0.08;
    let hp = 0, prevX = 0;
    chunks.forEach(c => {
      const i0 = Math.floor(c.a * sr), i1 = Math.min(c.p.pcm.length, Math.floor(c.b * sr)), o0 = Math.round(pos * sr), fade = Math.round(0.008 * sr);
      for (let i = i0; i < i1; i++) {
        let v = c.p.pcm[i];
        const k = i - i0, m = i1 - i0;
        if (k < fade) v *= k / fade; else if (m - k < fade) v *= (m - k) / fade;
        out[o0 + (i - i0)] = v;
      }
      c.p.times.forEach((t, j) => words[c.p.ids[j]] = { t0: pos + (t.t0 - c.a), t1: pos + (t.t1 - c.a) });
      pos += (c.b - c.a) + c.gap;
    });
    /* HPF satu kutub ~80 Hz (buang dengung), lalu normalisasi puncak ke 0,92 dengan soft-clip */
    const al = 1 - 2 * Math.PI * 80 / sr;
    let pk = 1e-6;
    for (let i = 0; i < out.length; i++) { const x = out[i]; hp = al * (hp + x - prevX); prevX = x; out[i] = hp; pk = Math.max(pk, Math.abs(hp)); }
    const g = 0.92 / pk;
    for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * g * 1.15) / Math.tanh(1.15);
    return { pcm: out, sr, words, duration: pos };
  }

  /* gaya bicara per emosi (untuk model TTS yang menerima instruksi, mis. gpt-4o-mini-tts) */
  const STYLE = {
    senang: 'ceria, hangat, bersemangat, senyum terdengar',
    sedih: 'pelan, lembut, sedikit murung, penuh perasaan',
    kaget: 'terkejut, nada naik, ekspresif',
    marah: 'tegas, kesal tapi terkendali, penuh tekanan',
    mikir: 'penasaran, santai, nada naik-turun seperti bertanya pada diri sendiri',
    netral: 'santai, bersahabat, seperti bercerita ke teman'
  };
  const instructions = emo => 'Bacakan dalam bahasa Indonesia dengan logat natural penutur asli, seperti kreator video pendek yang bercerita. Gaya: ' +
    (STYLE[emo] || STYLE.netral) + '. Variasikan intonasi dan tempo, beri jeda napas wajar di koma dan titik, jangan monoton, jangan terdengar seperti robot pembaca teks.';

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.NaturalVoice = { terbilang, speakToken, splitSentences, syllables, analyze, timeWords, stitch, gapFor, instructions };
  if (typeof module !== 'undefined') module.exports = root.NaturalVoice;
})();

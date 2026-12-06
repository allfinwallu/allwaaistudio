/* bridge.js v1 - STUDIO SAMBUNG
   Menghubungkan aplikasi ke layanan AI di web (Gemini, ChatGPT, ElevenLabs, Kling, Veo, dst.) lalu menggabungkan hasilnya:
     1) Ide      : prompt disalin + web AI dibuka -> jawaban ditempel balik -> daftar ide
     2) Naskah   : prompt disalin + web AI dibuka -> jawaban ditempel balik -> adegan
     3) Suara    : narasi disalin + ElevenLabs dibuka -> file audio diunggah (1 file dipotong otomatis per adegan, atau per adegan)
     4) Video    : prompt per adegan disalin + generator video dibuka -> klip/gambar diunggah per adegan
     5) Gabung   : klip + suara + subtitle + musik (opsional) dirender oleh Bima jadi satu video
   Proyek disimpan otomatis di IndexedDB supaya aman bila aplikasi tertutup saat Anda berpindah ke aplikasi/tab lain.
   Bagian murni (parser, pemotong audio) bisa diuji di Node: require('./bridge.js'). */
(() => {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const NV = () => root.NaturalVoice;

  /* =====================================================================
     BAGIAN MURNI (tanpa DOM)
     ===================================================================== */
  const stripMd = s => String(s).replace(/\*\*|__|`+/g, '').trim();

  /* satu baris jawaban AI -> teks bersih (tanpa bullet, nomor, label "Adegan 1:", tanda kutip) */
  function cleanLine(l) {
    let t = stripMd(String(l).replace(/\u00a0/g, ' '));
    t = t.replace(/^[>\s]*(?:[-*•–—]+|#{1,6})\s+/, '');
    t = t.replace(/^\(?\s*\d{1,2}\s*[.)]\s+/, '');
    t = t.replace(/^(?:adegan|scene|bagian|slide|klip)\s*\d{1,2}\s*[:.)\-–—]\s*/i, '');
    t = t.replace(/^(?:narasi|narator|suara|voice\s?over|vo|hook|pembuka|penutup|cta)\s*[:\-–—]\s*/i, '');
    return t.replace(/^["“”'‘’]+|["“”'‘’]+$/g, '').trim();
  }
  const isNoise = l => !l || l.length < 2 ||
    /^[-–—_=*#\s|:]+$/.test(l) ||
    /^(?:berikut|tentu|oke|baik|ini dia|siap|halo|hai|here|sure|of course)\b[^]*[:：]\s*$/i.test(l) ||
    /^[\[(][^\])]*[\])]$/.test(l) ||
    /^(?:visual|teks layar|on-?screen|musik|sfx|catatan|note|durasi|judul|title)\s*[:：]/i.test(l);

  function jsonArray(t) {
    try {
      const m = String(t).match(/\[[\s\S]*\]/);
      if (!m) return null;
      const a = JSON.parse(m[0]);
      if (!Array.isArray(a) || !a.length) return null;
      const o = a.map(x => typeof x === 'string' ? x : (x && typeof x === 'object' ? (x.text || x.narasi || x.judul || x.title || x.idea || '') : String(x)))
        .map(cleanLine).filter(x => !isNoise(x));
      return o.length ? o : null;
    } catch (e) { return null; }
  }

  /* jawaban AI (JSON / daftar bernomor / bullet / baris biasa) -> array teks */
  function parseList(text, max = 50) {
    const raw = String(text || '').replace(/```[a-z]*\n?|```/gi, '').trim();
    if (!raw) return [];
    const j = jsonArray(raw);
    if (j) return j.slice(0, max);
    const out = [];
    for (const line of raw.split(/\r?\n/)) {
      const l = cleanLine(line);
      if (!isNoise(l)) out.push(l);
      if (out.length >= max) break;
    }
    return out;
  }

  /* kalimat -> n kelompok (dipakai bila AI membalas satu paragraf utuh) */
  function regroup(text, n) {
    const sent = (String(text).match(/[^.!?…]+(?:[.!?…]+["')\]]*|$)/g) || []).map(s => s.trim()).filter(Boolean);
    if (sent.length <= n) return sent;
    const per = Math.ceil(sent.length / n), out = [];
    for (let i = 0; i < sent.length; i += per) out.push(sent.slice(i, i + per).join(' '));
    return out;
  }
  function parseScript(text, n = 5) {
    let L = parseList(text, 60);
    const joined = L.join(' ');
    if (L.length && L.length <= Math.max(1, Math.floor(n / 2)) && joined.length > n * 45) L = regroup(joined, n);
    return L;
  }

  const wavBlob = (pcm, sr) => {
    const n = pcm.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    ws(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, pcm[i])); v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
    return new Blob([b], { type: 'audio/wav' });
  };

  function monoOf(buf) {
    const n = buf.numberOfChannels, len = buf.length, o = new Float32Array(len);
    for (let c = 0; c < n; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) o[i] += d[i] / n; }
    return o;
  }

  /* bobot durasi bicara sebuah adegan (suku kata ucapan + jeda tanda baca) */
  function weightOf(t) {
    const N = NV(), toks = String(t).split(/\s+/).filter(Boolean);
    let w = N ? toks.map(N.speakToken).join(' ').split(/\s+/).filter(Boolean).reduce((a, x) => a + N.syllables(x), 0) : toks.length * 2.4;
    w += (String(t).match(/[.!?…]/g) || []).length * 0.7 + (String(t).match(/,/g) || []).length * 0.3;
    return Math.max(1, w);
  }

  /* titik paling sunyi di sekitar t (detik) */
  function snapQuiet(pcm, sr, t, win) {
    const w = Math.max(1, Math.round(sr * 0.02)), step = Math.max(1, Math.round(sr * 0.01));
    let best = t, bv = Infinity;
    const a = Math.max(0, Math.round((t - win) * sr)), b = Math.min(pcm.length - w, Math.round((t + win) * sr));
    for (let i = a; i <= b; i += step) { let s = 0; for (let k = i; k < i + w; k += 2) s += pcm[k] * pcm[k]; if (s < bv) { bv = s; best = (i + w / 2) / sr; } }
    return best;
  }

  /* Tentukan titik potong (detik) satu rekaman panjang -> n adegan.
     Perkiraan posisi dari bobot suku kata tiap adegan, lalu dipasangkan (DP) ke jeda nyata di audio:
     jeda yang lebih panjang & lebih dekat ke perkiraan menang. Mengembalikan n-1 titik, menaik. */
  function planCuts(pcm, sr, texts) {
    const N = texts.length;
    if (N < 2) return [];
    const nv = NV(), segs = nv.analyze(pcm, sr, 0.12);
    const W = texts.map(weightOf), tot = W.reduce((a, b) => a + b, 0);
    const v0 = segs.length ? segs[0].a : 0, v1 = segs.length ? segs[segs.length - 1].b : pcm.length / sr, span = Math.max(0.5, v1 - v0);
    const exp = []; let c = 0;
    for (let k = 0; k < N - 1; k++) { c += W[k]; exp.push(v0 + c / tot * span); }
    const gaps = [];
    for (let j = 0; j < segs.length - 1; j++) gaps.push({ c: (segs[j].b + segs[j + 1].a) / 2, g: segs[j + 1].a - segs[j].b });
    const K = N - 1, G = gaps.length;
    if (G < K) return exp.map(e => snapQuiet(pcm, sr, e, 0.25));
    const L = span / N, INF = 1e18;
    const cost = (gp, k) => { const d = Math.abs(gp.c - exp[k]) / L; return d * d * 2 - Math.min(gp.g, 0.9) * 1.2; };
    const dp = Array.from({ length: K }, () => new Float64Array(G).fill(INF)), bk = Array.from({ length: K }, () => new Int32Array(G).fill(-1));
    for (let j = 0; j < G; j++) dp[0][j] = cost(gaps[j], 0);
    for (let k = 1; k < K; k++) {
      let best = INF, bi = -1;
      for (let j = 0; j < G; j++) {
        if (j > 0 && dp[k - 1][j - 1] < best) { best = dp[k - 1][j - 1]; bi = j - 1; }
        if (bi >= 0) { dp[k][j] = best + cost(gaps[j], k); bk[k][j] = bi; }
      }
    }
    let bj = -1, bv = INF;
    for (let j = 0; j < G; j++) if (dp[K - 1][j] < bv) { bv = dp[K - 1][j]; bj = j; }
    if (bj < 0) return exp.map(e => snapQuiet(pcm, sr, e, 0.25));
    const idx = new Array(K); idx[K - 1] = bj;
    for (let k = K - 1; k > 0; k--) idx[k - 1] = bk[k][idx[k]];
    return idx.map(j => gaps[j].c);
  }

  /* potongan audio satu adegan -> pangkas hening di ujung + waktu tiap kata (untuk subtitle karaoke & gestur) */
  function processScene(pcm, sr, text) {
    const nv = NV();
    let segs = nv ? nv.analyze(pcm, sr) : [];
    let out = pcm;
    if (segs.length) {
      const a = Math.max(0, segs[0].a - 0.06), b = Math.min(pcm.length / sr, segs[segs.length - 1].b + 0.22);
      out = pcm.slice(Math.floor(a * sr), Math.max(Math.floor(a * sr) + 1, Math.floor(b * sr)));
      segs = nv.analyze(out, sr);
    }
    const dur = out.length / sr, toks = String(text).split(/\s+/).filter(Boolean);
    if (!segs.length) segs = [{ a: 0, b: dur }];
    let words = null;
    if (nv && toks.length) {
      const times = nv.timeWords(toks.map(nv.speakToken), segs);
      words = toks.map((w, i) => ({ w, t0: times[i].t0, t1: times[i].t1 }));
    }
    return { pcm: out, sr, words, dur };
  }

  const pure = { cleanLine, parseList, parseScript, regroup, planCuts, processScene, weightOf, wavBlob, monoOf, snapQuiet };
  if (typeof document === 'undefined') { if (typeof module !== 'undefined') module.exports = pure; root.BridgePure = pure; return; }

  /* =====================================================================
     BAGIAN ANTARMUKA
     ===================================================================== */
  const $ = s => document.querySelector(s);
  const A = () => root.AllwaApp;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const ens = s => s.uid || (s.uid = uid());
  const fmt = d => (d >= 60 ? Math.floor(d / 60) + ':' + String(Math.floor(d % 60)).padStart(2, '0') : d.toFixed(1).replace('.', ',') + ' dtk');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- daftar tujuan (menu pilihan) ---------- */
  const DEF = {
    text: [
      { id: 'gemini', n: 'Gemini', url: 'https://gemini.google.com/app' },
      { id: 'chatgpt', n: 'ChatGPT', url: 'https://chatgpt.com/', q: 'q' },
      { id: 'claude', n: 'Claude', url: 'https://claude.ai/new', q: 'q' },
      { id: 'copilot', n: 'Copilot', url: 'https://copilot.microsoft.com/' },
      { id: 'aistudio', n: 'Google AI Studio', url: 'https://aistudio.google.com/prompts/new_chat' }
    ],
    voice: [
      { id: 'eleven', n: 'ElevenLabs', url: 'https://elevenlabs.io/app/speech-synthesis/text-to-speech' },
      { id: 'aistudio-tts', n: 'Google AI Studio (suara Gemini)', url: 'https://aistudio.google.com/generate-speech' }
    ],
    video: [
      { id: 'gemini-veo', n: 'Gemini (Veo)', url: 'https://gemini.google.com/app' },
      { id: 'flow', n: 'Google Flow', url: 'https://labs.google/fx/tools/flow' },
      { id: 'kling', n: 'Kling AI', url: 'https://klingai.com/' },
      { id: 'hailuo', n: 'Hailuo AI', url: 'https://hailuoai.video/' },
      { id: 'runway', n: 'Runway', url: 'https://app.runwayml.com/' },
      { id: 'pika', n: 'Pika', url: 'https://pika.art/' }
    ]
  };
  const LK = 'allza-bridge-links-v1';
  const Links = {
    d: null,
    load() {
      if (this.d) return this.d;
      let o = null; try { o = JSON.parse(localStorage.getItem(LK)); } catch (e) { /* abaikan */ }
      this.d = Object.assign({ sel: {}, ov: {}, custom: {} }, o || {});
      Object.keys(DEF).forEach(k => { this.d.custom[k] = this.d.custom[k] || []; });
      return this.d;
    },
    save() { try { localStorage.setItem(LK, JSON.stringify(this.d)); } catch (e) { /* abaikan */ } },
    list(cat) { const d = this.load(); return DEF[cat].map(p => Object.assign({}, p, { url: d.ov[p.id] || p.url, def: 1 })).concat(d.custom[cat]); },
    cur(cat) { const l = this.list(cat), id = this.load().sel[cat]; return l.find(p => p.id === id) || l[0]; },
    setSel(cat, id) { this.load().sel[cat] = id; this.save(); },
    okUrl: u => /^https:\/\/[^\s/]+\.[^\s]*$/i.test(u),
    update(cat, id, name, url) {
      const d = this.load(), c = d.custom[cat].find(p => p.id === id);
      if (c) { c.n = name || c.n; c.url = url; } else d.ov[id] = url;
      this.save();
    },
    add(cat, name, url) { const d = this.load(), p = { id: 'c' + Date.now(), n: name || 'Link saya', url }; d.custom[cat].push(p); d.sel[cat] = p.id; this.save(); return p; },
    remove(cat, id) { const d = this.load(); d.custom[cat] = d.custom[cat].filter(p => p.id !== id); delete d.ov[id]; if (d.sel[cat] === id) delete d.sel[cat]; this.save(); }
  };

  /* ---------- penyimpanan proyek (IndexedDB) ---------- */
  const KV = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      if (!root.indexedDB) return rej(new Error('Penyimpanan browser tidak tersedia'));
      const r = indexedDB.open('allza-bridge', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => { dbp = null; rej(r.error); };
    }));
    const run = async (mode, fn) => {
      const d = await open();
      return new Promise((res, rej) => {
        const t = d.transaction('kv', mode), q = fn(t.objectStore('kv'));
        t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('Gagal menyimpan'));
      });
    };
    return {
      get: k => run('readonly', s => s.get(k)), set: (k, v) => run('readwrite', s => s.put(v, k)),
      del: k => run('readwrite', s => s.delete(k)), clear: () => run('readwrite', s => s.clear())
    };
  })();

  /* ---------- status ---------- */
  const st = { step: 1, full: null, bgm: null, bgmBlob: null, ideas: [], dirty: {}, opts: { clean: true, fill: null, dur: 8, gayaAI: 'Kartun 3D' }, hasSaved: false };
  let msgT = null, curSrc = null, tm = null;
  function msg(t, kind) {
    const m = $('#bgMsg'); if (!m) return;
    m.textContent = t || ''; m.className = 'bg-msg' + (kind ? ' ' + kind : '');
    clearTimeout(msgT); if (t && kind !== 'err') msgT = setTimeout(() => { if (m.textContent === t) m.textContent = ''; }, 9000);
  }

  function save() { clearTimeout(tm); tm = setTimeout(saveNow, 500); }
  async function saveNow() {
    try {
      const a = A(); if (!a || (!a.S.length && !a.idea && !a.topic)) return;
      await KV.set('project', {
        v: 1, ts: Date.now(), topic: a.topic, idea: a.idea, step: st.step, opts: st.opts,
        scenes: a.S.map(s => ({ uid: ens(s), text: s.text, who: s.who, vp: s.vp || '', clipStart: s.clipStart || 0, a: s._ab ? 1 : 0, c: s._cb ? 1 : 0, i: s._ib ? 1 : 0 })),
        full: st.full ? { cuts: st.full.cuts, uids: st.full.uids } : null, bgm: !!st.bgmBlob
      });
      st.hasSaved = true; syncBtn();
    } catch (e) { console.warn('simpan proyek sambung gagal', e); }
  }
  const put = (k, blob) => KV.set(k, blob).catch(e => console.warn('simpan berkas gagal', k, e));
  function syncBtn() { const b = $('#bridgeBtn'); if (b) b.textContent = st.hasSaved ? '🔗 Studio Sambung (ada proyek)' : '🔗 Studio Sambung'; }

  /* ---------- clipboard & buka link ---------- */
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* lanjut cadangan */ }
    try {
      const host = $('#dBridge') && $('#dBridge').open ? $('#dBridge') : document.body, ta = document.createElement('textarea');
      ta.value = t; ta.style.cssText = 'position:fixed;left:-999px;top:0;opacity:0'; host.appendChild(ta); ta.focus(); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  /* salin teks lalu buka tujuan di tab/jendela baru (ChatGPT & Claude bisa langsung terisi lewat ?q=, lainnya tinggal tempel) */
  function goProv(cat, text) {
    const p = Links.cur(cat); let url = p.url;
    if (p.q && text && encodeURIComponent(text).length < 1800) url += (url.includes('?') ? '&' : '?') + p.q + '=' + encodeURIComponent(text);
    const cp = copyText(text || '');
    const w = window.open(url, '_blank'); if (w) { try { w.opener = null; } catch (e) { /* abaikan */ } }
    cp.then(ok => {
      if (!w) msg('Browser memblokir jendela baru. Izinkan pop-up untuk situs ini, atau buka sendiri: ' + p.url, 'err');
      else msg(ok ? `Tersalin & ${p.n} dibuka. ${p.q ? 'Prompt sudah terisi otomatis (kalau belum, tempel).' : 'Tempel (Ctrl+V / tahan lalu Tempel) di kolom chat.'}` : `${p.n} dibuka, tapi gagal menyalin otomatis. Salin teks dari kotak di sini secara manual.`, ok ? 'ok' : 'err');
    });
  }
  async function pasteInto(ta) {
    try { const t = await navigator.clipboard.readText(); if (!t) return msg('Clipboard kosong.', 'err'); ta.value = t; ta.dispatchEvent(new Event('input')); msg('Ditempel dari clipboard.', 'ok'); }
    catch (e) { ta.focus(); msg('Browser tidak mengizinkan baca clipboard otomatis. Tekan lama di kotak lalu pilih Tempel (atau Ctrl+V).', 'err'); }
  }

  /* ---------- komponen: pemilih tujuan ---------- */
  function picker(cat, getText, label) {
    const box = document.createElement('div'); box.className = 'bg-pickrow';
    const sel = document.createElement('select');
    const fill = () => { sel.textContent = ''; Links.list(cat).forEach(p => sel.add(new Option(p.n + (p.q ? ' · terisi otomatis' : ''), p.id))); sel.value = Links.cur(cat).id; };
    fill();
    const go = document.createElement('button'); go.type = 'button'; go.textContent = label || '📋 Salin & buka'; go.onclick = () => goProv(cat, getText());
    if (label === null) go.hidden = true;
    const eb = document.createElement('button'); eb.type = 'button'; eb.className = 's'; eb.textContent = '✏️'; eb.title = 'Ubah / tambah link tujuan';
    const ed = document.createElement('div'); ed.className = 'bg-edit'; ed.hidden = true;
    ed.innerHTML = '<input class="nm" placeholder="Nama (mis. Kling)"><input class="ur" placeholder="https://…"><button type="button" class="s sv">Simpan link ini</button><button type="button" class="s ad">Tambah sebagai baru</button><button type="button" class="s rm">Hapus / kembalikan</button>';
    const nm = ed.querySelector('.nm'), ur = ed.querySelector('.ur');
    const load = () => { const p = Links.cur(cat); nm.value = p.n; nm.disabled = !!p.def; ur.value = p.url; };
    sel.onchange = () => { Links.setSel(cat, sel.value); load(); };
    eb.onclick = () => { ed.hidden = !ed.hidden; load(); };
    ed.querySelector('.sv').onclick = () => { const u = ur.value.trim(); if (!Links.okUrl(u)) return msg('Link harus diawali https://', 'err'); Links.update(cat, Links.cur(cat).id, nm.value.trim(), u); fill(); msg('Link disimpan.', 'ok'); };
    ed.querySelector('.ad').onclick = () => { const u = ur.value.trim(); if (!Links.okUrl(u)) return msg('Link harus diawali https://', 'err'); Links.add(cat, nm.value.trim() || 'Link saya', u); fill(); load(); msg('Link baru ditambahkan.', 'ok'); };
    ed.querySelector('.rm').onclick = () => { Links.remove(cat, Links.cur(cat).id); fill(); load(); msg('Dihapus / dikembalikan ke bawaan.', 'ok'); };
    box.append(sel, go, eb, ed);
    return box;
  }

  function fileBtn(label, accept, cb, cls = 's') {
    const w = document.createElement('span'), b = document.createElement('button'), i = document.createElement('input');
    b.type = 'button'; b.className = cls; b.textContent = label; i.type = 'file'; i.accept = accept; i.hidden = true;
    b.onclick = () => i.click();
    i.onchange = async () => { const f = i.files[0]; i.value = ''; if (!f) return; b.disabled = true; try { await cb(f); } catch (e) { msg(e.message || String(e), 'err'); } b.disabled = false; };
    w.append(b, i); return w;
  }

  /* ---------- audio ---------- */
  const actx = () => root.AIPipeline.audioCtx();
  const decodeBlob = async b => await actx().decodeAudioData(await b.arrayBuffer());
  function stopPlay() { if (curSrc) { try { curSrc.stop(); } catch (e) { /* abaikan */ } curSrc = null; } }
  function playBuf(buf) {
    stopPlay(); const c = actx(), s = c.createBufferSource(); s.buffer = buf; s.connect(c.destination); s.start(); curSrc = s; s.onended = () => { if (curSrc === s) curSrc = null; };
  }
  function setAudio(s, pcm, sr) {
    const r = processScene(pcm, sr, s.text), buf = actx().createBuffer(1, r.pcm.length, sr);
    buf.copyToChannel(r.pcm, 0);
    s.buf = buf; s.words = r.words; s.env = null; s.zc = null; s.dV = 0; s._ab = 1;
    put('audio:' + ens(s), wavBlob(r.pcm, sr));
    return r;
  }
  function clearAudio(s) { s.buf = null; s.words = null; s.env = null; s.zc = null; s.dV = 1; s._ab = 0; KV.del('audio:' + ens(s)).catch(() => { }); }
  const splitOK = () => { const a = A(), f = st.full; return !!(f && f.uids.length === a.S.length && a.S.every((s, i) => s.uid === f.uids[i])); };
  function detachSplit() { if (st.full) { st.full = null; KV.del('audio:full').catch(() => { }); } }
  function applySplit() {
    const a = A(), f = st.full, dur = f.pcm.length / f.sr, pts = [0].concat(f.cuts, [dur]);
    a.S.forEach((s, i) => setAudio(s, f.pcm.subarray(Math.floor(pts[i] * f.sr), Math.floor(pts[i + 1] * f.sr)), f.sr));
    save();
  }
  function reapply(i) {
    const a = A(), f = st.full, dur = f.pcm.length / f.sr, pts = [0].concat(f.cuts, [dur]);
    [i, i + 1].forEach(k => { if (a.S[k]) setAudio(a.S[k], f.pcm.subarray(Math.floor(pts[k] * f.sr), Math.floor(pts[k + 1] * f.sr)), f.sr); });
    save();
  }
  async function loadFull(file) {
    const a = A(); if (!a.S.length) throw new Error('Isi naskah (langkah 2) dulu supaya audio bisa dipotong per adegan.');
    msg('Membaca audio…');
    const buf = await decodeBlob(file), pcm = monoOf(buf);
    if (pcm.length / buf.sampleRate < 1) throw new Error('Audio terlalu pendek.');
    st.full = { blob: file, pcm, sr: buf.sampleRate, cuts: [], uids: a.S.map(ens) };
    st.full.cuts = planCuts(pcm, buf.sampleRate, a.S.map(s => s.text));
    put('audio:full', file); applySplit();
    msg(`Audio ${fmt(pcm.length / buf.sampleRate)} dipotong menjadi ${a.S.length} adegan. Dengarkan tiap adegan; kalau batasnya meleset, geser dengan ◀ ▶.`, 'ok');
    render();
  }
  async function loadOne(s, file) {
    const buf = await decodeBlob(file); detachSplit(); setAudio(s, monoOf(buf), buf.sampleRate); save(); render();
  }

  /* ---------- media (klip / gambar) ---------- */
  function freeMedia(s, which) {
    if (which !== 'img' && s._cu) { try { URL.revokeObjectURL(s._cu); } catch (e) { /* abaikan */ } s._cu = null; }
    if (which !== 'clip' && s._iu) { try { URL.revokeObjectURL(s._iu); } catch (e) { /* abaikan */ } s._iu = null; }
  }
  async function attachClip(s, file, persist = true) {
    if (s._cu) { URL.revokeObjectURL(s._cu); s._cu = null; }
    const v = document.createElement('video'), url = URL.createObjectURL(file);
    v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = url;
    const ok = await new Promise(res => { v.onloadeddata = () => res(true); v.onerror = () => res(false); setTimeout(() => res(!v.error), 10000); });
    if (!ok) { URL.revokeObjectURL(url); throw new Error('Browser tidak bisa membaca video ini. Unduh ulang dalam format MP4 (H.264) lalu coba lagi.'); }
    s.clip = v; s._cu = url; s.auto = 0; s.dC = 0; s.dT = 0; s.dI = 0; s._cb = 1; s._cn = file.name || 'klip';
    if (persist) put('clip:' + ens(s), file);
  }
  async function attachImg(s, file, persist = true) {
    if (s._iu) { URL.revokeObjectURL(s._iu); s._iu = null; }
    const url = URL.createObjectURL(file), im = new Image();
    await new Promise((res, rej) => { im.onload = res; im.onerror = () => rej(new Error('Gambar tidak bisa dibaca.')); im.src = url; });
    s.img = im; s._iu = url; s.imgUp = 1; s._ib = 1; s.dI = 0; s.dT = 0; s._in = file.name || 'gambar';
    if (persist) put('img:' + ens(s), file);
  }
  function dropMedia(s) {
    if (s.clip) { try { s.clip.pause(); } catch (e) { /* abaikan */ } }
    freeMedia(s); s.clip = null; if (s.imgUp) s.img = null; s.imgUp = 0; s._cb = 0; s._ib = 0; s.dC = 1; s.dI = 1; s.dT = 1;
    KV.del('clip:' + ens(s)).catch(() => { }); KV.del('img:' + ens(s)).catch(() => { });
  }

  /* ---------- manajemen adegan ---------- */
  function editText(o, t) {
    if (o.text === t) return;
    o.text = t; o.words = null; if (o._ab) clearAudio(o); o.dV = 1; o.dT = 1; if (!o.clip && !o.imgUp) { o.dI = 1; o.dC = 1; }
  }
  function applyLines(lines) {
    const a = A(), old = a.S;
    a.S = lines.map((t, i) => { const o = old[i]; if (o) { editText(o, t); return o; } const n = a.mk(t, i); ens(n); return n; });
    old.slice(lines.length).forEach(s => { dropMedia(s); clearAudio(s); });
    if (st.full && !splitOK()) detachSplit();
    save();
  }
  function moveScene(i, d) {
    const a = A(), j = i + d; if (j < 0 || j >= a.S.length) return;
    const t = a.S[i]; a.S[i] = a.S[j]; a.S[j] = t; detachSplit(); save(); render();
  }
  function removeScene(i) {
    const a = A(), s = a.S[i]; if (!s) return;
    if (!confirm('Hapus adegan ' + (i + 1) + '?')) return;
    dropMedia(s); clearAudio(s); a.S.splice(i, 1); detachSplit(); save(); render();
  }

  /* ---------- pemulihan proyek ---------- */
  async function restore() {
    const m = await KV.get('project'); if (!m || !m.scenes) return false;
    const a = A(), S = [];
    for (const x of m.scenes) {
      const s = Object.assign(a.mk(x.text, S.length), { who: x.who || 'allfin', uid: x.uid, vp: x.vp || '', clipStart: x.clipStart || 0 });
      S.push(s);
      try {
        if (x.a) { const b = await KV.get('audio:' + x.uid); if (b) { const buf = await decodeBlob(b); const r = processScene(monoOf(buf), buf.sampleRate, s.text), nb = actx().createBuffer(1, r.pcm.length, buf.sampleRate); nb.copyToChannel(r.pcm, 0); s.buf = nb; s.words = r.words; s.dV = 0; s._ab = 1; } }
        if (x.c) { const b = await KV.get('clip:' + x.uid); if (b) await attachClip(s, b, false); }
        if (x.i) { const b = await KV.get('img:' + x.uid); if (b) await attachImg(s, b, false); }
      } catch (e) { console.warn('pulihkan adegan gagal', e); }
    }
    a.S = S; a.topic = m.topic || ''; a.idea = m.idea || '';
    st.opts = Object.assign(st.opts, m.opts || {});
    try {
      if (m.full) { const fb = await KV.get('audio:full'); if (fb) { const buf = await decodeBlob(fb); st.full = { blob: fb, pcm: monoOf(buf), sr: buf.sampleRate, cuts: m.full.cuts, uids: m.full.uids }; } }
      if (m.bgm) { const bb = await KV.get('bgm'); if (bb) { st.bgmBlob = bb; st.bgm = await decodeBlob(bb); } }
    } catch (e) { console.warn('pulihkan audio gagal', e); }
    return m;
  }

  /* ---------- teks prompt ---------- */
  const P = {
    ideas: topic => `Beri 5 judul ide video pendek berbahasa Indonesia tentang "${topic || '[isi topik]'}". Tulis sebagai daftar bernomor, satu ide per baris, tanpa penjelasan tambahan.`,
    script: (idea, n) => `Tulis naskah narasi video pendek ${n} adegan berjudul "${idea || '[isi judul]'}" dalam bahasa Indonesia santai. Format: satu adegan per baris, tanpa nomor, tanpa label "Adegan", tanpa judul, pembuka, penutup, atau catatan visual. Tiap adegan 1-2 kalimat pendek yang enak dibacakan. Kalimat pertama harus menarik perhatian (hook).`,
    vp: (text, i, n, style, dur) => `Vertical 9:16 video, ${dur} seconds. Scene ${i + 1} of ${n}. Visualize this narration (Indonesian): "${text}". Style: ${(root.STYLES && root.STYLES[style]) || style}. Smooth cinematic camera movement, natural motion, consistent characters and setting across scenes, no on-screen text, no subtitles, no speech.`
  };
  function spellOut(t) {
    const nv = NV(); if (!nv) return t;
    return String(t).split(/\s+/).filter(Boolean).map(nv.speakToken).filter(x => x !== '').join(' ').replace(/\s+([,.!?;:…])/g, '$1');
  }

  /* ---------- kerangka dialog ---------- */
  const STEPS = [['1', 'Ide'], ['2', 'Naskah'], ['3', 'Suara'], ['4', 'Video'], ['5', 'Gabung']];
  function build() {
    if ($('#dBridge')) return;
    const css = document.createElement('style');
    css.textContent = `
#dBridge{width:min(780px,96vw);max-height:94vh;overflow:auto}
.bg-nav{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}
.bg-nav button{margin:0;padding:8px 12px;font-size:12.5px}
.bg-hint{font-size:12.5px;color:var(--mut);line-height:1.5;margin:0 0 10px}
.bg-lbl{display:block;font-size:11.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--mut);margin:12px 0 5px}
#dBridge textarea{min-height:90px;font-size:13px}
#dBridge textarea.tall{min-height:150px}
.bg-pickrow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px}
.bg-pickrow button,.bg-act button,.bg-foot button{margin:0}
.bg-pickrow select{max-width:100%}
.bg-edit{flex-basis:100%;display:flex;gap:6px;flex-wrap:wrap;padding:8px;border-radius:12px;background:var(--bg);border:1px dashed var(--bd)}
.bg-edit[hidden]{display:none}
.bg-edit input{flex:1;min-width:140px;padding:8px 10px;font-size:12.5px}
.bg-edit button{padding:7px 10px;font-size:12px}
.bg-act{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px}
.bg-msg{min-height:20px;font-size:12.5px;font-weight:600;color:var(--mut);margin-top:10px}
.bg-msg.ok{color:#15803d}.bg-msg.err{color:#dc2626}
.bg-foot{display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;margin-top:12px;padding-top:12px;border-top:1px solid var(--bd)}
.bg-idea{display:block;width:100%;text-align:left;margin:6px 0 0;background:var(--bg);color:var(--tx);border:1px solid var(--bd);box-shadow:none}
.bg-row{border:1px solid var(--bd);background:var(--bg);border-radius:14px;padding:10px 12px;margin-top:8px}
.bg-rh{display:flex;gap:8px;align-items:flex-start}
.bg-rh b{flex:none;min-width:22px}
.bg-t{flex:1;min-width:0;font-size:13px;line-height:1.4}
.bg-tag{font-size:11.5px;font-weight:700;color:var(--ac);white-space:nowrap}
.bg-row textarea{min-height:56px;margin-top:6px;font-size:12.5px}
.bg-row video{max-height:150px;width:auto;max-width:100%;margin-top:6px}
.bg-row input[type=number]{width:70px;padding:6px 8px;font-size:12.5px}
.bg-banner{padding:10px 12px;border-radius:12px;background:var(--bg);border:1px solid var(--ac);font-size:13px;margin-bottom:10px}
.bg-chk{display:flex;gap:8px;align-items:center;font-size:13px;margin-top:8px;font-weight:600}
.bg-chk input{width:auto}
.bg-sum{display:grid;gap:4px;font-size:13px;margin-top:6px}
@media(max-width:520px){.bg-pickrow select{flex:1 1 100%}}`;
    document.head.appendChild(css);
    const d = document.createElement('dialog'); d.id = 'dBridge';
    d.innerHTML = '<h2>🔗 Studio Sambung</h2><p class="bg-hint">Hubungkan app ini dengan AI di web: salin prompt → buka Gemini / ElevenLabs / generator video → tempel atau unggah hasilnya → app menggabungkan jadi satu video.</p><div id="bgBanner"></div><div class="bg-nav" id="bgNav"></div><div id="bgBody"></div><div class="bg-msg" id="bgMsg"></div><div class="bg-foot"><button type="button" class="s" id="bgBack">← Kembali</button><span><button type="button" class="s" id="bgClose">Tutup</button> <button type="button" id="bgNext">Lanjut →</button></span></div>';
    document.body.appendChild(d);
    $('#bgClose').onclick = () => { stopPlay(); d.close(); };
    $('#bgBack').onclick = () => go(st.step - 1);
    $('#bgNext').onclick = () => go(st.step + 1);
    d.addEventListener('close', () => { stopPlay(); saveNow(); });
    STEPS.forEach(([n, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.n = n; b.textContent = n + ' ' + t; b.onclick = () => go(+n); $('#bgNav').append(b); });
  }
  function go(n) { st.step = clamp(n, 1, 5); stopPlay(); render(); save(); const d = $('#dBridge'); if (d) d.scrollTop = 0; }

  function render() {
    const body = $('#bgBody'); if (!body) return;
    document.querySelectorAll('#bgNav button').forEach(b => { b.className = +b.dataset.n === st.step ? '' : 's'; });
    $('#bgBack').disabled = st.step === 1; $('#bgNext').style.display = st.step === 5 ? 'none' : '';
    body.textContent = '';
    [null, s1, s2, s3, s4, s5][st.step](body);
  }
  const mkEl = (html, host) => { const t = document.createElement('div'); t.innerHTML = html; while (t.firstChild) host.appendChild(t.firstChild); };

  /* tombol "Tempel dari clipboard" + kotak jawaban */
  function pasteBox(host, id, ph) {
    mkEl(`<label class="bg-lbl">Tempel jawaban dari web AI</label><textarea id="${id}" placeholder="${esc(ph)}"></textarea>`, host);
    return host.querySelector('#' + id);
  }
  /* kotak prompt yang ikut berubah mengikuti input sampai pengguna mengeditnya sendiri */
  function promptBox(host, id, get) {
    mkEl(`<label class="bg-lbl">Prompt (boleh diedit)</label><textarea id="${id}"></textarea>`, host);
    const ta = host.querySelector('#' + id); ta.value = get();
    ta.addEventListener('input', () => { st.dirty[id] = 1; });
    return { ta, refresh() { if (!st.dirty[id]) ta.value = get(); } };
  }

  /* ---------- 1 · Ide ---------- */
  function s1(h) {
    const a = A();
    mkEl('<p class="bg-hint"><b>Rida (ide)</b> — salin prompt ini ke Gemini/ChatGPT/Claude, lalu tempel balasannya di bawah. Atau pakai AI bawaan app.</p><label class="bg-lbl">Topik video</label><input id="bgTopic" placeholder="contoh: usaha barbershop">', h);
    const ti = h.querySelector('#bgTopic'); ti.value = a.topic || $('#topic').value || '';
    const pb = promptBox(h, 'bgP1', () => P.ideas(ti.value.trim()));
    ti.oninput = () => { a.topic = ti.value.trim(); $('#topic').value = ti.value; pb.refresh(); save(); };
    h.append(picker('text', () => pb.ta.value));
    const ta = pasteBox(h, 'bgR1', 'Tempel daftar ide di sini…');
    const act = document.createElement('div'); act.className = 'bg-act';
    const bp = document.createElement('button'); bp.type = 'button'; bp.className = 's'; bp.textContent = '📥 Tempel dari clipboard'; bp.onclick = () => pasteInto(ta);
    const br = document.createElement('button'); br.type = 'button'; br.textContent = '✅ Baca ide'; 
    const bai = document.createElement('button'); bai.type = 'button'; bai.className = 's'; bai.textContent = '🤖 Pakai AI bawaan';
    act.append(bp, br, bai); h.append(act);
    const list = document.createElement('div'); h.append(list);
    const show = () => {
      list.textContent = '';
      st.ideas.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'bg-idea'; b.textContent = (a.idea === t ? '✅ ' : '') + t; b.onclick = () => { a.idea = t; save(); show(); msg('Ide dipilih. Lanjut ke Naskah.', 'ok'); }; list.append(b); });
    };
    br.onclick = () => { const L = parseList(ta.value, 10); if (!L.length) return msg('Tidak ada ide yang terbaca. Tempel jawabannya dulu.', 'err'); st.ideas = L; show(); msg(L.length + ' ide terbaca. Klik salah satu.', 'ok'); };
    bai.onclick = async () => {
      const tp = ti.value.trim(); if (!tp) return msg('Isi topik dulu.', 'err');
      bai.disabled = true; msg('Rida mencari ide…'); a.off.work('rida', 'Cari ide…');
      try { st.ideas = await root.AIPipeline.ideas(tp); show(); msg('Ide siap. Klik salah satu.', 'ok'); } catch (e) { msg('AI bawaan gagal: ' + e.message, 'err'); }
      a.off.rest('rida'); bai.disabled = false;
    };
    mkEl('<label class="bg-lbl">Atau tulis judul ide sendiri</label>', h);
    const mi = document.createElement('input'); mi.placeholder = 'Judul video'; mi.value = a.idea || ''; mi.oninput = () => { a.idea = mi.value.trim(); save(); }; h.append(mi);
    show();
  }

  /* ---------- 2 · Naskah ---------- */
  function s2(h) {
    const a = A();
    mkEl('<p class="bg-hint"><b>Ayi (naskah)</b> — sama seperti ide: salin prompt, tempel balasan AI web ke bawah. Hasilnya otomatis dipecah jadi adegan.</p><label class="bg-lbl">Judul / ide</label><input id="bgIdea"><label class="bg-lbl">Jumlah adegan</label><input id="bgN" type="number" min="1" max="12" style="max-width:90px">', h);
    const ii = h.querySelector('#bgIdea'), ni = h.querySelector('#bgN'); ii.value = a.idea || ''; ni.value = st.opts.n || (root.CFG && CFG.scenes) || 5;
    const pb = promptBox(h, 'bgP2', () => P.script(ii.value.trim(), +ni.value || 5));
    ii.oninput = () => { a.idea = ii.value.trim(); pb.refresh(); save(); };
    ni.oninput = () => { st.opts.n = +ni.value || 5; pb.refresh(); };
    h.append(picker('text', () => pb.ta.value));
    const ta = pasteBox(h, 'bgR2', 'Tempel naskah dari AI di sini…');
    const act = document.createElement('div'); act.className = 'bg-act';
    const bp = document.createElement('button'); bp.type = 'button'; bp.className = 's'; bp.textContent = '📥 Tempel dari clipboard'; bp.onclick = () => pasteInto(ta);
    const br = document.createElement('button'); br.type = 'button'; br.textContent = '✅ Pakai naskah ini';
    const bai = document.createElement('button'); bai.type = 'button'; bai.className = 's'; bai.textContent = '🤖 Pakai AI bawaan';
    act.append(bp, br, bai); h.append(act);
    mkEl('<label class="bg-lbl">Naskah final (satu baris = satu adegan, boleh diedit)</label><textarea id="bgScript" class="tall"></textarea>', h);
    const sc = h.querySelector('#bgScript'); sc.value = a.S.map(s => s.text).join('\n');
    sc.onchange = () => { const L = sc.value.split('\n').map(x => x.trim()).filter(Boolean); applyLines(L); msg(L.length + ' adegan disimpan.', 'ok'); };
    br.onclick = () => {
      const L = parseScript(ta.value, +ni.value || 5); if (!L.length) return msg('Naskah tidak terbaca. Tempel jawaban AI dulu.', 'err');
      applyLines(L); sc.value = L.join('\n'); msg(L.length + ' adegan terbaca. Periksa/edit di kotak bawah, lalu Lanjut.', 'ok');
    };
    bai.onclick = async () => {
      const idea = ii.value.trim() || a.topic; if (!idea) return msg('Isi judul/ide dulu.', 'err');
      bai.disabled = true; msg('Ayi menulis naskah…'); a.off.work('ayi', 'Nulis naskah…');
      try { if (root.CFG) CFG.scenes = +ni.value || 5; const L = await root.AIPipeline.script(idea, a.topic); applyLines(L); sc.value = L.join('\n'); msg('Naskah siap. Periksa/edit lalu Lanjut.', 'ok'); } catch (e) { msg('AI bawaan gagal: ' + e.message, 'err'); }
      a.off.rest('ayi'); bai.disabled = false;
    };
  }

  /* ---------- 3 · Suara ---------- */
  function s3(h) {
    const a = A();
    if (!a.S.length) { mkEl('<p class="bg-hint">Belum ada naskah. Isi dulu di langkah 2.</p>', h); return; }
    mkEl(`<p class="bg-hint"><b>Syifa (suara)</b> — salin narasi, buka ElevenLabs, tempel, Generate, lalu <b>unduh MP3</b>. Kembali ke sini dan unggah filenya:
      satu file untuk semua adegan (otomatis dipotong per adegan) atau satu file per adegan. Adegan tanpa audio tetap disuarakan AI bawaan saat digabung.</p>
      <label class="bg-chk"><input type="checkbox" id="bgGap" checked> Beri baris kosong antar adegan (jeda lebih jelas, memudahkan pemotongan)</label>
      <label class="bg-chk"><input type="checkbox" id="bgSpell"> Eja angka &amp; singkatan jadi kata (mis. 1.500 → seribu lima ratus)</label>
      <label class="bg-lbl">Teks yang disalin <span id="bgCnt" style="text-transform:none;letter-spacing:0"></span></label><textarea id="bgNarr" class="tall" readonly></textarea>`, h);
    const gap = h.querySelector('#bgGap'), sp = h.querySelector('#bgSpell'), nt = h.querySelector('#bgNarr'), cnt = h.querySelector('#bgCnt');
    const build = () => { const t = a.S.map(s => sp.checked ? spellOut(s.text) : s.text).join(gap.checked ? '\n\n' : '\n'); nt.value = t; cnt.textContent = '· ' + t.length + ' karakter'; };
    gap.onchange = sp.onchange = build; build();
    h.append(picker('voice', () => nt.value, '📋 Salin narasi & buka'));
    mkEl('<p class="bg-hint" style="margin-top:8px">Teks panjang bisa melewati batas karakter per generate di layanan itu; bila ditolak, bagi jadi beberapa bagian dan unggah per adegan.</p><label class="bg-lbl">Unggah hasil suara</label>', h);
    const act = document.createElement('div'); act.className = 'bg-act';
    act.append(fileBtn('🎙️ Unggah 1 file untuk semua adegan', 'audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.opus', f => loadFull(f), ''));
    if (st.full && splitOK()) { const b = document.createElement('button'); b.type = 'button'; b.className = 's'; b.textContent = '✂️ Potong ulang otomatis'; b.onclick = () => { st.full.cuts = planCuts(st.full.pcm, st.full.sr, a.S.map(s => s.text)); applySplit(); render(); msg('Dipotong ulang.', 'ok'); }; act.append(b); }
    h.append(act);
    const K = st.full && splitOK() ? st.full.cuts.length : 0;
    a.S.forEach((s, i) => {
      const r = document.createElement('div'); r.className = 'bg-row';
      r.innerHTML = '<div class="bg-rh"><b>' + (i + 1) + '</b><div class="bg-t"></div><span class="bg-tag"></span></div><div class="bg-act"></div>';
      r.querySelector('.bg-t').textContent = s.text;
      r.querySelector('.bg-tag').textContent = s.buf ? '🎙️ ' + fmt(s.buf.duration) : 'belum ada (pakai AI bawaan)';
      const ac = r.querySelector('.bg-act');
      if (s.buf) { const p = document.createElement('button'); p.type = 'button'; p.className = 's'; p.textContent = '▶ Dengar'; p.onclick = () => playBuf(s.buf); ac.append(p); }
      if (i < K) {
        const l = document.createElement('button'), rr = document.createElement('button');
        [l, rr].forEach(b => { b.type = 'button'; b.className = 's'; });
        l.textContent = '◀ batas akhir'; l.title = 'Majukan batas akhir adegan ini 0,15 dtk lebih awal'; rr.textContent = 'batas akhir ▶'; rr.title = 'Mundurkan batas akhir adegan ini 0,15 dtk';
        const mv = d => { const f = st.full, dur = f.pcm.length / f.sr; f.cuts[i] = clamp(f.cuts[i] + d, (i ? f.cuts[i - 1] : 0) + 0.3, (i < K - 1 ? f.cuts[i + 1] : dur) - 0.3); reapply(i); render(); };
        l.onclick = () => mv(-0.15); rr.onclick = () => mv(0.15); ac.append(l, rr);
      }
      ac.append(fileBtn(s.buf ? '⬆ Ganti file' : '⬆ Unggah file adegan ini', 'audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.opus', f => loadOne(s, f)));
      if (s.buf) { const x = document.createElement('button'); x.type = 'button'; x.className = 's'; x.textContent = '✖'; x.title = 'Hapus audio adegan ini'; x.onclick = () => { detachSplit(); clearAudio(s); save(); render(); }; ac.append(x); }
      h.append(r);
    });
  }

  /* ---------- 4 · Video ---------- */
  function s4(h) {
    const a = A();
    if (!a.S.length) { mkEl('<p class="bg-hint">Belum ada naskah. Isi dulu di langkah 2.</p>', h); return; }
    mkEl(`<p class="bg-hint"><b>Bima (video)</b> — tiap adegan punya prompt visual. Salin, buat klip di generator video pilihanmu, unduh, lalu unggah ke adegan yang sama. Urutan, penghapusan, dan awal klip bisa diatur di sini.</p>
      <label class="bg-lbl">Durasi klip yang diminta (detik)</label><select id="bgDur"><option>5</option><option>6</option><option>8</option><option>10</option></select>`, h);
    const du = h.querySelector('#bgDur'); du.value = String(st.opts.dur || 8);
    du.onchange = () => { st.opts.dur = +du.value; save(); };
    const act = document.createElement('div'); act.className = 'bg-act';
    const bl = document.createElement('button'); bl.type = 'button'; bl.className = 's'; bl.textContent = '🧩 Buat prompt (cepat)';
    const bi = document.createElement('button'); bi.type = 'button'; bi.className = 's'; bi.textContent = '✨ Prompt visual dengan AI bawaan';
    const bc = document.createElement('button'); bc.type = 'button'; bc.className = 's'; bc.textContent = '📋 Salin semua prompt';
    const ba = document.createElement('button'); ba.type = 'button'; ba.className = 's'; ba.textContent = '＋ Tambah adegan';
    act.append(bl, bi, bc, ba); h.append(act);
    h.append(picker('video', () => '', null));
    const style = () => $('#style').value;
    bl.onclick = () => { a.S.forEach((s, i) => { s.vp = P.vp(s.text, i, a.S.length, style(), st.opts.dur || 8); }); save(); render(); msg('Prompt dibuat. Edit bila perlu.', 'ok'); };
    bi.onclick = async () => {
      bi.disabled = true; msg('Sarmain menulis prompt visual…'); a.off.work('sarmain', 'Prompt video…');
      try {
        const dur = st.opts.dur || 8;
        const raw = await root.AIPipeline.chat(`Untuk tiap adegan narasi berikut, tulis satu prompt Inggris (25-45 kata) untuk membuat klip video vertikal 9:16 berdurasi ${dur} detik, gaya "${(root.STYLES && STYLES[style()]) || style()}", gerakan kamera sinematik, tokoh dan suasana konsisten antar adegan, tanpa teks di layar dan tanpa dialog. Narasi: ${JSON.stringify(a.S.map(s => s.text))}. Balas HANYA array JSON string.`, 'sarmain');
        const arr = root.AIPipeline.parse(raw || ''); let n = 0;
        a.S.forEach((s, i) => { if (arr && arr[i]) { s.vp = String(arr[i]); n++; } else s.vp = P.vp(s.text, i, a.S.length, style(), dur); });
        save(); render(); msg(n ? 'Prompt visual dari AI siap.' : 'AI bawaan tidak merespons; dipakai prompt cepat.', n ? 'ok' : 'err');
      } catch (e) { msg('Gagal: ' + e.message, 'err'); }
      a.off.rest('sarmain'); bi.disabled = false;
    };
    bc.onclick = async () => { const t = a.S.map((s, i) => 'Adegan ' + (i + 1) + ':\n' + (s.vp || P.vp(s.text, i, a.S.length, style(), st.opts.dur || 8))).join('\n\n'); msg((await copyText(t)) ? 'Semua prompt tersalin.' : 'Gagal menyalin.', 'ok'); };
    ba.onclick = () => { const n = a.mk('Teks adegan baru', a.S.length); ens(n); a.S.push(n); detachSplit(); save(); render(); };

    a.S.forEach((s, i) => {
      if (!s.vp) s.vp = P.vp(s.text, i, a.S.length, style(), st.opts.dur || 8);
      const r = document.createElement('div'); r.className = 'bg-row';
      r.innerHTML = '<div class="bg-rh"><b>' + (i + 1) + '</b><div class="bg-t"></div><span class="bg-tag"></span></div><textarea class="vp"></textarea><div class="bg-act"></div>';
      r.querySelector('.bg-t').textContent = s.text;
      r.querySelector('.bg-tag').textContent = s.clip ? '🎬 klip ✓' : (s.imgUp ? '🖼️ gambar ✓' : 'belum ada media');
      const vp = r.querySelector('.vp'); vp.value = s.vp; vp.oninput = () => { s.vp = vp.value; save(); };
      const ac = r.querySelector('.bg-act');
      const go = document.createElement('button'); go.type = 'button'; go.textContent = '📋 Salin & buka'; go.onclick = () => goProv('video', vp.value); ac.append(go);
      ac.append(fileBtn(s.clip ? '⬆ Ganti klip' : '🎬 Unggah klip', 'video/*,.mp4,.mov,.webm,.m4v', async f => { await attachClip(s, f); save(); render(); msg('Klip adegan ' + (i + 1) + ' terpasang.', 'ok'); }));
      ac.append(fileBtn('🖼️ Gambar', 'image/*', async f => { await attachImg(s, f); save(); render(); msg('Gambar adegan ' + (i + 1) + ' terpasang.', 'ok'); }));
      if (s.clip || s.imgUp) { const x = document.createElement('button'); x.type = 'button'; x.className = 's'; x.textContent = '🗑 Lepas media'; x.onclick = () => { dropMedia(s); save(); render(); }; ac.append(x); }
      if (s.clip) {
        const w = document.createElement('span'); w.innerHTML = 'Mulai di detik <input type="number" min="0" step="0.1">'; const ni = w.querySelector('input'); ni.value = s.clipStart || 0;
        ni.onchange = () => { s.clipStart = Math.max(0, +ni.value || 0); save(); }; ac.append(w);
      }
      ['↑', '↓', '✖'].forEach((t, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 's'; b.textContent = t; b.title = ['Naikkan', 'Turunkan', 'Hapus adegan'][k]; b.onclick = () => k === 2 ? removeScene(i) : moveScene(i, k ? 1 : -1); ac.append(b); });
      if (s._cu) { const v = document.createElement('video'); v.src = s._cu; v.controls = true; v.muted = true; v.playsInline = true; v.preload = 'metadata'; r.append(v); }
      else if (s._iu) { const im = document.createElement('img'); im.src = s._iu; im.style.cssText = 'max-height:120px;max-width:100%;border-radius:10px;margin-top:6px;display:block'; r.append(im); }
      h.append(r);
    });
  }

  /* ---------- 5 · Gabung ---------- */
  function s5(h) {
    const a = A(), STY = Object.keys(root.STYLES || {}).filter(k => !a.isToon(k));
    if (!a.S.length) { mkEl('<p class="bg-hint">Belum ada adegan.</p>', h); return; }
    const toonNow = a.isToon($('#style').value);
    if (!st.opts.fill) st.opts.fill = toonNow ? 'toon' : 'ai';
    if (!STY.includes(st.opts.gayaAI)) st.opts.gayaAI = STY[0] || 'Kartun 3D';
    const aud = a.S.filter(s => s.buf).length, clp = a.S.filter(s => s.clip || s.img).length;
    mkEl(`<p class="bg-hint"><b>Bima (editor)</b> — klip, suara, subtitle, dan musik digabung jadi satu video.</p>
      <div class="bg-sum"><div>🎙️ Suara unggahan: <b>${aud}</b>/${a.S.length} adegan${aud < a.S.length ? ' (sisanya disuarakan AI bawaan)' : ''}</div><div>🎬 Klip/gambar unggahan: <b>${clp}</b>/${a.S.length} adegan</div></div>
      <label class="bg-chk"><input type="checkbox" id="bgClean"> Klip/gambar unggahan tampil bersih (tanpa tokoh kartun &amp; efek, hanya subtitle)</label>
      <label class="bg-lbl">Adegan tanpa klip/gambar</label>
      <select id="bgFill"><option value="ai">Gambar AI otomatis</option><option value="toon">Animasi 2D hidup (gratis)</option></select>
      <select id="bgSty" style="margin-left:6px"></select>
      <label class="bg-lbl">Musik latar</label><select id="bgMood"></select>
      <label class="bg-lbl">Teks / subtitle</label><select id="bgCaps"></select>
      <label class="bg-lbl">Musik sendiri (opsional, menggantikan musik bawaan)</label><div class="bg-act" id="bgBgm"></div>`, h);
    const cl = h.querySelector('#bgClean'), fi = h.querySelector('#bgFill'), sy = h.querySelector('#bgSty'), mo = h.querySelector('#bgMood'), ca = h.querySelector('#bgCaps');
    cl.checked = !!st.opts.clean; cl.onchange = () => { st.opts.clean = cl.checked; save(); };
    STY.forEach(k => sy.add(new Option(k, k))); sy.value = st.opts.gayaAI;
    fi.value = st.opts.fill; sy.style.display = fi.value === 'ai' ? '' : 'none';
    fi.onchange = () => { st.opts.fill = fi.value; sy.style.display = fi.value === 'ai' ? '' : 'none'; save(); };
    sy.onchange = () => { st.opts.gayaAI = sy.value; save(); };
    [...$('#mood').options].forEach(o => mo.add(new Option(o.text, o.value))); mo.value = $('#mood').value; mo.onchange = () => { $('#mood').value = mo.value; };
    [...$('#caps').options].forEach(o => ca.add(new Option(o.text, o.value))); ca.value = $('#caps').value; ca.onchange = () => { $('#caps').value = ca.value; };
    const bb = h.querySelector('#bgBgm');
    const lab = document.createElement('span'); lab.style.cssText = 'font-size:12.5px;color:var(--mut)'; lab.textContent = st.bgm ? 'Terpasang · ' + fmt(st.bgm.duration) + ' (diulang bila lebih pendek)' : 'Belum ada.';
    bb.append(fileBtn('🎵 Unggah musik', 'audio/*,.mp3,.wav,.m4a,.aac,.ogg', async f => { st.bgm = await decodeBlob(f); st.bgmBlob = f; put('bgm', f); save(); render(); msg('Musik terpasang. Pastikan menu Musik bukan "Tanpa musik".', 'ok'); }), lab);
    if (st.bgm) { const x = document.createElement('button'); x.type = 'button'; x.className = 's'; x.textContent = '✖ Lepas'; x.onclick = () => { st.bgm = null; st.bgmBlob = null; KV.del('bgm').catch(() => { }); save(); render(); }; bb.append(x); }
    const go = document.createElement('button'); go.type = 'button'; go.style.marginTop = '14px'; go.textContent = '🎬 Gabungkan & render video'; go.onclick = merge; h.append(go);
  }

  /* ---------- gabungkan ---------- */
  function syncFlags() {
    const a = A(), o = st.opts;
    if (o.fill === 'toon') { if (!a.isToon($('#style').value)) { $('#style').value = a.TOON_STYLE; if ($('#caps').value === 'big') $('#caps').value = 'sub'; } }
    else if (a.isToon($('#style').value)) $('#style').value = o.gayaAI;
    const toon = a.isToon($('#style').value);
    a.S.forEach(s => {
      ens(s);
      if (s.clip || s.img) { s.dT = 0; s.dI = 0; s.dC = 0; }
      else if (toon) { s.dT = s.toon ? 0 : 1; s.dI = 0; }
      else { s.dT = s.prompt ? 0 : 1; s.dI = s.img ? 0 : 1; }
      s.clean = !!(o.clean && (s.clip || s.imgUp));
    });
  }
  async function merge() {
    const a = A(); if (!a.S.length) return msg('Belum ada adegan.', 'err');
    if (a.busy) return msg('Tunggu proses yang sedang berjalan selesai.', 'err');
    root.AIPipeline.audioCtx(); stopPlay(); syncFlags(); await saveNow();
    $('#dBridge').close(); a.off.work('bima', 'Gabung…');
    await a.produce();
  }

  /* musik sendiri menggantikan musik sintetis bawaan renderer */
  function patchMusic() {
    const VR = root.VideoRenderer; if (!VR || VR.prototype.__bridgeMusic) return;
    const orig = VR.prototype.music;
    VR.prototype.music = function (ctx, dst, t0, total, mood) {
      if (!st.bgm || mood === 'tanpa') return orig.call(this, ctx, dst, t0, total, mood);
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = st.bgm; src.loop = true; g.gain.setValueAtTime(0.16, t0); g.gain.setValueAtTime(0.16, t0 + Math.max(0.1, total - 2)); g.gain.linearRampToValueAtTime(0, t0 + total);
      src.connect(g); g.connect(dst); src.start(t0); src.stop(t0 + total + 0.1);
    };
    VR.prototype.__bridgeMusic = 1;
  }

  /* ---------- buka dialog ---------- */
  async function open(step) {
    build(); patchMusic();
    const a = A(); if (!a) return;
    const ban = $('#bgBanner'); ban.textContent = '';
    if (!a.S.length && st.hasSaved) {
      let m = null; try { m = await KV.get('project'); } catch (e) { /* abaikan */ }
      if (m && m.scenes && m.scenes.length) {
        ban.className = 'bg-banner';
        ban.innerHTML = 'Ada proyek tersimpan: <b>' + esc(m.idea || m.topic || 'tanpa judul') + '</b> · ' + m.scenes.length + ' adegan · ' + new Date(m.ts).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) + ' ';
        const b1 = document.createElement('button'), b2 = document.createElement('button');
        b1.type = b2.type = 'button'; b1.textContent = 'Lanjutkan'; b2.className = 's'; b2.textContent = 'Hapus'; b1.style.margin = b2.style.margin = '6px 6px 0 0';
        b1.onclick = async () => { b1.disabled = true; msg('Memulihkan proyek…'); try { const r = await restore(); ban.textContent = ''; ban.className = ''; if (r) { st.step = clamp(r.step || 1, 1, 5); render(); msg('Proyek dipulihkan.', 'ok'); } } catch (e) { msg('Gagal memulihkan: ' + e.message, 'err'); } };
        b2.onclick = async () => { if (!confirm('Hapus proyek tersimpan beserta audio dan klipnya?')) return; await KV.clear().catch(() => { }); st.hasSaved = false; syncBtn(); ban.textContent = ''; ban.className = ''; };
        ban.append(b1, b2);
      }
    } else ban.className = '';
    if (step) st.step = step;
    render();
    if (!$('#dBridge').open) $('#dBridge').showModal();
  }

  /* ---------- sambungan ke halaman utama ---------- */
  function init() {
    const bb = $('#bridgeBtn'); if (bb) bb.onclick = () => open(1);
    const tb = $('#toBridge');
    if (tb) tb.onclick = () => {
      const a = A(), L = $('#txt').value.split('\n').map(x => x.trim()).filter(Boolean);
      if (L.length) applyLines(L);
      $('#dS').close(); a.off.rest('allfin'); open(3);
    };
    KV.get('project').then(m => { if (m && m.scenes && m.scenes.length) { st.hasSaved = true; syncBtn(); } }).catch(() => { });
    root.Bridge = Object.assign({ open, parseList, parseScript, planCuts }, { state: st });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

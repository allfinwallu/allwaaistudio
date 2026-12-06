/* publishKit.js v1 - Setelah render: buat thumbnail, caption + hashtag otomatis (AI), lalu kirim ke TikTok.
   API: PublishKit.open({blob, ext, title, topic, scenes})

   Batasan jujur: TikTok TIDAK menyediakan cara bagi web/aplikasi lain untuk mengisi video + caption ke dalam app-nya
   tanpa izin resmi (Content Posting API butuh audit). Jadi alurnya:
   - HP (Android/iOS, HTTPS/PWA): caption disalin otomatis -> lembar "Bagikan" terbuka dengan file video -> pilih TikTok -> tempel caption.
   - Bila berbagi file tidak didukung / di komputer: video diunduh, caption disalin, halaman unggah TikTok (atau app TikTok di HP) dibuka. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const TEMPLATES = { klasik: 'Klasik (kuning tebal)', banner: 'Banner oranye', neon: 'Neon gelap' };
  const FRACS = [0.06, 0.2, 0.36, 0.52, 0.68, 0.86];
  let st = null; // state sesi yang sedang dibuka

  /* ---------- video -> frame ---------- */
  async function loadVideo(blob) {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.src = URL.createObjectURL(blob);
    await new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('Video terlalu lama dibuka')), 12000);
      v.onloadedmetadata = () => { clearTimeout(t); res(); };
      v.onerror = () => { clearTimeout(t); rej(new Error('Video tidak bisa dibaca browser')); };
    });
    if (!isFinite(v.duration)) { // webm hasil MediaRecorder sering tanpa durasi
      v.currentTime = 1e101;
      await new Promise(r => { v.ontimeupdate = () => { v.ontimeupdate = null; r(); }; setTimeout(r, 3000); });
      v.currentTime = 0;
    }
    return v;
  }
  const seek = (v, t) => new Promise(res => {
    const done = () => { v.onseeked = null; res(); };
    v.onseeked = done; v.currentTime = t; setTimeout(done, 3500);
  });
  async function grabFrames(blob) {
    const v = await loadVideo(blob), out = [], d = isFinite(v.duration) && v.duration > 0 ? v.duration : 3;
    try {
      for (const f of FRACS) {
        await seek(v, Math.min(d - 0.05, d * f));
        const c = document.createElement('canvas');
        c.width = v.videoWidth || 720; c.height = v.videoHeight || 1280;
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        out.push(c);
      }
    } finally { URL.revokeObjectURL(v.src); }
    return out;
  }

  /* ---------- gambar thumbnail 1080x1920 ---------- */
  function wrap(g, text, maxW) {
    const ws = text.split(/\s+/).filter(Boolean), ls = []; let l = '';
    ws.forEach(w => { const n = l ? l + ' ' + w : w; if (g.measureText(n).width > maxW && l) { ls.push(l); l = w; } else l = n; });
    if (l) ls.push(l); return ls;
  }
  function fitText(g, text, maxW) {
    let size = 170, ls = [];
    for (; size >= 66; size -= 8) { g.font = `900 ${size}px system-ui, "Segoe UI", Roboto, sans-serif`; ls = wrap(g, text, maxW); if (ls.length <= 4 && ls.every(x => g.measureText(x).width <= maxW)) break; }
    return { size, ls };
  }
  function drawThumb(cv, fr, title, tpl) {
    const W = 1080, H = 1920; cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    const r = Math.max(W / fr.width, H / fr.height);
    g.drawImage(fr, (W - fr.width * r) / 2, (H - fr.height * r) / 2, fr.width * r, fr.height * r);
    const text = String(title || '').trim().toUpperCase();
    if (!text) return;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const { size, ls } = fitText(g, text, W * 0.84), lh = size * 1.12, y0 = H * 0.6 - ((ls.length - 1) * lh) / 2;
    if (tpl === 'banner') {
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, W, H);
      ls.forEach((l, i) => {
        const w = g.measureText(l).width + size * 0.7, y = y0 + i * lh;
        g.save(); g.translate(W / 2, y); g.rotate(-0.035);
        const gr = g.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, '#fb923c'); gr.addColorStop(1, '#ea580c');
        g.fillStyle = gr; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
        g.beginPath(); g.roundRect(-w / 2, -lh * 0.52, w, lh * 1.04, 26); g.fill();
        g.shadowColor = 'transparent'; g.fillStyle = '#fff'; g.fillText(l, 0, 4); g.restore();
      });
    } else if (tpl === 'neon') {
      const vg = g.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.75);
      vg.addColorStop(0, 'rgba(8,6,24,.25)'); vg.addColorStop(1, 'rgba(8,6,24,.85)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
      ls.forEach((l, i) => {
        const y = y0 + i * lh;
        g.shadowColor = '#22d3ee'; g.shadowBlur = 50; g.lineWidth = size * 0.07; g.strokeStyle = '#e879f9'; g.strokeText(l, W / 2, y);
        g.shadowBlur = 24; g.fillStyle = '#fff'; g.fillText(l, W / 2, y);
      }); g.shadowBlur = 0; g.shadowColor = 'transparent';
    } else { // klasik
      const gr = g.createLinearGradient(0, H * 0.35, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.78)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      ls.forEach((l, i) => {
        const y = y0 + i * lh; g.lineWidth = size * 0.17; g.strokeStyle = '#000'; g.strokeText(l, W / 2, y);
        g.fillStyle = i % 2 ? '#fff' : '#ffe600'; g.fillText(l, W / 2, y);
      });
    }
  }

  /* ---------- caption & hashtag (AI, dengan cadangan) ---------- */
  const parseObj = t => { try { const m = String(t || '').match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; } catch (e) { return null; } };
  const tagify = s => { const t = String(s || '').replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, ''); return t ? '#' + t : ''; };
  const slug = s => String(s || '').toLowerCase().split(/\s+/).filter(w => w.length > 3).slice(0, 2).map(tagify).filter(Boolean);
  function fallback(title, topic) {
    const t = title || topic || 'video ini';
    return {
      hooks: [String(t).split(/\s+/).slice(0, 5).join(' '), 'Ternyata begini!', 'Jarang ada yang tahu'],
      captions: [
        { gaya: 'Penasaran', teks: `Kamu pasti belum tahu soal ini 👀 ${t}. Tonton sampai habis ya!` },
        { gaya: 'Edukatif', teks: `${t}: simak penjelasan singkatnya. Simpan biar nggak lupa 📌` },
        { gaya: 'Santai', teks: `Auto kepikiran terus sama ${t} 😅 Kamu pernah ngalamin juga? Komen di bawah!` }
      ],
      hashtags: ['#fyp', '#fypindonesia', '#tiktokindonesia', ...slug(topic || title), '#tips', '#edukasi', '#viral'].filter((x, i, a) => a.indexOf(x) === i)
    };
  }
  async function aiPack({ title, topic, scenes }) {
    const fb = fallback(title, topic);
    if (!window.AIPipeline) return { ...fb, ai: false };
    const narasi = (scenes || []).map(s => s.text).join(' ').slice(0, 700);
    const raw = await AIPipeline.chat(
      `Kamu penulis konten TikTok Indonesia. Judul video: "${title || topic}". Topik: "${topic || title}". Isi narasi: ${narasi || '-'}\n` +
      'Balas HANYA satu objek JSON tanpa penjelasan, bentuk persis: ' +
      '{"hooks":["..","..",".."],"captions":[{"gaya":"Penasaran","teks":".."},{"gaya":"Edukatif","teks":".."},{"gaya":"Santai","teks":".."}],"hashtags":["#..", ... 10 buah]}. ' +
      'Aturan: hooks = 3 teks sampul (thumbnail) maksimal 5 kata, bikin penasaran, bahasa Indonesia. ' +
      'Tiap caption maksimal 150 karakter, kalimat pertama hook kuat, akhiri ajakan singkat (simpan/komen/bagikan), boleh 1-2 emoji, JANGAN taruh hashtag di dalam teks caption. ' +
      'hashtags = campuran populer (#fyp #fypindonesia) dan spesifik topik, tanpa spasi.', 'ayi');
    const o = parseObj(raw);
    if (!o) return { ...fb, ai: false };
    const hooks = (Array.isArray(o.hooks) ? o.hooks : []).map(x => String(x).trim()).filter(Boolean).slice(0, 3);
    const caps = (Array.isArray(o.captions) ? o.captions : []).map(c => ({ gaya: String(c.gaya || 'Caption').slice(0, 20), teks: String(c.teks || '').replace(/#\S+/g, '').trim() })).filter(c => c.teks).slice(0, 3);
    const tags = (Array.isArray(o.hashtags) ? o.hashtags : []).map(tagify).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 12);
    return { hooks: hooks.length ? hooks : fb.hooks, captions: caps.length ? caps : fb.captions, hashtags: tags.length >= 3 ? tags : fb.hashtags, ai: !!(caps.length && tags.length >= 3) };
  }

  /* ---------- UI ---------- */
  function ensureDialog() {
    if ($('#dPub')) return $('#dPub');
    const css = document.createElement('style');
    css.textContent = `#dPub .pk{display:grid;grid-template-columns:minmax(150px,230px) 1fr;gap:14px;align-items:start}
#dPub .pk canvas.big{width:100%;aspect-ratio:9/16;border-radius:12px;background:#111;box-shadow:var(--sh)}
#dPub .strip{display:flex;gap:5px;margin-top:8px;overflow-x:auto}
#dPub .strip canvas{width:38px;aspect-ratio:9/16;border-radius:6px;border:2px solid transparent;cursor:pointer;flex:none;background:#222}
#dPub .strip canvas.on{border-color:var(--ac)}
#dPub .chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
#dPub .chip{padding:6px 10px;border-radius:999px;border:1px solid var(--bd);background:var(--bg2);color:var(--tx);font-size:12.5px;font-weight:600;cursor:pointer;margin:0;box-shadow:none}
#dPub .chip.on{background:var(--ac);color:#fff;border-color:var(--ac)}
#dPub h3{margin:14px 0 2px;font-size:14px}
#dPub .hint{font-size:12px;color:var(--mut);margin:4px 0 0;line-height:1.45}
#dPub textarea{min-height:92px;width:100%}
#dPub input[type=text]{width:100%}
#dPub .scroll{max-height:76vh;overflow:auto}
@media(max-width:560px){#dPub .pk{grid-template-columns:1fr}#dPub .pk canvas.big{max-width:220px;margin:auto;display:block}}`;
    document.head.append(css);
    const d = document.createElement('dialog'); d.id = 'dPub';
    d.innerHTML = `<h2>🚀 Thumbnail &amp; Posting TikTok</h2><div class="scroll">
<div class="pk"><div><canvas class="big" id="pkCv"></canvas><div class="strip" id="pkStrip"></div></div>
<div><h3 style="margin-top:0">Teks thumbnail</h3><input type="text" id="pkTitle" maxlength="60" placeholder="Maks 5 kata biar kebaca">
<div class="chips" id="pkHooks"></div>
<div class="row" style="flex-wrap:wrap"><select id="pkTpl"></select><button class="s" id="pkSaveImg" style="margin:0">💾 Simpan thumbnail</button></div>
<p class="hint">Klik salah satu frame di bawah gambar untuk mengganti latar thumbnail. Teks ditaruh di tengah-bawah agar tidak tertutup tombol TikTok.</p></div></div>
<h3>Caption otomatis <span id="pkAi" class="hint"></span></h3>
<div class="chips" id="pkCaps"></div>
<textarea id="pkCap" placeholder="Caption…"></textarea>
<div class="chips" id="pkTags"></div>
<div class="row" style="flex-wrap:wrap"><span class="hint" id="pkCount" style="flex:1"></span><button class="s" id="pkRegen" style="margin:0">🔄 Buat ulang (AI)</button><button class="s" id="pkCopy" style="margin:0">📋 Salin caption</button></div>
<h3>Posting</h3>
<p class="hint" id="pkWarn" style="color:#b45309;font-weight:700"></p>
<button id="pkPost" style="width:100%;font-size:15px;padding:14px">📲 Kirim ke TikTok</button>
<p class="hint" id="pkHelp"></p><p class="hint" id="pkMsg" style="color:var(--ac2);font-weight:700"></p></div>
<button class="s" id="pkClose">Tutup</button>`;
    document.body.append(d);
    Object.entries(TEMPLATES).forEach(([k, n]) => $('#pkTpl', d).add(new Option(n, k)));
    $('#pkClose', d).onclick = () => d.close();
    d.addEventListener('close', () => { st = null; });
    return d;
  }
  const msg = t => { const m = $('#pkMsg'); if (m) m.textContent = t || ''; };
  const copyText = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { try { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e2) { return false; } } };
  const finalCaption = () => { const c = $('#pkCap').value.trim(), tg = [...document.querySelectorAll('#pkTags .chip.on')].map(x => x.textContent).join(' '); return (c + (tg ? '\n\n' + tg : '')).trim(); };
  function count() { const n = finalCaption().length; $('#pkCount').textContent = `${n} karakter` + (n > 2000 ? ' — terlalu panjang untuk TikTok, pangkas dulu' : ' · saran: 3–5 hashtag'); }
  const redraw = () => { if (st && st.frames[st.fi]) drawThumb($('#pkCv'), st.frames[st.fi], $('#pkTitle').value, $('#pkTpl').value); };
  const toBlob = (cv, type = 'image/png') => new Promise(res => cv.toBlob(res, type, 0.92));
  const safeName = s => (String(s || 'video').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 60) || 'video');
  function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }

  function fillPack(p) {
    st.pack = p;
    $('#pkAi').textContent = p.ai ? '(ditulis AI — boleh diedit)' : '(AI sedang tidak tersedia, pakai contoh — silakan edit)';
    const hk = $('#pkHooks'); hk.textContent = '';
    p.hooks.forEach(h => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = h; b.onclick = () => { $('#pkTitle').value = h.slice(0, 60); redraw(); }; hk.append(b); });
    if (!$('#pkTitle').value) { $('#pkTitle').value = (p.hooks[0] || st.title || '').slice(0, 60); redraw(); }
    const cp = $('#pkCaps'); cp.textContent = '';
    p.captions.forEach((c, i) => { const b = document.createElement('button'); b.className = 'chip' + (i === 0 ? ' on' : ''); b.textContent = c.gaya; b.onclick = () => { cp.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); b.classList.add('on'); $('#pkCap').value = c.teks; count(); }; cp.append(b); });
    $('#pkCap').value = p.captions[0].teks;
    const tg = $('#pkTags'); tg.textContent = '';
    p.hashtags.forEach((h, i) => { const b = document.createElement('button'); b.className = 'chip' + (i < 5 ? ' on' : ''); b.textContent = h; b.onclick = () => { b.classList.toggle('on'); count(); }; tg.append(b); });
    count();
  }

  async function postTikTok() {
    const text = finalCaption(); if (!text) { msg('Isi caption dulu.'); return; }
    const copied = copyText(text); // jangan di-await sebelum share agar gerakan klik tetap berlaku
    const ext = st.ext || 'mp4', name = safeName(st.title) + '.' + ext;
    const file = new File([st.blob], name, { type: st.blob.type || (ext === 'mp4' ? 'video/mp4' : 'video/webm') });
    if (isMobile && navigator.canShare && navigator.share) {
      let ok = false; try { ok = navigator.canShare({ files: [file] }); } catch (e) { /* abaikan */ }
      if (ok) {
        try {
          await navigator.share({ files: [file], title: st.title || 'Video', text });
          msg((await copied) ? 'Caption sudah disalin. Di TikTok, tempel (tahan lama → Tempel) di kolom deskripsi.' : 'Pilih TikTok, lalu tempel caption dari tombol "Salin caption".');
          return;
        } catch (e) { if (e && e.name === 'AbortError') { msg('Dibatalkan. Caption tetap tersalin.'); return; } console.warn('share gagal', e); }
      }
    }
    // cadangan: unduh video + buka TikTok
    download(st.blob, name);
    const okc = await copied;
    if (isMobile) {
      msg((okc ? 'Caption disalin. ' : '') + 'Video diunduh. Membuka TikTok… pilih "+", lalu video terbaru dari galeri.');
      const t0 = Date.now();
      setTimeout(() => {
        if (document.visibilityState === 'visible' && Date.now() - t0 < 4000) location.href = isAndroid ? 'intent://#Intent;scheme=snssdk1233;package=com.zhiliaoapp.musically;end' : 'snssdk1233://';
      }, 900);
      setTimeout(() => { if (document.visibilityState === 'visible') msg('TikTok tidak terbuka otomatis. Buka manual lalu pilih video dari galeri.'); }, 3500);
    } else {
      window.open('https://www.tiktok.com/tiktokstudio/upload', '_blank', 'noopener');
      msg((okc ? 'Caption disalin ke clipboard. ' : '') + 'Video diunduh. Di halaman TikTok yang terbuka: pilih file video itu, lalu tempel caption (Ctrl+V).');
    }
  }

  async function open(o) {
    if (!o || !o.blob) return;
    const d = ensureDialog();
    st = { blob: o.blob, ext: o.ext || 'mp4', title: o.title || o.topic || 'Video', topic: o.topic || '', scenes: o.scenes || [], frames: [], fi: 1, pack: null };
    $('#pkTitle').value = ''; $('#pkCap').value = ''; $('#pkHooks').textContent = ''; $('#pkCaps').textContent = ''; $('#pkTags').textContent = ''; $('#pkStrip').textContent = '';
    $('#pkAi').textContent = '(AI sedang menulis…)'; msg('');
    $('#pkHelp').textContent = isMobile
      ? 'HP: caption disalin otomatis, lalu lembar Bagikan terbuka — pilih TikTok. Setelah itu tempel caption di kolom deskripsi.'
      : 'Komputer: video diunduh, caption disalin, lalu halaman unggah TikTok dibuka. Pilih file video yang baru diunduh, lalu tempel caption. (TikTok tidak mengizinkan app lain mengisi caption langsung.)';
    const cod = String(o.blob.codec || ''), bad = st.ext === 'webm' || (cod && !/avc1|h264/i.test(cod));
    $('#pkWarn').textContent = bad ? '⚠️ Video ini direkam dengan ' + (st.ext === 'webm' ? 'format WebM' : 'codec ' + (cod.split('codecs=')[1] || 'non-H.264').split(',')[0]) + ', bukan H.264. TikTok sering menampilkannya patah-patah di menu edit. Render ulang memakai Chrome terbaru di HP Android atau Safari di iPhone, atau pakai Chrome biasa (bukan versi aplikasi/Electron tanpa H.264).' : '';
    const cv = $('#pkCv'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
    d.querySelector('#pkTpl').onchange = redraw;
    $('#pkTitle').oninput = redraw;
    $('#pkCap').oninput = count;
    $('#pkCopy').onclick = async () => msg((await copyText(finalCaption())) ? 'Caption disalin ✓' : 'Gagal menyalin, blok teks lalu salin manual.');
    $('#pkPost').onclick = () => postTikTok().catch(e => msg('Gagal: ' + e.message));
    $('#pkSaveImg').onclick = async () => {
      const b = await toBlob($('#pkCv')), name = safeName(st.title) + '-thumbnail.png';
      const f = new File([b], name, { type: 'image/png' });
      if (isMobile && navigator.canShare && navigator.share && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      download(b, name); msg('Thumbnail diunduh ✓');
    };
    $('#pkRegen').onclick = async () => { const b = $('#pkRegen'); b.disabled = true; $('#pkAi').textContent = '(AI sedang menulis…)'; const mine = st; const p = await aiPack(mine); if (st === mine) fillPack(p); b.disabled = false; };
    if (!d.open) d.showModal();

    const mine = st;
    const packP = aiPack(mine);
    try {
      mine.frames = await grabFrames(mine.blob);
      if (st !== mine) return;
      const strip = $('#pkStrip');
      mine.frames.forEach((f, i) => {
        const c = document.createElement('canvas'); c.width = 76; c.height = 135;
        const g = c.getContext('2d'), r = Math.max(76 / f.width, 135 / f.height); g.drawImage(f, (76 - f.width * r) / 2, (135 - f.height * r) / 2, f.width * r, f.height * r);
        if (i === mine.fi) c.classList.add('on');
        c.onclick = () => { mine.fi = i; strip.querySelectorAll('canvas').forEach(x => x.classList.remove('on')); c.classList.add('on'); redraw(); };
        strip.append(c);
      });
      redraw();
    } catch (e) { msg('Frame video gagal dibaca: ' + e.message + '. Caption & posting tetap bisa dipakai.'); }
    const p = await packP; if (st === mine) { fillPack(p); redraw(); }
  }

  window.PublishKit = { open, drawThumb, aiPack, fallback };
})();

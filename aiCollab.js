/* aiCollab.js v1.1 - Rapat Tim AI (dengan animasi karakter berkumpul di Ruang Diskusi Lt.1; butuh officeEngine.js v7.2): tiap karakter saling mengusulkan ide, mengomentari, dan membalas
   sebelum hasilnya dipakai. Terpasang di atas AIPipeline (ideas, script, storyboard) tanpa mengubah alur index.html.
   Juga berisi "Pasang ClassAI Pro": isi 1 API key, otomatis dipakai semua karakter.
   Butuh: aiPipeline.js (v3.5+), aiRouter.js. Tiap panggilan lewat AIPipeline.chat, jadi ikut timeout, cadangan, dan pemutus sirkuit. */
(() => {
  const P = window.AIPipeline;
  if (!P) { console.warn('aiCollab: AIPipeline belum dimuat'); return; }

  /* ---------- tim & kepribadian ---------- */
  const TEAM = {
    allfin: ['Allfin', 'produser/koordinator yang menilai keseluruhan dan memutuskan'],
    rida: ['Rida', 'pencari ide konten yang paham hook dan tren media sosial'],
    ayi: ['Ayi', 'penulis naskah narasi berbahasa Indonesia yang santai dan enak didengar'],
    sarmain: ['Sarmain', 'sutradara storyboard yang memikirkan visual tiap adegan'],
    nurma: ['Nurma', 'editor yang kritis soal hook pembuka, alur, kejelasan, dan ajakan penutup'],
    ikhsan: ['Ikhsan', 'pembuat gambar AI yang tahu mana prompt yang berhasil dan mana yang sering gagal digambar'],
    syifa: ['Syifa', 'pengisi suara yang tahu kalimat mana enak atau susah diucapkan dan bagaimana ritmenya']
  };
  const SK = 'allza-collab-v1';
  const st = (() => { try { return Object.assign({ on: true, rounds: 1, anim: true }, JSON.parse(localStorage.getItem(SK))); } catch (e) { return { on: true, rounds: 1, anim: true }; } })();
  const save = () => { try { localStorage.setItem(SK, JSON.stringify(st)); } catch (e) { /* abaikan */ } };

  /* ---------- log rapat ---------- */
  let logEl = null;
  const COLORS = { allfin: '#f97316', rida: '#ec4899', ayi: '#8b5cf6', sarmain: '#0ea5e9', nurma: '#10b981', ikhsan: '#eab308', syifa: '#f43f5e' };
  const E = () => (typeof off !== 'undefined' && off && typeof off.gather === 'function') ? off : null;
  const HEAT = /\b(tapi|namun|kurang|jangan|tidak setuju|salah|terlalu|sebaiknya diganti|lemah|membosankan)\b/i;
  let inMeeting = 0;
  async function say(role, text, to) {
    text = String(text || '').trim();
    if (!text) return;
    if (logEl) {
      const d = document.createElement('div');
      d.style.cssText = 'margin:0 0 7px;font-size:13px;line-height:1.45';
      const b = document.createElement('b');
      b.textContent = TEAM[role][0] + (to ? ' → ' + TEAM[to][0] : '') + ': ';
      b.style.color = COLORS[role] || 'inherit';
      d.append(b, document.createTextNode(text));
      logEl.append(d);
      logEl.scrollTop = logEl.scrollHeight;
    }
    const e = E(), ms = Math.min(7000, 1800 + text.length * 40);
    const first = text.split(/(?<=[.!?])\s/)[0];
    const bubble = first.length > 46 ? first.slice(0, 44) + '…' : first;   // gelembung 1 baris; teks lengkap ada di log
    try { if (e) e.speak(role, bubble, ms + 400, to, HEAT.test(text)); } catch (err) { /* abaikan */ }
    if (st.anim && e && inMeeting) await sleep(ms);
  }
  /* kumpulkan peserta di Ruang Diskusi Lt.1 (jalan ke meja rapat), lalu bubar di akhir */
  const Meet = {
    start(ids, presenter) {
      const e = E();
      if (!st.anim || !e) return Promise.resolve();
      inMeeting++;
      try { e.gather(ids, { presenter }); } catch (err) { return Promise.resolve(); }
      return e.waitArrive(ids, 25000);
    },
    end(ids) {
      const e = E();
      if (!st.anim || !e) return;
      inMeeting = Math.max(0, inMeeting - 1);
      try { e.disperse(ids); } catch (err) { /* abaikan */ }
    }
  };
  function head(t) {
    if (!logEl) return;
    const d = document.createElement('div');
    d.textContent = '— ' + t + ' —';
    d.style.cssText = 'margin:10px 0 6px;font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--mut)';
    logEl.append(d);
    logEl.scrollTop = logEl.scrollHeight;
  }
  const stat = t => { const el = document.getElementById('stat'); if (el) el.textContent = t; };

  /* ---------- util ---------- */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const parseObj = t => { try { const m = String(t || '').match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; } catch (e) { return null; } };
  const persona = r => `Kamu ${TEAM[r][0]}, ${TEAM[r][1]}, anggota tim ALLZA STUDIO AI yang membuat video pendek vertikal.`;
  async function ask(role, prompt) {
    try { const r = await P.chat(prompt, role); return r && String(r).trim() ? String(r).trim() : null; } catch (e) { return null; }
  }
  /* beberapa karakter berkomentar bersamaan (diberi jeda kecil supaya tidak kena batas laju API) */
  async function comments(reviewers, makePrompt, to) {
    const out = await Promise.all(reviewers.map(async (r, i) => {
      await sleep(i * 350);
      const t = await ask(r, persona(r) + '\n' + makePrompt(r) + '\nBalas HANYA komentarmu dalam bahasa Indonesia, maksimal 2 kalimat, sertakan satu usulan konkret.');
      return t ? [r, t.replace(/^["'\s]+|["'\s]+$/g, '')] : null;
    }));
    const ok = out.filter(Boolean);
    for (const [r, t] of ok) await say(r, t, to);
    return ok;
  }
  const digest = list => list.map(([r, t]) => `${TEAM[r][0]}: ${t}`).join('\n');

  const base = { ideas: P.ideas.bind(P), script: P.script.bind(P), storyboard: P.storyboard.bind(P) };

  /* ---------- 1) IDE: Rida usul -> tim komentar -> Rida membalas & memperbaiki ---------- */
  async function ideas(topic) {
    const team = ['rida', 'ayi', 'sarmain', 'nurma'], arrive = Meet.start(team, 'rida');
    try {
      const first = await base.ideas(topic);
      await arrive;
      head('Rapat ide: ' + topic);
      await say('rida', 'Ini usul ide dariku: ' + first.map((s, i) => (i + 1) + '. ' + s).join('  '));
      return await ideasTalk(topic, first);
    } finally { Meet.end(team); }
  }
  async function ideasTalk(topic, first) {
    const cm = await comments(['ayi', 'sarmain', 'nurma'], r =>
      `Topik video: "${topic}". Ide dari Rida: ${JSON.stringify(first)}. Dari sudut pandangmu (${TEAM[r][1]}), ide mana yang paling kuat dan apa yang perlu diubah?`, 'rida');
    if (!cm.length) return first;
    const raw = await ask('rida', persona('rida') + `\nTopik: "${topic}". Ide awalmu: ${JSON.stringify(first)}.\nKomentar rekan:\n${digest(cm)}\nBalas komentar itu lalu perbaiki ide-idemu. Balas HANYA JSON: {"balasan":"1-2 kalimat membalas rekan","ide":["5 judul ide video yang sudah diperbaiki"]}`);
    const o = parseObj(raw);
    if (o && Array.isArray(o.ide) && o.ide.length >= 3) {
      await say('rida', o.balasan || 'Sudah kuperbaiki sesuai masukan kalian.', cm[0][0]);
      return o.ide.map(String).slice(0, 5);
    }
    return first;
  }

  /* ---------- 2) NASKAH: Ayi menulis -> Sarmain, Syifa, Nurma mengomentari -> Ayi membalas & merevisi ---------- */
  async function script(idea, topic = '') {
    const team = ['ayi', 'sarmain', 'syifa', 'nurma'].concat(st.rounds > 1 ? ['allfin'] : []), arrive = Meet.start(team, 'ayi');
    try {
      const draft = await base.script(idea, topic);
      await arrive;
      head('Rapat naskah: ' + idea);
      await say('ayi', 'Draf naskahku: ' + draft.map((s, i) => (i + 1) + ') ' + s).join(' '));
      return await scriptTalk(idea, draft);
    } finally { Meet.end(team); }
  }
  async function scriptTalk(idea, cur) {
    for (let round = 0; round < st.rounds; round++) {
      const reviewers = round === 0 ? ['sarmain', 'syifa', 'nurma'] : ['nurma', 'allfin'];
      const focus = {
        sarmain: 'Apakah tiap adegan mudah divisualkan dan variatif? Usulkan visual yang lebih kuat.',
        syifa: 'Apakah kalimatnya enak dan mudah diucapkan, dengan ritme yang pas? Tunjuk kalimat yang terlalu panjang atau susah dilafalkan.',
        nurma: 'Apakah hook adegan pertama menarik, alurnya jelas, dan penutupnya mengajak bertindak?',
        allfin: 'Apakah naskah ini sudah layak diproduksi? Sebutkan satu hal terakhir yang perlu dibenahi.'
      };
      const cm = await comments(reviewers, r => `Judul video: "${idea}". Naskah per adegan: ${JSON.stringify(cur)}. ${focus[r]}`, 'ayi');
      if (!cm.length) break;
      const raw = await ask('ayi', persona('ayi') + `\nJudul: "${idea}". Naskahmu sekarang: ${JSON.stringify(cur)}.\nKomentar rekan:\n${digest(cm)}\nBalas komentar itu dan revisi naskahmu dengan mengambil usul yang masuk akal. Jumlah adegan tetap ${cur.length}, tiap adegan 1-2 kalimat pendek. Balas HANYA JSON: {"balasan":"1-2 kalimat membalas rekan","naskah":["..."]}`);
      const o = parseObj(raw);
      if (o && Array.isArray(o.naskah) && o.naskah.length >= 3 && o.naskah.length <= cur.length + 2) {
        cur = o.naskah.map(String);
        await say('ayi', o.balasan || 'Naskah sudah kurevisi.', cm[0][0]);
      } else break;
    }
    return cur;
  }

  /* ---------- 3) STORYBOARD: Sarmain menyusun -> Ikhsan & Allfin menilai -> Sarmain merevisi ---------- */
  async function storyboard(texts, ctx = '') {
    const team = ['sarmain', 'ikhsan', 'allfin', 'ayi'], arrive = Meet.start(team, 'sarmain');
    try {
      const draft = await base.storyboard(texts, ctx);
      await arrive;
      head('Rapat storyboard');
      await say('sarmain', 'Prompt visual sudah kususun untuk ' + texts.length + ' adegan. Mohon dicek.');
      return await storyTalk(texts, draft);
    } finally { Meet.end(team); }
  }
  async function storyTalk(texts, draft) {
    const cm = await comments(['ikhsan', 'allfin'], r =>
      `Narasi per adegan: ${JSON.stringify(texts)}. Prompt gambar Sarmain: ${JSON.stringify(draft)}. ` +
      (r === 'ikhsan'
        ? 'Mana prompt yang berisiko gagal digambar (teks di gambar, tangan rumit, terlalu banyak tokoh) atau tidak konsisten antar adegan? Usulkan perbaikannya.'
        : 'Apakah tiap prompt sesuai dengan narasinya dan dunia visualnya konsisten? Usulkan perbaikannya.'), 'sarmain');
    if (!cm.length) return draft;
    const raw = await ask('sarmain', persona('sarmain') + `\nPrompt gambarmu: ${JSON.stringify(draft)}. Narasi: ${JSON.stringify(texts)}.\nKomentar rekan:\n${digest(cm)}\nBalas komentar itu dan perbaiki promptnya. Tetap bahasa Inggris, 20-35 kata, tanpa teks/logo di gambar. Jumlah harus tepat ${texts.length}. Balas HANYA JSON: {"balasan":"1-2 kalimat membalas rekan","prompt":["..."]}`);
    const o = parseObj(raw);
    if (o && Array.isArray(o.prompt) && o.prompt.length === texts.length) {
      await say('sarmain', o.balasan || 'Prompt sudah kuperbaiki.', cm[0][0]);
      return o.prompt.map(String);
    }
    return draft;
  }

  /* ---------- pasang di atas AIPipeline (gagal apa pun -> pakai hasil awal) ---------- */
  const wrap = (name, fn, usesLog) => {
    P[name] = async function (...a) {
      if (!st.on) return base[name](...a);
      if (logEl && usesLog) logEl.style.display = '';
      try { return await fn(...a); }
      catch (e) { console.warn('[Rapat tim] gagal, pakai hasil awal:', e); return base[name](...a); }
    };
  };
  wrap('ideas', ideas, 1);
  wrap('script', script, 1);
  wrap('storyboard', storyboard, 1);

  /* ---------- ClassAI Pro: satu key untuk semua karakter ---------- */
  const STORE = 'allza-ai-v1';
  const cfg = () => (window.AIRouter && AIRouter._cfg && AIRouter._cfg()) || null;
  function persist(c) {
    const s = JSON.stringify(c);
    try {
      if (c.settings.remember) { localStorage.setItem(STORE, s); sessionStorage.removeItem(STORE); }
      else { sessionStorage.setItem(STORE, s); localStorage.removeItem(STORE); }
    } catch (e) { /* abaikan */ }
  }
  const slot = (key, model) => ({ p: 'classai', model, key, base: '', vf: '', vm: '', size: '' });

  function applyClassAI(key, mText, mImg, mVoice, mVideo) {
    const c = cfg();
    if (!c) throw new Error('AIRouter belum siap');
    Object.keys(c.roles).forEach(id => {
      c.roles[id].text[0] = slot(key, mText);
    });
    if (mImg && c.roles.ikhsan && c.roles.ikhsan.skill) c.roles.ikhsan.skill[0] = slot(key, mImg);
    if (mVoice && c.roles.syifa && c.roles.syifa.skill) c.roles.syifa.skill[0] = slot(key, mVoice);
    if (mVideo && c.roles.bima && c.roles.bima.skill) c.roles.bima.skill[0] = slot(key, mVideo === '-' ? '' : mVideo);
    persist(c);
    P.resetHealth && P.resetHealth();
  }

  function buildUI() {
    const anchor = document.getElementById('stat');
    if (!anchor || document.getElementById('teamBox')) return;
    const box = document.createElement('div');
    box.id = 'teamBox';
    box.style.cssText = 'margin:10px 0;padding:10px 12px;border:1px solid var(--bd);border-radius:14px;background:var(--bg)';
    box.innerHTML =
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
      '<label style="display:inline-flex;gap:6px;align-items:center;font-weight:700;font-size:13px"><input type="checkbox" id="teamOn" style="width:auto"> 👥 Rapat tim AI (saling usul &amp; balas)</label>' +
      '<label style="display:inline-flex;gap:6px;align-items:center;font-size:12.5px;font-weight:600"><input type="checkbox" id="teamAnim" style="width:auto"> 🎬 Animasi Ruang Diskusi</label>' +
      '<label style="display:inline-flex;gap:6px;align-items:center;font-size:12.5px;color:var(--mut)">Ronde naskah <select id="teamRounds"><option value="1">1</option><option value="2">2</option></select></label>' +
      '<button type="button" class="s" id="caBtn" style="margin:0">⚡ Pasang ClassAI Pro</button></div>' +
      '<div style="font-size:11.5px;color:var(--mut);margin-top:5px">Aktif: tiap tahap memakai sekitar 4-6 panggilan AI (ide, naskah, storyboard). Matikan bila ingin hemat kuota.</div>' +
      '<div id="teamLog" style="display:none;max-height:220px;overflow:auto;margin-top:8px;padding:8px 10px;border:1px dashed var(--bd);border-radius:10px"></div>';
    anchor.after(box);
    logEl = box.querySelector('#teamLog');
    const on = box.querySelector('#teamOn'), rd = box.querySelector('#teamRounds');
    on.checked = !!st.on; rd.value = String(st.rounds);
    const an = box.querySelector('#teamAnim');
    an.checked = !!st.anim;
    an.onchange = () => { st.anim = an.checked; save(); };
    on.onchange = () => { st.on = on.checked; save(); };
    rd.onchange = () => { st.rounds = +rd.value || 1; save(); };

    const dlg = document.createElement('dialog');
    dlg.id = 'dCA';
    dlg.innerHTML =
      '<h2>⚡ Pasang ClassAI Pro</h2>' +
      '<p style="margin:0 0 10px;font-size:13px;color:var(--mut);line-height:1.5">Isi API key ClassAI Pro sekali saja. Key dipakai untuk semua karakter (slot Utama). Slot Cadangan tidak diubah. Key hanya disimpan di browser ini dan jangan dibagikan ke siapa pun.</p>' +
      '<label style="font-size:12px;font-weight:700;color:var(--mut)">API key ClassAI</label>' +
      '<div style="display:flex;gap:6px;margin-bottom:8px"><input id="caKey" type="password" autocomplete="off" spellcheck="false" placeholder="tempel API key di sini" style="flex:1"><button type="button" class="s" id="caLoad" style="margin:0">📥 Muat model</button></div>' +
      '<label style="font-size:12px;font-weight:700;color:var(--mut)">Model teks (untuk semua karakter)</label>' +
      '<input id="caText" list="caTextL" autocomplete="off" placeholder="ketik atau pilih, mis. claude-sonnet-5" style="width:100%;margin-bottom:8px"><datalist id="caTextL"></datalist>' +
      '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px;font-weight:600;margin-bottom:6px"><input type="checkbox" id="caMedia" style="width:auto"> Pakai ClassAI juga untuk gambar (Ikhsan) dan suara (Syifa)</label>' +
      '<div id="caMediaBox" style="display:none;gap:6px;margin-bottom:8px"><input id="caImg" list="caImgL" placeholder="model gambar" style="width:100%;margin-bottom:6px"><datalist id="caImgL"></datalist><input id="caVoice" list="caVoiceL" placeholder="model suara (tts)" style="width:100%"><datalist id="caVoiceL"></datalist></div>' +
      '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px;font-weight:600;margin-bottom:6px"><input type="checkbox" id="caVid" style="width:auto"> Pakai ClassAI juga untuk klip video (Bima) <span style="font-weight:400;color:var(--mut)">· memakai kredit</span></label>' +
      '<div id="caVidBox" style="display:none;margin-bottom:8px"><input id="caVidM" placeholder="model video" value="kling-2.6" style="width:100%"></div>' +
      '<div id="caOut" style="font-size:12.5px;color:var(--mut);min-height:18px;margin-bottom:8px;word-break:break-word"></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" id="caApply">Terapkan ke semua karakter</button><button type="button" class="s" id="caTest">Tes koneksi</button><button type="button" class="s" id="caClose">Tutup</button></div>';
    document.body.append(dlg);
    const g = id => dlg.querySelector('#' + id), out = t => { g('caOut').textContent = t; };
    g('caMedia').onchange = () => { g('caMediaBox').style.display = g('caMedia').checked ? 'grid' : 'none'; };
    g('caVid').onchange = () => { g('caVidBox').style.display = g('caVid').checked ? 'block' : 'none'; };
    g('caClose').onclick = () => dlg.close();
    box.querySelector('#caBtn').onclick = () => {
      const c = cfg(), s = c && c.roles.allfin && c.roles.allfin.text[0];
      if (s && s.p === 'classai') { g('caKey').value = s.key || ''; g('caText').value = s.model || ''; }
      out(''); dlg.showModal();
    };
    const fill = (id, list) => { const dl = g(id); dl.innerHTML = ''; list.forEach(m => dl.append(new Option(m.id, m.id))); };
    // Katalog bawaan: daftar model teks langsung bisa dipilih tanpa memuat dulu
    if (window.CLASSAI_MODELS) fill('caTextL', window.CLASSAI_MODELS);
    g('caLoad').onclick = async () => {
      const key = g('caKey').value.trim();
      if (!key) return out('Isi API key dulu.');
      out('Memuat daftar model…'); g('caLoad').disabled = true;
      try {
        const A = AIRouter._adapters, s = { p: 'classai', key };
        const t = await A.models(s, 'text');
        fill('caTextL', t); out('✅ ' + t.length + ' model teks dimuat. Pilih atau ketik di kolom model.');
        try { fill('caImgL', await A.models(s, 'image')); } catch (e) { /* opsional */ }
        try { fill('caVoiceL', await A.models(s, 'voice')); } catch (e) { /* opsional */ }
      } catch (e) { out('❌ ' + e.message); }
      g('caLoad').disabled = false;
    };
    g('caTest').onclick = async () => {
      const key = g('caKey').value.trim(), m = g('caText').value.trim();
      if (!key || !m) return out('Isi API key dan model teks dulu.');
      out('Menguji…');
      try { const r = await AIRouter._adapters.text(slot(key, m), 'Balas hanya dengan satu kata: OK'); out('✅ Balasan: ' + String(r).slice(0, 60)); }
      catch (e) { out('❌ ' + e.message + (e.status === 404 ? ' (model tidak ditemukan, cek ID model)' : e.status === 401 || e.status === 403 ? ' (API key ditolak)' : '')); }
    };
    g('caApply').onclick = () => {
      const key = g('caKey').value.trim(), m = g('caText').value.trim();
      if (!key || !m) return out('Isi API key dan model teks dulu.');
      const media = g('caMedia').checked;
      const vid = g('caVid').checked ? (g('caVidM').value.trim() || '-') : '';
      try { applyClassAI(key, m, media ? g('caImg').value.trim() : '', media ? g('caVoice').value.trim() : '', vid); }
      catch (e) { return out('❌ ' + e.message); }
      out('✅ Tersimpan untuk semua karakter. Buka ⚙️ Pengaturan AI untuk melihat atau mengubah per karakter.');
      stat('ClassAI Pro terpasang untuk semua karakter.');
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI); else buildUI();

  window.AICollab = { settings: st, base, ideas, script, storyboard, applyClassAI };
})();

/* animDirector.js v1 - Sutradara animasi 2D (skill Sarmain)
   Membaca naskah lalu menentukan, PER KATA, kapan tokoh berganti ekspresi, bergestur, memunculkan properti,
   menggerakkan kamera, dan memutar efek suara - supaya animasi sesuai naskah dan tidak kaku.
   Memakai AI teks gratis (AIPipeline.chat: Puter / Pollinations / penyedia pengguna). Bila AI gagal, heuristik kata kunci
   bahasa Indonesia di bawah tetap menghasilkan rencana yang sesuai isi kalimat.

   Hasil per adegan (s.toon):
   { bg, emo, gest, cam, trans, prop, beats:[{w, emo?, gest?, prop?, sfx?, cam?}] }
   w = indeks kata (mulai 0) pada naskah adegan; videoRenderer menyalakan beat tepat saat kata itu diucapkan. */
(() => {
  const BG = ['kamar', 'kantor', 'jalan', 'malam', 'abstrak'];
  const EM = ['senang', 'sedih', 'kaget', 'marah', 'mikir', 'netral'];
  const GE = ['open', 'point', 'shrug', 'think', 'cheer', 'raise', 'chop', 'wave'];
  const CAM = ['push', 'pull', 'panL', 'panR', 'still'];
  const TR = ['slide', 'fade', 'zoom', 'wipe'];
  const SFX = ['pop', 'whoosh', 'ding', 'boing', 'none'];

  /* kata kunci -> emoji properti + efek suara (+ emosi/gestur bila relevan) */
  const KEY = [
    [/^(uang|duit|gaji|harga|rupiah|rp|biaya|untung|cuan|bayar|tabungan)/i, '💰', 'ding'],
    [/^(waktu|jam|menit|detik|hari|deadline|telat|cepat|lama)/i, '⏰', 'pop'],
    [/^(ide|gagasan|inspirasi|kreatif|solusi|terpikir|kepikiran)/i, '💡', 'ding'],
    [/^(otak|pikir|mikir|berpikir|bingung|ragu)/i, '🧠', 'pop'],
    [/^(buku|belajar|baca|membaca|sekolah|kuliah|ilmu|pelajaran)/i, '📚', 'pop'],
    [/^(hp|ponsel|handphone|aplikasi|internet|online|medsos|sosmed|gadget|layar)/i, '📱', 'pop'],
    [/^(komputer|laptop|coding|kode|program|software|digital|teknologi|data)/i, '💻', 'pop'],
    [/^(makan|makanan|kuliner|sarapan|lapar|masak|resep)/i, '🍜', 'pop'],
    [/^(kopi|ngopi|teh|minum)/i, '☕', 'pop'],
    [/^(tidur|ngantuk|istirahat|lelah|capek|begadang)/i, '😴', 'pop'],
    [/^(sehat|olahraga|lari|gym|kesehatan|bugar|diet)/i, '💪', 'pop'],
    [/^(sukses|berhasil|juara|menang|hebat|prestasi|target tercapai)/i, '🏆', 'ding'],
    [/^(cinta|sayang|suka|hati|keluarga|ibu|ayah|teman|sahabat)/i, '❤️', 'pop'],
    [/^(api|panas|terbakar|semangat|membara)/i, '🔥', 'whoosh'],
    [/^(bahaya|awas|hati-hati|waspada|ancaman|risiko|penipuan|scam)/i, '⚠️', 'boing'],
    [/^(rahasia|tersembunyi|diam-diam|misteri|jarang)/i, '🤫', 'pop'],
    [/^(tips|cara|langkah|trik|panduan|metode|strategi|mulai)/i, '✅', 'pop'],
    [/^(salah|gagal|kesalahan|rugi|mitos|bohong|hoaks|hoax|jangan)/i, '❌', 'boing'],
    [/^(bintang|favorit|terbaik|unggul|istimewa)/i, '⭐', 'ding'],
    [/^(rumah|tinggal|kamar|properti)/i, '🏠', 'pop'],
    [/^(mobil|motor|kendaraan|macet|perjalanan|jalan|mudik|liburan|wisata|travel)/i, '🚗', 'whoosh'],
    [/^(kerja|kantor|karier|karir|bisnis|usaha|bos|jabatan|profesi)/i, '💼', 'pop'],
    [/^(target|tujuan|fokus|sasaran|goal|impian|mimpi)/i, '🎯', 'ding'],
    [/^(naik|tumbuh|meningkat|berkembang|growth|grafik|statistik|persen)/i, '📈', 'whoosh'],
    [/^(turun|anjlok|merosot|menurun|krisis)/i, '📉', 'boing'],
    [/^(bumi|dunia|global|negara|indonesia|lingkungan|alam)/i, '🌍', 'pop'],
    [/^(air|hujan|banjir|laut|sungai)/i, '💧', 'pop'],
    [/^(lucu|tertawa|ketawa|ngakak|kocak|humor|bercanda)/i, '😂', 'pop'],
    [/^(musik|lagu|nyanyi|band|konser)/i, '🎵', 'pop'],
    [/^(foto|kamera|video|konten|film|youtube|tiktok|reels)/i, '🎬', 'pop'],
    [/^(kunci|rahasianya|inti|penting|ingat|catat)/i, '🔑', 'ding'],
    [/^(sedih|menangis|kecewa|patah|sepi|sendiri|kehilangan)/i, '😢', 'none'],
    [/^(kaget|terkejut|mengejutkan|ternyata|tiba-tiba|astaga|wow)/i, '😲', 'boing']
  ];
  const NUMW = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10 };
  const KEYCAP = ['0️⃣', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

  const words = t => String(t || '').split(/\s+/).filter(Boolean);
  const clean = w => w.toLowerCase().replace(/[^a-z0-9\-à-ÿ]/g, '');
  const pick = (v, list, d) => (typeof v === 'string' && list.includes(v) ? v : d);
  const emoOf = s =>
    /sedih|gagal|lelah|capek|bingung|tidak ada|nggak ada|belum|cuma|kecewa|rugi|sulit|susah|menyerah/i.test(s) ? 'sedih'
    : /kaget|ternyata|mengejutkan|tiba-tiba|astaga|wow|serius\?|bahaya/i.test(s) ? 'kaget'
    : /marah|kesal|jengkel|sebel|menyebalkan|bohong|penipu/i.test(s) ? 'marah'
    : /berhasil|sukses|senang|bahagia|tersenyum|hebat|keren|mantap|selamat|yuk|ayo|[!]/i.test(s) ? 'senang'
    : /\?|pernah|kenapa|mengapa|bagaimana|apa itu|coba|bayangkan|mungkin|ragu/i.test(s) ? 'mikir'
    : 'netral';
  const gestOf = (emo, i) => ({
    senang: ['cheer', 'open', 'raise'][i % 3], sedih: 'shrug', kaget: 'raise', marah: 'chop',
    mikir: 'think', netral: ['open', 'point', 'chop', 'open'][i % 4]
  }[emo] || 'open');
  const propOf = { sedih: '😢', kaget: '😲', marah: '😡', senang: '🎉', mikir: '🤔', netral: '✨' };

  /* Rencana cadangan (tanpa AI): beats dari kata kunci, angka, tanda baca */
  function heuristic(text, i, n) {
    const ws = words(text), emo = emoOf(text), beats = [];
    const used = new Set();
    ws.forEach((raw, k) => {
      if (beats.length >= 3) return;
      const w = clean(raw);
      if (!w) return;
      let hit = null;
      if (/^\d+$/.test(w) && +w >= 0 && +w <= 10) hit = { prop: KEYCAP[+w], gest: 'raise', sfx: 'pop' };
      else if (NUMW[w]) hit = { prop: KEYCAP[NUMW[w]], gest: 'raise', sfx: 'pop' };
      else {
        const m = KEY.find(r => r[0].test(w));
        if (m && !used.has(m[1])) hit = { prop: m[1], sfx: m[2], gest: 'point' };
      }
      if (hit && !(beats.length && k - beats[beats.length - 1].w < 3)) { used.add(hit.prop); beats.push(Object.assign({ w: k }, hit)); }
    });
    /* pergantian emosi di tengah kalimat: "tapi/namun/ternyata" -> kaget/mikir, "!" di akhir -> senang */
    const j = ws.findIndex(x => /^(tapi|namun|ternyata|sayangnya|padahal)/i.test(clean(x)));
    if (j > 0 && !beats.some(b => Math.abs(b.w - j) < 2)) beats.push({ w: j, emo: /ternyata/i.test(ws[j]) ? 'kaget' : 'mikir', gest: 'shrug', sfx: 'boing' });
    if (/[!]$/.test(text.trim()) && ws.length > 3) beats.push({ w: Math.max(0, ws.length - 2), emo: 'senang', gest: 'cheer', sfx: 'ding' });
    beats.sort((a, b) => a.w - b.w);
    const first = beats.find(b => b.prop);
    return {
      bg: BG[i % 4], emo, gest: gestOf(emo, i),
      cam: CAM[i % 4], trans: TR[i % TR.length],
      prop: first ? '' : propOf[emo], beats: beats.slice(0, 4)
    };
  }

  /* Rapikan keluaran AI agar aman dipakai renderer */
  function sanitize(o, text, i, n) {
    const f = heuristic(text, i, n), nw = words(text).length;
    if (!o || typeof o !== 'object') return f;
    const bt = Array.isArray(o.beats) ? o.beats : [];
    const beats = bt.map(b => ({
      w: Math.max(0, Math.min(nw - 1, parseInt(b && b.w, 10))),
      emo: pick(b && b.emo, EM, undefined), gest: pick(b && b.gest, GE, undefined),
      prop: typeof (b && b.prop) === 'string' && b.prop.trim() && [...b.prop.trim()].length <= 4 ? b.prop.trim() : undefined,
      sfx: pick(b && b.sfx, SFX, undefined)
    })).filter(b => Number.isFinite(b.w) && (b.emo || b.gest || b.prop || b.sfx))
      .sort((a, b) => a.w - b.w).slice(0, 4);
    const bg = pick(o.bg, BG, f.bg), emo = pick(o.emo, EM, f.emo);
    return {
      bg, emo, gest: pick(o.gest, GE, gestOf(emo, i)), cam: pick(o.cam, CAM, f.cam), trans: pick(o.trans, TR, f.trans),
      prop: typeof o.prop === 'string' && o.prop.trim() && [...o.prop.trim()].length <= 4 ? o.prop.trim() : (beats.some(b => b.prop) ? '' : f.prop),
      beats: beats.length ? beats : f.beats
    };
  }

  const AnimDirector = {
    heuristic,
    sanitize,
    async plan(texts, ctx = '') {
      const n = texts.length;
      const indexed = texts.map(t => words(t).map((w, k) => k + ':' + w).join(' '));
      const q =
        `Kamu sutradara animasi 2D untuk video pendek. Topik: "${ctx}". Tiap adegan punya narasi yang sudah diberi nomor kata (mulai 0). ` +
        `Buat arahan animasi yang SESUAI ISI KALIMAT, bukan acak. Balas HANYA array JSON berisi ${n} objek dengan format: ` +
        `{"bg":${JSON.stringify(BG)},"emo":${JSON.stringify(EM)},"gest":${JSON.stringify(GE)},"cam":${JSON.stringify(CAM)},"trans":${JSON.stringify(TR)},` +
        `"prop":"satu emoji inti adegan atau kosong","beats":[{"w":nomor kata,"emo":"opsional","gest":"opsional","prop":"emoji opsional","sfx":${JSON.stringify(SFX)}}]}. ` +
        `Aturan: pilih SATU nilai dari tiap daftar. beats 1-3 per adegan; "w" = nomor kata tempat aksi terjadi (kata benda penting, angka, kejutan, perubahan emosi, kata "tapi/ternyata"). ` +
        `Jangan taruh dua beat berdekatan. Variasikan bg, cam, trans, dan gest antar adegan. Narasi: ${JSON.stringify(indexed)}`;
      let a = null;
      try {
        if (window.AIPipeline) {
          for (let k = 0; k < 2 && !a; k++) a = AIPipeline.parse(await AIPipeline.chat(q, 'sarmain') || '');
        }
      } catch (e) { a = null; }
      return texts.map((t, i) => sanitize(a && a[i], t, i, n));
    }
  };
  window.AnimDirector = AnimDirector;
})();

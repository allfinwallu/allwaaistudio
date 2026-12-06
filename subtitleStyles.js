/* subtitleStyles.js v1 - Aneka gaya subtitle supaya video tidak terlihat kaku.
   Dipakai oleh dua jalur render: videoRenderer.js (mode biasa) dan toonEngine.js (animasi 2D), jadi semua gaya jalan di keduanya.
   Pilihan ada di menu "Teks" (grup "Gaya subtitle lainnya") dan tombol 🎨 Pratinjau (lihat contoh bergerak tiap gaya).
   API: SubtitleStyles.has(kunci) / draw(renderer,g,scene,wi,el,p) / wordIdx(scene,el,p) / openPicker() / list */
(() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const pop = x => (x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(12 * x)); // 0 -> 1 dengan overshoot
  const PUNCT = /[,.!?;:…]$/;
  const SANS = 'system-ui, "Segoe UI", Roboto, sans-serif';
  const IMPACT = 'Impact, "Arial Black", Haettenschweiler, system-ui, sans-serif';
  const MONO = 'ui-monospace, Menlo, Consolas, "Courier New", monospace';
  const PAL = ['#ffe14d', '#4ade80', '#38bdf8', '#f472b6', '#fb923c', '#c084fc'];

  const sf = (g, t, x, y, fill, stroke, lw) => { if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); };
  const at = (g, x, y, z, rot, fn) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (z !== 1) g.scale(z, z); fn(); g.restore(); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const hit = o => 1 + 0.2 * (1 - Math.min(1, o.pp)); // pop kecil saat kata mulai diucapkan

  /* o = {t,x,y,ww,on,past,fut,since,pp,fs,el,i,k,left,w,h}; bg(g,{lines,fs,lh,w,h,el}) digambar lebih dulu */
  const CFG = {
    'st-karaoke': { label: 'Karaoke kuning', per: 6, minP: 3, fs: .056, y: .8, font: fs => `800 ${fs}px ${SANS}`,
      word: (g, o) => at(g, o.x, o.y, o.on ? hit(o) : 1, 0, () => sf(g, o.t, 0, 0, o.on ? '#ffe14d' : '#fff', '#000', o.fs * .2)) },

    'st-hormozi': { label: 'Tebal di tengah (viral)', per: 3, minP: 2, fs: .105, y: .52, upper: true, lh: 1.15, font: fs => `900 ${fs}px ${SANS}`,
      word: (g, o) => at(g, o.x, o.y, o.on ? hit(o) : 1, 0, () => { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = o.fs * .25; g.shadowOffsetY = o.fs * .08; sf(g, o.t, 0, 0, o.on ? '#22ff6a' : '#fff', '#000', o.fs * .26); g.shadowColor = 'transparent'; }) },

    'st-kotak': { label: 'Kotak di kata aktif', per: 5, minP: 3, fs: .058, y: .8, font: fs => `800 ${fs}px ${SANS}`,
      word: (g, o) => at(g, o.x, o.y, o.on ? 1 + .1 * (1 - Math.min(1, o.pp)) : 1, 0, () => {
        if (o.on) { g.fillStyle = '#f97316'; rr(g, -o.ww / 2 - o.fs * .3, -o.fs * .68, o.ww + o.fs * .6, o.fs * 1.36, o.fs * .3); g.fill(); }
        sf(g, o.t, 0, 0, '#fff', o.on ? 'rgba(0,0,0,0)' : '#000', o.on ? 0 : o.fs * .17);
      }) },

    'st-pil': { label: 'Kapsul putih', per: 5, minP: 3, fs: .052, y: .82, font: fs => `800 ${fs}px ${SANS}`,
      bg: (g, b) => b.lines.forEach(L => { g.fillStyle = 'rgba(255,255,255,.95)'; g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = b.fs * .5; rr(g, L.x0 - b.fs * .6, L.y - b.lh * .5, L.tw + b.fs * 1.2, b.lh * .98, b.lh * .5); g.fill(); g.shadowColor = 'transparent'; }),
      word: (g, o) => at(g, o.x, o.y, 1, 0, () => {
        if (o.on) { g.fillStyle = '#ec4899'; rr(g, -o.ww / 2 - o.fs * .22, -o.fs * .62, o.ww + o.fs * .44, o.fs * 1.24, o.fs * .6); g.fill(); }
        g.fillStyle = o.on ? '#fff' : '#1c192b'; g.fillText(o.t, 0, 0);
      }) },

    'st-neon': { label: 'Neon menyala', per: 4, minP: 2, fs: .062, y: .78, font: fs => `800 ${fs}px ${SANS}`,
      word: (g, o) => at(g, o.x, o.y, o.on ? 1 + .06 * (1 - Math.min(1, o.pp)) : 1, 0, () => {
        g.shadowColor = o.on ? '#fff' : '#22d3ee'; g.shadowBlur = o.fs * (o.on ? .9 : .55);
        if (o.on) { g.lineWidth = o.fs * .06; g.strokeStyle = '#e879f9'; g.strokeText(o.t, 0, 0); }
        g.fillStyle = o.on ? '#fff' : '#a5f3fc'; g.fillText(o.t, 0, 0); g.fillText(o.t, 0, 0); g.shadowColor = 'transparent';
      }) },

    'st-komik': { label: 'Komik pop', per: 3, minP: 2, fs: .088, y: .68, upper: true, lh: 1.2, font: fs => `italic 900 ${fs}px ${IMPACT}`,
      word: (g, o) => at(g, o.x, o.y, o.on ? 1 + .25 * (1 - Math.min(1, o.pp)) + .08 : 1, (o.i % 2 ? 1 : -1) * .045, () => sf(g, o.t, 0, 0, o.on ? '#ff3b3b' : '#ffe14d', '#000', o.fs * .24)) },

    'st-minimal': { label: 'Minimalis bersih', per: 7, minP: 3, fs: .047, y: .87, font: fs => `600 ${fs}px ${SANS}`,
      word: (g, o) => { g.globalAlpha = o.on ? 1 : .72; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = o.fs * .4; g.shadowOffsetY = o.fs * .06; g.fillStyle = '#fff'; g.fillText(o.t, o.x, o.y); g.shadowColor = 'transparent'; g.globalAlpha = 1; } },

    'st-ketik': { label: 'Mesin ketik', per: 6, minP: 3, fs: .05, y: .8, font: fs => `700 ${fs}px ${MONO}`,
      bg: (g, b) => b.lines.forEach(L => { g.fillStyle = 'rgba(0,0,0,.78)'; rr(g, L.x0 - b.fs * .7, L.y - b.lh * .5, L.tw + b.fs * 1.4, b.lh * .98, b.fs * .25); g.fill(); g.fillStyle = '#4ade80'; g.fillRect(L.x0 - b.fs * .7, L.y - b.lh * .5, b.fs * .14, b.lh * .98); }),
      word: (g, o) => {
        if (o.fut) return;
        const full = o.t, n = o.on ? Math.ceil(full.length * clamp(o.since / .22, 0, 1)) : full.length;
        g.textAlign = 'left'; g.fillStyle = '#4ade80'; g.fillText(full.slice(0, n), o.left, o.y);
        if (o.on && Math.floor(o.el * 3) % 2 === 0) g.fillText('▌', o.left + g.measureText(full.slice(0, n)).width, o.y);
        g.textAlign = 'center';
      } },

    'st-warna': { label: 'Warna-warni', per: 4, minP: 2, fs: .066, y: .78, font: fs => `900 ${fs}px ${SANS}`,
      word: (g, o) => at(g, o.x, o.y, o.on ? hit(o) : 1, 0, () => sf(g, o.t, 0, 0, PAL[o.k % PAL.length], '#000', o.fs * .22)) },

    'st-berita': { label: 'Berita (bar bawah)', per: 8, minP: 4, fs: .044, y: .9, font: fs => `700 ${fs}px ${SANS}`,
      bg: (g, b) => { const top = b.lines[0].y - b.lh * .62, hh = b.lines.length * b.lh + b.lh * .24; const gr = g.createLinearGradient(0, top, b.w, top); gr.addColorStop(0, '#0b3a8f'); gr.addColorStop(1, '#1d4ed8'); g.fillStyle = gr; g.fillRect(0, top, b.w, hh); g.fillStyle = '#ef4444'; g.fillRect(0, top, b.w * .025, hh); },
      word: (g, o) => { g.fillStyle = o.on ? '#ffe14d' : '#fff'; g.fillText(o.t, o.x, o.y); } },

    'st-pantul': { label: 'Memantul', per: 3, minP: 2, fs: .09, y: .55, lh: 1.25, font: fs => `900 ${fs}px ${SANS}`,
      word: (g, o) => { const jump = o.on ? Math.abs(Math.sin(Math.min(1, o.since * 2.2) * Math.PI)) * o.fs * .4 : 0; at(g, o.x, o.y - jump, o.on ? hit(o) : 1, 0, () => sf(g, o.t, 0, 0, '#fff', '#6a5acd', o.fs * .26)); } },

    'st-garis': { label: 'Garis bawah bergerak', per: 5, minP: 3, fs: .058, y: .8, font: fs => `800 ${fs}px ${SANS}`,
      word: (g, o) => {
        if (o.on) { g.fillStyle = '#ffe14d'; const wd = o.ww * clamp(o.since / .18, 0, 1); g.fillRect(o.x - o.ww / 2, o.y + o.fs * .56, wd, o.fs * .17); }
        sf(g, o.t, o.x, o.y, '#fff', '#000', o.fs * .17);
      } },

    /* hanya untuk pratinjau (render asli tetap memakai kode lama 'sub' dan 'big') */
    sub: { label: 'Subtitle biasa', preview: true, per: 7, minP: 3, fs: .054, y: .8, font: fs => `bold ${fs}px ${SANS}`,
      bg: (g, b) => { const t = b.lines[0].y - b.lh * .75, hh = b.lines.length * b.lh + b.fs * .5; g.fillStyle = 'rgba(0,0,0,.52)'; rr(g, b.w * .05, t, b.w * .9, hh, 18); g.fill(); },
      word: (g, o) => sf(g, o.t, o.x, o.y, o.on ? '#ffe14d' : '#fff', 'rgba(0,0,0,.85)', 5) },
    big: { label: 'Besar per kata (Shorts)', preview: true, per: 3, minP: 2, fs: .115, y: .2, upper: true, font: fs => `900 ${fs}px ${SANS}`,
      word: (g, o) => sf(g, o.t, o.x, o.y, o.on ? '#ffe14d' : '#fff', '#000', o.fs * .22) }
  };
  const KEYS = Object.keys(CFG).filter(k => !CFG[k].preview);

  function chunkOf(toks, wi, per, minP) {
    const cs = []; let cur = [];
    toks.forEach((tk, k) => { cur.push(k); if (cur.length >= per || (PUNCT.test(tk) && cur.length >= minP)) { cs.push(cur); cur = []; } });
    if (cur.length) cs.push(cur);
    if (cs.length > 1 && cs[cs.length - 1].length === 1) { const l = cs.pop(); cs[cs.length - 1] = cs[cs.length - 1].concat(l); }
    return cs.find(c => c.includes(wi)) || cs[cs.length - 1];
  }
  function wordIdx(s, el, p) {
    const ws = s.words, tt = el - .2;
    if (ws && ws.length) { let k = -1; for (let i = 0; i < ws.length; i++) { if (ws[i] && ws[i].t0 <= tt + .02) k = i; else break; } return k; }
    const n = (s.text || '').split(/\s+/).filter(Boolean).length; return tt < 0 ? -1 : Math.min(n - 1, Math.floor(p * 1.05 * n));
  }

  function run(cfg, R, g, s, wi, el, p) {
    const { w, h } = R, toks = (s.text || '').split(/\s+/).filter(Boolean); if (!toks.length) return;
    const wc = Math.max(0, wi < 0 ? 0 : wi), ch = chunkOf(toks, wc, cfg.per, cfg.minP || 2);
    const t0 = s.words && s.words[wc] ? s.words[wc].t0 + .2 : el, since = clamp(el - t0, 0, 5), pp = pop(since / .3);
    const fs = w * cfg.fs, txt = k => (cfg.upper ? toks[k].toUpperCase() : toks[k]);
    g.save(); g.font = cfg.font(fs); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const sp = Math.max(g.measureText(' ').width, fs * .3), maxW = w * (cfg.maxW || .86);
    const lines = []; let line = [], lw = 0;
    ch.forEach(k => { const ww = g.measureText(txt(k)).width; if (line.length && lw + sp + ww > maxW) { lines.push(line); line = []; lw = 0; } line.push({ k, ww }); lw += (line.length > 1 ? sp : 0) + ww; });
    if (line.length) lines.push(line);
    const lh = fs * (cfg.lh || 1.35), yc = h * cfg.y, y0 = yc - ((lines.length - 1) * lh) / 2;
    const geo = lines.map((ln, r) => { const tw = ln.reduce((a, c) => a + c.ww, 0) + sp * (ln.length - 1); return { ln, tw, x0: (w - tw) / 2, y: y0 + r * lh }; });
    if (cfg.bg) cfg.bg(g, { lines: geo, fs, lh, w, h, el });
    let idx = 0;
    geo.forEach(L => {
      let x = L.x0;
      L.ln.forEach(c => {
        cfg.word(g, { t: txt(c.k), x: x + c.ww / 2, left: x, y: L.y, ww: c.ww, on: c.k === wc, past: c.k < wc, fut: c.k > wc, since, pp, fs, el, i: idx++, k: c.k, w, h });
        x += c.ww + sp;
      });
    });
    g.restore();
  }

  const SS = {
    list: KEYS.map(k => ({ key: k, label: CFG[k].label })),
    has: k => !!(k && CFG[k] && !CFG[k].preview),
    wordIdx,
    draw(R, g, s, wi, el, p) { const cfg = CFG[R.opt && R.opt.caps]; if (cfg && !cfg.preview) run(cfg, R, g, s, wi, el, p); },
    fillSelect, openPicker
  };

  /* ---------- menu pilihan + pratinjau ---------- */
  function fillSelect(sel) {
    if (!sel || sel.querySelector('optgroup[data-st]')) return;
    const og = document.createElement('optgroup'); og.label = 'Gaya subtitle lainnya'; og.dataset.st = '1';
    KEYS.forEach(k => og.append(new Option(CFG[k].label, k))); sel.append(og);
    try { const v = localStorage.getItem('allza-caps'); if (v && [...sel.options].some(o => o.value === v)) sel.value = v; } catch (e) { /* abaikan */ }
    sel.addEventListener('change', () => { try { localStorage.setItem('allza-caps', sel.value); } catch (e) { /* abaikan */ } });
  }

  let dlg = null, raf = 0;
  const SAMPLE = 'Ini contoh subtitle yang hidup, tidak kaku lagi!';
  function openPicker() {
    const sel = document.querySelector('#caps'); if (!sel) return;
    if (!dlg) {
      const css = document.createElement('style');
      css.textContent = '#dCap .cg{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;max-height:66vh;overflow:auto;padding:2px}' +
        '#dCap .cc{border:2px solid var(--bd);border-radius:12px;padding:6px;cursor:pointer;background:var(--bg2);text-align:center}' +
        '#dCap .cc.on{border-color:var(--ac)}#dCap .cc canvas{width:100%;aspect-ratio:9/16;border-radius:8px;display:block}' +
        '#dCap .cc b{display:block;margin-top:5px;font-size:12px}';
      document.head.append(css);
      dlg = document.createElement('dialog'); dlg.id = 'dCap';
      dlg.innerHTML = '<h2>🎨 Gaya subtitle</h2><p style="margin:0 0 8px;font-size:13px;color:var(--mut)">Ketuk satu gaya untuk memakainya. Contoh di bawah bergerak seperti hasil videonya.</p><div class="cg"></div><button class="s" id="capClose">Tutup</button>';
      document.body.append(dlg);
      dlg.querySelector('#capClose').onclick = () => dlg.close();
      dlg.addEventListener('close', () => cancelAnimationFrame(raf));
    }
    const grid = dlg.querySelector('.cg'); grid.textContent = '';
    const cards = [];
    [['sub'], ['big'], ...KEYS.map(k => [k])].forEach(([k]) => cards.push(card(grid, k, CFG[k].label, sel)));
    cards.push(card(grid, 'none', 'Tanpa teks', sel));
    const words = SAMPLE.split(' '), fake = { text: SAMPLE, words: words.map((_, i) => ({ t0: i * .42 })) }, dur = words.length * .42 + .9, R = { w: 270, h: 480, opt: {} };
    const t00 = performance.now();
    const tick = () => {
      const el = ((performance.now() - t00) / 1000) % dur + .2;
      cards.forEach(c => {
        const g = c.cv.getContext('2d'); g.clearRect(0, 0, 270, 480);
        const gr = g.createLinearGradient(0, 0, 270, 480); gr.addColorStop(0, c.hue[0]); gr.addColorStop(1, c.hue[1]); g.fillStyle = gr; g.fillRect(0, 0, 270, 480);
        g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(70, 150, 90, 0, 7); g.fill(); g.beginPath(); g.arc(210, 330, 60, 0, 7); g.fill();
        if (c.key === 'none') { g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `600 15px ${SANS}`; g.textAlign = 'center'; g.fillText('(tanpa teks)', 135, 384); return; }
        run(CFG[c.key], R, g, fake, wordIdx(fake, el, 0), el, 0);
      });
      raf = requestAnimationFrame(tick);
    };
    if (!dlg.open) dlg.showModal();
    cancelAnimationFrame(raf); tick();
  }
  const HUES = [['#4338ca', '#0f172a'], ['#be185d', '#1e1b4b'], ['#0f766e', '#082f49'], ['#c2410c', '#1c1917'], ['#6d28d9', '#111827']];
  let hueN = 0;
  function card(grid, key, label, sel) {
    const d = document.createElement('div'); d.className = 'cc' + (sel.value === key ? ' on' : '');
    d.innerHTML = '<canvas width="270" height="480"></canvas><b></b>'; d.querySelector('b').textContent = label;
    d.onclick = () => { sel.value = key; sel.dispatchEvent(new Event('change', { bubbles: true })); grid.querySelectorAll('.cc').forEach(x => x.classList.remove('on')); d.classList.add('on'); };
    grid.append(d); return { key, cv: d.querySelector('canvas'), hue: HUES[hueN++ % HUES.length] };
  }

  window.SubtitleStyles = SS;
  const init = () => { const sel = document.querySelector('#caps'); if (!sel) return; fillSelect(sel); const b = document.querySelector('#capPick'); if (b) b.onclick = openPicker; };
  if (document.querySelector('#caps')) init(); else document.addEventListener('DOMContentLoaded', init);
})();

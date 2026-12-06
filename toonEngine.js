/* toonEngine.js v1 - Mesin animasi 2D "hidup" untuk VideoRenderer (dimuat SETELAH videoRenderer.js)
   Yang membuat gerakan tidak kaku:
   - Pegas teredam (overshoot) untuk kepala, alis, mata, tangan, mulut -> gerak luwes, bukan linear
   - Lengan 2 ruas (IK) dengan siku yang menekuk wajar; gestur: open, point, shrug, think, cheer, raise, chop, wave
   - Mulut mengikuti suara (volume + sifat bunyi desis/vokal -> bentuk mulut), kedip acak, gerak mata, napas, goyang berat badan
   - Waktu per kata dari suara: tekanan kata -> anggukan, alis naik, tangan menekan, kamera sedikit mendorong
   - Beat dari AnimDirector aktif TEPAT saat kata terkait diucapkan: ganti ekspresi, gestur, properti, efek suara
   - Kamera (push/pull/pan/guncang), transisi antar adegan (slide/zoom/fade/wipe), efek suara sintetis (pop/whoosh/ding/boing)
   - Subtitle karaoke: kata yang sedang diucapkan menyala
   Tanpa aset eksternal: semua digambar canvas, jadi gratis. */
(() => {
  if (!window.VideoRenderer) return;
  const VR = VideoRenderer, SKIN = '#f2c9a0', OL = '#1b1b1b';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const pop = x => (x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(12 * x)); // 0->1 dengan overshoot
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* target parameter wajah per emosi */
  const EMO = {
    netral: { brow: 0, tilt: 0, eye: 1, smile: .25, blush: 0, head: 0, lean: 0 },
    senang: { brow: .12, tilt: 0, eye: .92, smile: .95, blush: 1, head: -.02, lean: .0 },
    sedih: { brow: -.05, tilt: .95, eye: .8, smile: -.65, blush: 0, head: .1, lean: .02 },
    kaget: { brow: .65, tilt: .1, eye: 1.4, smile: -.1, blush: 0, head: -.03, lean: -.03 },
    marah: { brow: -.15, tilt: -1, eye: .82, smile: -.55, blush: 0, head: .0, lean: .03 },
    mikir: { brow: .12, tilt: .3, eye: .92, smile: .0, blush: 0, head: -.09, lean: -.01 }
  };
  const TWO_HAND = { open: 1, shrug: 1, cheer: 1 };
  const PUNCT = /[,.!?;:…]$/;

  class Springs {
    constructor() { this.x = {}; this.v = {}; }
    go(k, target, dt, f = 70, d = 11) {
      if (!(k in this.x)) { this.x[k] = target; this.v[k] = 0; }
      let x = this.x[k], v = this.v[k];
      v += (f * (target - x) - d * v) * dt; x += v * dt;
      this.x[k] = x; this.v[k] = v; return x;
    }
  }

  const P = VR.prototype;

  /* amplitudo + "desis" (zero-crossing) per 1/30 dtk -> bentuk mulut */
  P.envZ = function (s, fps = 30) {
    if (s.zc || !s.buf) return;
    const d = s.buf.getChannelData(0), win = Math.max(1, Math.round(s.buf.sampleRate / fps)), n = Math.ceil(d.length / win);
    const e = new Float32Array(n), z = new Float32Array(n); let mx = .0001;
    for (let i = 0; i < n; i++) {
      let a = 0, c = 0, cnt = 0, prev = 0;
      const st = i * win, en = Math.min(d.length, st + win);
      for (let k = st; k < en; k += 2) { const v = d[k]; a += v * v; if (k > st && (v > 0) !== (prev > 0)) c++; prev = v; cnt++; }
      e[i] = Math.sqrt(a / (cnt || 1)); z[i] = c / (cnt || 1); mx = Math.max(mx, e[i]);
    }
    for (let i = 0; i < n; i++) { e[i] = Math.min(1, e[i] / (mx * .55)); z[i] = clamp((z[i] - .06) / .22, 0, 1); }
    s.env = e; s.zc = z;
  };

  /* dipanggil sekali sebelum menggambar urutan adegan (render() & uji frame) */
  P.begin = function (scenes, opt) {
    this.opt = opt || this.opt || {}; this.scenes = scenes; this.runId = (this.runId || 0) + 1; this._lt = null; this._cur = -1;
    this.durs = scenes.map(s => window.sceneDur(s));
    if (!this.snap) { this.snap = document.createElement('canvas'); this.snap.width = this.w; this.snap.height = this.h; }
    this.snapOK = false;
  };

  /* ---------- efek suara sintetis ---------- */
  P.sfx = function (name, vol = 1) {
    const c = this.ctx, d = this.dst;
    if (!c || !d || !name || name === 'none' || c.state !== 'running') return;
    const t = c.currentTime, g = c.createGain(); g.connect(d);
    const osc = (type, f0, f1, dur, v) => {
      const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const e = c.createGain(); e.gain.setValueAtTime(v * vol, t); e.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(e); e.connect(g); o.start(t); o.stop(t + dur + .02);
    };
    if (name === 'pop') { osc('sine', 620, 190, .1, .3); osc('triangle', 1200, 400, .05, .08); }
    else if (name === 'ding') { osc('sine', 1318, 1318, .7, .2); osc('sine', 1976, 1976, .5, .1); }
    else if (name === 'boing') { osc('sine', 150, 360, .12, .28); setTimeout(() => { try { const t2 = c.currentTime, o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(360, t2); o.frequency.exponentialRampToValueAtTime(170, t2 + .25); e.gain.setValueAtTime(.2 * vol, t2); e.gain.exponentialRampToValueAtTime(.001, t2 + .28); o.connect(e); e.connect(d); o.start(t2); o.stop(t2 + .3); } catch (x) { /* abaikan */ } }, 110); }
    else if (name === 'whoosh') {
      if (!this._noise) { const b = c.createBuffer(1, c.sampleRate * .5, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; this._noise = b; }
      const src = c.createBufferSource(); src.buffer = this._noise;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(2800, t + .32);
      const e = c.createGain(); e.gain.setValueAtTime(.001, t); e.gain.linearRampToValueAtTime(.22 * vol, t + .12); e.gain.exponentialRampToValueAtTime(.001, t + .36);
      src.connect(f); f.connect(e); e.connect(g); src.start(t); src.stop(t + .4);
    }
  };

  /* ---------- keadaan animasi per adegan ---------- */
  P.state = function (s, i) {
    if (s._A && s._A.run === this.runId) return s._A;
    const r = mulberry(i * 9301 + (s.text || '').length * 49297 + 7);
    const T = s.toon || {};
    return s._A = {
      run: this.runId, sp: new Springs(), r, fired: new Set(), props: [], wi: -1, pulse: 0, pulseS: 0, emo: T.emo || 'netral',
      gest: T.gest || 'open', gestT: -9, beatG: null, nextBlink: 1 + r() * 2, blinkAt: -9, dbl: false, lookT: 0, look: { x: 0, y: 0 },
      shake: 0, shakeX: 0, shakeY: 0, t0: null, started: false, mood: 0, lastWord: -1
    };
  };

  /* indeks kata yang sedang diucapkan */
  P.wordIdx = function (s, el, p) {
    const ws = s.words, tt = el - .2;
    if (ws && ws.length) { let k = -1; for (let i = 0; i < ws.length; i++) { if (ws[i].t0 <= tt + .02) k = i; else break; } return k; }
    const n = (s.text || '').split(/\s+/).filter(Boolean).length; return tt < 0 ? -1 : Math.min(n - 1, Math.floor(p * 1.05 * n));
  };

  /* ---------- update satu frame ---------- */
  P.toonUpdate = function (A, s, i, p, el, t, dt) {
    const T = s.toon || {}, toks = (s.text || '').split(/\s+/).filter(Boolean), r = A.r;
    // adegan baru: efek suara pergantian
    if (!A.started) { A.started = true; if (i > 0 && (T.trans === 'slide' || T.trans === 'zoom' || T.trans === 'wipe')) this.sfx('whoosh', .5); if (T.prop) this.addProp(A, T.prop, .25); }
    // kata aktif + tekanan
    const wi = this.wordIdx(s, el, p);
    if (wi !== A.wi) {
      A.wi = wi;
      if (wi >= 0) {
        const w = toks[wi] || '', prev = toks[wi - 1] || '';
        const strong = w.length >= 7 || PUNCT.test(prev) || /[!?]/.test(w);
        A.pulse = Math.max(A.pulse, strong ? 1 : .35);
        (T.beats || []).forEach((b, k) => {
          if (b.w <= wi && !A.fired.has(k)) {
            A.fired.add(k);
            if (b.emo) A.emo = b.emo;
            if (b.gest) { A.beatG = b.gest; A.gestT = el; }
            if (b.prop) this.addProp(A, b.prop, el);
            if (b.sfx) this.sfx(b.sfx);
            else if (b.prop) this.sfx('pop');
            if (b.emo === 'kaget' || b.gest === 'chop') A.shake = 1;
            A.pulse = 1;
          }
        });
      }
    }
    A.pulse = Math.max(0, A.pulse - dt * 3.2);
    A.pulseS = A.sp.go('pulse', A.pulse, dt, 160, 16);
    A.shake = Math.max(0, A.shake - dt * 3.5);
    A.shakeX = (r() - .5) * A.shake * this.w * .012; A.shakeY = (r() - .5) * A.shake * this.w * .012;
    // kedip acak (kadang dobel)
    if (el > A.nextBlink) { A.blinkAt = el; A.nextBlink = el + 1.8 + r() * 3.2; if (r() < .18) { A.dbl = true; A.nextBlink = el + .32; } }
    // arah pandang
    if (el > A.lookT) {
      A.lookT = el + 1.1 + r() * 2.2;
      const e = A.emo;
      A.look.tx = e === 'mikir' ? .55 : (r() - .5) * .5; A.look.ty = e === 'mikir' ? -.6 : e === 'sedih' ? .5 : (r() - .5) * .3;
    }
  };

  P.addProp = function (A, emoji, t0) {
    A.props.push({ e: emoji, t0, k: A.props.length });
    while (A.props.length > 2) { const o = A.props.shift(); o.dead = true; }
  };

  /* ---------- lengan 2 ruas ---------- */
  P.arm = function (g, sx, sy, hx, hy, L, d, col, R) {
    let dx = hx - sx, dy = hy - sy, dist = Math.hypot(dx, dy) || 1e-3; const reach = L * 1.96;
    if (dist > reach) { hx = sx + dx / dist * reach; hy = sy + dy / dist * reach; dx = hx - sx; dy = hy - sy; dist = reach; }
    const a = dist / 2, hg = Math.sqrt(Math.max(0, L * L - a * a)), mx = sx + dx / 2, my = sy + dy / 2, nx = -dy / dist, ny = dx / dist;
    const c1 = [mx + nx * hg, my + ny * hg], c2 = [mx - nx * hg, my - ny * hg];
    const sc = c => c[1] + d * c[0] * .5, e = sc(c1) > sc(c2) ? c1 : c2; // siku ke bawah & keluar
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = OL; g.lineWidth = R * .46; g.beginPath(); g.moveTo(sx, sy); g.lineTo(e[0], e[1]); g.lineTo(hx, hy); g.stroke();
    g.strokeStyle = col; g.lineWidth = R * .34; g.beginPath(); g.moveTo(sx, sy); g.lineTo(e[0], e[1]); g.lineTo(hx, hy); g.stroke();
    g.fillStyle = SKIN; g.strokeStyle = OL; g.lineWidth = R * .05; g.beginPath(); g.arc(hx, hy, R * .2, 0, 7); g.fill(); g.stroke();
  };

  /* target tangan (absolut) untuk satu gestur. d = -1 kiri layar, 1 kanan layar. */
  P.handTarget = function (gest, d, ctx) {
    const { cx, cy, R, desk, t, pulse, px, py } = ctx, bob = Math.sin(t * 3 + d) * R * .1;
    switch (gest) {
      case 'wave': return [cx + d * R * 1.9, cy - R * .2 + Math.sin(t * 9) * R * .28];
      case 'point': return [lerp(cx, px, .55) + d * R * .2, lerp(cy + R * 1.2, py, .6)];
      case 'open': return [cx + d * (R * 1.85 + pulse * R * .3), cy + R * 1.45 + bob - pulse * R * .35];
      case 'shrug': return [cx + d * R * 2.0, cy + R * .95 + Math.sin(t * 4) * R * .05];
      case 'think': return [cx + d * R * .32, cy + R * .78];
      case 'cheer': return [cx + d * R * 1.65, cy - R * 1.15 - Math.abs(Math.sin(t * 6)) * R * .35];
      case 'raise': return [cx + d * R * 1.5, cy - R * .1 - pulse * R * .3 + Math.sin(t * 5) * R * .06];
      case 'chop': return [cx + d * R * 1.55, cy + R * 1.2 - pulse * R * .7];
      default: return [cx + d * R * .55, desk - R * .05];
    }
  };

  /* ---------- tokoh ---------- */
  P.char2 = function (g, Pr, cx, cy, R, F) {
    const lean = F.lean, pv = F.pivY, t = F.t;
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = OL; g.lineWidth = R * .07;
    g.save(); g.translate(cx, pv); g.rotate(lean); g.translate(-cx, -pv);
    // badan (bernapas)
    const br = 1 + Math.sin(t * 2.1) * .012, top = cy + R * .85 + F.shrug * R * .1;
    g.fillStyle = Pr.col; g.save(); g.translate(cx, top); g.scale(1, br); g.beginPath(); g.roundRect(-R * 1.3, 0, R * 2.6, R * 2.8, R * .6); g.fill(); g.stroke(); g.restore();
    if (Pr.acc === 'tie') { g.fillStyle = '#e11d48'; g.beginPath(); g.moveTo(cx, top + R * .2); g.lineTo(cx + R * .2, top + R * .65); g.lineTo(cx, top + R * 1.35); g.lineTo(cx - R * .2, top + R * .65); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = SKIN; g.fillRect(cx - R * .26, cy + R * .6 + F.shrug * R * .08, R * .52, R * .45);
    // kepala: pivot di leher
    g.save(); g.translate(cx + F.headX, cy + R * .5 + F.nodY); g.rotate(F.tilt); g.translate(0, -R * .5);
    if (Pr.hj) { g.fillStyle = Pr.col; g.beginPath(); g.arc(0, 0, R * 1.17, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, R * 1.1, R * 1.2, R * .5, 0, 0, 7); g.fill(); g.fillStyle = SKIN; g.beginPath(); g.ellipse(0, R * .04, R * .84, R * .94, 0, 0, 7); g.fill(); g.stroke(); }
    else { g.fillStyle = SKIN; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.stroke(); g.fillStyle = Pr.hair || '#222'; g.beginPath(); g.arc(0, -R * .1, R * 1.06, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-R * .9, -R * .12); g.quadraticCurveTo(-R * .2, -R * .5, R * .55, -R * .1); g.quadraticCurveTo(R * .2, -R * .4, -R * .9, -R * .12); g.fill(); }
    // mata: sklera + pupil mengikuti arah pandang, kelopak untuk kedip
    const ex = R * .4, ey = -R * .02, lid = Math.max(.08, F.eye * (1 - F.blink));
    [-1, 1].forEach(d => {
      g.fillStyle = '#fff'; g.lineWidth = R * .04; g.beginPath(); g.ellipse(d * ex, ey, R * .17 * Math.min(1.15, F.eye), R * .2 * lid, 0, 0, 7); g.fill(); g.stroke();
      g.save(); g.beginPath(); g.ellipse(d * ex, ey, R * .17 * Math.min(1.15, F.eye), R * .2 * lid, 0, 0, 7); g.clip();
      g.fillStyle = OL; g.beginPath(); g.arc(d * ex + F.lookX * R * .07, ey + F.lookY * R * .07, R * .095, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(d * ex + F.lookX * R * .07 - R * .03, ey + F.lookY * R * .07 - R * .035, R * .028, 0, 7); g.fill(); g.restore();
    });
    // alis
    g.strokeStyle = Pr.hair || OL; g.lineWidth = R * .07;
    [-1, 1].forEach(d => {
      const raise = F.brow + (F.brow2 && d > 0 ? F.brow2 : 0), by = ey - R * .36 - raise * R * .3;
      g.beginPath(); g.moveTo(d * ex + d * R * .2, by); g.lineTo(d * ex - d * R * .2, by - F.btilt * R * .13); g.stroke();
    });
    g.strokeStyle = OL;
    if (F.blush > .05) { g.fillStyle = `rgba(255,90,90,${.35 * F.blush})`;[-1, 1].forEach(d => { g.beginPath(); g.arc(d * R * .62, R * .3, R * .15, 0, 7); g.fill(); }); }
    // mulut
    const my = R * .5, m = F.mouth, mw = F.mw;
    g.lineWidth = R * .07;
    if (m > .09) {
      const rx = R * lerp(.15, .3, mw), ry = R * (.04 + .27 * m * (1 - .3 * mw));
      g.fillStyle = '#7a1f2b'; g.beginPath(); g.ellipse(0, my, rx, ry, 0, 0, 7); g.fill(); g.stroke();
      if (m > .45) { g.fillStyle = '#f48fa0'; g.beginPath(); g.ellipse(0, my + ry * .45, rx * .55, ry * .35, 0, 0, 7); g.fill(); }
      if (F.smile > .5 && m < .6) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, my - ry * .55, rx * .75, ry * .25, 0, 0, 7); g.fill(); }
    } else {
      const s = F.smile, rx = R * (.2 + .09 * Math.max(0, s));
      g.beginPath(); g.moveTo(-rx, my - s * R * .03); g.quadraticCurveTo(0, my + s * R * .3 + (s < 0 ? R * .03 : 0), rx, my - s * R * .03); g.stroke();
    }
    // aksesori
    g.strokeStyle = OL;
    if (Pr.acc === 'glasses') { g.lineWidth = R * .06;[-1, 1].forEach(d => { g.beginPath(); g.arc(d * ex, ey, R * .29, 0, 7); g.stroke(); }); g.beginPath(); g.moveTo(-R * .12, ey); g.lineTo(R * .12, ey); g.stroke(); }
    if (Pr.acc === 'cap') { g.fillStyle = '#fff'; g.lineWidth = R * .07; g.beginPath(); g.arc(0, -R * .3, R * 1.06, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); g.fillRect(0, -R * .38, R * 1.3, R * .16); }
    if (Pr.acc === 'beret') { g.fillStyle = '#111'; g.beginPath(); g.ellipse(-R * .15, -R * .95, R * 1.1, R * .38, -.15, 0, 7); g.fill(); }
    if (Pr.acc === 'headset') { g.lineWidth = R * .1; g.beginPath(); g.arc(0, -R * .1, R * 1.18, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.fillStyle = '#222';[-1, 1].forEach(d => g.fillRect(d * R * 1.15 - R * .1, -R * .1, R * .2, R * .4)); }
    // penanda emosi
    const em = F.emo;
    if (em === 'sedih') { g.fillStyle = '#5ab4f0'; const f = (t * .9) % 1; g.beginPath(); g.ellipse(ex * 1.1, ey + R * .2 + f * R * .7, R * .07, R * .11, 0, 0, 7); g.fill(); }
    if (em === 'kaget') { g.fillStyle = '#7dd3fc'; g.beginPath(); g.ellipse(R * .95, -R * .6 + Math.sin(t * 6) * R * .04, R * .09, R * .15, .3, 0, 7); g.fill(); }
    if (em === 'marah') { g.strokeStyle = '#e11d48'; g.lineWidth = R * .07; const ax = R * .8, ay = -R * .8 + Math.sin(t * 12) * R * .02; g.beginPath(); g.moveTo(ax - R * .14, ay); g.lineTo(ax + R * .14, ay); g.moveTo(ax, ay - R * .14); g.lineTo(ax, ay + R * .14); g.stroke(); }
    g.restore(); g.restore();
    if (em === 'senang') for (let k = 0; k < 3; k++) this.sparkle(g, cx + Math.cos(t * 2 + k * 2.1) * R * 1.7, cy - R * .4 + Math.sin(t * 2 + k * 2.1) * R * .8, R * .16 * (.6 + .4 * Math.sin(t * 5 + k)), .9);
  };

  /* ---------- satu adegan kartun (tanpa teks) ---------- */
  P._art = function (g, s, i, A, p, el, t, mo, mz) {
    const { w, h } = this, T = s.toon, dt = this._dt, side = i % 2 ? -1 : 1, R = w * .15, sp = A.sp;
    const C = TOON[T.bg] || TOON.kamar;
    const dom = side, cx0 = w * (side > 0 ? .4 : .6), desk = h * .74;
    // masuk dengan pegas
    const ent = clamp(el / .7, 0, 1.6), enter = pop(ent), cy = h * .5 + (1 - Math.min(1.1, enter)) * R * 3;
    const E = EMO[A.emo] || EMO.netral, speaking = mo > .1;
    // parameter wajah dengan pegas (transisi emosi halus, bukan tiba-tiba)
    const F = { t, emo: A.emo };
    F.brow = sp.go('brow', E.brow + A.pulseS * .35 + (speaking ? .05 : 0), dt, 80, 12);
    F.brow2 = A.emo === 'mikir' ? .35 : 0;
    F.btilt = sp.go('btilt', E.tilt, dt, 60, 10);
    F.eye = sp.go('eye', E.eye, dt, 90, 13);
    F.smile = sp.go('smile', E.smile + (speaking ? -.05 : 0), dt, 60, 10);
    F.blush = sp.go('blush', E.blush, dt, 30, 8);
    const nod = A.pulseS * .1, think = (A.beatG === 'think' && el - A.gestT < 1.6) || (!A.beatG && T.gest === 'think');
    F.tilt = sp.go('tilt', Math.sin(t * 1.3) * .035 + E.head + (think ? -.08 : 0) + Math.sin(t * 2.6) * mo * .02, dt, 45, 8);
    F.nodY = sp.go('nodY', nod * R + Math.sin(t * 2.2) * R * .025 + (A.emo === 'sedih' ? R * .06 : 0), dt, 120, 14);
    F.headX = sp.go('headX', Math.sin(t * .9) * R * .05 + (E.lean * R * 1.2), dt, 30, 8);
    F.lean = sp.go('lean', E.lean * .6 + Math.sin(t * .7) * .012 + A.pulseS * .015 * -side, dt, 40, 9);
    F.shrug = sp.go('shrug', (A.beatG === 'shrug' && el - A.gestT < 1.4) || (!A.beatG && T.gest === 'shrug' && speaking) ? 1 : 0, dt, 100, 12);
    F.pivY = cy + R * 3.2;
    F.mouth = sp.go('mouth', mo, dt, 520, 34); F.mw = sp.go('mw', mz, dt, 220, 24);
    // kedip
    const bp = (el - A.blinkAt) / .15; F.blink = bp >= 0 && bp <= 1 ? Math.sin(bp * Math.PI) : 0;
    if (A.dbl && bp > 1 && bp < 3) { const b2 = (el - A.blinkAt - .3) / .15; if (b2 >= 0 && b2 <= 1) F.blink = Math.sin(b2 * Math.PI); }
    if (bp > 3) A.dbl = false;
    // pandangan
    F.lookX = sp.go('lx', A.look.tx || 0, dt, 140, 16); F.lookY = sp.go('ly', A.look.ty || 0, dt, 140, 16);
    // kamera
    const cam = T.cam || 'still', pe = easeIO(clamp(p, 0, 1));
    let z = 1.02, camX = 0;
    if (cam === 'push') z = 1 + .11 * pe; else if (cam === 'pull') z = 1.11 - .1 * pe; else if (cam === 'panL') { z = 1.06; camX = (.5 - p) * w * .06; } else if (cam === 'panR') { z = 1.06; camX = (p - .5) * w * .06; }
    z += A.pulseS * .012 + (A.shake ? A.shake * .006 : 0);
    const P0 = this.PRES(s), pxy = [w * (side > 0 ? .72 : .28), h * .3];
    g.save();
    g.translate(lerp(w / 2, cx0, .35) + A.shakeX, lerp(h / 2, cy, .35) + A.shakeY); g.scale(z, z); g.translate(-lerp(w / 2, cx0, .35) + camX, -lerp(h / 2, cy, .35));
    // latar (parallax ringan: dinding bergeser pelan berlawanan arah kamera)
    const par = -camX * .5;
    g.save(); g.translate(par, 0);
    g.fillStyle = C.wall; g.fillRect(-w * .2, -h * .1, w * 1.4, h * .72); g.fillStyle = C.wall2; g.fillRect(-w * .2, h * .5, w * 1.4, h * .12); g.fillStyle = C.floor; g.fillRect(-w * .2, h * .62, w * 1.4, h * .6);
    this.toonDecor(g, T.bg, w, h, t);
    this.ambient(g, T.bg, w, h, t, i);
    g.restore();
    // tokoh
    g.save(); g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.ellipse(cx0, desk + R * .1, R * 1.6, R * .16, 0, 0, 7); g.fill(); g.restore();
    this.char2(g, P0, cx0, cy, R, F);
    // meja
    g.fillStyle = C.desk; g.fillRect(-w * .2, desk, w * 1.4, h * .5); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-w * .2, desk, w * 1.4, h * .012);
    g.strokeStyle = OL; g.lineWidth = w * .006; g.beginPath(); g.moveTo(-w * .2, desk); g.lineTo(w * 1.2, desk); g.stroke();
    if (T.bg === 'kamar' || T.bg === 'kantor') {
      const lx = cx0 + (side > 0 ? R * 1.6 : -R * 1.6);
      g.fillStyle = '#c7c7cf'; g.lineWidth = R * .05; g.beginPath(); g.roundRect(lx - R * .5, desk - R * .9, R, R * .9, 8); g.fill(); g.stroke();
      g.fillStyle = '#d9534a'; g.beginPath(); g.roundRect(cx0 + (side > 0 ? -R * 1.9 : R * 1.5), desk - R * .45, R * .4, R * .45, 6); g.fill(); g.stroke();
    }
    // lengan: pegas ke target gestur
    const gActive = A.beatG && el - A.gestT < 1.5 ? A.beatG : null, base = T.gest || 'open';
    const gst = gActive || base, str = gActive ? 1 : (speaking ? .5 + A.pulseS * .5 : .12);
    const hc = { cx: cx0, cy, R, desk, t, pulse: A.pulseS, px: pxy[0], py: pxy[1] };
    const lr = F.lean;
    [-1, 1].forEach(d => {
      const isDom = d === dom, use = isDom || TWO_HAND[gst] || (gst === 'wave' && isDom);
      const rest = this.handTarget('rest', d, hc), tg = use ? this.handTarget(gst, d, hc) : rest;
      const k = use ? str : 0, hx = lerp(rest[0], tg[0], k), hy = lerp(rest[1], tg[1], k);
      const X = sp.go('hx' + d, hx, dt, 95, 11), Y = sp.go('hy' + d, hy, dt, 95, 11);
      let sx = cx0 + d * R * 1.15, sy = cy + R * 1.5 - F.shrug * R * .25; const ddx = sx - cx0, ddy = sy - F.pivY;
      sx = cx0 + ddx * Math.cos(lr) - ddy * Math.sin(lr); sy = F.pivY + ddx * Math.sin(lr) + ddy * Math.cos(lr);
      this.arm(g, sx, sy, X, Y, R * 1.02, d, P0.col, R);
    });
    g.restore();
    // properti (stiker emoji dengan pop)
    A.props.forEach(pr => {
      const x = (el - pr.t0), sc = pop(x / .6) * (1 + .04 * Math.sin(t * 4)), px = pr.k % 2 === 0 ? w * .5 + (A.props.length > 1 ? (side > 0 ? w * .1 : -w * .1) : 0) : pxy[0];
      if (pr.dead || sc <= 0) return;
      const py = h * .3 + Math.sin(t * 2.4 + pr.k) * h * .006;
      g.save(); g.translate(px, py); g.rotate(Math.sin(t * 2 + pr.k) * .06); g.scale(sc, sc);
      g.fillStyle = 'rgba(255,255,255,.9)'; g.strokeStyle = OL; g.lineWidth = w * .006; g.beginPath(); g.arc(0, 0, w * .125, 0, 7); g.fill(); g.stroke();
      g.font = `${w * .15}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(pr.e, 0, w * .008); g.restore();
    });
    g.textBaseline = 'alphabetic';
  };

  P.PRES = function (s) { return (window.PRESENTERS && PRESENTERS[s.who]) || PRESENTERS.allfin; };

  /* gerakan latar ringan: awan, debu cahaya, kerlip lampu kota */
  P.ambient = function (g, bg, w, h, t, i) {
    if (bg === 'jalan' || bg === 'kamar' || bg === 'kantor') {
      g.fillStyle = 'rgba(255,255,255,.75)';
      for (let k = 0; k < 3; k++) { const x = ((k * 330 + t * (10 + k * 4)) % (w + 240)) - 120, y = h * (.06 + k * .045); [[0, 0, .05], [.045, -.012, .04], [-.04, .005, .035]].forEach(c => { g.beginPath(); g.arc(x + c[0] * w, y + c[1] * h, c[2] * w, 0, 7); g.fill(); }); }
    }
    g.fillStyle = 'rgba(255,255,255,.14)';
    for (let k = 0; k < 9; k++) { const x = (k * 83 + Math.sin(t * .4 + k) * 20 + i * 31) % w, y = ((k * 211 - t * (12 + k * 3)) % (h * .6) + h * .6) % (h * .6); g.beginPath(); g.arc(x, y + h * .05, 2 + (k % 3) * 1.5, 0, 7); g.fill(); }
  };

  /* ---------- subtitle karaoke ---------- */
  P.caption = function (g, s, A, el, p) {
    if (window.SubtitleStyles && SubtitleStyles.has(this.opt && this.opt.caps)) return SubtitleStyles.draw(this, g, s, A.wi, el, p);
    if (this.opt && this.opt.caps === 'none') return;
    const { w, h } = this, toks = (s.text || '').split(/\s+/).filter(Boolean); if (!toks.length) return;
    const wi = Math.max(0, A.wi < 0 ? 0 : A.wi), big = this.opt && this.opt.caps === 'big';
    // potong menjadi potongan kalimat
    const per = big ? 3 : 7, chunks = []; let cur = [];
    toks.forEach((tk, k) => { cur.push(k); if (cur.length >= per || (PUNCT.test(tk) && cur.length >= (big ? 2 : 3))) { chunks.push(cur); cur = []; } });
    if (cur.length) chunks.push(cur);
    if (chunks.length > 1 && chunks[chunks.length - 1].length === 1) { const l = chunks.pop(); chunks[chunks.length - 1] = chunks[chunks.length - 1].concat(l); }
    const ch = chunks.find(c => c.includes(wi)) || chunks[chunks.length - 1];
    const wt = s.words && s.words[wi] ? s.words[wi].t0 + .2 : el, since = clamp(el - wt, 0, 1);
    const hl = pop(since / .3);
    g.textAlign = 'left'; g.lineJoin = 'round';
    if (big) {
      const fs = w * .115; g.font = `900 ${fs}px system-ui, sans-serif`;
      const gap = fs * .34, ws = ch.map(k => g.measureText(toks[k].toUpperCase()).width), tot = ws.reduce((a, b) => a + b, 0) + gap * (ch.length - 1), sc = Math.min(1, w * .92 / tot);
      let x = (w - tot * sc) / 2; const y = h * .2;
      g.save(); g.translate(0, y);
      ch.forEach((k, j) => {
        const on = k === wi, wd = ws[j] * sc;
        g.save(); g.translate(x + wd / 2, 0); const z = on ? 1 + .22 * (1 - Math.min(1, hl)) + .06 : 1; g.scale(z * sc, z * sc);
        g.lineWidth = w * .026; g.strokeStyle = '#000'; g.fillStyle = on ? '#ffe14d' : '#fff'; g.textAlign = 'center';
        g.strokeText(toks[k].toUpperCase(), 0, 0); g.fillText(toks[k].toUpperCase(), 0, 0); g.restore();
        x += wd + gap * sc;
      });
      g.restore();
    } else {
      const fs = w * .054; g.font = `bold ${fs}px system-ui, sans-serif`; const maxW = w * .82, sp = Math.max(g.measureText(' ').width, fs * .34);
      const lines = []; let line = [], lw = 0;
      ch.forEach(k => { const ww = g.measureText(toks[k]).width; if (line.length && lw + sp + ww > maxW) { lines.push(line); line = []; lw = 0; } line.push([k, ww]); lw += (line.length > 1 ? sp : 0) + ww; });
      if (line.length) lines.push(line);
      const lh = fs * 1.35, y0 = h * .86 - (lines.length - 1) * lh;
      g.fillStyle = 'rgba(0,0,0,.52)'; g.beginPath(); g.roundRect(w * .05, y0 - fs * 1.1, w * .9, lines.length * lh + fs * .5, 18); g.fill();
      lines.forEach((ln, r) => {
        const tw = ln.reduce((a, c) => a + c[1], 0) + sp * (ln.length - 1); let x = (w - tw) / 2;
        ln.forEach(([k, ww]) => {
          const on = k === wi; g.save(); g.translate(x + ww / 2, y0 + r * lh); if (on) g.scale(1 + .06 * (1 - Math.min(1, hl)) + .02, 1 + .06 * (1 - Math.min(1, hl)) + .02);
          g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.85)'; g.fillStyle = on ? '#ffe14d' : '#fff'; g.strokeText(toks[k], 0, 0); g.fillText(toks[k], 0, 0); g.restore();
          x += ww + sp;
        });
      });
    }
  };

  /* ---------- transisi ---------- */
  P.toonFrame = function (g, s, i, n, p, el, t) {
    const { w, h } = this, A = this.state(s, i);
    let dt = this._lt == null ? 1 / 30 : clamp(t - this._lt, 0, .05); this._lt = t; this._dt = dt;
    if (s.buf) this.envZ(s);
    const k = Math.floor((el - .2) * 30);
    let mo = 0, mz = .5;
    if (s.buf && s.env) { const a = k >= 0 && k < s.env.length ? s.env[k] : 0, z = k >= 0 && k < s.zc.length ? s.zc[k] : .5; mo = a < .06 ? 0 : clamp(a * 1.1, 0, 1); mz = mo > 0 ? (z > .55 ? 1 : z < .25 ? 0 : .5) : A.sp.x.mw || .5; }
    else if (!s.buf) { mo = el < 3.5 ? (Math.sin(t * 14) + 1) / 2 * .8 : 0; mz = .5 + .4 * Math.sin(t * 5); }
    this.toonUpdate(A, s, i, p, el, t, dt);
    const TR = .42, T = s.toon, prev = i > 0 && this.snapOK && el < TR ? true : false;
    if (prev) {
      const kk = easeIO(el / TR), type = T.trans || 'slide';
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      if (type === 'slide') {
        g.drawImage(this.snap, -kk * w, 0); g.save(); g.translate((1 - kk) * w, 0); this._art(g, s, i, A, p, el, t, mo, mz); g.restore();
      } else if (type === 'zoom') {
        g.save(); g.translate(w / 2, h / 2); g.scale(1 - .08 * kk, 1 - .08 * kk); g.translate(-w / 2, -h / 2); g.drawImage(this.snap, 0, 0); g.restore();
        g.save(); g.globalAlpha = kk; g.translate(w / 2, h / 2); g.scale(1.3 - .3 * kk, 1.3 - .3 * kk); g.translate(-w / 2, -h / 2); this._art(g, s, i, A, p, el, t, mo, mz); g.restore();
      } else if (type === 'wipe') {
        g.drawImage(this.snap, 0, 0); g.save(); g.beginPath(); g.arc(w / 2, h * .55, kk * Math.hypot(w, h), 0, 7); g.clip(); this._art(g, s, i, A, p, el, t, mo, mz); g.restore();
      } else {
        g.drawImage(this.snap, 0, 0); g.save(); g.globalAlpha = kk; this._art(g, s, i, A, p, el, t, mo, mz); g.restore();
      }
    } else this._art(g, s, i, A, p, el, t, mo, mz);
    this.caption(g, s, A, el, p);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(0, h - 6, w * ((i + p) / n), 6);
  };

  /* ---------- gabungkan ke VideoRenderer ---------- */
  const origDraw = P.draw;
  P.draw = function (g, s, i, n, p, el, t) {
    const toon = this.opt && this.opt.toon && s.toon && !(s.clip && s.clip.readyState >= 2);
    if (!toon) return origDraw.call(this, g, s, i, n, p, el, t);
    return this.toonFrame(g, s, i, n, p, el, t);
  };

  P.render = async function (scenes, onP, opt = {}) {
    const { w, h } = this, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    this.begin(scenes, opt);
    const shared = window.AIPipeline && typeof AIPipeline.audioCtx === 'function' ? AIPipeline.audioCtx() : null;
    const ctx = shared || new (window.AudioContext || window.webkitAudioContext)(), ownCtx = !shared;
    if (ctx.state === 'suspended') { try { await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 800))]); } catch (e) { /* abaikan */ } }
    const dst = ctx.createMediaStreamDestination(); this.ctx = ctx; this.dst = dst;
    const durs = this.durs, total = durs.reduce((a, b) => a + b, 0);
    const st = cv.captureStream(30);
    const mt = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
    if (!mt) throw new Error('Browser tidak mendukung MediaRecorder');
    dst.stream.getAudioTracks().forEach(tr => st.addTrack(tr));
    let rc; try { rc = new MediaRecorder(st, { mimeType: mt, videoBitsPerSecond: 6e6 }); } catch (e) { rc = new MediaRecorder(st, { mimeType: mt }); }
    const ch = []; rc.ondataavailable = e => e.data.size && ch.push(e.data);
    const stopped = new Promise(r => rc.onstop = r); rc.start(250);
    const useAudioClock = ctx.state === 'running', t0 = ctx.currentTime + .3, perfT0 = performance.now() + 300;
    if (useAudioClock) {
      this.music(ctx, dst, t0, total, opt.mood);
      let acc = 0; scenes.forEach((s, i) => { if (s.buf) { const b = ctx.createBufferSource(); b.buffer = s.buf; b.connect(dst); b.start(t0 + acc + .2); } acc += durs[i]; });
    }
    const sn = this.snap.getContext('2d');
    let cur = -1;
    await new Promise(res => {
      const f = () => {
        const e = useAudioClock ? (ctx.currentTime - t0) : ((performance.now() - perfT0) / 1000);
        if (e >= total) return res();
        if (e >= 0) {
          let i = 0, a = 0; while (i < scenes.length - 1 && e >= a + durs[i]) { a += durs[i]; i++; }
          if (i !== cur) {
            if (cur >= 0 && scenes[cur].clip) scenes[cur].clip.pause();
            if (cur >= 0) { sn.clearRect(0, 0, w, h); sn.drawImage(cv, 0, 0); this.snapOK = true; }
            cur = i; const c = scenes[i].clip; if (c) { c.currentTime = scenes[i].clipStart || 0; c.play().catch(() => { }); }
          }
          this.draw(g, scenes[i], i, scenes.length, (e - a) / durs[i], e - a, e);
        }
        onP && onP(Math.min(99, Math.max(0, e / total * 100 | 0)));
        requestAnimationFrame(f);
      };
      f();
    });
    await new Promise(r => setTimeout(r, 400));
    scenes.forEach(s => s.clip && s.clip.pause());
    rc.stop(); await stopped; st.getTracks().forEach(tr => tr.stop());
    this.ctx = null; this.dst = null;
    if (ownCtx && ctx.state !== 'closed') ctx.close();
    const ext = mt.includes('mp4') ? 'mp4' : 'webm'; return { blob: new Blob(ch, { type: mt.split(';')[0] }), ext };
  };
})();

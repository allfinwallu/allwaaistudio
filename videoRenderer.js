/* videoRenderer.js v4.0 (Fixed-Timestep 30FPS TikTok Fix + InThisTown R6 Engine + 10 Instrumen & SFX + Thumbnail Renderer) */
const PRESENTERS = {
  allfin: { n: 'Allfin', col: '#2f6fed', hair: '#222', acc: 'tie' },
  nurma: { n: 'Nurma', col: '#e8559b', hj: 1, f: 1, acc: 'none' },
  rida: { n: 'Rida', col: '#f59e0b', hair: '#3b2314', acc: 'glasses' },
  ayi: { n: 'Ayi', col: '#16a34a', hair: '#111', acc: 'none' },
  sarmain: { n: 'Sarmain', col: '#8b5cf6', hair: '#5a3a1a', acc: 'beret' },
  ikhsan: { n: 'Ikhsan', col: '#0ea5e9', hair: '#222', acc: 'glasses' },
  syifa: { n: 'Syifa', col: '#ec4899', hj: 1, f: 1, acc: 'headset' },
  dewi: { n: 'Dewi', col: '#14b8a6', hj: 1, f: 1, acc: 'glasses' },
  bima: { n: 'Bima', col: '#ef4444', hair: '#222', acc: 'cap' },
  kai: { n: 'Kai', col: '#0d9488', hair: '#18181b', streak: '#f8fafc', acc: 'hoodie' },
  watcher: { n: 'Watcher', col: '#3f3f46', hair: '#18181b', acc: 'watcher' }
};

const MOODS = {
  santai: { bpm: 84, sc: [0, 2, 4, 7, 9], root: 220, wave: 'triangle', bass: 'sine', sfx: 'pop' },
  semangat: { bpm: 126, sc: [0, 2, 4, 7, 9], root: 261.6, wave: 'sawtooth', bass: 'triangle', sfx: 'whoosh' },
  tenang: { bpm: 64, sc: [0, 3, 5, 7, 10], root: 196, wave: 'sine', bass: 'sine', sfx: 'bell' },
  horror_town: { bpm: 108, sc: [0, 1, 4, 5, 7, 8], root: 110, wave: 'sawtooth', bass: 'sine', sfx: 'boom' },
  music_box: { bpm: 92, sc: [0, 3, 7, 8, 11], root: 523.25, wave: 'sine', bass: 'triangle', sfx: 'glitch' },
  gamelan: { bpm: 116, sc: [0, 1, 3, 7, 8], root: 293.66, wave: 'triangle', bass: 'sine', sfx: 'gong' },
  suling_sunda: { bpm: 98, sc: [0, 2, 3, 7, 8], root: 329.63, wave: 'sine', bass: 'triangle', sfx: 'pop' },
  lofi_kafe: { bpm: 80, sc: [0, 3, 5, 7, 10], root: 174.61, wave: 'triangle', bass: 'sine', sfx: 'whoosh' },
  roblox_8bit: { bpm: 138, sc: [0, 2, 4, 7, 9], root: 261.63, wave: 'square', bass: 'square', sfx: 'coin' },
  plot_twist: { bpm: 96, sc: [0, 2, 3, 6, 7, 9], root: 146.83, wave: 'sawtooth', bass: 'sine', sfx: 'boom' },
  tanpa: null
};

const SK = '#f2c9a0';
window.sceneDur = s => s.buf ? s.buf.duration + 0.55 : (s.clip && isFinite(s.clip.duration) && s.clip.duration >= 1 ? Math.min(s.clip.duration, 15) : (s.itt ? 1.8 : 3.8));

const TOON = {
  kamar: { wall: '#5aa896', wall2: '#4f9a88', floor: '#b9855a', desk: '#9c6b43' },
  kantor: { wall: '#7aa2d6', wall2: '#6c93c6', floor: '#c9b79c', desk: '#8a6a4a' },
  jalan: { wall: '#8fd0f0', wall2: '#7bc0e4', floor: '#6b7280', desk: '#4b5563' },
  malam: { wall: '#111827', wall2: '#0f172a', floor: '#1e293b', desk: '#334155' },
  dapur: { wall: '#fde68a', wall2: '#fcd34d', floor: '#92400e', desk: '#78350f' },
  void: { wall: '#050508', wall2: '#09090f', floor: '#111118', desk: '#181824' },
  abstrak: { wall: '#ff9a5a', wall2: '#f2854a', floor: '#7c3aed', desk: '#5b21b6' }
};

class VideoRenderer {
  constructor(w = 720, h = 1280) {
    this.w = w;
    this.h = h;
  }

  wrap(g, t, mw) {
    const ws = String(t || '').split(' ');
    let l = '';
    const ls = [];
    ws.forEach(w => {
      const n = l ? l + ' ' + w : w;
      if (g.measureText(n).width > mw && l) {
        ls.push(l);
        l = w;
      } else l = n;
    });
    ls.push(l);
    return ls;
  }

  env(s, fps = 30) {
    if (s.env || !s.buf) return s.env;
    const d = s.buf.getChannelData(0), win = (s.buf.sampleRate / fps) | 0, n = Math.ceil(d.length / win), e = new Float32Array(n);
    let mx = 0.0001;
    for (let i = 0; i < n; i++) {
      let a = 0;
      const st = i * win, en = Math.min(d.length, st + win);
      for (let k = st; k < en; k += 4) a += d[k] * d[k];
      e[i] = Math.sqrt(a / ((en - st) / 4 || 1));
      mx = Math.max(mx, e[i]);
    }
    for (let i = 0; i < n; i++) e[i] = Math.min(1, e[i] / (mx * 0.6));
    return (s.env = e);
  }

  arm(g, sx, sy, dir, a, L, R, col) {
    const hx = sx + dir * Math.sin(a) * L, hy = sy + Math.cos(a) * L;
    g.lineCap = 'round';
    g.strokeStyle = col;
    g.lineWidth = R * 0.4;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(hx, hy);
    g.stroke();
    g.fillStyle = SK;
    g.beginPath();
    g.arc(hx, hy, R * 0.21, 0, 7);
    g.fill();
  }

  presenter(g, P, cx, cy, R, t, mo, el, side) {
    const e = Math.min(1, el / 0.5), ease = 1 - Math.pow(1 - e, 3);
    cy += (1 - ease) * R * 4 + Math.sin(t * 2.2) * R * 0.03;
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.beginPath();
    g.ellipse(cx, cy + R * 3.3, R * 1.4, R * 0.25, 0, 0, 7);
    g.fill();
    const wave = el < 1.6 ? 2.55 + Math.sin(t * 10) * 0.3 : 1.45 + Math.sin(t * 2.4) * 0.12 + mo * 0.15;
    this.arm(g, cx - side * R * 1.1, cy + R * 1.4, -side, 0.18 + Math.sin(t * 2) * 0.03, R * 1.5, R, P.col);
    g.fillStyle = P.col;
    g.beginPath();
    g.roundRect(cx - R * 1.25, cy + R * 0.9, R * 2.5, R * 2.5, R * 0.6);
    g.fill();
    this.arm(g, cx + side * R * 1.1, cy + R * 1.4, side, wave, R * 1.5, R, P.col);
    g.fillStyle = SK;
    g.fillRect(cx - R * 0.28, cy + R * 0.7, R * 0.56, R * 0.5);
    if (P.acc == 'tie') {
      g.fillStyle = '#e11d48';
      g.beginPath();
      g.moveTo(cx, cy + R * 1.1);
      g.lineTo(cx + R * 0.2, cy + R * 1.6);
      g.lineTo(cx, cy + R * 2.3);
      g.lineTo(cx - R * 0.2, cy + R * 1.6);
      g.fill();
    }
    if (P.hj) {
      g.fillStyle = P.col;
      g.beginPath();
      g.arc(cx, cy, R * 1.15, 0, 7);
      g.fill();
      g.beginPath();
      g.ellipse(cx, cy + R * 1.15, R * 1.2, R * 0.55, 0, 0, 7);
      g.fill();
      g.fillStyle = SK;
      g.beginPath();
      g.ellipse(cx, cy + R * 0.05, R * 0.82, R * 0.92, 0, 0, 7);
      g.fill();
    } else {
      g.fillStyle = SK;
      g.beginPath();
      g.arc(cx, cy, R, 0, 7);
      g.fill();
      g.fillStyle = P.hair;
      g.beginPath();
      g.arc(cx, cy - R * 0.12, R * 1.05, Math.PI, 0);
      g.fill();
      g.fillRect(cx - R * 1.05, cy - R * 0.14, R * 0.22, R * 0.45);
      g.fillRect(cx + R * 0.83, cy - R * 0.14, R * 0.22, R * 0.45);
    }
    const ex = R * 0.38, ey = cy - R * 0.02, bl = (t % 3.4) < 0.13 ? 0.1 : 1;
    g.fillStyle = '#fff';
    [-1, 1].forEach(d => {
      g.beginPath();
      g.ellipse(cx + d * ex, ey, R * 0.2, R * 0.24 * bl, 0, 0, 7);
      g.fill();
    });
    g.fillStyle = '#222';
    [-1, 1].forEach(d => {
      g.beginPath();
      g.ellipse(cx + d * ex + side * R * 0.05, ey, R * 0.1, R * 0.14 * bl, 0, 0, 7);
      g.fill();
    });
    g.strokeStyle = P.hair || '#222';
    g.lineWidth = R * 0.07;
    g.lineCap = 'round';
    [-1, 1].forEach(d => {
      g.beginPath();
      g.moveTo(cx + d * ex - R * 0.17, ey - R * 0.36 - mo * R * 0.05);
      g.lineTo(cx + d * ex + R * 0.17, ey - R * 0.38 - mo * R * 0.08);
      g.stroke();
    });
    g.fillStyle = 'rgba(255,120,120,.35)';
    [-1, 1].forEach(d => {
      g.beginPath();
      g.arc(cx + d * R * 0.55, cy + R * 0.32, R * 0.14, 0, 7);
      g.fill();
    });
    const my = cy + R * 0.52;
    if (mo < 0.12) {
      g.strokeStyle = '#a33';
      g.lineWidth = R * 0.07;
      g.beginPath();
      g.arc(cx, my - R * 0.08, R * 0.2, 0.15, Math.PI - 0.15);
      g.stroke();
    } else {
      g.fillStyle = '#7a1f2b';
      g.beginPath();
      g.ellipse(cx, my, R * 0.22, R * (0.04 + 0.2 * mo), 0, 0, 7);
      g.fill();
      if (mo > 0.4) {
        g.fillStyle = '#f48fa0';
        g.beginPath();
        g.ellipse(cx, my + R * 0.07 * mo, R * 0.12, R * 0.07 * mo, 0, 0, 7);
        g.fill();
      }
    }
    g.strokeStyle = '#222';
    g.lineWidth = R * 0.06;
    if (P.acc == 'glasses') {
      [-1, 1].forEach(d => {
        g.beginPath();
        g.arc(cx + d * ex, ey, R * 0.28, 0, 7);
        g.stroke();
      });
      g.beginPath();
      g.moveTo(cx - R * 0.1, ey);
      g.lineTo(cx + R * 0.1, ey);
      g.stroke();
    }
    if (P.acc == 'cap') {
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(cx, cy - R * 0.3, R * 1.05, Math.PI, 0);
      g.fill();
      g.fillRect(cx, cy - R * 0.36, R * 1.3, R * 0.16);
    }
    if (P.acc == 'beret') {
      g.fillStyle = '#111';
      g.beginPath();
      g.ellipse(cx - R * 0.15, cy - R * 0.95, R * 1.1, R * 0.38, -0.15, 0, 7);
      g.fill();
      g.fillRect(cx - R * 0.2, cy - R * 1.4, R * 0.12, R * 0.25);
    }
    if (P.acc == 'headset') {
      g.lineWidth = R * 0.12;
      g.beginPath();
      g.arc(cx, cy - R * 0.1, R * 1.18, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
      g.fillStyle = '#222';
      [-1, 1].forEach(d => g.fillRect(cx + d * R * 1.15 - R * 0.1, cy - R * 0.1, R * 0.2, R * 0.4));
      g.lineWidth = R * 0.06;
      g.beginPath();
      g.moveTo(cx - R * 1.1, cy + R * 0.3);
      g.quadraticCurveTo(cx - R * 0.9, cy + R * 0.75, cx - R * 0.4, cy + R * 0.7);
      g.stroke();
    }
    g.fillStyle = 'rgba(43,37,64,.85)';
    g.beginPath();
    g.roundRect(cx - R * 0.8, cy + R * 1.75, R * 1.6, R * 0.42, R * 0.2);
    g.fill();
    g.fillStyle = '#fff';
    g.font = `bold ${R * 0.26}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillText(P.n, cx, cy + R * 2.05);
  }

  /* ===== Karakter R6 Blocky Ala "In This Town..." ===== */
  drawBlockyR6(g, cx, cy, R, t, mo, emo, isWatcher = false, shirtCol = '#0d9488') {
    const bob = Math.sin(t * 6) * R * 0.06;
    const ol = '#09090b';
    g.save();
    g.translate(cx, cy + bob);
    g.lineJoin = 'round';
    g.lineWidth = R * 0.08;
    g.strokeStyle = ol;

    if (isWatcher) {
      g.fillStyle = '#27272a';
      g.beginPath();
      g.roundRect(-R * 1.35, -R * 1.9, R * 2.7, R * 5.2, 10);
      g.fill();
      g.stroke();
      g.fillStyle = '#3f3f46';
      g.beginPath();
      g.roundRect(-R * 0.95, -R * 3.1, R * 1.9, R * 1.5, 12);
      g.fill();
      g.stroke();
      g.save();
      g.shadowColor = '#ffffff';
      g.shadowBlur = 22;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(-R * 0.36, -R * 2.35, R * 0.2, R * 0.12, -0.15, 0, Math.PI * 2);
      g.ellipse(R * 0.36, -R * 2.35, R * 0.2, R * 0.12, 0.15, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.restore();
      return;
    }

    g.fillStyle = shirtCol;
    g.beginPath();
    g.roundRect(-R * 1.75, R * 0.75, R * 0.65, R * 2.1, 8);
    g.roundRect(R * 1.1, R * 0.75, R * 0.65, R * 2.1, 8);
    g.fill();
    g.stroke();

    g.fillStyle = shirtCol;
    g.beginPath();
    g.roundRect(-R * 1.05, R * 0.7, R * 2.1, R * 2.3, 10);
    g.fill();
    g.stroke();

    g.fillStyle = SK;
    g.beginPath();
    g.roundRect(-R * 0.92, -R * 0.95, R * 1.84, R * 1.62, 24);
    g.fill();
    g.stroke();

    g.fillStyle = '#18181b';
    g.beginPath();
    g.moveTo(-R * 1.0, -R * 0.45);
    g.lineTo(-R * 1.08, -R * 1.15);
    g.lineTo(-R * 0.45, -R * 0.95);
    g.lineTo(0, -R * 1.32);
    g.lineTo(R * 0.45, -R * 0.95);
    g.lineTo(R * 1.05, -R * 1.12);
    g.lineTo(R * 0.98, -R * 0.45);
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.moveTo(-R * 0.2, -R * 0.95);
    g.lineTo(0, -R * 1.28);
    g.lineTo(R * 0.22, -R * 0.95);
    g.closePath();
    g.fill();

    const ex = R * 0.38, ey = -R * 0.18;
    const horror = emo === 'kaget' || emo === 'horror' || emo === 'scared';
    g.fillStyle = '#ffffff';
    [-1, 1].forEach(d => {
      g.beginPath();
      g.ellipse(d * ex, ey, R * 0.22, horror ? R * 0.28 : R * 0.2, 0, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = R * 0.05;
      g.stroke();
    });
    g.fillStyle = '#09090b';
    [-1, 1].forEach(d => {
      g.beginPath();
      g.arc(d * ex, ey, horror ? R * 0.07 : R * 0.11, 0, Math.PI * 2);
      g.fill();
    });
    g.strokeStyle = '#7c2d12';
    g.lineWidth = R * 0.04;
    [-1, 1].forEach(d => {
      g.beginPath();
      g.arc(d * ex, ey + R * 0.16, R * 0.16, 0.2, Math.PI - 0.2);
      g.stroke();
    });

    const my = R * 0.34;
    if (mo > 0.15 || horror) {
      g.fillStyle = '#7f1d1d';
      g.beginPath();
      g.ellipse(0, my, R * 0.24, R * Math.max(0.14, 0.24 * mo), 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = ol;
      g.lineWidth = R * 0.06;
      g.stroke();
    } else {
      g.strokeStyle = ol;
      g.lineWidth = R * 0.06;
      g.beginPath();
      g.moveTo(-R * 0.22, my);
      g.lineTo(R * 0.22, my - R * 0.04);
      g.stroke();
    }
    g.restore();
  }

  /* ===== Overlay In This Town: Ikon Pop Bounce + Caption 1-3 Kata Berwarna ===== */
  drawInThisTownOverlay(g, s, p, el, t) {
    const { w, h } = this;
    const itt = s.itt || {};

    const vig = g.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, h * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.68)');
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);

    if (itt.icon) {
      const pop = el < 0.18 ? (el / 0.18) * 1.18 : Math.max(1, 1.18 - (el - 0.18) * 0.6);
      g.save();
      g.translate(w / 2, h * 0.29);
      g.scale(pop, pop);
      const isSub = itt.icon === 'sub';
      g.fillStyle = isSub ? '#dc2626' : 'rgba(15, 23, 42, 0.9)';
      g.strokeStyle = '#ffffff';
      g.lineWidth = 7;
      if (isSub) {
        g.beginPath();
        g.roundRect(-155, -44, 310, 88, 22);
        g.fill();
        g.stroke();
        g.fillStyle = '#ffffff';
        g.font = '900 38px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('🔔 SUBSCRIBE', 0, 2);
      } else {
        g.beginPath();
        g.arc(0, 0, 66, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        const iconMap = {
          bedX: '🛏️❌',
          coffee: '☕⚡',
          zzz: '💤',
          years: '⏳10THN',
          glow: '👁️✨',
          warn: '⚠️',
          door: '🚪🔒'
        };
        g.font = '900 44px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#ffffff';
        g.fillText(iconMap[itt.icon] || itt.icon, 0, 4);
      }
      g.restore();
    }

    if (s.text && !(this.opt && this.opt.caps === 'none')) {
      const ws = s.text.split(/\s+/).filter(Boolean);
      const chunkSize = 3;
      const totalChunks = Math.max(1, Math.ceil(ws.length / chunkSize));
      const idx = Math.min(totalChunks - 1, Math.floor(Math.min(0.999, p * 1.04) * totalChunks));
      const vis = ws.slice(idx * chunkSize, (idx + 1) * chunkSize);

      const kwMap = new Map();
      (itt.keywords || []).forEach(k => {
        if (k && k.word) kwMap.set(k.word.toUpperCase().replace(/[^A-Z0-9]/g, ''), k.color || '#facc15');
      });

      g.save();
      const fontSize = Math.round(w * 0.105);
      g.font = `900 ${fontSize}px "Montserrat", "Arial Black", system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = Math.round(w * 0.025);
      g.strokeStyle = '#000000';

      const yPos = h * 0.50;
      const fullLine = vis.join(' ').toUpperCase();
      g.shadowColor = 'rgba(0,0,0,0.9)';
      g.shadowBlur = 14;
      g.shadowOffsetY = 8;
      g.strokeText(fullLine, w / 2, yPos, w * 0.92);

      g.shadowBlur = 0;
      g.shadowOffsetY = 0;

      const upperWords = vis.map(w => w.toUpperCase());
      const widths = upperWords.map(uw => g.measureText(uw + ' ').width);
      const totalW = widths.reduce((a, b) => a + b, 0);
      const scaleX = totalW > w * 0.9 ? (w * 0.9) / totalW : 1;

      g.translate(w / 2, yPos);
      g.scale(scaleX, 1);
      let curX = -totalW / 2;

      upperWords.forEach((uw, k) => {
        const clean = uw.replace(/[^A-Z0-9]/g, '');
        g.fillStyle = kwMap.get(clean) || '#ffffff';
        g.fillText(uw, curX + widths[k] / 2, 0);
        curX += widths[k];
      });
      g.restore();
    }
  }

  sparkle(g, x, y, r, a) {
    g.fillStyle = `rgba(255,255,255,${a})`;
    g.beginPath();
    g.moveTo(x, y - r);
    g.lineTo(x + r * 0.25, y - r * 0.25);
    g.lineTo(x + r, y);
    g.lineTo(x + r * 0.25, y + r * 0.25);
    g.lineTo(x, y + r);
    g.lineTo(x - r * 0.25, y + r * 0.25);
    g.lineTo(x - r, y);
    g.lineTo(x - r * 0.25, y - r * 0.25);
    g.fill();
  }

  draw(g, s, i, n, p, el, t) {
    const { w, h } = this, side = i % 2 ? -1 : 1;
    const P = PRESENTERS[s.who] || PRESENTERS.allfin;
    let mo;
    if (s.buf) {
      const e = this.env(s), k = Math.floor((el - 0.15) * 30);
      mo = k >= 0 && k < e.length ? e[k] : 0;
    } else mo = el < 3.5 ? (Math.sin(t * 14) + 1) / 2 * 0.8 : 0;

    if (s.itt || (this.opt && this.opt.isInThisTown)) {
      const bgKey = (s.itt && s.itt.set) || (i % 2 === 0 ? 'malam' : 'kamar');
      const C = TOON[bgKey] || TOON.malam;
      const z = 1.02 + 0.08 * p;
      g.save();
      g.translate(w / 2, h / 2);
      g.scale(z, z);
      g.translate(-w / 2, -h / 2);

      const cl = s.clip && s.clip.readyState >= 2 ? s.clip : null, src = cl || s.img;
      if (src) {
        const sw = cl ? cl.videoWidth : src.width, sh = cl ? cl.videoHeight : src.height;
        const r = Math.max(w / sw, h / sh), iw = sw * r, ih = sh * r;
        g.drawImage(src, (w - iw) / 2, (h - ih) / 2, iw, ih);
      } else {
        g.fillStyle = C.wall;
        g.fillRect(0, 0, w, h * 0.68);
        g.fillStyle = C.floor;
        g.fillRect(0, h * 0.68, w, h * 0.32);
        this.toonDecor(g, bgKey, w, h, t);
        if ((s.itt && s.itt.watcher) || i === 0 || i === n - 2) {
          this.drawBlockyR6(g, w * 0.64, h * 0.54, w * 0.14, t, 0, 'watcher', true);
        }
        this.drawBlockyR6(g, w * 0.44, h * 0.62, w * 0.15, t, mo, (s.itt && s.itt.emo) || 'kaget', false, '#0d9488');
      }
      g.restore();

      if (s.itt && s.itt.flash && el < 0.16) {
        g.fillStyle = s.itt.flash === 'red' ? `rgba(220,38,38,${0.65 * (1 - el / 0.16)})` : `rgba(255,255,255,${0.75 * (1 - el / 0.16)})`;
        g.fillRect(0, 0, w, h);
      }

      this.drawInThisTownOverlay(g, s, p, el, t);
      g.fillStyle = '#ef4444';
      g.fillRect(0, h - 8, w * ((i + p) / n), 8);
      return;
    }

    const toon = this.opt && this.opt.toon && s.toon && !(s.clip && s.clip.readyState >= 2);
    if (toon) this.toonScene(g, s, P, i, p, el, t, mo, side);
    else {
      const cl = s.clip && s.clip.readyState >= 2 ? s.clip : null, src = cl || s.img;
      if (src) {
        const sw = cl ? cl.videoWidth : src.width, sh = cl ? cl.videoHeight : src.height, z = cl ? 1.02 : 1.16 + 0.08 * p, r = Math.max(w / sw, h / sh) * z, iw = sw * r, ih = sh * r, dx = cl ? 0 : (p - 0.5) * w * 0.08 * -side;
        g.drawImage(src, (w - iw) / 2 + dx, (h - ih) / 2, iw, ih);
      } else {
        const gr = g.createLinearGradient(0, 0, w, h);
        gr.addColorStop(0, ['#ff7a3d', '#6a5acd', '#0ea5e9', '#ec4899', '#16a34a'][i % 5]);
        gr.addColorStop(1, '#222');
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      }
      for (let k = 0; k < (s.clean ? 0 : 6); k++) {
        const sp = 0.3 + (k % 4) * 0.25, x = (k * 97 + t * 18 * sp + i * 41) % (w + 60) - 30, y = h - ((k * 151 + t * 30 * sp) % (h + 60)) + 30;
        g.fillStyle = `rgba(255,255,255,${0.05 + 0.04 * (k % 3)})`;
        g.beginPath();
        g.arc(x, y, (6 + (k % 4) * 7) * w / 540, 0, 7);
        g.fill();
      }
      for (let k = 0; k < (s.clean ? 0 : 7); k++) this.sparkle(g, (k * 131 + i * 57) % w, (k * 89 + i * 113) % (h * 0.5) + 40, (5 + (k % 3) * 3) * w / 540, 0.45 + 0.45 * Math.sin(t * 3 + k * 2));
      const bg = g.createLinearGradient(0, h * 0.6, 0, h);
      bg.addColorStop(0, 'rgba(0,0,0,0)');
      bg.addColorStop(1, 'rgba(0,0,0,.7)');
      g.fillStyle = bg;
      g.fillRect(0, h * 0.6, w, h * 0.4);
      if (!s.clean) this.presenter(g, P, side > 0 ? w * 0.23 : w * 0.77, h * 0.57, w * 0.105, t, mo, el, side);
    }

    if (this.opt && this.opt.caps === 'big') {
      const ws = s.text.split(/\s+/).filter(Boolean), k = Math.min(Math.max(0, ws.length - 1), Math.floor(Math.min(0.999, p * 1.05) * ws.length / 2) * 2), ch = ws.slice(k, k + 2).join(' ').toUpperCase();
      g.font = `900 ${w * 0.125}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.lineJoin = 'round';
      g.lineWidth = w * 0.026;
      g.strokeStyle = '#000';
      g.fillStyle = '#fff';
      g.strokeText(ch, w / 2, h * 0.2, w * 0.92);
      g.fillText(ch, w / 2, h * 0.2, w * 0.92);
    } else if (!(this.opt && this.opt.caps === 'none')) {
      g.font = `bold ${w * 0.056}px system-ui, sans-serif`;
      g.textAlign = 'center';
      const shown = s.text.slice(0, Math.ceil(s.text.length * Math.min(1, p * 2.4))), full = this.wrap(g, s.text, w * 0.82).length, ls = this.wrap(g, shown, w * 0.82), y0 = h * 0.8 - (full - 1) * w * 0.04;
      g.fillStyle = 'rgba(0,0,0,.5)';
      g.beginPath();
      g.roundRect(w * 0.05, y0 - w * 0.075, w * 0.9, full * w * 0.08 + w * 0.045, 18);
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(0,0,0,.8)';
      g.fillStyle = '#fff';
      ls.forEach((l, k) => {
        g.strokeText(l, w / 2, y0 + k * w * 0.08);
        g.fillText(l, w / 2, y0 + k * w * 0.08);
      });
    }
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.fillRect(0, h - 6, w * ((i + p) / n), 6);
    if (el < 0.25) {
      g.fillStyle = `rgba(0,0,0,${1 - el / 0.25})`;
      g.fillRect(0, 0, w, h);
    }
  }

  toonDecor(g, bg, w, h, t) {
    if (bg === 'kamar') {
      const cols = ['#3b9bd9', '#52b04a', '#f5b82e', '#e4457b'];
      for (let k = 0; k < 9; k++) {
        const x = w * (k / 8), y = h * 0.07 + Math.sin(k * 1.7) * h * 0.02;
        g.fillStyle = cols[k % 4];
        g.beginPath();
        g.arc(x, y, w * 0.032, 0, 7);
        g.fill();
        g.strokeStyle = '#1d3b36';
        g.lineWidth = w * 0.006;
        g.stroke();
      }
    } else if (bg === 'malam') {
      g.fillStyle = '#fff';
      for (let k = 0; k < 18; k++) {
        g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + k));
        g.beginPath();
        g.arc((k * 97) % w, (k * 61) % (h * 0.45) + 30, w * 0.004 + (k % 3) * 1.3, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#fde68a';
      g.beginPath();
      g.arc(w * 0.8, h * 0.13, w * 0.07, 0, 7);
      g.fill();
      g.fillStyle = '#111827';
      g.beginPath();
      g.arc(w * 0.83, h * 0.12, w * 0.06, 0, 7);
      g.fill();
    } else if (bg === 'jalan') {
      const cs = ['#64748b', '#94a3b8', '#475569', '#7c8ba1'];
      for (let k = 0; k < 5; k++) {
        const bw = w * 0.22, bx = k * w * 0.2 - w * 0.05, bh = h * (0.16 + ((k * 37) % 5) * 0.035);
        g.fillStyle = cs[k % 4];
        g.fillRect(bx, h * 0.62 - bh, bw, bh);
        g.fillStyle = '#fde68a';
        for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) g.fillRect(bx + bw * 0.2 + c * bw * 0.4, h * 0.62 - bh + bh * 0.12 + r * bh * 0.28, bw * 0.18, bh * 0.14);
      }
    } else if (bg === 'kantor') {
      g.fillStyle = '#e8f1fb';
      g.fillRect(w * 0.08, h * 0.12, w * 0.3, h * 0.22);
      g.strokeStyle = '#335c8c';
      g.lineWidth = w * 0.01;
      g.strokeRect(w * 0.08, h * 0.12, w * 0.3, h * 0.22);
      g.beginPath();
      g.moveTo(w * 0.23, h * 0.12);
      g.lineTo(w * 0.23, h * 0.34);
      g.moveTo(w * 0.08, h * 0.23);
      g.lineTo(w * 0.38, h * 0.23);
      g.stroke();
      g.fillStyle = '#f59e0b';
      g.fillRect(w * 0.7, h * 0.14, w * 0.2, h * 0.16);
      g.fillStyle = '#fff';
      g.fillRect(w * 0.73, h * 0.17, w * 0.14, h * 0.1);
    } else {
      g.fillStyle = 'rgba(255,255,255,.14)';
      for (let k = 0; k < 6; k++) {
        g.beginPath();
        g.arc((k * 163 + t * 20) % (w + 120) - 60, h * (0.1 + (k % 4) * 0.13), w * (0.05 + (k % 3) * 0.03), 0, 7);
        g.fill();
      }
    }
  }

  toonChar(g, P, cx, cy, R, t, mo, emo, ease) {
    cy += (1 - ease) * R * 3 + Math.sin(t * 2.2) * R * 0.03;
    const ol = '#1b1b1b', tilt = Math.sin(t * 1.3) * 0.04 + (emo === 'sedih' ? 0.1 : 0) + (emo === 'mikir' ? -0.09 : 0);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = ol;
    g.lineWidth = R * 0.07;
    g.fillStyle = P.col;
    g.beginPath();
    g.roundRect(cx - R * 1.3, cy + R * 0.85, R * 2.6, R * 2.8, R * 0.6);
    g.fill();
    g.stroke();
    if (P.acc === 'tie') {
      g.fillStyle = '#e11d48';
      g.beginPath();
      g.moveTo(cx, cy + R * 1.05);
      g.lineTo(cx + R * 0.2, cy + R * 1.5);
      g.lineTo(cx, cy + R * 2.2);
      g.lineTo(cx - R * 0.2, cy + R * 1.5);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.fillStyle = SK;
    g.fillRect(cx - R * 0.26, cy + R * 0.65, R * 0.52, R * 0.4);
    g.save();
    g.translate(cx, cy + R * 0.5);
    g.rotate(tilt);
    g.translate(0, -R * 0.5);
    if (P.hj) {
      g.fillStyle = P.col;
      g.beginPath();
      g.arc(0, 0, R * 1.17, 0, 7);
      g.fill();
      g.stroke();
      g.beginPath();
      g.ellipse(0, R * 1.1, R * 1.2, R * 0.5, 0, 0, 7);
      g.fill();
      g.fillStyle = SK;
      g.beginPath();
      g.ellipse(0, R * 0.04, R * 0.84, R * 0.94, 0, 0, 7);
      g.fill();
      g.stroke();
    } else {
      g.fillStyle = SK;
      g.beginPath();
      g.arc(0, 0, R, 0, 7);
      g.fill();
      g.stroke();
      g.fillStyle = P.hair || '#222';
      g.beginPath();
      g.arc(0, -R * 0.1, R * 1.06, Math.PI, 0);
      g.closePath();
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(-R * 0.9, -R * 0.12);
      g.quadraticCurveTo(-R * 0.2, -R * 0.5, R * 0.55, -R * 0.1);
      g.quadraticCurveTo(R * 0.2, -R * 0.4, -R * 0.9, -R * 0.12);
      g.fill();
    }
    const ex = R * 0.4, ey = -R * 0.02, bl = (t % 3.6) < 0.12 ? 0.1 : 1, big = emo === 'kaget';
    if (big) {
      g.fillStyle = '#fff';
      [-1, 1].forEach(d => {
        g.beginPath();
        g.ellipse(d * ex, ey, R * 0.2, R * 0.26, 0, 0, 7);
        g.fill();
        g.lineWidth = R * 0.05;
        g.stroke();
      });
      g.fillStyle = ol;
      [-1, 1].forEach(d => {
        g.beginPath();
        g.arc(d * ex, ey, R * 0.07, 0, 7);
        g.fill();
      });
    } else {
      g.fillStyle = ol;
      [-1, 1].forEach(d => {
        g.beginPath();
        g.ellipse(d * ex, ey, R * 0.1, R * 0.15 * bl, 0, 0, 7);
        g.fill();
      });
    }
    g.lineWidth = R * 0.07;
    const inn = emo === 'sedih' ? R * 0.13 : emo === 'marah' ? -R * 0.13 : 0;
    [-1, 1].forEach(d => {
      const by = ey - R * 0.32 - (big ? R * 0.2 : 0) - (emo === 'mikir' && d > 0 ? R * 0.1 : 0) - (mo > 0.4 ? R * 0.04 : 0);
      g.beginPath();
      g.moveTo(d * ex + d * R * 0.2, by);
      g.lineTo(d * ex - d * R * 0.2, by - inn);
      g.stroke();
    });
    if (emo === 'senang') {
      g.fillStyle = 'rgba(255,90,90,.35)';
      [-1, 1].forEach(d => {
        g.beginPath();
        g.arc(d * R * 0.62, R * 0.3, R * 0.15, 0, 7);
        g.fill();
      });
    }
    const my = R * 0.5;
    g.lineWidth = R * 0.07;
    if (mo > 0.12) {
      g.fillStyle = '#7a1f2b';
      g.beginPath();
      g.ellipse(0, my, R * (big ? 0.17 : 0.24), R * (0.05 + 0.24 * mo), 0, 0, 7);
      g.fill();
      g.stroke();
      if (mo > 0.45) {
        g.fillStyle = '#f48fa0';
        g.beginPath();
        g.ellipse(0, my + R * 0.09 * mo, R * 0.12, R * 0.07 * mo, 0, 0, 7);
        g.fill();
      }
    } else if (emo === 'sedih') {
      g.beginPath();
      g.arc(0, my + R * 0.2, R * 0.2, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
    } else if (emo === 'marah') {
      g.beginPath();
      g.moveTo(-R * 0.2, my + R * 0.05);
      g.lineTo(R * 0.2, my + R * 0.05);
      g.stroke();
    } else if (big) {
      g.beginPath();
      g.ellipse(0, my + R * 0.05, R * 0.1, R * 0.14, 0, 0, 7);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(0, my - R * 0.12, R * (emo === 'senang' ? 0.3 : 0.2), 0.2, Math.PI - 0.2);
      g.stroke();
    }
    if (P.acc === 'glasses') {
      g.lineWidth = R * 0.06;
      [-1, 1].forEach(d => {
        g.beginPath();
        g.arc(d * ex, ey, R * 0.28, 0, 7);
        g.stroke();
      });
      g.beginPath();
      g.moveTo(-R * 0.12, ey);
      g.lineTo(R * 0.12, ey);
      g.stroke();
    }
    if (P.acc === 'cap') {
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(0, -R * 0.3, R * 1.06, Math.PI, 0);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillRect(0, -R * 0.38, R * 1.3, R * 0.16);
    }
    if (P.acc === 'beret') {
      g.fillStyle = '#111';
      g.beginPath();
      g.ellipse(-R * 0.15, -R * 0.95, R * 1.1, R * 0.38, -0.15, 0, 7);
      g.fill();
    }
    if (emo === 'sedih') {
      g.fillStyle = '#5ab4f0';
      const f = (t * 0.9) % 1;
      g.beginPath();
      g.ellipse(ex * 1.1, ey + R * 0.2 + f * R * 0.7, R * 0.07, R * 0.11, 0, 0, 7);
      g.fill();
    }
    if (emo === 'kaget') {
      g.fillStyle = '#7dd3fc';
      g.beginPath();
      g.ellipse(R * 0.95, -R * 0.6 + Math.sin(t * 6) * R * 0.04, R * 0.09, R * 0.15, 0.3, 0, 7);
      g.fill();
    }
    if (emo === 'marah') {
      g.strokeStyle = '#e11d48';
      g.lineWidth = R * 0.07;
      const ax = R * 0.8, ay = -R * 0.8;
      g.beginPath();
      g.moveTo(ax - R * 0.14, ay);
      g.lineTo(ax + R * 0.14, ay);
      g.moveTo(ax, ay - R * 0.14);
      g.lineTo(ax, ay + R * 0.14);
      g.stroke();
    }
    g.restore();
    if (emo === 'senang') for (let k = 0; k < 3; k++) this.sparkle(g, cx + Math.cos(t * 2 + k * 2.1) * R * 1.7, cy - R * 0.4 + Math.sin(t * 2 + k * 2.1) * R * 0.8, R * 0.16, 0.9);
  }

  toonScene(g, s, P, i, p, el, t, mo, side) {
    const { w, h } = this, T = s.toon, C = TOON[T.bg] || TOON.kamar, e = Math.min(1, el / 0.45), ease = 1 - Math.pow(1 - e, 3), z = 1 + 0.06 * p, R = w * 0.15, cx = w * (side > 0 ? 0.4 : 0.6), cy = h * 0.5, desk = h * 0.74, typing = T.bg === 'kamar' || T.bg === 'kantor';
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(z, z);
    g.translate(-w / 2 + (p - 0.5) * -side * w * 0.025, -h / 2);
    g.fillStyle = C.wall;
    g.fillRect(-w * 0.1, -h * 0.1, w * 1.2, h * 0.72);
    g.fillStyle = C.wall2;
    g.fillRect(-w * 0.1, h * 0.5, w * 1.2, h * 0.12);
    g.fillStyle = C.floor;
    g.fillRect(-w * 0.1, h * 0.62, w * 1.2, h * 0.6);
    this.toonDecor(g, T.bg, w, h, t);
    this.toonChar(g, P, cx, cy, R, t, mo, T.emo, ease);
    g.fillStyle = C.desk;
    g.fillRect(-w * 0.1, desk, w * 1.2, h * 0.5);
    g.fillStyle = 'rgba(255,255,255,.18)';
    g.fillRect(-w * 0.1, desk, w * 1.2, h * 0.012);
    g.strokeStyle = '#1b1b1b';
    g.lineWidth = w * 0.006;
    g.beginPath();
    g.moveTo(-w * 0.1, desk);
    g.lineTo(w * 1.1, desk);
    g.stroke();
    if (typing) {
      const lx = cx + (side > 0 ? R * 1.6 : -R * 1.6);
      g.fillStyle = '#d4d4d8';
      g.beginPath();
      g.roundRect(cx - R * 0.9, desk - h * 0.014, R * 1.8, h * 0.018, 6);
      g.fill();
      g.stroke();
      g.fillStyle = '#c7c7cf';
      g.beginPath();
      g.roundRect(lx - R * 0.5, desk - R * 0.9, R, R * 0.9, 8);
      g.fill();
      g.stroke();
      g.fillStyle = '#d9534a';
      g.beginPath();
      g.roundRect(cx + (side > 0 ? -R * 1.9 : R * 1.5), desk - R * 0.45, R * 0.4, R * 0.45, 6);
      g.fill();
      g.stroke();
    }
    g.strokeStyle = '#1b1b1b';
    g.lineWidth = R * 0.07;
    g.lineCap = 'round';
    [-1, 1].forEach(d => {
      const sx = cx + d * R * 1.15, sy = cy + R * 1.5, wave = !typing && d === side, hx = wave ? sx + d * R * 0.7 : cx + d * R * 0.5 + (typing ? Math.sin(t * 14 + d) * R * 0.05 : 0), hy = wave ? sy - R * 0.9 + Math.sin(t * 5) * R * 0.3 : desk - R * 0.05 - (typing ? Math.abs(Math.sin(t * 14 + d * 2)) * R * 0.1 : 0) - (mo > 0.5 && !typing ? R * 0.1 : 0);
      g.strokeStyle = '#1b1b1b';
      g.lineWidth = R * 0.46;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(hx, hy);
      g.stroke();
      g.strokeStyle = P.col;
      g.lineWidth = R * 0.34;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(hx, hy);
      g.stroke();
      g.fillStyle = SK;
      g.strokeStyle = '#1b1b1b';
      g.lineWidth = R * 0.05;
      g.beginPath();
      g.arc(hx, hy, R * 0.2, 0, 7);
      g.fill();
      g.stroke();
    });
    g.restore();
    if (T.prop) {
      const pe = Math.min(1, Math.max(0, (el - 0.25) / 0.4)), sc = (1 - Math.pow(1 - pe, 3)) * (1 + 0.07 * Math.sin(t * 4));
      g.save();
      g.translate(w / 2, h * 0.34);
      g.scale(sc, sc);
      g.font = `${w * 0.2}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(T.prop, 0, 0);
      g.restore();
      g.textBaseline = 'alphabetic';
    }
  }

  /* ===== Synthesizer BGM Multi-Instrumen + SFX Otomatis per Cut ===== */
  music(ctx, dst, t0, total, mood, cutTimes = []) {
    const M = MOODS[mood];
    if (!M) return;

    const mg = ctx.createGain();
    mg.gain.setValueAtTime(0.12, t0);
    mg.gain.setValueAtTime(0.12, t0 + Math.max(0.1, total - 1.5));
    mg.gain.linearRampToValueAtTime(0, t0 + total);
    mg.connect(dst);

    const step = 60 / M.bpm / 2;
    for (let i = 0, t = 0; t < total; i++, t += step) {
      const lead = M.root * 2 * Math.pow(2, M.sc[(i * 3 + (i >> 2)) % M.sc.length] / 12);
      const notes = [[lead, M.wave || 'triangle', 0.48]];
      if (i % 4 === 0) {
        notes.push([M.root / 2 * Math.pow(2, M.sc[(i >> 2) % M.sc.length] / 12), M.bass || 'sine', 0.95]);
      }
      if (i % 2 === 1) {
        const po = ctx.createOscillator(), pg = ctx.createGain();
        po.type = 'sine';
        po.frequency.setValueAtTime(160, t0 + t);
        po.frequency.exponentialRampToValueAtTime(45, t0 + t + 0.06);
        pg.gain.setValueAtTime(0.22, t0 + t);
        pg.gain.exponentialRampToValueAtTime(0.001, t0 + t + 0.07);
        po.connect(pg);
        pg.connect(mg);
        po.start(t0 + t);
        po.stop(t0 + t + 0.08);
      }
      notes.forEach(([f, ty, v]) => {
        if (ty === M.wave && i % 3 === 2) return;
        const o = ctx.createOscillator(), e = ctx.createGain();
        o.type = ty;
        o.frequency.value = f;
        const a = t0 + t;
        e.gain.setValueAtTime(0, a);
        e.gain.linearRampToValueAtTime(v, a + 0.02);
        e.gain.exponentialRampToValueAtTime(0.001, a + step * (ty === 'sine' ? 3.5 : 1.5));
        o.connect(e);
        e.connect(mg);
        o.start(a);
        o.stop(a + step * 3.6);
      });
    }

    const sg = ctx.createGain();
    sg.gain.value = 0.22;
    sg.connect(dst);
    cutTimes.forEach((ct, idx) => {
      if (idx === 0) return;
      const at = t0 + ct;
      const so = ctx.createOscillator(), se = ctx.createGain();
      if (M.sfx === 'boom') {
        so.type = 'sine';
        so.frequency.setValueAtTime(140, at);
        so.frequency.exponentialRampToValueAtTime(32, at + 0.35);
        se.gain.setValueAtTime(0.9, at);
        se.gain.exponentialRampToValueAtTime(0.001, at + 0.38);
      } else if (M.sfx === 'gong') {
        so.type = 'triangle';
        so.frequency.setValueAtTime(196, at);
        so.frequency.exponentialRampToValueAtTime(188, at + 0.45);
        se.gain.setValueAtTime(0.75, at);
        se.gain.exponentialRampToValueAtTime(0.001, at + 0.48);
      } else if (M.sfx === 'coin') {
        so.type = 'square';
        so.frequency.setValueAtTime(987.77, at);
        so.frequency.setValueAtTime(1318.5, at + 0.06);
        se.gain.setValueAtTime(0.45, at);
        se.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
      } else {
        so.type = 'sine';
        so.frequency.setValueAtTime(360, at);
        so.frequency.exponentialRampToValueAtTime(720, at + 0.11);
        se.gain.setValueAtTime(0.5, at);
        se.gain.exponentialRampToValueAtTime(0.001, at + 0.12);
      }
      so.connect(se);
      se.connect(sg);
      so.start(at);
      so.stop(at + 0.5);
    });
  }

  /* ===== Render Deterministik 30 FPS Konstan (Mencegah Frame Terpotong/Terskip di TikTok) ===== */
  async render(scenes, onP, opt = {}) {
    this.opt = opt;
    const { w, h } = this, fps = 30;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d', { alpha: false });
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';

    const shared = window.AIPipeline && typeof AIPipeline.audioCtx === 'function' ? AIPipeline.audioCtx() : null;
    const ctx = shared || new (window.AudioContext || window.webkitAudioContext)();
    const ownCtx = !shared;
    if (ctx.state === 'suspended') {
      try { await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 800))]); } catch (e) {}
    }

    const dst = ctx.createMediaStreamDestination();
    const durs = scenes.map(s => window.sceneDur(s));
    const total = durs.reduce((a, b) => a + b, 0);
    const cutTimes = [];
    let accCut = 0;
    durs.forEach(d => { cutTimes.push(accCut); accCut += d; });

    const st = cv.captureStream ? cv.captureStream(0) : cv.captureStream(30);
    const vTrack = st.getVideoTracks()[0];

    const mt = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
    if (!mt) throw new Error('Browser tidak mendukung MediaRecorder');

    dst.stream.getAudioTracks().forEach(t => st.addTrack(t));

    let rc;
    try { rc = new MediaRecorder(st, { mimeType: mt, videoBitsPerSecond: 7_500_000 }); }
    catch (e) { rc = new MediaRecorder(st, { mimeType: mt }); }

    const ch = [];
    rc.ondataavailable = e => { if (e.data && e.data.size > 0) ch.push(e.data); };
    const stopped = new Promise(r => (rc.onstop = r));

    this.draw(g, scenes[0], 0, scenes.length, 0, 0, 0);
    if (vTrack && vTrack.requestFrame) vTrack.requestFrame();

    rc.start(200);

    const t0 = ctx.currentTime + 0.15;
    if (ctx.state === 'running') {
      this.music(ctx, dst, t0, total, opt.mood, cutTimes);
      let acc = 0;
      scenes.forEach((s, i) => {
        if (s.buf) {
          const b = ctx.createBufferSource();
          b.buffer = s.buf;
          b.connect(dst);
          b.start(t0 + acc + 0.1);
        }
        acc += durs[i];
      });
    }

    const totalFrames = Math.max(1, Math.ceil(total * fps));
    const frameMs = 1000 / fps;
    const wallStart = performance.now() + 150;

    for (let frame = 0; frame < totalFrames; frame++) {
      const e = frame / fps;
      let i = 0, a = 0;
      while (i < scenes.length - 1 && e >= a + durs[i]) {
        a += durs[i];
        i++;
      }
      const localEl = e - a;
      const localP = Math.min(1, Math.max(0, localEl / (durs[i] || 1)));

      const clip = scenes[i].clip;
      if (clip && clip.readyState >= 2) {
        const clipDur = isFinite(clip.duration) && clip.duration > 0 ? clip.duration : 5;
        const targetClipTime = ((scenes[i].clipStart || 0) + localEl) % clipDur;
        if (Math.abs(clip.currentTime - targetClipTime) > 0.08) {
          try { clip.currentTime = targetClipTime; } catch (err) {}
        }
      }

      this.draw(g, scenes[i], i, scenes.length, localP, localEl, e);

      if (vTrack && vTrack.requestFrame) vTrack.requestFrame();

      if (onP && frame % 3 === 0) {
        onP(Math.min(99, Math.floor((frame / totalFrames) * 100)));
      }

      const targetWall = wallStart + (frame + 1) * frameMs;
      const wait = targetWall - performance.now();
      if (wait > 1) {
        await new Promise(r => setTimeout(r, wait));
      } else {
        await new Promise(r => setTimeout(r, 0));
      }
    }

    await new Promise(r => setTimeout(r, 250));
    scenes.forEach(s => s.clip && s.clip.pause());
    rc.stop();
    await stopped;
    st.getTracks().forEach(t => t.stop());
    if (ownCtx && ctx.state !== 'closed') ctx.close();

    const ext = mt.includes('mp4') ? 'mp4' : 'webm';
    return { blob: new Blob(ch, { type: mt.split(';')[0] }), ext };
  }
}

/* ===== Studio Thumbnail Generator (8 Preset Siap Pakai) ===== */
const THUMBNAIL_PRESETS = [
  { id: 'in_this_town', name: 'In This Town (Hero vs Watcher)', bg: '#180404', accent: '#ef4444', badge: 'DILARANG!', sticker: true, mode: 'itt' },
  { id: 'mystery_door', name: 'Misteri Pintu Gelap (POV Horror)', bg: '#070b14', accent: '#38bdf8', badge: 'JANGAN BUKA', sticker: true, mode: 'scene' },
  { id: 'barber_viral', name: 'Drama Barbershop / Viral', bg: '#1c1205', accent: '#facc15', badge: 'PARAH!!', sticker: true, mode: 'scene' },
  { id: 'plot_twist', name: 'Plot Twist Terbongkar', bg: '#041a10', accent: '#22c55e', badge: 'TERNYATA...', sticker: true, mode: 'scene' },
  { id: 'vs_clash', name: 'Duel / Perbandingan VS', bg: '#190726', accent: '#ec4899', badge: 'VS', sticker: true, mode: 'scene' },
  { id: 'breaking', name: 'Breaking News / Info Penting', bg: '#7f1d1d', accent: '#ffffff', badge: 'BREAKING', sticker: false, mode: 'scene' },
  { id: 'cuan_bisnis', name: 'Bisnis / Cuan / Tantangan', bg: '#052e16', accent: '#4ade80', badge: '100% WORK', sticker: true, mode: 'scene' },
  { id: 'clean_poster', name: 'Poster 3D Bersih (Minimalis)', bg: '#0f172a', accent: '#fb923c', badge: '', sticker: false, mode: 'scene' }
];

function renderThumbnailCanvas(targetCv, scene, officeCanvas, opt = {}) {
  const preset = THUMBNAIL_PRESETS.find(p => p.id === opt.presetId) || THUMBNAIL_PRESETS[0];
  const accent = opt.accent || preset.accent;
  const w = targetCv.width, h = targetCv.height;
  const g = targetCv.getContext('2d');

  const grad = g.createRadialGradient(w / 2, h * 0.45, 40, w / 2, h / 2, h * 0.72);
  grad.addColorStop(0, accent);
  grad.addColorStop(0.5, preset.bg);
  grad.addColorStop(1, '#050508');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  g.save();
  g.translate(w / 2, h * 0.48);
  g.fillStyle = 'rgba(255,255,255,0.06)';
  for (let k = 0; k < 12; k++) {
    g.rotate(Math.PI / 6);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-55, -h);
    g.lineTo(55, -h);
    g.closePath();
    g.fill();
  }
  g.restore();

  const vr = new VideoRenderer(w, h);
  if (preset.mode === 'itt') {
    vr.drawBlockyR6(g, w * 0.66, h * 0.50, w * 0.17, 1.2, 0, 'watcher', true);
    vr.drawBlockyR6(g, w * 0.40, h * 0.60, w * 0.19, 1.2, 0.4, 'kaget', false, '#0d9488');
  } else if (scene && (scene.img || scene.clip)) {
    const src = scene.clip && scene.clip.readyState >= 2 ? scene.clip : scene.img;
    const sw = src.videoWidth || src.width, sh = src.videoHeight || src.height;
    const r = Math.max(w / sw, h / sh) * 1.05;
    g.drawImage(src, (w - sw * r) / 2, (h - sh * r) / 2, sw * r, sh * r);
  } else if (officeCanvas) {
    const r = Math.max(w / officeCanvas.width, h / officeCanvas.height);
    g.drawImage(officeCanvas, (w - officeCanvas.width * r) / 2, (h - officeCanvas.height * r) / 2, officeCanvas.width * r, officeCanvas.height * r);
  }

  const vig = g.createLinearGradient(0, h * 0.52, 0, h);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.92)');
  g.fillStyle = vig;
  g.fillRect(0, h * 0.52, w, h * 0.48);

  const badgeTxt = opt.badge !== undefined ? opt.badge : preset.badge;
  if (badgeTxt) {
    g.save();
    g.translate(w * 0.27, h * 0.11);
    g.rotate(-0.07);
    g.fillStyle = accent;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 6;
    g.beginPath();
    g.roundRect(-165, -38, 330, 76, 16);
    g.fill();
    g.stroke();
    g.fillStyle = '#09090b';
    g.font = '900 38px "Arial Black", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(badgeTxt.toUpperCase(), 0, 2);
    g.restore();
  }

  const drawHeadline = (txt, y, col, sz) => {
    if (!txt) return;
    g.save();
    g.font = `900 ${sz}px "Montserrat", "Arial Black", system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 20;
    g.strokeStyle = '#000000';
    g.strokeText(txt.toUpperCase(), w / 2, y, w * 0.9);
    g.fillStyle = col;
    g.fillText(txt.toUpperCase(), w / 2, y, w * 0.9);
    g.restore();
  };

  drawHeadline(opt.topText || '', h * 0.22, '#ffffff', 76);
  drawHeadline(opt.bottomText || '', h * 0.85, accent, 88);
}

window.VideoRenderer = VideoRenderer;
window.PRESENTERS = PRESENTERS;
window.MOODS = MOODS;
window.THUMBNAIL_PRESETS = THUMBNAIL_PRESETS;
window.renderThumbnailCanvas = renderThumbnailCanvas;

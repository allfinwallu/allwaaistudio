/* officeEngine.js v4 - Kantor AI 3D Cutaway (Background Image + Chibi Spritesheet + Corridor Pathfinding)
   Kompatibel 100% dengan index.html v2 & v3:
   const off = new OfficeEngine(canvas);
   off.start();
   off.work('ayi', 'Nulis naskah...');
   off.say('bima', 'Render 50%');
   off.rest('ayi');

   Cara pakai gambar latar:
   Gambar kantor (denah 8 ruangan) disimpan di folder yang sama dengan nama "office-bg.jpg" (atau "office-bg.png").
   Koordinat di bawah sudah disesuaikan dengan gambar office-bg.jpg yang disertakan.
   Opsional: simpan spritesheet karakter 4-frame horizontal di folder "sprites/<id>.png" (mis. sprites/allfin.png).
*/
(() => {
  const HALL_Y = 0.495;

  // Koordinat normalisasi (0..1) mengikuti denah 8 ruangan 16:9
  const REST_SPOTS = [
    // Ruang Santai
    { room: 'santai', x: 0.125, y: 0.745, doorX: 0.16 },
    { room: 'santai', x: 0.215, y: 0.765, doorX: 0.16 },
    { room: 'santai', x: 0.155, y: 0.825, doorX: 0.16 },
    // Ruang Game
    { room: 'game', x: 0.355, y: 0.725, doorX: 0.37 },
    { room: 'game', x: 0.410, y: 0.725, doorX: 0.37 },
    { room: 'game', x: 0.345, y: 0.815, doorX: 0.37 },
    { room: 'game', x: 0.425, y: 0.815, doorX: 0.37 },
    // Ruang Ngopi
    { room: 'ngopi', x: 0.545, y: 0.790, doorX: 0.56 },
    { room: 'ngopi', x: 0.585, y: 0.790, doorX: 0.56 },
    { room: 'ngopi', x: 0.625, y: 0.790, doorX: 0.56 },
    // Musala
    { room: 'musala', x: 0.715, y: 0.765, doorX: 0.74 },
    { room: 'musala', x: 0.760, y: 0.765, doorX: 0.74 },
    { room: 'musala', x: 0.805, y: 0.765, doorX: 0.74 },
    { room: 'musala', x: 0.760, y: 0.835, doorX: 0.74 },
    // Kolam Renang
    { room: 'kolam', x: 0.915, y: 0.625, doorX: 0.89 },
    { room: 'kolam', x: 0.955, y: 0.575, doorX: 0.89 }
  ];

  const CAST = {
    allfin:  { n: 'Allfin',  col: '#2f6fed', hr: '#1e1e26', acc: 'tie',     dot: '#16a34a', w: [0.745, 0.330], doorX: 0.78 },
    rida:    { n: 'Rida',    col: '#f59e0b', hr: '#4a2c18', acc: 'glasses', dot: '#16a34a', w: [0.855, 0.330], doorX: 0.82 },
    sarmain: { n: 'Sarmain', col: '#8b5cf6', hr: '#5a3a1a', acc: 'beret',   dot: '#ef4444', w: [0.235, 0.375], doorX: 0.21 },
    syifa:   { n: 'Syifa',   col: '#ec4899', hr: '#3b2314', acc: 'headset', dot: '#16a34a', hj: 1, w: [0.130, 0.400], doorX: 0.21 },
    ayi:     { n: 'Ayi',     col: '#16a34a', hr: '#18181b', acc: 'pen',     dot: '#16a34a', w: [0.390, 0.255], doorX: 0.44 },
    ikhsan:  { n: 'Ikhsan',  col: '#0ea5e9', hr: '#1e1e26', acc: 'glasses', dot: '#ef4444', w: [0.382, 0.405], doorX: 0.44 },
    nurma:   { n: 'Nurma',   col: '#e8559b', hr: '#3b2314', acc: 'bag',     dot: '#ef4444', hj: 1, w: [0.495, 0.255], doorX: 0.50 },
    dewi:    { n: 'Dewi',    col: '#14b8a6', hr: '#2a1a10', acc: 'glasses', dot: '#16a34a', hj: 1, w: [0.590, 0.255], doorX: 0.56 },
    bima:    { n: 'Bima',    col: '#ef4444', hr: '#1e1e26', acc: 'cap',     dot: '#16a34a', w: [0.590, 0.405], doorX: 0.56 }
  };

  function shadeHex(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (n & 255) + amt));
    return `rgb(${r},${g},${b})`;
  }

  // Generator spritesheet 4-frame (0: idle, 1: walkL, 2: walkR, 3: work) bergaya 3D kartun ber-outline tegas
  function buildChibiSpriteSheet(cfg) {
    const FW = 96, FH = 112;
    const cv = document.createElement('canvas');
    cv.width = FW * 4;
    cv.height = FH;
    const g = cv.getContext('2d');
    const SK = '#f7cba4';
    const SK_SH = '#e2ae82';
    const OUT = '#1f1a2e';

    for (let frame = 0; frame < 4; frame++) {
      g.save();
      g.translate(frame * FW + FW / 2, FH - 14);

      const walkL = frame === 1 ? 1 : frame === 2 ? -1 : 0;
      const bob = frame === 1 || frame === 2 ? -3 : frame === 3 ? -1 : 0;
      const armWork = frame === 3 ? -7 : 0;

      // Bayangan lantai lembut
      g.fillStyle = 'rgba(20, 15, 35, 0.24)';
      g.beginPath();
      g.ellipse(0, 2, 18, 7.5, 0, 0, Math.PI * 2);
      g.fill();

      g.translate(0, bob);
      g.lineJoin = 'round';
      g.lineCap = 'round';

      // Kaki & Sepatu (bergantian saat jalan)
      const drawLeg = (ox, oy) => {
        g.fillStyle = '#2d3748';
        g.strokeStyle = OUT;
        g.lineWidth = 2.6;
        g.beginPath();
        g.roundRect(ox - 5, -16 + oy, 10, 11, 3);
        g.fill();
        g.stroke();

        g.fillStyle = '#18181b';
        g.beginPath();
        g.roundRect(ox - 5.5, -7 + oy, 11, 6.5, 3);
        g.fill();
        g.stroke();
      };
      drawLeg(-7, walkL * 3.5);
      drawLeg(7, -walkL * 3.5);

      // Lengan belakang/samping
      const drawArm = (side, swing) => {
        const ax = side * 14;
        const ay = -34 + swing;
        g.strokeStyle = OUT;
        g.lineWidth = 2.6;
        g.fillStyle = shadeHex(cfg.col, -12);
        g.beginPath();
        g.roundRect(ax - 4, ay, 8, 16, 4);
        g.fill();
        g.stroke();
        // Tangan
        g.fillStyle = SK;
        g.beginPath();
        g.arc(ax, ay + 16, 4.2, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      };
      drawArm(-1, walkL * 3 + armWork * 0.5);
      drawArm(1, -walkL * 3 + armWork);

      // Badan (torso 3D dengan gradasi)
      const bodyGrad = g.createLinearGradient(-13, -40, 13, -14);
      bodyGrad.addColorStop(0, shadeHex(cfg.col, 24));
      bodyGrad.addColorStop(0.55, cfg.col);
      bodyGrad.addColorStop(1, shadeHex(cfg.col, -36));
      g.fillStyle = bodyGrad;
      g.strokeStyle = OUT;
      g.lineWidth = 2.8;
      g.beginPath();
      g.roundRect(-13, -41, 26, 27, 9);
      g.fill();
      g.stroke();

      // Kerah / Aksesori baju
      if (cfg.acc === 'tie') {
        g.fillStyle = '#fff';
        g.beginPath();
        g.moveTo(-6, -40); g.lineTo(0, -34); g.lineTo(6, -40);
        g.closePath();
        g.fill();
        g.fillStyle = '#e11d48';
        g.beginPath();
        g.moveTo(0, -37); g.lineTo(3.5, -28); g.lineTo(0, -19); g.lineTo(-3.5, -28);
        g.closePath();
        g.fill();
        g.stroke();
      } else if (cfg.acc === 'pen') {
        g.fillStyle = '#facc15';
        g.fillRect(-8, -33, 3, 10);
        g.strokeRect(-8, -33, 3, 10);
      } else if (cfg.acc === 'bag') {
        g.fillStyle = '#92400e';
        g.beginPath();
        g.roundRect(7, -26, 10, 9, 2.5);
        g.fill();
        g.stroke();
      }

      // Kepala (proporsi chibi 3D lucu)
      const headY = -57;
      if (cfg.hj) {
        // Hijab membungkus kepala + bahu
        const hjGrad = g.createRadialGradient(-5, headY - 6, 4, 0, headY, 21);
        hjGrad.addColorStop(0, shadeHex(cfg.col, 32));
        hjGrad.addColorStop(1, shadeHex(cfg.col, -28));
        g.fillStyle = hjGrad;
        g.strokeStyle = OUT;
        g.lineWidth = 2.8;
        g.beginPath();
        g.arc(0, headY, 19.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Bagian dada hijab
        g.beginPath();
        g.ellipse(0, headY + 17, 15, 7, 0, 0, Math.PI);
        g.fill();
        g.stroke();

        // Wajah di dalam hijab
        const faceGrad = g.createRadialGradient(-3, headY - 2, 2, 0, headY + 2, 14);
        faceGrad.addColorStop(0, SK);
        faceGrad.addColorStop(1, SK_SH);
        g.fillStyle = faceGrad;
        g.beginPath();
        g.ellipse(0, headY + 2, 13, 13.5, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else {
        // Wajah
        const faceGrad = g.createRadialGradient(-4, headY - 4, 3, 0, headY, 18);
        faceGrad.addColorStop(0, SK);
        faceGrad.addColorStop(1, SK_SH);
        g.fillStyle = faceGrad;
        g.strokeStyle = OUT;
        g.lineWidth = 2.8;
        g.beginPath();
        g.arc(0, headY, 17.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Rambut 3D
        g.fillStyle = cfg.hr;
        g.beginPath();
        g.arc(0, headY - 3, 18.5, Math.PI * 0.92, Math.PI * 2.08);
        g.quadraticCurveTo(8, headY - 11, 0, headY - 8);
        g.quadraticCurveTo(-9, headY - 12, -18, headY - 1);
        g.closePath();
        g.fill();
        g.stroke();
      }

      // Mata ekspresif + kilau putih
      [-5.5, 5.5].forEach(ex => {
        g.fillStyle = '#18181b';
        g.beginPath();
        g.ellipse(ex, headY + 1, 2.5, 3.2, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(ex - 0.8, headY - 0.2, 1, 0, Math.PI * 2);
        g.fill();
      });

      // Pipi merona
      g.fillStyle = 'rgba(244, 114, 182, 0.35)';
      g.beginPath(); g.ellipse(-9, headY + 5, 3, 1.8, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(9, headY + 5, 3, 1.8, 0, 0, Math.PI * 2); g.fill();

      // Senyum
      g.strokeStyle = '#7c2d12';
      g.lineWidth = 1.8;
      g.beginPath();
      g.arc(0, headY + 6, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();

      // Aksesori kepala
      g.strokeStyle = OUT;
      if (cfg.acc === 'glasses') {
        g.lineWidth = 2;
        g.fillStyle = 'rgba(255,255,255,0.28)';
        [-5.5, 5.5].forEach(ex => {
          g.beginPath();
          g.roundRect(ex - 4.8, headY - 3.2, 9.6, 8, 3);
          g.fill();
          g.stroke();
        });
        g.beginPath(); g.moveTo(-0.8, headY + 0.5); g.lineTo(0.8, headY + 0.5); g.stroke();
      } else if (cfg.acc === 'cap') {
        g.fillStyle = '#fff';
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(0, headY - 6, 17, Math.PI, 0);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = cfg.col;
        g.beginPath();
        g.roundRect(0, headY - 9, 20, 5, 2.5);
        g.fill();
        g.stroke();
      } else if (cfg.acc === 'beret') {
        g.fillStyle = '#3b0764';
        g.lineWidth = 2.4;
        g.beginPath();
        g.ellipse(-2, headY - 15, 19, 7, -0.18, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else if (cfg.acc === 'headset') {
        g.strokeStyle = '#27272a';
        g.lineWidth = 3.2;
        g.beginPath();
        g.arc(0, headY - 1, 20.5, Math.PI * 1.05, Math.PI * 1.95);
        g.stroke();
        g.fillStyle = '#27272a';
        g.beginPath(); g.roundRect(-22, headY - 4, 5, 11, 2); g.fill();
        g.beginPath(); g.roundRect(17, headY - 4, 5, 11, 2); g.fill();
        g.lineWidth = 1.8;
        g.beginPath(); g.moveTo(-19, headY + 5); g.quadraticCurveTo(-15, headY + 12, -6, headY + 10); g.stroke();
      }

      g.restore();
    }
    return { img: cv, fw: FW, fh: FH, frames: 4 };
  }

  class OfficeEngine {
    constructor(cv, opt = {}) {
      this.cv = cv;
      this.g = cv.getContext('2d');
      // Koordinat logis 960x540; kanvas fisik dibuat lebih besar agar gambar latar tetap tajam
      this.LW = 960;
      this.LH = 540;
      cv.width = 1600;
      cv.height = 900;
      this.bg = null;
      this.bgReady = false;
      this.sprites = {};
      this.a = {};
      this._raf = 0;

      // Muat gambar latar kantor 3D (otomatis coba .jpg lalu .png)
      this._loadBg(opt.bgUrl || 'office-bg.jpg', opt.bgFallback || 'office-bg.png');

      // Inisialisasi 8 karyawan + spritesheet masing-masing
      Object.entries(CAST).forEach(([id, p], i) => {
        this.sprites[id] = buildChibiSpriteSheet(p);
        // Opsional: jika user menaruh sprites/<id>.png di repo, otomatis dipakai
        if (opt.useExternalSprites) this.setSprite(id, `sprites/${id}.png`);

        const spot = REST_SPOTS[(i * 2) % REST_SPOTS.length];
        this.a[id] = {
          ...p,
          id,
          x: spot.x,
          y: spot.y,
          doorX: spot.doorX,
          path: [],
          busy: 0,
          txt: '',
          wait: 90 + i * 55,
          facing: 1
        };
      });
    }

    _loadBg(primary, fallback) {
      const tryUrl = (url, next) => {
        if (!url) return;
        const im = new Image();
        im.onload = () => { this.bg = im; this.bgReady = true; };
        im.onerror = () => { if (next) tryUrl(next, null); };
        im.src = url;
      };
      tryUrl(primary, fallback);
    }

    setBg(url) {
      this._loadBg(url, null);
    }

    setSprite(id, url, frames = 4) {
      const im = new Image();
      im.onload = () => {
        this.sprites[id] = { img: im, fw: im.width / frames, fh: im.height, frames };
      };
      im.src = url;
    }

    // Buat rute lewat koridor tengah agar karakter tidak menembus tembok/kaca
    _routeTo(a, tx, ty, targetDoorX) {
      const sameZone = (a.y < HALL_Y && ty < HALL_Y && Math.abs(a.doorX - targetDoorX) < 0.08) ||
                       (a.y >= HALL_Y && ty >= HALL_Y && Math.abs(a.doorX - targetDoorX) < 0.08);
      if (sameZone) {
        a.path = [{ x: tx, y: ty }];
      } else {
        a.path = [
          { x: a.doorX, y: HALL_Y },
          { x: targetDoorX, y: HALL_Y },
          { x: tx, y: ty }
        ];
      }
      a.doorX = targetDoorX;
    }

    pickRestSpot() {
      return REST_SPOTS[(Math.random() * REST_SPOTS.length) | 0];
    }

    work(id, t) {
      const a = this.a[id];
      if (!a) return;
      a.busy = 1;
      a.txt = t || '';
      this._routeTo(a, a.w[0], a.w[1], CAST[id].doorX);
    }

    say(id, t) {
      if (this.a[id]) this.a[id].txt = t || '';
    }

    rest(id) {
      const a = this.a[id];
      if (!a) return;
      a.busy = 0;
      a.txt = '';
      a.wait = 45;
    }

    start() {
      if (this._raf) return;
      const loop = (t) => {
        this.draw(t);
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    }

    // Fallback kantor 2.5D bertekstur kayu jika file office-bg.jpg belum dipasang
    _drawFallbackBg(g, W, H, t) {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#f4f7fb');
      bg.addColorStop(1, '#e6edf5');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      // Lantai kayu utama
      g.fillStyle = '#f5e4c8';
      g.strokeStyle = '#2b2540';
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(W * 0.04, H * 0.07, W * 0.92, H * 0.85, 14);
      g.fill();
      g.stroke();

      // Garis serat kayu tipis
      g.strokeStyle = 'rgba(168, 123, 79, 0.16)';
      g.lineWidth = 1;
      for (let y = H * 0.1; y < H * 0.9; y += 14) {
        g.beginPath(); g.moveTo(W * 0.045, y); g.lineTo(W * 0.955, y); g.stroke();
      }

      const rooms = [
        ['Ruang Syuting', 0.06, 0.09, 0.22, 0.36, '#d9f0dc'],
        ['Ruang Kerja',   0.30, 0.09, 0.38, 0.36, '#f9ebd2'],
        ['Ruang Diskusi', 0.70, 0.09, 0.24, 0.36, '#e7e2f8'],
        ['Ruang Santai',  0.06, 0.54, 0.19, 0.35, '#fce5cf'],
        ['Ruang Game',    0.27, 0.54, 0.19, 0.35, '#dfe5fb'],
        ['Ruang Ngopi',   0.48, 0.54, 0.17, 0.35, '#f0dfd0'],
        ['Musala',        0.67, 0.54, 0.18, 0.35, '#ccebd6'],
        ['Kolam Renang',  0.87, 0.54, 0.08, 0.35, '#7dd3fc']
      ];

      rooms.forEach(([name, x, y, w, h, col]) => {
        g.fillStyle = col;
        g.strokeStyle = '#3b3454';
        g.lineWidth = 2;
        g.beginPath();
        g.roundRect(W * x, H * y, W * w, H * h, 8);
        g.fill();
        g.stroke();

        g.fillStyle = '#2b2540';
        g.font = 'bold 12px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(name, W * (x + w / 2), H * (y + h) + 15);
      });

      // Animasi ombak kecil di kolam
      g.strokeStyle = 'rgba(255,255,255,0.65)';
      g.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const wy = H * (0.62 + k * 0.09);
        g.beginPath();
        g.moveTo(W * 0.88, wy + Math.sin(t / 300 + k) * 2);
        g.lineTo(W * 0.94, wy - Math.sin(t / 300 + k) * 2);
        g.stroke();
      }
      g.textAlign = 'left';
    }

    _drawBubble(g, sx, sy, a, W) {
      const name = a.n;
      const line2 = a.txt;
      g.save();
      g.font = 'bold 11px system-ui, sans-serif';
      const nw = g.measureText(name).width + 18;
      g.font = '11px system-ui, sans-serif';
      const tw = line2 ? g.measureText(line2).width : 0;
      const bw = Math.max(nw, tw) + 18;
      const bh = line2 ? 36 : 21;

      // Jaga agar balon tidak terpotong tepi kanvas
      const bx = Math.max(8, Math.min(W - bw - 8, sx - bw / 2));
      const by = Math.max(6, sy - bh - 12);

      // Bayangan balon
      g.fillStyle = 'rgba(25, 20, 45, 0.16)';
      g.beginPath();
      g.roundRect(bx + 2, by + 3, bw, bh, 9);
      g.fill();

      // Kotak balon putih + outline
      g.fillStyle = '#ffffff';
      g.strokeStyle = '#2b2540';
      g.lineWidth = 1.6;
      g.beginPath();
      g.roundRect(bx, by, bw, bh, 9);
      g.fill();
      g.stroke();

      // Ekor balon kecil
      const tailX = Math.max(bx + 10, Math.min(bx + bw - 10, sx));
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(tailX - 5, by + bh - 1);
      g.lineTo(tailX, by + bh + 6);
      g.lineTo(tailX + 5, by + bh - 1);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(tailX - 5, by + bh);
      g.lineTo(tailX, by + bh + 6);
      g.lineTo(tailX + 5, by + bh);
      g.stroke();

      // Titik status berwarna (hijau/merah)
      g.fillStyle = a.busy ? (a.dot || '#16a34a') : '#94a3b8';
      g.beginPath();
      g.arc(bx + 11, by + 11, 3.6, 0, Math.PI * 2);
      g.fill();

      // Nama & teks status
      g.textAlign = 'left';
      g.fillStyle = '#1e1b2e';
      g.font = 'bold 11px system-ui, sans-serif';
      g.fillText(name, bx + 19, by + 14.5);

      if (line2) {
        g.fillStyle = '#475569';
        g.font = '11px system-ui, sans-serif';
        g.fillText(line2, bx + 10, by + 29.5);
      }
      g.restore();
    }

    draw(t) {
      const g = this.g;
      const W = this.LW;
      const H = this.LH;
      g.setTransform(this.cv.width / W, 0, 0, this.cv.height / H, 0, 0);
      g.clearRect(0, 0, W, H);

      // 1. Gambar latar kantor 3D
      if (this.bgReady && this.bg) {
        g.drawImage(this.bg, 0, 0, W, H);
      } else {
        this._drawFallbackBg(g, W, H, t);
      }

      // 2. Update pergerakan & rute semua karakter
      const chars = Object.values(this.a);
      const speed = 0.0024;
      chars.forEach(a => {
        if (a.path.length) {
          const nxt = a.path[0];
          const dx = nxt.x - a.x;
          const dy = nxt.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (Math.abs(dx) > 0.001) a.facing = dx >= 0 ? 1 : -1;
          if (dist <= speed * 1.2) {
            a.x = nxt.x;
            a.y = nxt.y;
            a.path.shift();
          } else {
            a.x += (dx / dist) * speed;
            a.y += (dy / dist) * speed;
          }
        } else if (!a.busy) {
          if (--a.wait < 0) {
            const spot = this.pickRestSpot();
            this._routeTo(a, spot.x, spot.y, spot.doorX);
            a.wait = 240 + Math.random() * 380;
          }
        }
      });

      // 3. Urutkan depth (Y-sorting) supaya karakter di depan menutupi yang di belakang
      chars.sort((p, q) => p.y - q.y);

      const scale = Math.min(W / 900, H / 520);
      const drawW = 54 * scale;
      const drawH = 63 * scale;

      chars.forEach(a => {
        const sx = a.x * W;
        const sy = a.y * H;
        const moving = a.path.length > 0;
        const sp = this.sprites[a.id];

        // Cincin aktif menyala di bawah kaki saat sedang bekerja
        if (a.busy) {
          const pulse = 1 + Math.sin(t / 220) * 0.08;
          g.save();
          g.strokeStyle = a.dot || '#16a34a';
          g.lineWidth = 2.4;
          g.globalAlpha = 0.78;
          g.beginPath();
          g.ellipse(sx, sy + 1, 17 * scale * pulse, 7.5 * scale * pulse, 0, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        // Pilih frame spritesheet: 0=idle, 1&2=jalan, 3=kerja
        let frame = 0;
        if (moving) frame = ((t / 150) | 0) % 2 ? 1 : 2;
        else if (a.busy) frame = ((t / 260) | 0) % 2 ? 3 : 0;

        if (sp && sp.img) {
          g.save();
          g.translate(sx, sy);
          if (a.facing < 0 && moving) g.scale(-1, 1);
          g.drawImage(
            sp.img,
            frame * sp.fw, 0, sp.fw, sp.fh,
            -drawW / 2, -drawH + 7 * scale, drawW, drawH
          );
          g.restore();
        }

        // Label nama kecil di bawah kaki jika tidak ada balon chat
        if (!a.txt && !a.busy) {
          g.save();
          g.font = 'bold 10px system-ui, sans-serif';
          g.textAlign = 'center';
          const tw = g.measureText(a.n).width + 10;
          g.fillStyle = 'rgba(255,255,255,0.88)';
          g.beginPath();
          g.roundRect(sx - tw / 2, sy + 4, tw, 15, 6);
          g.fill();
          g.fillStyle = '#2b2540';
          g.fillText(a.n, sx, sy + 14.5);
          g.restore();
        }
      });

      // 4. Gambar balon chat paling atas agar tidak ketutup karakter lain
      chars.forEach(a => {
        if (a.txt || a.busy) {
          this._drawBubble(g, a.x * W, a.y * H - drawH + 10 * scale, a, W);
        }
      });
    }
  }

  window.OfficeEngine = OfficeEngine;
})();

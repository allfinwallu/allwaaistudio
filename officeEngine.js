/* officeEngine.js v5.0 - Kantor AI Full 3D (Three.js + OrbitControls 360° & Zoom + Ringan untuk HP)
   Fitur lengkap:
   - 8 Ruangan 3D kartun bertekstur kayu, kaca transparan, karpet Musala + Mihrab, & Kolam Renang animasi
   - 9 Karyawan Chibi Spritesheet (Billboard 3D)
   - Grid A* Pathfinding (anti tembus tembok & furnitur) + kecepatan jalan santai
   - Jadwal Sholat Realtime WIB (otomatis ke Musala saat waktu sholat) + badge jam
   - Kompatibel 100% dengan index.html: new OfficeEngine(canvas), start(), work(), say(), rest(), resetCamera(), testPrayer()
*/
(() => {
  const GW = 64, GH = 36;
  const WORLD_W = 32, WORLD_D = 18;
  const toX = nx => (nx - 0.5) * WORLD_W;
  const toZ = ny => (ny - 0.5) * WORLD_D;

  // Peta halangan 64x36 [x1, y1, x2, y2] selaras 100% dengan dinding & furnitur 3D
  const BLOCKS = [
    [0.00, 0.00, 1.00, 0.14], [0.00, 0.89, 1.00, 1.00],
    [0.00, 0.00, 0.06, 1.00], [0.96, 0.00, 1.00, 1.00],
    // Sekat baris atas
    [0.27, 0.14, 0.30, 0.46], [0.69, 0.14, 0.72, 0.46],
    // Ruang Syuting
    [0.06, 0.14, 0.18, 0.37], [0.06, 0.38, 0.21, 0.47], [0.20, 0.28, 0.24, 0.36],
    // Ruang Kerja (6 meja)
    [0.35, 0.21, 0.43, 0.27], [0.46, 0.21, 0.54, 0.27], [0.56, 0.21, 0.64, 0.27],
    [0.34, 0.33, 0.42, 0.39], [0.45, 0.33, 0.53, 0.39], [0.55, 0.33, 0.63, 0.39],
    // Ruang Diskusi
    [0.76, 0.27, 0.85, 0.35], [0.71, 0.43, 0.86, 0.47],
    // Sekat baris bawah
    [0.25, 0.54, 0.28, 0.89], [0.45, 0.54, 0.47, 0.89],
    [0.65, 0.54, 0.67, 0.89], [0.85, 0.54, 0.88, 0.89],
    // Ruang Santai
    [0.07, 0.53, 0.22, 0.67], [0.06, 0.68, 0.12, 0.83],
    [0.13, 0.72, 0.20, 0.78], [0.10, 0.81, 0.20, 0.89],
    // Ruang Game
    [0.33, 0.53, 0.45, 0.71], [0.27, 0.67, 0.31, 0.83], [0.33, 0.78, 0.44, 0.86],
    // Ruang Ngopi
    [0.52, 0.53, 0.65, 0.76], [0.46, 0.82, 0.54, 0.89],
    // Musala
    [0.71, 0.53, 0.79, 0.67], [0.79, 0.63, 0.84, 0.70], [0.81, 0.81, 0.86, 0.89],
    // Kolam Renang (air)
    [0.90, 0.64, 0.99, 0.89]
  ];

  const GRID = new Uint8Array(GW * GH);
  BLOCKS.forEach(([x1, y1, x2, y2]) => {
    const gx1 = Math.max(0, Math.floor(x1 * GW)), gy1 = Math.max(0, Math.floor(y1 * GH));
    const gx2 = Math.min(GW - 1, Math.ceil(x2 * GW) - 1), gy2 = Math.min(GH - 1, Math.ceil(y2 * GH) - 1);
    for (let y = gy1; y <= gy2; y++) for (let x = gx1; x <= gx2; x++) GRID[y * GW + x] = 1;
  });

  const isWalkable = (gx, gy) => gx >= 0 && gx < GW && gy >= 0 && gy < GH && GRID[gy * GW + gx] === 0;
  function nearestWalkable(gx, gy) {
    if (isWalkable(gx, gy)) return [gx, gy];
    for (let r = 1; r <= 6; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++)
          if ((Math.abs(dx) === r || Math.abs(dy) === r) && isWalkable(gx + dx, gy + dy)) return [gx + dx, gy + dy];
    return [Math.max(0, Math.min(GW - 1, gx)), Math.max(0, Math.min(GH - 1, gy))];
  }

  function findPath(x1, y1, x2, y2) {
    const [sx, sy] = nearestWalkable(Math.floor(x1 * GW), Math.floor(y1 * GH));
    const [ex, ey] = nearestWalkable(Math.floor(x2 * GW), Math.floor(y2 * GH));
    if (sx === ex && sy === ey) return [{ x: (ex + 0.5) / GW, y: (ey + 0.5) / GH }];
    const startIdx = sy * GW + sx, endIdx = ey * GW + ex;
    const gScore = new Float32Array(GW * GH).fill(1e9);
    const fScore = new Float32Array(GW * GH).fill(1e9);
    const cameFrom = new Int32Array(GW * GH).fill(-1);
    const closed = new Uint8Array(GW * GH);
    const open = [startIdx];
    gScore[startIdx] = 0; fScore[startIdx] = Math.hypot(ex - sx, ey - sy);
    const dirs = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[-1,1,1.414],[1,-1,1.414],[-1,-1,1.414]];
    while (open.length) {
      let bestI = 0;
      for (let i = 1; i < open.length; i++) if (fScore[open[i]] < fScore[open[bestI]]) bestI = i;
      const cur = open.splice(bestI, 1)[0];
      if (cur === endIdx) break;
      closed[cur] = 1;
      const cx = cur % GW, cy = (cur / GW) | 0;
      for (const [dx, dy, cost] of dirs) {
        const nx = cx + dx, ny = cy + dy;
        if (!isWalkable(nx, ny)) continue;
        if (dx !== 0 && dy !== 0 && (!isWalkable(cx + dx, cy) || !isWalkable(cx, cy + dy))) continue;
        const nIdx = ny * GW + nx;
        if (closed[nIdx]) continue;
        const tg = gScore[cur] + cost;
        if (tg < gScore[nIdx]) {
          cameFrom[nIdx] = cur; gScore[nIdx] = tg; fScore[nIdx] = tg + Math.hypot(ex - nx, ey - ny);
          if (!open.includes(nIdx)) open.push(nIdx);
        }
      }
    }
    if (cameFrom[endIdx] === -1) return [{ x: (ex + 0.5) / GW, y: (ey + 0.5) / GH }];
    const raw = [];
    let c = endIdx;
    while (c !== -1 && c !== startIdx) { raw.push({ x: (c % GW + 0.5) / GW, y: (((c / GW) | 0) + 0.5) / GH }); c = cameFrom[c]; }
    raw.reverse();
    const smooth = [];
    for (let i = 0; i < raw.length; i++) {
      if (i > 0 && i < raw.length - 1) {
        const dx1 = raw[i].x - raw[i - 1].x, dy1 = raw[i].y - raw[i - 1].y;
        const dx2 = raw[i + 1].x - raw[i].x, dy2 = raw[i + 1].y - raw[i].y;
        if (Math.abs(dx1 * dy2 - dy1 * dx2) < 1e-6) continue;
      }
      smooth.push(raw[i]);
    }
    return smooth;
  }

  const DEFAULT_PRAYERS = [
    { name: 'Subuh', time: '04:20', dur: 20 },
    { name: 'Dzuhur', time: '11:55', dur: 25 },
    { name: 'Ashar', time: '15:18', dur: 20 },
    { name: 'Maghrib', time: '18:02', dur: 20 },
    { name: 'Isya', time: '19:16', dur: 20 }
  ];
  const toMinutes = hhmm => { const [h, m] = String(hhmm).split(':').map(Number); return (h || 0) * 60 + (m || 0); };

  const MUSALA_SHAF = [
    { x: 0.750, y: 0.710 },
    { x: 0.700, y: 0.755 }, { x: 0.735, y: 0.755 }, { x: 0.770, y: 0.755 }, { x: 0.805, y: 0.755 },
    { x: 0.700, y: 0.825 }, { x: 0.735, y: 0.825 }, { x: 0.770, y: 0.825 }, { x: 0.805, y: 0.825 }
  ];

  const REST_SPOTS = [
    { x: 0.225, y: 0.720 }, { x: 0.225, y: 0.820 }, { x: 0.145, y: 0.700 },
    { x: 0.340, y: 0.745 }, { x: 0.415, y: 0.745 }, { x: 0.310, y: 0.620 },
    { x: 0.560, y: 0.795 }, { x: 0.615, y: 0.795 }, { x: 0.495, y: 0.690 },
    { x: 0.705, y: 0.755 }, { x: 0.755, y: 0.755 }, { x: 0.795, y: 0.755 },
    { x: 0.915, y: 0.585 }, { x: 0.940, y: 0.610 }
  ];

  const CAST = {
    allfin:  { n: 'Allfin',  col: '#2f6fed', hr: '#1e1e26', acc: 'tie',     dot: '#16a34a', w: [0.740, 0.315] },
    rida:    { n: 'Rida',    col: '#f59e0b', hr: '#4a2c18', acc: 'glasses', dot: '#16a34a', w: [0.875, 0.315] },
    sarmain: { n: 'Sarmain', col: '#8b5cf6', hr: '#5a3a1a', acc: 'beret',   dot: '#ef4444', w: [0.245, 0.380] },
    syifa:   { n: 'Syifa',   col: '#ec4899', hr: '#3b2314', acc: 'headset', dot: '#16a34a', hj: 1, w: [0.195, 0.250] },
    ayi:     { n: 'Ayi',     col: '#16a34a', hr: '#18181b', acc: 'pen',     dot: '#16a34a', w: [0.390, 0.295] },
    ikhsan:  { n: 'Ikhsan',  col: '#0ea5e9', hr: '#1e1e26', acc: 'glasses', dot: '#ef4444', w: [0.382, 0.420] },
    nurma:   { n: 'Nurma',   col: '#e8559b', hr: '#3b2314', acc: 'bag',     dot: '#ef4444', hj: 1, w: [0.495, 0.295] },
    dewi:    { n: 'Dewi',    col: '#14b8a6', hr: '#2a1a10', acc: 'glasses', dot: '#16a34a', hj: 1, w: [0.595, 0.295] },
    bima:    { n: 'Bima',    col: '#ef4444', hr: '#1e1e26', acc: 'cap',     dot: '#16a34a', w: [0.590, 0.420] }
  };

  function shadeHex(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (n & 255) + amt));
    return `rgb(${r},${g},${b})`;
  }

  // Generator spritesheet Chibi 4-frame (idle, walkL, walkR, work)
  function buildChibiSpriteSheet(cfg) {
    const FW = 96, FH = 112;
    const cv = document.createElement('canvas');
    cv.width = FW * 4; cv.height = FH;
    const g = cv.getContext('2d');
    const SK = '#f7cba4', SK_SH = '#e2ae82', OUT = '#1f1a2e';

    for (let frame = 0; frame < 4; frame++) {
      g.save();
      g.translate(frame * FW + FW / 2, FH - 14);
      const walkL = frame === 1 ? 1 : frame === 2 ? -1 : 0;
      const bob = frame === 1 || frame === 2 ? -3 : frame === 3 ? -1 : 0;
      const armWork = frame === 3 ? -7 : 0;

      g.fillStyle = 'rgba(20, 15, 35, 0.26)';
      g.beginPath(); g.ellipse(0, 2, 18, 7.5, 0, 0, Math.PI * 2); g.fill();
      g.translate(0, bob); g.lineJoin = 'round'; g.lineCap = 'round';

      const drawLeg = (ox, oy) => {
        g.fillStyle = '#2d3748'; g.strokeStyle = OUT; g.lineWidth = 2.6;
        g.beginPath(); g.roundRect(ox - 5, -16 + oy, 10, 11, 3); g.fill(); g.stroke();
        g.fillStyle = '#18181b';
        g.beginPath(); g.roundRect(ox - 5.5, -7 + oy, 11, 6.5, 3); g.fill(); g.stroke();
      };
      drawLeg(-7, walkL * 3.5); drawLeg(7, -walkL * 3.5);

      const drawArm = (side, swing) => {
        const ax = side * 14, ay = -34 + swing;
        g.strokeStyle = OUT; g.lineWidth = 2.6; g.fillStyle = shadeHex(cfg.col, -12);
        g.beginPath(); g.roundRect(ax - 4, ay, 8, 16, 4); g.fill(); g.stroke();
        g.fillStyle = SK; g.beginPath(); g.arc(ax, ay + 16, 4.2, 0, Math.PI * 2); g.fill(); g.stroke();
      };
      drawArm(-1, walkL * 3 + armWork * 0.5); drawArm(1, -walkL * 3 + armWork);

      const bodyGrad = g.createLinearGradient(-13, -40, 13, -14);
      bodyGrad.addColorStop(0, shadeHex(cfg.col, 24));
      bodyGrad.addColorStop(0.55, cfg.col);
      bodyGrad.addColorStop(1, shadeHex(cfg.col, -36));
      g.fillStyle = bodyGrad; g.strokeStyle = OUT; g.lineWidth = 2.8;
      g.beginPath(); g.roundRect(-13, -41, 26, 27, 9); g.fill(); g.stroke();

      if (cfg.acc === 'tie') {
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-6, -40); g.lineTo(0, -34); g.lineTo(6, -40); g.closePath(); g.fill();
        g.fillStyle = '#e11d48'; g.beginPath(); g.moveTo(0, -37); g.lineTo(3.5, -28); g.lineTo(0, -19); g.lineTo(-3.5, -28); g.closePath(); g.fill(); g.stroke();
      } else if (cfg.acc === 'pen') {
        g.fillStyle = '#facc15'; g.fillRect(-8, -33, 3, 10); g.strokeRect(-8, -33, 3, 10);
      } else if (cfg.acc === 'bag') {
        g.fillStyle = '#92400e'; g.beginPath(); g.roundRect(7, -26, 10, 9, 2.5); g.fill(); g.stroke();
      }

      const headY = -57;
      if (cfg.hj) {
        const hjGrad = g.createRadialGradient(-5, headY - 6, 4, 0, headY, 21);
        hjGrad.addColorStop(0, shadeHex(cfg.col, 32)); hjGrad.addColorStop(1, shadeHex(cfg.col, -28));
        g.fillStyle = hjGrad; g.strokeStyle = OUT; g.lineWidth = 2.8;
        g.beginPath(); g.arc(0, headY, 19.5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(0, headY + 17, 15, 7, 0, 0, Math.PI); g.fill(); g.stroke();
        const faceGrad = g.createRadialGradient(-3, headY - 2, 2, 0, headY + 2, 14);
        faceGrad.addColorStop(0, SK); faceGrad.addColorStop(1, SK_SH);
        g.fillStyle = faceGrad; g.beginPath(); g.ellipse(0, headY + 2, 13, 13.5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      } else {
        const faceGrad = g.createRadialGradient(-4, headY - 4, 3, 0, headY, 18);
        faceGrad.addColorStop(0, SK); faceGrad.addColorStop(1, SK_SH);
        g.fillStyle = faceGrad; g.strokeStyle = OUT; g.lineWidth = 2.8;
        g.beginPath(); g.arc(0, headY, 17.5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = cfg.hr;
        g.beginPath(); g.arc(0, headY - 3, 18.5, Math.PI * 0.92, Math.PI * 2.08);
        g.quadraticCurveTo(8, headY - 11, 0, headY - 8); g.quadraticCurveTo(-9, headY - 12, -18, headY - 1);
        g.closePath(); g.fill(); g.stroke();
      }

      [-5.5, 5.5].forEach(ex => {
        g.fillStyle = '#18181b'; g.beginPath(); g.ellipse(ex, headY + 1, 2.5, 3.2, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 0.8, headY - 0.2, 1, 0, Math.PI * 2); g.fill();
      });
      g.fillStyle = 'rgba(244, 114, 182, 0.35)';
      g.beginPath(); g.ellipse(-9, headY + 5, 3, 1.8, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(9, headY + 5, 3, 1.8, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#7c2d12'; g.lineWidth = 1.8;
      g.beginPath(); g.arc(0, headY + 6, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();

      g.strokeStyle = OUT;
      if (cfg.acc === 'glasses') {
        g.lineWidth = 2; g.fillStyle = 'rgba(255,255,255,0.28)';
        [-5.5, 5.5].forEach(ex => { g.beginPath(); g.roundRect(ex - 4.8, headY - 3.2, 9.6, 8, 3); g.fill(); g.stroke(); });
        g.beginPath(); g.moveTo(-0.8, headY + 0.5); g.lineTo(0.8, headY + 0.5); g.stroke();
      } else if (cfg.acc === 'cap') {
        g.fillStyle = '#fff'; g.lineWidth = 2.4;
        g.beginPath(); g.arc(0, headY - 6, 17, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = cfg.col; g.beginPath(); g.roundRect(0, headY - 9, 20, 5, 2.5); g.fill(); g.stroke();
      } else if (cfg.acc === 'beret') {
        g.fillStyle = '#3b0764'; g.lineWidth = 2.4;
        g.beginPath(); g.ellipse(-2, headY - 15, 19, 7, -0.18, 0, Math.PI * 2); g.fill(); g.stroke();
      } else if (cfg.acc === 'headset') {
        g.strokeStyle = '#27272a'; g.lineWidth = 3.2;
        g.beginPath(); g.arc(0, headY - 1, 20.5, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
        g.fillStyle = '#27272a';
        g.beginPath(); g.roundRect(-22, headY - 4, 5, 11, 2); g.fill();
        g.beginPath(); g.roundRect(17, headY - 4, 5, 11, 2); g.fill();
        g.lineWidth = 1.8; g.beginPath(); g.moveTo(-19, headY + 5); g.quadraticCurveTo(-15, headY + 12, -6, headY + 10); g.stroke();
      }
      g.restore();
    }
    return cv;
  }

  // Tekstur prosedural ringan (256px) agar tidak butuh file gambar besar & tetap tajam di HP
  function makeWoodTex(base = '#f2dec0', line = '#dfc39b') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = line; g.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
      const ox = (y / 32) % 2 ? 128 : 48;
      g.beginPath(); g.moveTo(ox, y); g.lineTo(ox, y + 32); g.stroke();
    }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(8, 5);
    return tx;
  }

  function makeWaterTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#38bdf8'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3;
    for (let y = 16; y < 128; y += 28) {
      g.beginPath();
      for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + Math.sin(x * 0.15 + y) * 4);
      g.stroke();
    }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2, 3);
    return tx;
  }

  function makeMihrabTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#f5e6c4'; g.fillRect(0, 0, 128, 160);
    g.strokeStyle = '#c9a24b'; g.lineWidth = 6; g.strokeRect(6, 6, 116, 148);
    g.fillStyle = '#e5cf9b';
    g.beginPath(); g.moveTo(26, 154); g.lineTo(26, 72);
    g.quadraticCurveTo(26, 28, 64, 18); g.quadraticCurveTo(102, 28, 102, 72);
    g.lineTo(102, 154); g.closePath(); g.fill(); g.stroke();
    return new THREE.CanvasTexture(c);
  }

  const ROOM_LABELS = [
    { t: 'Ruang Syuting', x: 0.17, y: 0.48 },
    { t: 'Ruang Kerja',   x: 0.49, y: 0.48 },
    { t: 'Ruang Diskusi', x: 0.82, y: 0.48 },
    { t: 'Ruang Santai',  x: 0.15, y: 0.91 },
    { t: 'Ruang Game',    x: 0.36, y: 0.91 },
    { t: 'Ruang Ngopi',   x: 0.56, y: 0.91 },
    { t: 'Musala',        x: 0.76, y: 0.91 },
    { t: 'Kolam Renang',  x: 0.93, y: 0.91 }
  ];

  class OfficeEngine {
    constructor(cv, opt = {}) {
      this.cv = cv;
      this.a = {};
      this._raf = 0;
      this.walkSpeed = opt.walkSpeed || 0.00145;
      this.prayers = DEFAULT_PRAYERS.map(p => ({ ...p }));
      this.activePrayer = null;
      this._forcedPrayer = null;
      this._lastPrayerCheck = 0;
      this._clockLabel = '';
      this._fetchPrayerTimes(opt.city || 'Serang', opt.country || 'Indonesia');

      // Buat overlay 2D transparan di atas canvas WebGL untuk balon chat & jam yang selalu tajam
      const parent = cv.parentElement;
      if (parent && getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
      this.ov = document.createElement('canvas');
      this.ov.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block';
      if (parent) parent.appendChild(this.ov);
      this.og = this.ov.getContext('2d');

      this._initThree();
      this._buildOffice();
      this._initChars();
      this._resize();
      window.addEventListener('resize', () => this._resize());
    }

    _initThree() {
      const T = window.THREE;
      this.scene = new T.Scene();
      this.scene.background = new T.Color('#e8f1fa');

      this.camera = new T.PerspectiveCamera(36, 16 / 9, 0.5, 120);
      this.camera.position.set(0, 21, 22);

      // Ringan untuk HP: batas pixelRatio maks 1.5, tanpa shadowMap berat
      this.renderer = new T.WebGLRenderer({ canvas: this.cv, antialias: true, powerPreference: 'default' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

      if (T.OrbitControls) {
        this.controls = new T.OrbitControls(this.camera, this.cv);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.08;
        this.controls.maxPolarAngle = Math.PI / 2.25;
        this.controls.minDistance = 9;
        this.controls.maxDistance = 42;
        this.controls.target.set(0, 0.5, 0.5);
        this.controls.update();
      }

      this.scene.add(new T.HemisphereLight('#fffdf8', '#b8c4d8', 0.92));
      const dir = new T.DirectionalLight('#fff5e4', 0.62);
      dir.position.set(14, 24, 16);
      this.scene.add(dir);
    }

    resetCamera() {
      this.camera.position.set(0, 21, 22);
      if (this.controls) {
        this.controls.target.set(0, 0.5, 0.5);
        this.controls.update();
      }
    }

    _resize() {
      const w = this.cv.clientWidth || 800;
      const h = this.cv.clientHeight || 450;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.ov.width = Math.round(w * dpr);
      this.ov.height = Math.round(h * dpr);
      this.og.setTransform(dpr, 0, 0, dpr, 0, 0);
      this._vw = w; this._vh = h;
    }

    _box(x1, y1, x2, y2, h, color, yBase = 0, matOpt = {}) {
      const T = window.THREE;
      const w = Math.max(0.08, (x2 - x1) * WORLD_W);
      const d = Math.max(0.08, (y2 - y1) * WORLD_D);
      const geo = new T.BoxGeometry(w, h, d);
      const mat = new T.MeshLambertMaterial({ color, ...matOpt });
      const m = new T.Mesh(geo, mat);
      m.position.set(toX((x1 + x2) / 2), yBase + h / 2, toZ((y1 + y2) / 2));
      this.scene.add(m);
      return m;
    }

    _glassWall(x1, y1, x2, y2, h = 2.1) {
      this._box(x1, y1, x2, y2, h, '#cceeff', 0, { transparent: true, opacity: 0.28 });
      this._box(x1, y1, x2, y2, 0.12, '#1f1a2e', h);
      this._box(x1, y1, x2, y2, 0.12, '#1f1a2e', 0);
    }

    _plant(nx, ny) {
      const T = window.THREE;
      const g = new T.Group();
      const pot = new T.Mesh(new T.CylinderGeometry(0.28, 0.22, 0.45, 8), new T.MeshLambertMaterial({ color: '#d6ccc2' }));
      pot.position.y = 0.22; g.add(pot);
      const leaf = new T.Mesh(new T.DodecahedronGeometry(0.45, 0), new T.MeshLambertMaterial({ color: '#2f9e44' }));
      leaf.position.y = 0.78; g.add(leaf);
      g.position.set(toX(nx), 0, toZ(ny));
      this.scene.add(g);
    }

    _desk(cx, cy) {
      this._box(cx - 0.038, cy - 0.025, cx + 0.038, cy + 0.025, 0.12, '#deb887', 0.78);
      // Kaki meja
      this._box(cx - 0.034, cy - 0.020, cx - 0.028, cy + 0.020, 0.78, '#b58d5e', 0);
      this._box(cx + 0.028, cy - 0.020, cx + 0.034, cy + 0.020, 0.78, '#b58d5e', 0);
      // Laptop
      this._box(cx - 0.015, cy - 0.008, cx + 0.015, cy + 0.012, 0.04, '#27272a', 0.90);
      this._box(cx - 0.015, cy - 0.010, cx + 0.015, cy - 0.004, 0.38, '#18181b', 0.92);
      // Kursi kantor
      this._box(cx - 0.016, cy + 0.028, cx + 0.016, cy + 0.052, 0.1, '#27272a', 0.46);
      this._box(cx - 0.015, cy + 0.046, cx + 0.015, cy + 0.054, 0.55, '#18181b', 0.52);
    }

    _buildOffice() {
      const T = window.THREE;
      // Lantai kayu utama + bingkai dasar
      const floor = new T.Mesh(
        new T.BoxGeometry(WORLD_W * 0.92, 0.35, WORLD_D * 0.78),
        new T.MeshLambertMaterial({ map: makeWoodTex() })
      );
      floor.position.set(toX(0.51), -0.175, toZ(0.515));
      this.scene.add(floor);

      // Dinding luar (belakang, kiri, kanan)
      this._box(0.05, 0.12, 0.97, 0.145, 2.7, '#d8b48a');
      this._box(0.05, 0.12, 0.068, 0.90, 2.5, '#e8d2b5');
      this._box(0.955, 0.12, 0.97, 0.55, 2.5, '#e8d2b5');

      // Sekat kaca antar ruangan
      this._glassWall(0.28, 0.14, 0.292, 0.46, 2.2); // Syuting | Kerja
      this._glassWall(0.70, 0.14, 0.712, 0.46, 2.2); // Kerja | Diskusi
      this._glassWall(0.71, 0.445, 0.86, 0.458, 2.0); // Depan Ruang Diskusi
      this._glassWall(0.26, 0.54, 0.272, 0.89, 2.0); // Santai | Game
      this._glassWall(0.455, 0.54, 0.467, 0.89, 2.0); // Game | Ngopi
      this._glassWall(0.655, 0.54, 0.667, 0.89, 2.0); // Ngopi | Musala
      this._glassWall(0.855, 0.54, 0.867, 0.89, 2.0); // Musala | Kolam

      // 1. Ruang Syuting: greenscreen, lampu studio, kamera, partisi hijau
      this._box(0.072, 0.16, 0.17, 0.34, 2.1, '#22c55e');
      this._box(0.075, 0.39, 0.205, 0.455, 0.85, '#7c9a67');
      this._box(0.14, 0.19, 0.16, 0.22, 1.8, '#facc15');
      this._box(0.21, 0.30, 0.23, 0.34, 1.15, '#1f2937');

      // 2. Ruang Kerja: 6 meja kayu + laptop + kursi
      [[0.39, 0.24], [0.50, 0.24], [0.60, 0.24], [0.38, 0.36], [0.49, 0.36], [0.59, 0.36]].forEach(([x, y]) => this._desk(x, y));

      // 3. Ruang Diskusi: meja rapat + papan tulis
      this._box(0.765, 0.28, 0.85, 0.345, 0.82, '#d4a373');
      this._box(0.76, 0.145, 0.86, 0.158, 1.1, '#ffffff', 1.1);

      // 4. Ruang Santai: sekat kayu TV, TV, 2 sofa merah bata, meja kopi
      this._box(0.075, 0.54, 0.22, 0.56, 2.0, '#c89f72');
      this._box(0.125, 0.57, 0.195, 0.64, 0.55, '#b58d5e');
      this._box(0.132, 0.585, 0.188, 0.60, 0.85, '#18181b', 0.55);
      this._box(0.072, 0.69, 0.115, 0.82, 0.72, '#c2594a');
      this._box(0.105, 0.82, 0.195, 0.88, 0.72, '#c2594a');
      this._box(0.135, 0.73, 0.195, 0.775, 0.42, '#deb887');

      // 5. Ruang Game: dinding neon gelap, 3 mesin arcade, 2 beanbag
      this._box(0.33, 0.54, 0.452, 0.56, 2.1, '#2e2959');
      this._box(0.345, 0.58, 0.385, 0.68, 1.65, '#38bdf8');
      this._box(0.398, 0.58, 0.438, 0.68, 1.65, '#ec4899');
      this._box(0.275, 0.69, 0.305, 0.80, 1.55, '#8b5cf6');
      const bb1 = new T.Mesh(new T.SphereGeometry(0.55, 10, 8), new T.MeshLambertMaterial({ color: '#e17076' }));
      bb1.scale.set(1, 0.65, 1); bb1.position.set(toX(0.35), 0.32, toZ(0.82)); this.scene.add(bb1);
      const bb2 = new T.Mesh(new T.SphereGeometry(0.55, 10, 8), new T.MeshLambertMaterial({ color: '#3b8ea5' }));
      bb2.scale.set(1, 0.65, 1); bb2.position.set(toX(0.42), 0.32, toZ(0.82)); this.scene.add(bb2);

      // 6. Ruang Ngopi: bar kopi kayu, mesin espresso, kursi bar
      this._box(0.52, 0.54, 0.65, 0.56, 2.0, '#7c5338');
      this._box(0.53, 0.66, 0.645, 0.74, 0.95, '#c69362');
      this._box(0.54, 0.58, 0.58, 0.64, 0.75, '#475569', 0.4);
      this._box(0.47, 0.83, 0.535, 0.88, 0.65, '#a47148');

      // 7. Musala: karpet hijau luas, mihrab krem-emas, 6 sajadah, 2 rak sandal
      this._box(0.675, 0.66, 0.845, 0.875, 0.04, '#4d8b55', 0);
      const mihrab = new T.Mesh(new T.BoxGeometry(2.3, 2.2, 0.45), new T.MeshLambertMaterial({ map: makeMihrabTex() }));
      mihrab.position.set(toX(0.75), 1.1, toZ(0.58)); this.scene.add(mihrab);
      [[0.71, 0.74], [0.755, 0.74], [0.80, 0.74], [0.71, 0.82], [0.755, 0.82], [0.80, 0.82]].forEach(([x, y]) => {
        this._box(x - 0.016, y - 0.028, x + 0.016, y + 0.028, 0.02, '#99a868', 0.04);
      });
      this._box(0.80, 0.64, 0.84, 0.69, 0.65, '#c69362');
      this._box(0.815, 0.82, 0.855, 0.88, 0.65, '#c69362');

      // 8. Kolam Renang: air animasi + pelampung merah-putih
      this._waterTex = makeWaterTex();
      const pool = new T.Mesh(new T.PlaneGeometry(WORLD_W * 0.095, WORLD_D * 0.25), new T.MeshLambertMaterial({ map: this._waterTex }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(toX(0.945), 0.03, toZ(0.765)); this.scene.add(pool);
      this._buoy = new T.Mesh(new T.TorusGeometry(0.45, 0.16, 8, 16), new T.MeshLambertMaterial({ color: '#ef4444' }));
      this._buoy.rotation.x = Math.PI / 2; this._buoy.position.set(toX(0.945), 0.14, toZ(0.72)); this.scene.add(this._buoy);

      // Tanaman hias indoor
      [[0.31, 0.42], [0.68, 0.42], [0.09, 0.59], [0.64, 0.85], [0.90, 0.46]].forEach(([x, y]) => this._plant(x, y));
    }

    _initChars() {
      const T = window.THREE;
      Object.entries(CAST).forEach(([id, p], i) => {
        const sheet = buildChibiSpriteSheet(p);
        const tex = new T.CanvasTexture(sheet);
        tex.repeat.set(0.25, 1);
        const mat = new T.SpriteMaterial({ map: tex, transparent: true });
        const sprite = new T.Sprite(mat);
        sprite.scale.set(1.9, 2.22, 1);
        this.scene.add(sprite);

        // Cincin aktif di lantai saat bekerja
        const ring = new T.Mesh(
          new T.RingGeometry(0.55, 0.72, 20),
          new T.MeshBasicMaterial({ color: p.dot || '#16a34a', side: T.DoubleSide, transparent: true, opacity: 0.85 })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.visible = false;
        this.scene.add(ring);

        const spot = REST_SPOTS[(i * 2) % REST_SPOTS.length];
        this.a[id] = {
          ...p, id, idx: i,
          x: spot.x, y: spot.y,
          path: [], busy: 0, praying: 0, txt: '',
          wait: 90 + i * 55, facing: 1,
          sprite, tex, ring
        };
      });
    }

    async _fetchPrayerTimes(city, country) {
      try {
        const res = await fetch(`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=20`);
        if (!res.ok) return;
        const tm = (await res.json())?.data?.timings;
        if (!tm) return;
        const clean = s => String(s).slice(0, 5);
        this.prayers = [
          { name: 'Subuh', time: clean(tm.Fajr), dur: 20 },
          { name: 'Dzuhur', time: clean(tm.Dhuhr), dur: 25 },
          { name: 'Ashar', time: clean(tm.Asr), dur: 20 },
          { name: 'Maghrib', time: clean(tm.Maghrib), dur: 20 },
          { name: 'Isya', time: clean(tm.Isha), dur: 20 }
        ];
      } catch (e) {}
    }

    testPrayer(name) {
      this._forcedPrayer = name || null;
      this._lastPrayerCheck = 0;
      this._updatePrayerSchedule(performance.now());
    }

    _updatePrayerSchedule(nowMs) {
      if (nowMs - this._lastPrayerCheck < 1000) return;
      this._lastPrayerCheck = nowMs;
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
      const mins = d.getHours() * 60 + d.getMinutes(), isFriday = d.getDay() === 5;
      let current = null, nextP = null;
      if (this._forcedPrayer) current = { name: this._forcedPrayer };
      else {
        for (const p of this.prayers) {
          const start = toMinutes(p.time), dur = (isFriday && p.name === 'Dzuhur') ? 40 : p.dur;
          if (mins >= start && mins < start + dur) { current = { name: (isFriday && p.name === 'Dzuhur') ? 'Jumat' : p.name, time: p.time }; break; }
          if (!nextP && start > mins) nextP = p;
        }
        if (!nextP) nextP = this.prayers[0];
      }
      this._clockLabel = current
        ? `\u{1F552} ${hh}:${mm} \u2022 \u{1F54C} Waktu ${current.name}`
        : `\u{1F552} ${hh}:${mm} \u2022 \u{1F54C} ${nextP.name} ${nextP.time}`;

      const prevName = this.activePrayer ? this.activePrayer.name : null;
      const curName = current ? current.name : null;
      this.activePrayer = current;

      if (curName) {
        Object.values(this.a).forEach(a => {
          if (!a.busy && !a.praying) {
            a.praying = 1;
            const shaf = MUSALA_SHAF[a.idx % MUSALA_SHAF.length];
            a.path = findPath(a.x, a.y, shaf.x, shaf.y);
          }
        });
      } else if (prevName && !curName) {
        Object.values(this.a).forEach(a => {
          if (a.praying) { a.praying = 0; a.wait = 40 + Math.random() * 140; }
        });
      }
    }

    work(id, t) {
      const a = this.a[id]; if (!a) return;
      a.busy = 1; a.praying = 0; a.txt = t || '';
      a.path = findPath(a.x, a.y, a.w[0], a.w[1]);
    }

    say(id, t) { if (this.a[id]) this.a[id].txt = t || ''; }

    rest(id) {
      const a = this.a[id]; if (!a) return;
      a.busy = 0; a.txt = ''; a.wait = 45;
      if (this.activePrayer) {
        a.praying = 1;
        const shaf = MUSALA_SHAF[a.idx % MUSALA_SHAF.length];
        a.path = findPath(a.x, a.y, shaf.x, shaf.y);
      }
    }

    start() {
      if (this._raf) return;
      const loop = t => { this._tick(t); this._raf = requestAnimationFrame(loop); };
      this._raf = requestAnimationFrame(loop);
    }

    _project(wx, wy, wz) {
      const v = new THREE.Vector3(wx, wy, wz).project(this.camera);
      return { x: (v.x * 0.5 + 0.5) * this._vw, y: (-v.y * 0.5 + 0.5) * this._vh, visible: v.z < 1 };
    }

    _drawOverlay() {
      const g = this.og, W = this._vw, H = this._vh;
      g.clearRect(0, 0, W, H);

      // Label ruangan kecil di lantai
      g.font = 'bold 10px system-ui, sans-serif'; g.textAlign = 'center';
      ROOM_LABELS.forEach(r => {
        const p = this._project(toX(r.x), 0.1, toZ(r.y));
        if (!p.visible) return;
        const tw = g.measureText(r.t).width + 10;
        g.fillStyle = 'rgba(30,27,46,0.68)';
        g.beginPath(); g.roundRect(p.x - tw / 2, p.y - 8, tw, 16, 7); g.fill();
        g.fillStyle = '#fff'; g.fillText(r.t, p.x, p.y + 3.5);
      });

      // Nama / balon chat tiap karyawan
      Object.values(this.a).forEach(a => {
        const head = this._project(toX(a.x), 2.35, toZ(a.y));
        if (!head.visible) return;
        const showBubble = a.txt || a.busy || (a.praying && this.activePrayer);
        if (!showBubble) {
          g.font = 'bold 10px system-ui, sans-serif'; g.textAlign = 'center';
          const tw = g.measureText(a.n).width + 10;
          g.fillStyle = 'rgba(255,255,255,0.88)';
          g.beginPath(); g.roundRect(head.x - tw / 2, head.y - 8, tw, 15, 6); g.fill();
          g.fillStyle = '#2b2540'; g.fillText(a.n, head.x, head.y + 2.5);
          return;
        }
        const line2 = (a.txt || a.busy)
          ? a.txt
          : (a.path.length ? `Ke Musala (${this.activePrayer.name})` : `Sholat ${this.activePrayer.name} \u{1F54C}`);

        g.font = 'bold 11px system-ui, sans-serif'; const nw = g.measureText(a.n).width + 18;
        g.font = '11px system-ui, sans-serif'; const tw = line2 ? g.measureText(line2).width : 0;
        const bw = Math.max(nw, tw) + 16, bh = line2 ? 34 : 20;
        const bx = Math.max(6, Math.min(W - bw - 6, head.x - bw / 2));
        const by = Math.max(6, head.y - bh - 6);

        g.fillStyle = '#fff'; g.strokeStyle = '#2b2540'; g.lineWidth = 1.5;
        g.beginPath(); g.roundRect(bx, by, bw, bh, 8); g.fill(); g.stroke();
        g.fillStyle = a.praying ? '#16a34a' : (a.dot || '#16a34a');
        g.beginPath(); g.arc(bx + 10, by + 10, 3.5, 0, Math.PI * 2); g.fill();
        g.textAlign = 'left'; g.fillStyle = '#1e1b2e'; g.font = 'bold 11px system-ui, sans-serif';
        g.fillText(a.n, bx + 18, by + 13.5);
        if (line2) { g.fillStyle = '#475569'; g.font = '11px system-ui, sans-serif'; g.fillText(line2, bx + 9, by + 28); }
      });

      // Badge Jam & Jadwal Sholat Realtime di pojok kiri atas
      if (this._clockLabel) {
        g.font = 'bold 11.5px system-ui, sans-serif';
        const tw = g.measureText(this._clockLabel).width + 18;
        g.fillStyle = this.activePrayer ? 'rgba(22, 163, 74, 0.92)' : 'rgba(30, 27, 46, 0.82)';
        g.beginPath(); g.roundRect(10, 10, tw, 24, 12); g.fill();
        g.fillStyle = '#fff'; g.textAlign = 'left';
        g.fillText(this._clockLabel, 19, 25.5);
      }
    }

    _tick(t) {
      this._updatePrayerSchedule(t);
      if (this.controls) this.controls.update();

      // Animasi air kolam & pelampung
      if (this._waterTex) this._waterTex.offset.y = (t * 0.00018) % 1;
      if (this._buoy) this._buoy.position.y = 0.14 + Math.sin(t * 0.003) * 0.04;

      const speed = this.walkSpeed;
      Object.values(this.a).forEach(a => {
        if (a.path.length) {
          const nxt = a.path[0];
          const dx = nxt.x - a.x, dy = nxt.y - a.y, dist = Math.hypot(dx, dy);
          if (Math.abs(dx) > 0.0008) a.facing = dx >= 0 ? 1 : -1;
          if (dist <= speed * 1.25) { a.x = nxt.x; a.y = nxt.y; a.path.shift(); }
          else { a.x += (dx / dist) * speed; a.y += (dy / dist) * speed; }
        } else if (!a.busy && !a.praying) {
          if (--a.wait < 0) {
            const spot = REST_SPOTS[(Math.random() * REST_SPOTS.length) | 0];
            a.path = findPath(a.x, a.y, spot.x, spot.y);
            a.wait = 280 + Math.random() * 420;
          }
        }

        const moving = a.path.length > 0;
        let frame = 0;
        if (moving) frame = ((t / 210) | 0) % 2 ? 1 : 2;
        else if (a.busy) frame = ((t / 280) | 0) % 2 ? 3 : 0;

        a.tex.offset.x = frame * 0.25;
        a.sprite.position.set(toX(a.x), 1.12, toZ(a.y));
        a.ring.visible = !!a.busy;
        if (a.busy) {
          const s = 1 + Math.sin(t / 220) * 0.08;
          a.ring.scale.set(s, s, 1);
          a.ring.position.set(toX(a.x), 0.05, toZ(a.y));
        }
      });

      this.renderer.render(this.scene, this.camera);
      this._drawOverlay();
    }
  }

  window.OfficeEngine = OfficeEngine;
})();

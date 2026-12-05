/* officeEngine.js v4.2 - Kantor AI 3D Cutaway + Grid A* Pathfinding + Jadwal Sholat Realtime (WIB) + Jalan Lebih Santai
   Kompatibel 100% dengan index.html v2, v3, v3.1, v4.2:
   const off = new OfficeEngine(canvas);
   off.start();
   off.work('ayi', 'Nulis naskah...');
   off.say('bima', 'Render 50%');
   off.rest('ayi');

   Helper opsional di console:
   - off.testPrayer('Dzuhur') -> simulasi waktu sholat sekarang
   - off.testPrayer(null)     -> kembali ke jam realtime
   - off.debugGrid = true     -> tampilkan grid tembok/furnitur & rute A*
*/
(() => {
  const GW = 64, GH = 36; // Grid navigasi 16:9

  // Area terlarang (tembok, sekat kaca, meja, sofa, mesin arcade, bar kopi, kolam air) [x1, y1, x2, y2]
  const BLOCKS = [
    // Batas luar bangunan
    [0.00, 0.00, 1.00, 0.14],
    [0.00, 0.89, 1.00, 1.00],
    [0.00, 0.00, 0.06, 1.00],
    [0.96, 0.00, 1.00, 1.00],

    // Sekat antar ruangan BARIS ATAS
    [0.27, 0.14, 0.30, 0.46], // Sekat Ruang Syuting | Ruang Kerja
    [0.69, 0.14, 0.72, 0.46], // Sekat Ruang Kerja | Ruang Diskusi

    // Furnitur Ruang Syuting
    [0.06, 0.14, 0.18, 0.37], // Greenscreen & lampu kiri
    [0.06, 0.38, 0.21, 0.47], // Sofa hijau / partisi depan syuting
    [0.20, 0.28, 0.24, 0.36], // Kamera & tripod

    // Furnitur Ruang Kerja (6 meja kayu + laptop)
    [0.35, 0.21, 0.43, 0.27], // Meja atas kiri
    [0.46, 0.21, 0.54, 0.27], // Meja atas tengah
    [0.56, 0.21, 0.64, 0.27], // Meja atas kanan
    [0.34, 0.33, 0.42, 0.39], // Meja bawah kiri
    [0.45, 0.33, 0.53, 0.39], // Meja bawah tengah
    [0.55, 0.33, 0.63, 0.39], // Meja bawah kanan

    // Furnitur & Sekat Ruang Diskusi
    [0.76, 0.27, 0.85, 0.35], // Meja rapat
    [0.71, 0.43, 0.86, 0.47], // Sekat kaca depan (pintu terbuka di x: 0.86..0.92)

    // Sekat antar ruangan BARIS BAWAH
    [0.25, 0.54, 0.28, 0.89], // Sekat Ruang Santai | Ruang Game
    [0.45, 0.54, 0.47, 0.89], // Sekat Ruang Game | Ruang Ngopi
    [0.65, 0.54, 0.67, 0.89], // Sekat Ruang Ngopi | Musala
    [0.85, 0.54, 0.88, 0.89], // Sekat Musala | Kolam Renang

    // Furnitur Ruang Santai
    [0.07, 0.53, 0.22, 0.67], // Dinding TV & lemari TV (pintu di x: 0.22..0.25)
    [0.06, 0.68, 0.12, 0.83], // Sofa kiri
    [0.13, 0.72, 0.20, 0.78], // Meja kopi
    [0.10, 0.81, 0.20, 0.89], // Sofa bawah

    // Furnitur Ruang Game
    [0.33, 0.53, 0.45, 0.71], // Mesin arcade atas (pintu di x: 0.28..0.33)
    [0.27, 0.67, 0.31, 0.83], // Mesin arcade kiri
    [0.33, 0.78, 0.44, 0.86], // Beanbag & meja kecil

    // Furnitur Ruang Ngopi
    [0.52, 0.53, 0.65, 0.76], // Bar kopi & mesin espresso (pintu di x: 0.47..0.52)
    [0.46, 0.82, 0.54, 0.89], // Rak kopi bawah kiri

    // Furnitur Musala
    [0.71, 0.53, 0.79, 0.67], // Mihrab (pintu di x: 0.67..0.71)
    [0.79, 0.63, 0.84, 0.70], // Rak sandal atas
    [0.81, 0.81, 0.86, 0.89], // Rak sandal bawah

    // Kolam Renang (air kolam tidak boleh diinjak)
    [0.90, 0.64, 0.99, 0.89]
  ];

  // Bangun grid 2D (0 = bisa dilewati, 1 = tembok/furnitur)
  const GRID = new Uint8Array(GW * GH);
  BLOCKS.forEach(([x1, y1, x2, y2]) => {
    const gx1 = Math.max(0, Math.floor(x1 * GW));
    const gy1 = Math.max(0, Math.floor(y1 * GH));
    const gx2 = Math.min(GW - 1, Math.ceil(x2 * GW) - 1);
    const gy2 = Math.min(GH - 1, Math.ceil(y2 * GH) - 1);
    for (let y = gy1; y <= gy2; y++) {
      for (let x = gx1; x <= gx2; x++) {
        GRID[y * GW + x] = 1;
      }
    }
  });

  function isWalkable(gx, gy) {
    return gx >= 0 && gx < GW && gy >= 0 && gy < GH && GRID[gy * GW + gx] === 0;
  }

  function nearestWalkable(gx, gy) {
    if (isWalkable(gx, gy)) return [gx, gy];
    for (let r = 1; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) === r || Math.abs(dy) === r) {
            if (isWalkable(gx + dx, gy + dy)) return [gx + dx, gy + dy];
          }
        }
      }
    }
    return [Math.max(0, Math.min(GW - 1, gx)), Math.max(0, Math.min(GH - 1, gy))];
  }

  // A* Pathfinding 8-arah (tanpa memotong sudut tembok/furnitur)
  function findPath(x1, y1, x2, y2) {
    const [sx, sy] = nearestWalkable(Math.floor(x1 * GW), Math.floor(y1 * GH));
    const [ex, ey] = nearestWalkable(Math.floor(x2 * GW), Math.floor(y2 * GH));
    if (sx === ex && sy === ey) return [{ x: (ex + 0.5) / GW, y: (ey + 0.5) / GH }];

    const startIdx = sy * GW + sx;
    const endIdx = ey * GW + ex;
    const gScore = new Float32Array(GW * GH).fill(1e9);
    const fScore = new Float32Array(GW * GH).fill(1e9);
    const cameFrom = new Int32Array(GW * GH).fill(-1);
    const closed = new Uint8Array(GW * GH);
    const open = [startIdx];

    gScore[startIdx] = 0;
    fScore[startIdx] = Math.hypot(ex - sx, ey - sy);

    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]
    ];

    while (open.length) {
      let bestI = 0;
      for (let i = 1; i < open.length; i++) {
        if (fScore[open[i]] < fScore[open[bestI]]) bestI = i;
      }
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
          cameFrom[nIdx] = cur;
          gScore[nIdx] = tg;
          fScore[nIdx] = tg + Math.hypot(ex - nx, ey - ny);
          if (!open.includes(nIdx)) open.push(nIdx);
        }
      }
    }

    if (cameFrom[endIdx] === -1) return [{ x: (ex + 0.5) / GW, y: (ey + 0.5) / GH }];

    const raw = [];
    let c = endIdx;
    while (c !== -1 && c !== startIdx) {
      raw.push({ x: (c % GW + 0.5) / GW, y: (((c / GW) | 0) + 0.5) / GH });
      c = cameFrom[c];
    }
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

  // Jadwal Sholat default (WIB - Serang/Banten, menit dari 00:00 + durasi berjamaah dalam menit)
  const DEFAULT_PRAYERS = [
    { name: 'Subuh',   time: '04:20', dur: 20 },
    { name: 'Dzuhur',  time: '11:55', dur: 25 },
    { name: 'Ashar',   time: '15:18', dur: 20 },
    { name: 'Maghrib', time: '18:02', dur: 20 },
    { name: 'Isya',    time: '19:16', dur: 20 }
  ];

  function toMinutes(hhmm) {
    const [h, m] = String(hhmm).split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  // 9 posisi shaf rapi di karpet Musala
  const MUSALA_SHAF = [
    { x: 0.750, y: 0.710 }, // Imam
    { x: 0.700, y: 0.755 }, { x: 0.735, y: 0.755 }, { x: 0.770, y: 0.755 }, { x: 0.805, y: 0.755 }, // Shaf 1
    { x: 0.700, y: 0.825 }, { x: 0.735, y: 0.825 }, { x: 0.770, y: 0.825 }, { x: 0.805, y: 0.825 }  // Shaf 2
  ];

  const REST_SPOTS = [
    // Ruang Santai
    { room: 'santai', x: 0.225, y: 0.720 },
    { room: 'santai', x: 0.225, y: 0.820 },
    { room: 'santai', x: 0.145, y: 0.700 },
    // Ruang Game
    { room: 'game',   x: 0.340, y: 0.745 },
    { room: 'game',   x: 0.415, y: 0.745 },
    { room: 'game',   x: 0.310, y: 0.620 },
    // Ruang Ngopi
    { room: 'ngopi',  x: 0.560, y: 0.795 },
    { room: 'ngopi',  x: 0.615, y: 0.795 },
    { room: 'ngopi',  x: 0.495, y: 0.690 },
    // Musala
    { room: 'musala', x: 0.705, y: 0.755 },
    { room: 'musala', x: 0.755, y: 0.755 },
    { room: 'musala', x: 0.795, y: 0.755 },
    { room: 'musala', x: 0.755, y: 0.835 },
    // Kolam Renang
    { room: 'kolam',  x: 0.915, y: 0.585 },
    { room: 'kolam',  x: 0.940, y: 0.610 }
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

  function buildChibiSpriteSheet(cfg) {
    const FW = 96, FH = 112;
    const cv = document.createElement('canvas');
    cv.width = FW * 4;
    cv.height = FH;
    const g = cv.getContext('2d');
    const SK = '#f7cba4', SK_SH = '#e2ae82', OUT = '#1f1a2e';

    for (let frame = 0; frame < 4; frame++) {
      g.save();
      g.translate(frame * FW + FW / 2, FH - 14);

      const walkL = frame === 1 ? 1 : frame === 2 ? -1 : 0;
      const bob = frame === 1 || frame === 2 ? -3 : frame === 3 ? -1 : 0;
      const armWork = frame === 3 ? -7 : 0;

      g.fillStyle = 'rgba(20, 15, 35, 0.24)';
      g.beginPath(); g.ellipse(0, 2, 18, 7.5, 0, 0, Math.PI * 2); g.fill();

      g.translate(0, bob);
      g.lineJoin = 'round';
      g.lineCap = 'round';

      const drawLeg = (ox, oy) => {
        g.fillStyle = '#2d3748'; g.strokeStyle = OUT; g.lineWidth = 2.6;
        g.beginPath(); g.roundRect(ox - 5, -16 + oy, 10, 11, 3); g.fill(); g.stroke();
        g.fillStyle = '#18181b';
        g.beginPath(); g.roundRect(ox - 5.5, -7 + oy, 11, 6.5, 3); g.fill(); g.stroke();
      };
      drawLeg(-7, walkL * 3.5);
      drawLeg(7, -walkL * 3.5);

      const drawArm = (side, swing) => {
        const ax = side * 14, ay = -34 + swing;
        g.strokeStyle = OUT; g.lineWidth = 2.6; g.fillStyle = shadeHex(cfg.col, -12);
        g.beginPath(); g.roundRect(ax - 4, ay, 8, 16, 4); g.fill(); g.stroke();
        g.fillStyle = SK;
        g.beginPath(); g.arc(ax, ay + 16, 4.2, 0, Math.PI * 2); g.fill(); g.stroke();
      };
      drawArm(-1, walkL * 3 + armWork * 0.5);
      drawArm(1, -walkL * 3 + armWork);

      const bodyGrad = g.createLinearGradient(-13, -40, 13, -14);
      bodyGrad.addColorStop(0, shadeHex(cfg.col, 24));
      bodyGrad.addColorStop(0.55, cfg.col);
      bodyGrad.addColorStop(1, shadeHex(cfg.col, -36));
      g.fillStyle = bodyGrad; g.strokeStyle = OUT; g.lineWidth = 2.8;
      g.beginPath(); g.roundRect(-13, -41, 26, 27, 9); g.fill(); g.stroke();

      if (cfg.acc === 'tie') {
        g.fillStyle = '#fff';
        g.beginPath(); g.moveTo(-6, -40); g.lineTo(0, -34); g.lineTo(6, -40); g.closePath(); g.fill();
        g.fillStyle = '#e11d48';
        g.beginPath(); g.moveTo(0, -37); g.lineTo(3.5, -28); g.lineTo(0, -19); g.lineTo(-3.5, -28); g.closePath(); g.fill(); g.stroke();
      } else if (cfg.acc === 'pen') {
        g.fillStyle = '#facc15'; g.fillRect(-8, -33, 3, 10); g.strokeRect(-8, -33, 3, 10);
      } else if (cfg.acc === 'bag') {
        g.fillStyle = '#92400e'; g.beginPath(); g.roundRect(7, -26, 10, 9, 2.5); g.fill(); g.stroke();
      }

      const headY = -57;
      if (cfg.hj) {
        const hjGrad = g.createRadialGradient(-5, headY - 6, 4, 0, headY, 21);
        hjGrad.addColorStop(0, shadeHex(cfg.col, 32));
        hjGrad.addColorStop(1, shadeHex(cfg.col, -28));
        g.fillStyle = hjGrad; g.strokeStyle = OUT; g.lineWidth = 2.8;
        g.beginPath(); g.arc(0, headY, 19.5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(0, headY + 17, 15, 7, 0, 0, Math.PI); g.fill(); g.stroke();
        const faceGrad = g.createRadialGradient(-3, headY - 2, 2, 0, headY + 2, 14);
        faceGrad.addColorStop(0, SK); faceGrad.addColorStop(1, SK_SH);
        g.fillStyle = faceGrad;
        g.beginPath(); g.ellipse(0, headY + 2, 13, 13.5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      } else {
        const faceGrad = g.createRadialGradient(-4, headY - 4, 3, 0, headY, 18);
        faceGrad.addColorStop(0, SK); faceGrad.addColorStop(1, SK_SH);
        g.fillStyle = faceGrad; g.strokeStyle = OUT; g.lineWidth = 2.8;
        g.beginPath(); g.arc(0, headY, 17.5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = cfg.hr;
        g.beginPath();
        g.arc(0, headY - 3, 18.5, Math.PI * 0.92, Math.PI * 2.08);
        g.quadraticCurveTo(8, headY - 11, 0, headY - 8);
        g.quadraticCurveTo(-9, headY - 12, -18, headY - 1);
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
        g.fillStyle = cfg.col;
        g.beginPath(); g.roundRect(0, headY - 9, 20, 5, 2.5); g.fill(); g.stroke();
      } else if (cfg.acc === 'beret') {
        g.fillStyle = '#3b0764'; g.lineWidth = 2.4;
        g.beginPath(); g.ellipse(-2, headY - 15, 19, 7, -0.18, 0, Math.PI * 2); g.fill(); g.stroke();
      } else if (cfg.acc === 'headset') {
        g.strokeStyle = '#27272a'; g.lineWidth = 3.2;
        g.beginPath(); g.arc(0, headY - 1, 20.5, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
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
      this.LW = 960;
      this.LH = 540;
      cv.width = 1600;
      cv.height = 900;
      this.bg = null;
      this.bgReady = false;
      this.sprites = {};
      this.a = {};
      this._raf = 0;
      this.debugGrid = false;

      // Kecepatan jalan lebih santai & natural
      this.walkSpeed = opt.walkSpeed || 0.00145;

      // Jadwal Sholat Realtime (default Serang/Banten, otomatis sync ke Aladhan API jika online)
      this.prayers = DEFAULT_PRAYERS.map(p => ({ ...p }));
      this.activePrayer = null;
      this._forcedPrayer = null;
      this._lastPrayerCheck = 0;
      this._clockLabel = '';
      this._fetchPrayerTimes(opt.city || 'Serang', opt.country || 'Indonesia');

      this._loadBg(opt.bgUrl || 'office-bg.jpg', opt.bgFallback || 'office-bg.png');

      Object.entries(CAST).forEach(([id, p], i) => {
        this.sprites[id] = buildChibiSpriteSheet(p);
        if (opt.useExternalSprites) this.setSprite(id, `sprites/${id}.png`);
        const spot = REST_SPOTS[(i * 2) % REST_SPOTS.length];
        this.a[id] = {
          ...p, id, idx: i,
          x: spot.x, y: spot.y,
          path: [], busy: 0, praying: 0, txt: '',
          wait: 90 + i * 55, facing: 1
        };
      });
    }

    async _fetchPrayerTimes(city, country) {
      try {
        const res = await fetch(`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=20`);
        if (!res.ok) return;
        const j = await res.json();
        const tm = j?.data?.timings;
        if (!tm) return;
        const clean = s => String(s).slice(0, 5);
        this.prayers = [
          { name: 'Subuh',   time: clean(tm.Fajr),    dur: 20 },
          { name: 'Dzuhur',  time: clean(tm.Dhuhr),   dur: 25 },
          { name: 'Ashar',   time: clean(tm.Asr),     dur: 20 },
          { name: 'Maghrib', time: clean(tm.Maghrib), dur: 20 },
          { name: 'Isya',    time: clean(tm.Isha),    dur: 20 }
        ];
      } catch (e) { /* tetap pakai jadwal default Serang WIB */ }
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
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const mins = d.getHours() * 60 + d.getMinutes();
      const isFriday = d.getDay() === 5;

      let current = null;
      let nextP = null;

      if (this._forcedPrayer) {
        current = { name: this._forcedPrayer };
      } else {
        for (const p of this.prayers) {
          const start = toMinutes(p.time);
          const dur = (isFriday && p.name === 'Dzuhur') ? 40 : p.dur;
          if (mins >= start && mins < start + dur) {
            current = { name: (isFriday && p.name === 'Dzuhur') ? 'Jumat' : p.name, time: p.time };
            break;
          }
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
            this._routeTo(a, shaf.x, shaf.y);
          }
        });
      } else if (prevName && !curName) {
        Object.values(this.a).forEach(a => {
          if (a.praying) {
            a.praying = 0;
            a.wait = 40 + Math.random() * 140;
          }
        });
      }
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

    setBg(url) { this._loadBg(url, null); }

    setSprite(id, url, frames = 4) {
      const im = new Image();
      im.onload = () => {
        this.sprites[id] = { img: im, fw: im.width / frames, fh: im.height, frames };
      };
      im.src = url;
    }

    _routeTo(a, tx, ty) {
      a.path = findPath(a.x, a.y, tx, ty);
    }

    pickRestSpot() {
      return REST_SPOTS[(Math.random() * REST_SPOTS.length) | 0];
    }

    work(id, t) {
      const a = this.a[id];
      if (!a) return;
      a.busy = 1;
      a.praying = 0;
      a.txt = t || '';
      this._routeTo(a, a.w[0], a.w[1]);
    }

    say(id, t) { if (this.a[id]) this.a[id].txt = t || ''; }

    rest(id) {
      const a = this.a[id];
      if (!a) return;
      a.busy = 0;
      a.txt = '';
      a.wait = 45;
      if (this.activePrayer) {
        a.praying = 1;
        const shaf = MUSALA_SHAF[a.idx % MUSALA_SHAF.length];
        this._routeTo(a, shaf.x, shaf.y);
      }
    }

    start() {
      if (this._raf) return;
      const loop = (t) => {
        this.draw(t);
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    }

    _drawFallbackBg(g, W, H, t) {
      g.fillStyle = '#edf2f7'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#f5e4c8'; g.strokeStyle = '#2b2540'; g.lineWidth = 3;
      g.beginPath(); g.roundRect(W * 0.04, H * 0.07, W * 0.92, H * 0.85, 14); g.fill(); g.stroke();
    }

    _drawClockBadge(g) {
      if (!this._clockLabel) return;
      g.save();
      g.font = 'bold 11.5px system-ui, sans-serif';
      const tw = g.measureText(this._clockLabel).width + 20;
      const bx = 12, by = 10, bh = 24;
      g.fillStyle = this.activePrayer ? 'rgba(22, 163, 74, 0.92)' : 'rgba(30, 27, 46, 0.82)';
      g.beginPath(); g.roundRect(bx, by, tw, bh, 12); g.fill();
      g.fillStyle = '#ffffff';
      g.textAlign = 'left';
      g.fillText(this._clockLabel, bx + 10, by + 15.5);
      g.restore();
    }

    _drawBubble(g, sx, sy, a, W, customTxt) {
      const name = a.n, line2 = customTxt !== undefined ? customTxt : a.txt;
      g.save();
      g.font = 'bold 11px system-ui, sans-serif';
      const nw = g.measureText(name).width + 18;
      g.font = '11px system-ui, sans-serif';
      const tw = line2 ? g.measureText(line2).width : 0;
      const bw = Math.max(nw, tw) + 18, bh = line2 ? 36 : 21;
      const bx = Math.max(8, Math.min(W - bw - 8, sx - bw / 2));
      const by = Math.max(6, sy - bh - 12);

      g.fillStyle = 'rgba(25, 20, 45, 0.16)';
      g.beginPath(); g.roundRect(bx + 2, by + 3, bw, bh, 9); g.fill();

      g.fillStyle = '#ffffff'; g.strokeStyle = '#2b2540'; g.lineWidth = 1.6;
      g.beginPath(); g.roundRect(bx, by, bw, bh, 9); g.fill(); g.stroke();

      const tailX = Math.max(bx + 10, Math.min(bx + bw - 10, sx));
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(tailX - 5, by + bh - 1); g.lineTo(tailX, by + bh + 6); g.lineTo(tailX + 5, by + bh - 1); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(tailX - 5, by + bh); g.lineTo(tailX, by + bh + 6); g.lineTo(tailX + 5, by + bh); g.stroke();

      g.fillStyle = a.praying ? '#16a34a' : (a.busy ? (a.dot || '#16a34a') : '#94a3b8');
      g.beginPath(); g.arc(bx + 11, by + 11, 3.6, 0, Math.PI * 2); g.fill();

      g.textAlign = 'left'; g.fillStyle = '#1e1b2e'; g.font = 'bold 11px system-ui, sans-serif';
      g.fillText(name, bx + 19, by + 14.5);
      if (line2) {
        g.fillStyle = '#475569'; g.font = '11px system-ui, sans-serif';
        g.fillText(line2, bx + 10, by + 29.5);
      }
      g.restore();
    }

    draw(t) {
      this._updatePrayerSchedule(t);

      const g = this.g, W = this.LW, H = this.LH;
      g.setTransform(this.cv.width / W, 0, 0, this.cv.height / H, 0, 0);
      g.clearRect(0, 0, W, H);

      if (this.bgReady && this.bg) g.drawImage(this.bg, 0, 0, W, H);
      else this._drawFallbackBg(g, W, H, t);

      if (this.debugGrid) {
        g.fillStyle = 'rgba(239, 68, 68, 0.28)';
        for (let y = 0; y < GH; y++) {
          for (let x = 0; x < GW; x++) {
            if (GRID[y * GW + x]) g.fillRect((x / GW) * W, (y / GH) * H, W / GW, H / GH);
          }
        }
      }

      const chars = Object.values(this.a);
      const speed = this.walkSpeed;
      chars.forEach(a => {
        if (a.path.length) {
          const nxt = a.path[0];
          const dx = nxt.x - a.x, dy = nxt.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (Math.abs(dx) > 0.0008) a.facing = dx >= 0 ? 1 : -1;
          if (dist <= speed * 1.25) {
            a.x = nxt.x; a.y = nxt.y; a.path.shift();
          } else {
            a.x += (dx / dist) * speed;
            a.y += (dy / dist) * speed;
          }
        } else if (!a.busy && !a.praying) {
          if (--a.wait < 0) {
            const spot = this.pickRestSpot();
            this._routeTo(a, spot.x, spot.y);
            a.wait = 280 + Math.random() * 420;
          }
        }
      });

      if (this.debugGrid) {
        g.strokeStyle = 'rgba(37, 99, 235, 0.7)'; g.lineWidth = 2;
        chars.forEach(a => {
          if (!a.path.length) return;
          g.beginPath(); g.moveTo(a.x * W, a.y * H);
          a.path.forEach(p => g.lineTo(p.x * W, p.y * H));
          g.stroke();
        });
      }

      chars.sort((p, q) => p.y - q.y);

      const scale = Math.min(W / 900, H / 520);
      const drawW = 54 * scale, drawH = 63 * scale;

      chars.forEach(a => {
        const sx = a.x * W, sy = a.y * H;
        const moving = a.path.length > 0;
        const sp = this.sprites[a.id];

        if (a.busy) {
          const pulse = 1 + Math.sin(t / 220) * 0.08;
          g.save();
          g.strokeStyle = a.dot || '#16a34a'; g.lineWidth = 2.4; g.globalAlpha = 0.78;
          g.beginPath(); g.ellipse(sx, sy + 1, 17 * scale * pulse, 7.5 * scale * pulse, 0, 0, Math.PI * 2); g.stroke();
          g.restore();
        }

        let frame = 0;
        if (moving) frame = ((t / 210) | 0) % 2 ? 1 : 2;
        else if (a.busy) frame = ((t / 280) | 0) % 2 ? 3 : 0;

        if (sp && sp.img) {
          g.save();
          g.translate(sx, sy);
          if (a.facing < 0 && moving) g.scale(-1, 1);
          g.drawImage(sp.img, frame * sp.fw, 0, sp.fw, sp.fh, -drawW / 2, -drawH + 7 * scale, drawW, drawH);
          g.restore();
        }

        if (!a.txt && !a.busy && !a.praying) {
          g.save();
          g.font = 'bold 10px system-ui, sans-serif'; g.textAlign = 'center';
          const tw = g.measureText(a.n).width + 10;
          g.fillStyle = 'rgba(255,255,255,0.88)';
          g.beginPath(); g.roundRect(sx - tw / 2, sy + 4, tw, 15, 6); g.fill();
          g.fillStyle = '#2b2540'; g.fillText(a.n, sx, sy + 14.5);
          g.restore();
        }
      });

      chars.forEach(a => {
        if (a.txt || a.busy) {
          this._drawBubble(g, a.x * W, a.y * H - drawH + 10 * scale, a, W);
        } else if (a.praying && this.activePrayer) {
          const pTxt = a.path.length ? `Ke Musala (${this.activePrayer.name})` : `Sholat ${this.activePrayer.name} \u{1F54C}`;
          this._drawBubble(g, a.x * W, a.y * H - drawH + 10 * scale, a, W, pTxt);
        }
      });

      this._drawClockBadge(g);
    }
  }

  window.OfficeEngine = OfficeEngine;
})();

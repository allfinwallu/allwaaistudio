/* officeEngine.js v6.6 - ALLZA STUDIO AI Full 3D Blocky Head (Gaya Roblox) + Posisi Tidur Rapi di Kasur + Fullscreen UI & Panel */
(() => {
  const GW = 64, GH = 36;
  const WORLD_W = 32, WORLD_D = 18;
  const toX = nx => (nx - 0.5) * WORLD_W;
  const toZ = ny => (ny - 0.5) * WORLD_D;

  const FLOOR2_Y = 3.85;
  const STAIR_BOTTOM = { x: 0.285, y: 0.505, floor: 1 };
  const STAIR_TOP    = { x: 0.285, y: 0.455, floor: 2 };

  // Peta halangan 64x36 [x1, y1, x2, y2] selaras dengan furnitur & tembok Lantai 1
  const BLOCKS = [
    [0.00, 0.00, 1.00, 0.14], [0.00, 0.89, 1.00, 1.00],
    [0.00, 0.00, 0.06, 1.00], [0.96, 0.00, 1.00, 1.00],
    // Sekat baris atas
    [0.275, 0.14, 0.298, 0.44], [0.695, 0.14, 0.718, 0.44],
    // Ruang Syuting
    [0.065, 0.14, 0.165, 0.35], [0.075, 0.39, 0.205, 0.455], [0.205, 0.29, 0.235, 0.35],
    // Ruang Kerja (6 meja)
    [0.355, 0.215, 0.425, 0.265], [0.465, 0.215, 0.535, 0.265], [0.565, 0.215, 0.635, 0.265],
    [0.345, 0.335, 0.415, 0.385], [0.455, 0.335, 0.525, 0.385], [0.555, 0.335, 0.625, 0.385],
    // Ruang Diskusi
    [0.765, 0.275, 0.855, 0.350], [0.715, 0.440, 0.855, 0.462],
    // Sekat baris bawah (dengan celah koridor y: 0.46..0.54)
    [0.255, 0.545, 0.278, 0.89], [0.455, 0.545, 0.472, 0.89],
    [0.655, 0.545, 0.675, 0.89], [0.855, 0.545, 0.875, 0.89],
    // Ruang Santai
    [0.072, 0.545, 0.225, 0.645], [0.070, 0.685, 0.118, 0.825],
    [0.135, 0.730, 0.195, 0.775], [0.105, 0.825, 0.200, 0.885],
    // Ruang Game
    [0.335, 0.545, 0.450, 0.685], [0.278, 0.685, 0.308, 0.800], [0.335, 0.790, 0.440, 0.855],
    // Ruang Ngopi
    [0.522, 0.545, 0.648, 0.635], [0.528, 0.685, 0.645, 0.745], [0.472, 0.830, 0.535, 0.885],
    // Mushola (mihrab, mimbar, rak Al-Quran, rak sandal)
    [0.678, 0.555, 0.848, 0.645], [0.812, 0.810, 0.852, 0.875],
    // Kolam Renang (air)
    [0.900, 0.645, 0.985, 0.885]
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

  // Jadwal Sholat Jakarta (WIB, UTC+7)
  const DEFAULT_PRAYERS = [
    { name: 'Subuh',   time: '04:35', dur: 20 },
    { name: 'Dzuhur',  time: '11:50', dur: 25 },
    { name: 'Ashar',   time: '15:15', dur: 20 },
    { name: 'Maghrib', time: '18:05', dur: 20 },
    { name: 'Isya',    time: '19:20', dur: 20 }
  ];
  const toMinutes = hhmm => { const [h, m] = String(hhmm).split(':').map(Number); return (h || 0) * 60 + (m || 0); };

  // Ambil komponen waktu saat ini dalam zona waktu Jakarta (WIB)
  function getJakartaNow() {
    const now = new Date();
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        weekday: 'short',
        hour12: false
      }).formatToParts(now);
      const map = {};
      parts.forEach(p => { map[p.type] = p.value; });
      const hh = String(map.hour || '00').padStart(2, '0');
      const mm = String(map.minute || '00').padStart(2, '0');
      const hNum = parseInt(hh, 10) || 0;
      const mNum = parseInt(mm, 10) || 0;
      const isFriday = map.weekday === 'Fri';
      return { hh, mm, hNum, mNum, mins: hNum * 60 + mNum, isFriday };
    } catch (e) {
      // Fallback WIB (+7) jika browser lama tidak mendukung timeZone
      const wib = new Date(now.getTime() + (7 * 60 + now.getTimezoneOffset()) * 60000);
      const hh = String(wib.getHours()).padStart(2, '0');
      const mm = String(wib.getMinutes()).padStart(2, '0');
      return { hh, mm, hNum: wib.getHours(), mNum: wib.getMinutes(), mins: wib.getHours() * 60 + wib.getMinutes(), isFriday: wib.getDay() === 5 };
    }
  }

  const MUSALA_SHAF = [
    { x: 0.708, y: 0.725 }, { x: 0.755, y: 0.725 }, { x: 0.802, y: 0.725 },
    { x: 0.708, y: 0.815 }, { x: 0.755, y: 0.815 }, { x: 0.802, y: 0.815 },
    { x: 0.690, y: 0.770 }, { x: 0.732, y: 0.770 }, { x: 0.778, y: 0.770 }
  ];

  const REST_SPOTS = [
    { x: 0.225, y: 0.720 }, { x: 0.225, y: 0.820 }, { x: 0.145, y: 0.675 },
    { x: 0.340, y: 0.740 }, { x: 0.415, y: 0.740 }, { x: 0.310, y: 0.620 },
    { x: 0.560, y: 0.790 }, { x: 0.615, y: 0.790 }, { x: 0.495, y: 0.680 },
    { x: 0.705, y: 0.745 }, { x: 0.755, y: 0.745 }, { x: 0.795, y: 0.745 },
    { x: 0.915, y: 0.585 }, { x: 0.940, y: 0.610 }
  ];

  const SWIM_SPOTS = [
    { x: 0.922, y: 0.700, swim: 1 },
    { x: 0.955, y: 0.775, swim: 1 },
    { x: 0.925, y: 0.835, swim: 1 }
  ];
  const POOL_ENTRY = { x: 0.915, y: 0.605 };

  const F2_WORK_SPOTS = {
    ayi:     { x: 0.365, y: 0.285, floor: 2 },
    bima:    { x: 0.465, y: 0.285, floor: 2 },
    syifa:   { x: 0.215, y: 0.295, floor: 2 },
    sarmain: { x: 0.165, y: 0.295, floor: 2 }
  };

  const F2_CAFE_SPOTS = [
    { x: 0.630, y: 0.755, floor: 2 },
    { x: 0.710, y: 0.755, floor: 2 },
    { x: 0.790, y: 0.755, floor: 2 },
    { x: 0.670, y: 0.840, floor: 2 },
    { x: 0.770, y: 0.840, floor: 2 }
  ];

  // Titik bermain PS & Komputer Gaming di area ruang kosong Kafe Lantai 2
  const F2_GAMING_SPOTS = [
    { x: 0.625, y: 0.725, floor: 2, rig: 'ps' },
    { x: 0.715, y: 0.725, floor: 2, rig: 'pc1' },
    { x: 0.805, y: 0.725, floor: 2, rig: 'pc2' }
  ];

  // Titik rebahan santai di atas karpet area Kafe Lt.2
  const F2_REBAHAN_SPOTS = [
    { x: 0.655, y: 0.830, floor: 2 },
    { x: 0.765, y: 0.830, floor: 2 }
  ];

  // Titik merokok santai di area Kafe Lantai 2
  const F2_SMOKE_SPOTS = [
    { x: 0.610, y: 0.765, floor: 2 },
    { x: 0.785, y: 0.765, floor: 2 }
  ];

  const F2_BED_SPOTS = [
    { x: 0.110, y: 0.735, floor: 2 }, { x: 0.200, y: 0.735, floor: 2 },
    { x: 0.290, y: 0.735, floor: 2 }, { x: 0.380, y: 0.735, floor: 2 },
    { x: 0.110, y: 0.845, floor: 2 }, { x: 0.200, y: 0.845, floor: 2 },
    { x: 0.290, y: 0.845, floor: 2 }, { x: 0.380, y: 0.845, floor: 2 }
  ];

  const CAST = {
    allfin:  { n: 'Allfin',  col: '#2f6fed', hr: '#1e1e26', acc: 'tie',     dot: '#16a34a', w: [0.740, 0.315] },
    rida:    { n: 'Rida',    col: '#f59e0b', hr: '#4a2c18', acc: 'glasses', dot: '#16a34a', w: [0.875, 0.315] },
    sarmain: { n: 'Sarmain', col: '#8b5cf6', hr: '#5a3a1a', acc: 'beret',   dot: '#ef4444', w: [0.245, 0.375] },
    syifa:   { n: 'Syifa',   col: '#ec4899', hr: '#3b2314', acc: 'headset', dot: '#16a34a', hj: 1, w: [0.195, 0.245] },
    ayi:     { n: 'Ayi',     col: '#16a34a', hr: '#18181b', acc: 'pen',     dot: '#16a34a', w: [0.390, 0.295] },
    ikhsan:  { n: 'Ikhsan',  col: '#0ea5e9', hr: '#1e1e26', acc: 'glasses', dot: '#ef4444', w: [0.382, 0.415] },
    nurma:   { n: 'Nurma',   col: '#e8559b', hr: '#3b2314', acc: 'bag',     dot: '#ef4444', hj: 1, w: [0.495, 0.295] },
    dewi:    { n: 'Dewi',    col: '#14b8a6', hr: '#2a1a10', acc: 'glasses', dot: '#16a34a', hj: 1, w: [0.595, 0.295] },
    bima:    { n: 'Bima',    col: '#ef4444', hr: '#1e1e26', acc: 'cap',     dot: '#16a34a', w: [0.590, 0.415] }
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
    cv.width = FW * 9; cv.height = FH;
    const g = cv.getContext('2d');
    const SK = '#f7cba4', SK_SH = '#e2ae82', OUT = '#1f1a2e';

    for (let frame = 0; frame < 9; frame++) {
      const isSwim = frame === 4 || frame === 5;
      const isDrink = frame === 5;
      const isSleep = frame === 6;
      const isPreach = frame === 7;
      const isLounge = frame === 8;
      g.save();
      g.translate(frame * FW + FW / 2, FH - 14);
      const walkL = frame === 1 ? 1 : frame === 2 ? -1 : 0;
      const bob = frame === 1 || frame === 2 ? -3 : frame === 3 ? -1 : (isSwim ? 8 : (isSleep ? 14 : (isLounge ? 10 : 0)));
      const armWork = frame === 3 ? -7 : (isDrink ? -12 : (isPreach ? -14 : 0));

      if (!isSwim) {
        g.fillStyle = 'rgba(20, 15, 35, 0.26)';
        g.beginPath(); g.ellipse(0, 2, 18, 7.5, 0, 0, Math.PI * 2); g.fill();
      } else {
        g.strokeStyle = 'rgba(255, 255, 255, 0.85)'; g.lineWidth = 2.5;
        g.beginPath(); g.ellipse(0, -10, 28, 10, 0, 0, Math.PI * 2); g.stroke();
      }
      g.translate(0, bob); g.lineJoin = 'round'; g.lineCap = 'round';

      if (!isSwim) {
        const drawLeg = (ox, oy) => {
          g.fillStyle = '#2d3748'; g.strokeStyle = OUT; g.lineWidth = 2.6;
          g.beginPath(); g.roundRect(ox - 5, -16 + oy, 10, 11, 3); g.fill(); g.stroke();
          g.fillStyle = '#18181b';
          g.beginPath(); g.roundRect(ox - 5.5, -7 + oy, 11, 6.5, 3); g.fill(); g.stroke();
        };
        drawLeg(-7, walkL * 3.5); drawLeg(7, -walkL * 3.5);
      }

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

      if (isSwim) {
        g.strokeStyle = OUT; g.lineWidth = 2.6;
        g.fillStyle = '#fb7185';
        g.beginPath(); g.ellipse(0, -21, 21, 9, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#fef08a';
        g.beginPath(); g.ellipse(-10, -21, 5, 6.5, 0.2, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(10, -21, 5, 6.5, -0.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#38bdf8';
        g.beginPath(); g.ellipse(0, -22, 11, 4.2, 0, 0, Math.PI * 2); g.fill(); g.stroke();

        if (isDrink) {
          g.fillStyle = '#fb923c'; g.strokeStyle = OUT; g.lineWidth = 2.2;
          g.beginPath(); g.roundRect(14, -44, 11, 14, 3); g.fill(); g.stroke();
          g.fillStyle = '#fff'; g.fillRect(14, -44, 11, 3.5);
          g.strokeStyle = '#ef4444'; g.lineWidth = 2.4;
          g.beginPath(); g.moveTo(19, -44); g.lineTo(14, -52); g.lineTo(7, -51); g.stroke();
        }
      }

      if (isSleep) {
        // Bantal putih + selimut tidur rapi di atas kasur
        g.fillStyle = '#ffffff'; g.strokeStyle = OUT; g.lineWidth = 2.4;
        g.beginPath(); g.roundRect(-24, -46, 22, 12, 5); g.fill(); g.stroke();
        g.fillStyle = '#4f46e5'; g.strokeStyle = OUT; g.lineWidth = 2.6;
        g.beginPath(); g.roundRect(-12, -32, 38, 22, 7); g.fill(); g.stroke();
        g.fillStyle = '#93c5fd';
        g.beginPath(); g.roundRect(-9, -29, 32, 6, 3); g.fill();
        // Gelembung tidur Zzz di atas kepala
        g.fillStyle = '#fde047'; g.strokeStyle = OUT; g.lineWidth = 1.8;
        g.font = '900 12px system-ui, sans-serif';
        g.strokeText('z', 12, -70); g.fillText('z', 12, -70);
        g.font = '900 14px system-ui, sans-serif';
        g.strokeText('Z', 18, -81); g.fillText('Z', 18, -81);
        g.font = '900 16px system-ui, sans-serif';
        g.strokeText('Z', 25, -94); g.fillText('Z', 25, -94);
      }

      if (isPreach) {
        g.strokeStyle = '#334155'; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(16, -24); g.lineTo(16, -46); g.stroke();
        g.fillStyle = '#18181b';
        g.beginPath(); g.arc(16, -49, 4.5, 0, Math.PI * 2); g.fill();
      }

      if (isLounge) {
        g.fillStyle = '#fef08a'; g.strokeStyle = OUT; g.lineWidth = 2.2;
        g.beginPath(); g.roundRect(-22, -40, 18, 9, 4); g.fill(); g.stroke();
        g.fillStyle = shadeHex(cfg.col, 8); g.strokeStyle = OUT; g.lineWidth = 2.4;
        g.beginPath(); g.roundRect(-10, -28, 34, 16, 6); g.fill(); g.stroke();
      }
      g.restore();
    }
    return cv;
  }

  function makeWoodFloorTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    const planks = ['#f7e6c9', '#f3dfb9', '#f9ebd2', '#efd8b0'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = planks[i % planks.length];
      g.fillRect(0, i * 32, 256, 32);
      g.strokeStyle = 'rgba(180, 130, 75, 0.14)'; g.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        g.beginPath(); g.moveTo(0, i * 32 + 6 + k * 9); g.lineTo(256, i * 32 + 8 + k * 9); g.stroke();
      }
      g.strokeStyle = 'rgba(155, 110, 60, 0.35)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke();
      const ox = (i % 2) ? 140 : 60;
      g.beginPath(); g.moveTo(ox, i * 32); g.lineTo(ox, i * 32 + 32); g.stroke();
    }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(6, 4);
    return tx;
  }

  function makeWoodWallTex(c1 = '#ddb98c', c2 = '#cfa574') {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    for (let x = 0; x < 128; x += 16) {
      g.fillStyle = (x / 16) % 2 ? c1 : c2;
      g.fillRect(x, 0, 16, 128);
      g.strokeStyle = 'rgba(90, 55, 25, 0.25)'; g.lineWidth = 1;
      g.strokeRect(x, 0, 16, 128);
    }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 1);
    return tx;
  }

  function makeWhiteboardTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 140;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 140);
    g.strokeStyle = '#64748b'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 132);
    const notes = [[28,28,'#fde047'],[72,32,'#86efac'],[120,25,'#93c5fd'],[180,30,'#fda4af'],[50,76,'#fdba74'],[145,74,'#c4b5fd']];
    notes.forEach(([x,y,col]) => {
      g.fillStyle = col; g.fillRect(x, y, 30, 26);
      g.strokeStyle = '#334155'; g.lineWidth = 1.2; g.strokeRect(x, y, 30, 26);
    });
    g.strokeStyle = '#475569'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(58, 42); g.lineTo(72, 42); g.moveTo(102, 42); g.lineTo(120, 42);
    g.moveTo(150, 42); g.lineTo(180, 42); g.moveTo(80, 88); g.lineTo(145, 88); g.stroke();
    return new THREE.CanvasTexture(c);
  }

  function makeNeonWallTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 256, 128);
    gr.addColorStop(0, '#1e1b4b'); gr.addColorStop(0.5, '#312e81'); gr.addColorStop(1, '#1e1b4b');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.lineCap = 'round';
    g.strokeStyle = '#38bdf8'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(20, 90); g.quadraticCurveTo(80, 20, 140, 70); g.stroke();
    g.strokeStyle = '#f472b6'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(110, 30); g.quadraticCurveTo(180, 100, 235, 35); g.stroke();
    g.strokeStyle = '#facc15'; g.lineWidth = 3;
    g.beginPath(); g.arc(200, 85, 16, 0, Math.PI * 2); g.stroke();
    return new THREE.CanvasTexture(c);
  }

  function makeArcadeTex(accent = '#38bdf8') {
    const c = document.createElement('canvas'); c.width = 128; c.height = 192;
    const g = c.getContext('2d');
    g.fillStyle = accent; g.fillRect(0, 0, 128, 192);
    g.fillStyle = '#fef08a'; g.fillRect(10, 10, 108, 26);
    g.fillStyle = '#1e1b4b'; g.font = 'bold 14px sans-serif'; g.fillText('ARCADE', 34, 28);
    g.fillStyle = '#0f172a'; g.fillRect(14, 44, 100, 68);
    g.fillStyle = '#4ade80'; g.fillRect(24, 92, 80, 10);
    g.fillStyle = '#facc15'; g.beginPath(); g.arc(64, 72, 12, 0.2, Math.PI * 1.8); g.fill();
    g.fillStyle = '#f43f5e'; g.beginPath(); g.arc(92, 72, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1e293b'; g.fillRect(14, 120, 100, 24);
    ['#ef4444','#3b82f6','#22c55e','#eab308'].forEach((col, i) => {
      g.fillStyle = col; g.beginPath(); g.arc(34 + i * 20, 132, 6, 0, Math.PI * 2); g.fill();
    });
    return new THREE.CanvasTexture(c);
  }

  function makeSajadahTex() {
    const c = document.createElement('canvas'); c.width = 96; c.height = 144;
    const g = c.getContext('2d');
    g.fillStyle = '#739154'; g.fillRect(0, 0, 96, 144);
    g.strokeStyle = '#e5d49e'; g.lineWidth = 4; g.strokeRect(8, 10, 80, 124);
    g.strokeStyle = '#c9b36b'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(22, 122); g.lineTo(22, 54);
    g.quadraticCurveTo(48, 22, 74, 54); g.lineTo(74, 122); g.closePath(); g.stroke();
    return new THREE.CanvasTexture(c);
  }

  function makeMihrabTex() {
    const c = document.createElement('canvas'); c.width = 160; c.height = 200;
    const g = c.getContext('2d');
    g.fillStyle = '#f6e7c5'; g.fillRect(0, 0, 160, 200);
    g.strokeStyle = '#c89d42'; g.lineWidth = 8; g.strokeRect(8, 8, 144, 184);
    g.strokeStyle = '#e2c578'; g.lineWidth = 3; g.strokeRect(18, 18, 124, 164);
    const gr = g.createLinearGradient(0, 40, 0, 192);
    gr.addColorStop(0, '#e5cc93'); gr.addColorStop(1, '#d3b26c');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(32, 192); g.lineTo(32, 92);
    g.quadraticCurveTo(32, 42, 80, 28); g.quadraticCurveTo(128, 42, 128, 92);
    g.lineTo(128, 192); g.closePath(); g.fill();
    g.strokeStyle = '#b78b33'; g.lineWidth = 4; g.stroke();
    return new THREE.CanvasTexture(c);
  }

  function makeWaterTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 128, 128);
    gr.addColorStop(0, '#38bdf8'); gr.addColorStop(1, '#0ea5e9');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3;
    for (let y = 16; y < 128; y += 26) {
      g.beginPath();
      for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + Math.sin(x * 0.16 + y) * 4);
      g.stroke();
    }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2, 3);
    return tx;
  }

  function makeMenuTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#1f2937'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#92400e'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120);
    g.fillStyle = '#fef3c7'; g.font = 'bold 16px sans-serif'; g.fillText('KOPI MENU', 20, 32);
    g.fillStyle = '#d1d5db';
    for (let y = 50; y < 110; y += 16) { g.fillRect(18, y, 62, 4); g.fillRect(92, y, 18, 4); }
    return new THREE.CanvasTexture(c);
  }

  function makeGrassTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#7ec86c'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        if (((x + y) / 64) % 2 === 0) {
          g.fillStyle = 'rgba(255, 255, 255, 0.06)';
          g.fillRect(x, y, 64, 64);
        }
      }
    }
    for (let i = 0; i < 160; i++) {
      const gx = (i * 73) % 256, gy = (i * 137) % 256;
      g.fillStyle = i % 2 ? '#6ab858' : '#92d67e';
      g.fillRect(gx, gy, 3, 6);
    }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(16, 16);
    return tx;
  }

  function makeRoadTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#334155'; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 220; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      g.fillRect((i * 53) % 256, (i * 29) % 128, 3, 2);
    }
    g.fillStyle = '#e2e8f0';
    g.fillRect(0, 8, 256, 4);
    g.fillRect(0, 116, 256, 4);
    g.fillStyle = '#facc15';
    g.fillRect(24, 61, 88, 6);
    g.fillRect(152, 61, 88, 6);
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(14, 1);
    return tx;
  }

  function makeSignTex() {
    const c = document.createElement('canvas'); c.width = 768; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#141122'; g.fillRect(0, 0, 768, 128);
    g.strokeStyle = '#050408'; g.lineWidth = 12; g.strokeRect(6, 6, 756, 116);
    g.strokeStyle = '#fb923c'; g.lineWidth = 3; g.strokeRect(14, 14, 740, 100);
    g.font = '900 54px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = '#050408'; g.lineWidth = 15;
    g.strokeText('ALLZA STUDIO AI', 384, 67);
    g.fillStyle = '#ffffff'; g.fillText('ALLZA STUDIO AI', 384, 67);
    const tx = new THREE.CanvasTexture(c);
    tx.anisotropy = 4;
    return tx;
  }

  function makeCafeFloorTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    const cols = ['#f3e5d0', '#e6d2b5'];
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        g.fillStyle = cols[((x + y) / 32) % 2];
        g.fillRect(x, y, 32, 32);
        g.strokeStyle = 'rgba(120, 85, 50, 0.16)'; g.lineWidth = 1;
        g.strokeRect(x, y, 32, 32);
      }
    }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(5, 4);
    return tx;
  }

  function makeQuranShelfTex() {
    const c = document.createElement('canvas'); c.width = 160; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#7c4d2b'; g.fillRect(0, 0, 160, 128);
    g.strokeStyle = '#3b2210'; g.lineWidth = 6; g.strokeRect(3, 3, 154, 122);
    const bookCols = ['#15803d', '#166534', '#eab308', '#047857', '#ca8a04', '#14532d'];
    [28, 72].forEach(sy => {
      g.fillStyle = '#5c371d'; g.fillRect(10, sy + 18, 140, 6);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = bookCols[i % bookCols.length];
        g.fillRect(16 + i * 14, sy, 11, 18);
        g.strokeStyle = '#1f140a'; g.lineWidth = 1; g.strokeRect(16 + i * 14, sy, 11, 18);
      }
    });
    return new THREE.CanvasTexture(c);
  }

  const TIME_THEMES = {
    morning: {
      sky: '#d7f0ff', hemiSky: '#fff9ed', hemiGnd: '#bfd5c8', hemiInt: 0.86,
      sunCol: '#ffe8b6', sunInt: 0.66, sunPos: [22, 20, 14], indoorInt: 0.12, night: 0
    },
    day: {
      sky: '#dbeeff', hemiSky: '#fffdf8', hemiGnd: '#c8d4e6', hemiInt: 0.90,
      sunCol: '#fff6e5', sunInt: 0.70, sunPos: [16, 28, 18], indoorInt: 0.0, night: 0
    },
    sunset: {
      sky: '#f6b88e', hemiSky: '#ffdfba', hemiGnd: '#6b4c5e', hemiInt: 0.70,
      sunCol: '#ff8c42', sunInt: 0.62, sunPos: [-22, 13, 18], indoorInt: 0.55, night: 0.45
    },
    night: {
      sky: '#0f172a', hemiSky: '#3b5284', hemiGnd: '#111827', hemiInt: 0.44,
      sunCol: '#93c5fd', sunInt: 0.25, sunPos: [-14, 24, -14], indoorInt: 1.15, night: 1.0
    }
  };

  const ROOM_LABELS = [
    { t: 'Ruang Syuting', x: 0.17, y: 0.48, floor: 1 },
    { t: 'Ruang Kerja',   x: 0.49, y: 0.48, floor: 1 },
    { t: 'Ruang Diskusi', x: 0.82, y: 0.48, floor: 1 },
    { t: 'Ruang Santai',  x: 0.15, y: 0.92, floor: 1 },
    { t: 'Ruang Game',    x: 0.36, y: 0.92, floor: 1 },
    { t: 'Ruang Ngopi',   x: 0.56, y: 0.92, floor: 1 },
    { t: 'Mushola',       x: 0.76, y: 0.92, floor: 1 },
    { t: 'Kolam Renang',  x: 0.93, y: 0.92, floor: 1 },
    // Label Lantai 2
    { t: 'Dubbing & Rekaman', x: 0.19, y: 0.48, floor: 2 },
    { t: 'Naskah & Video AI', x: 0.44, y: 0.48, floor: 2 },
    { t: 'Kafe Luas Lt.2',    x: 0.71, y: 0.48, floor: 2 },
    { t: 'Kamar Tidur Lt.2',  x: 0.28, y: 0.92, floor: 2 }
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
      this._fetchPrayerTimes(opt.city || 'Jakarta', opt.country || 'Indonesia');

      this.timeMode = opt.timeMode || 'auto';
      this._curPhase = 'day';
      this._lampBulbs = [];
      this._cars = [];
      this._extAlpha = 0;
      this._signMesh = null;
      this._viewFloor = 1;
      this._isSleepingNight = false;
      this._gamingScreens = [];
      this._shubuhPreacher = null;
      this._shubuhTopic = '';
      this._shubuhTopics = [
        'Keberkahan waktu Shubuh & menata niat kerja ikhlas',
        'Syukur atas nikmat rezeki dan kejujuran dalam berkarya',
        'Istiqamah dalam kebaikan meski dimulai dari langkah kecil',
        'Menjaga silaturahmi, amanah, dan ketenangan hati di pagi hari'
      ];
      this._fetchShubuhTopics();

      const parent = cv.parentElement;
      if (parent && getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
      this.ov = document.createElement('canvas');
      this.ov.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block';
      if (parent) parent.appendChild(this.ov);
      this.og = this.ov.getContext('2d');

      if (parent) {
        const fbtn = document.createElement('button');
        fbtn.type = 'button';
        fbtn.style.cssText = 'position:absolute;top:10px;right:182px;z-index:5;margin:0;padding:5px 10px;font-size:11.5px;font-weight:700;border:0;border-radius:12px;background:rgba(30,27,46,0.82);color:#fff;cursor:pointer;backdrop-filter:blur(4px)';
        const syncFloorBtn = () => {
          fbtn.textContent = this._viewFloor === 2 ? '\u{1F3E2} Lt. 2' : '\u{1F3E2} Lt. 1';
        };
        fbtn.onclick = () => {
          this.setFloor(this._viewFloor === 1 ? 2 : 1);
          syncFloorBtn();
        };
        syncFloorBtn();
        parent.appendChild(fbtn);
        this._floorBtn = fbtn;

        this._trafficEnabled = opt.trafficSound !== false;
        this._trafficStarted = false;
        this._trafficMaster = null;

        const abtn = document.createElement('button');
        abtn.type = 'button';
        abtn.style.cssText = 'position:absolute;top:10px;right:104px;z-index:5;margin:0;padding:5px 10px;font-size:11.5px;font-weight:700;border:0;border-radius:12px;background:rgba(30,27,46,0.82);color:#fff;cursor:pointer;backdrop-filter:blur(4px)';
        const syncAudioBtn = () => {
          abtn.textContent = this._trafficEnabled ? '\u{1F50A} Jalan' : '\u{1F507} Jalan';
        };
        abtn.onclick = () => {
          this._trafficEnabled = !this._trafficEnabled;
          syncAudioBtn();
          if (this._trafficEnabled) this._ensureTrafficAudio();
          if (this._trafficMaster && this._trafficCtx) {
            this._trafficMaster.gain.setTargetAtTime(this._trafficEnabled ? 0.24 : 0.0, this._trafficCtx.currentTime, 0.08);
          }
        };
        syncAudioBtn();
        parent.appendChild(abtn);
        this._audioBtn = abtn;

        this._nightOnlyLights = [];
        this._nightOnlyBulbs = [];

        const fsbtn = document.createElement('button');
        fsbtn.type = 'button';
        fsbtn.style.cssText = 'position:absolute;top:10px;right:252px;z-index:5;margin:0;padding:5px 10px;font-size:11.5px;font-weight:700;border:0;border-radius:12px;background:rgba(30,27,46,0.86);color:#fff;cursor:pointer;backdrop-filter:blur(4px)';
        let isFullUi = false;
        const applyFullUi = () => {
          fsbtn.textContent = isFullUi ? '\u2716 Keluar Full' : '\u26F6 Fullscreen';
          const cardEl = parent && parent.parentElement && parent.parentElement.classList.contains('card') ? parent.parentElement : null;
          if (parent) {
            if (isFullUi) {
              if (cardEl) {
                cardEl.style.position = 'fixed';
                cardEl.style.inset = '0';
                cardEl.style.zIndex = '9985';
                cardEl.style.margin = '0';
                cardEl.style.borderRadius = '0';
                cardEl.style.width = '100vw';
                cardEl.style.height = '100vh';
                cardEl.style.display = 'flex';
                cardEl.style.flexDirection = 'column';
              }
              parent.style.position = 'relative';
              parent.style.inset = 'auto';
              parent.style.zIndex = '9990';
              parent.style.width = '100%';
              parent.style.flex = '1';
              parent.style.height = 'auto';
              parent.style.minHeight = '0';
              parent.style.aspectRatio = 'auto';
              parent.style.borderRadius = '12px';
              document.body.style.overflow = 'hidden';
              if (parent.requestFullscreen) parent.requestFullscreen().catch(() => {});
            } else {
              if (cardEl) {
                cardEl.style.position = '';
                cardEl.style.inset = '';
                cardEl.style.zIndex = '';
                cardEl.style.margin = '';
                cardEl.style.borderRadius = '';
                cardEl.style.width = '';
                cardEl.style.height = '';
                cardEl.style.display = '';
                cardEl.style.flexDirection = '';
              }
              parent.style.position = 'relative';
              parent.style.inset = '';
              parent.style.zIndex = '';
              parent.style.width = '100%';
              parent.style.flex = '';
              parent.style.height = '';
              parent.style.minHeight = '';
              parent.style.aspectRatio = '16/9';
              parent.style.borderRadius = '14px';
              document.body.style.overflow = '';
              if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
            }
            this._resize();
          }
        };
        fsbtn.onclick = () => { isFullUi = !isFullUi; applyFullUi(); };
        document.addEventListener('keydown', e => {
          if (e.key === 'Escape' && isFullUi) { isFullUi = false; applyFullUi(); }
        });
        parent.appendChild(fsbtn);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = 'position:absolute;top:10px;right:10px;z-index:5;margin:0;padding:5px 11px;font-size:11.5px;font-weight:700;border:0;border-radius:12px;background:rgba(30,27,46,0.82);color:#fff;cursor:pointer;backdrop-filter:blur(4px)';
        const modes = ['auto', 'day', 'sunset', 'night'];
        const labels = { auto: '\u{1F552} Auto', day: '\u2600\uFE0F Siang', sunset: '\u{1F305} Sore', night: '\u{1F319} Malam' };
        const syncBtn = () => { btn.textContent = labels[this.timeMode] || labels.auto; };
        btn.onclick = () => {
          const idx = (modes.indexOf(this.timeMode) + 1) % modes.length;
          this.setTimeMode(modes[idx]);
          syncBtn();
        };
        syncBtn();
        parent.appendChild(btn);
        this._timeBtn = btn;
      }

      this._initThree();
      this._buildOffice();
      this._initChars();
      this._resize();
      window.addEventListener('resize', () => this._resize());

      const unlockTraffic = () => {
        if (this._trafficEnabled) this._ensureTrafficAudio();
      };
      window.addEventListener('pointerdown', unlockTraffic, { passive: true });
      window.addEventListener('keydown', unlockTraffic, { passive: true });
    }

    _ensureTrafficAudio() {
      if (!this._trafficEnabled) return;
      try {
        const shared = window.AIPipeline && typeof AIPipeline.audioCtx === 'function' ? AIPipeline.audioCtx() : null;
        const ctx = shared || this._trafficCtx || new (window.AudioContext || window.webkitAudioContext)();
        this._trafficCtx = ctx;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});

        if (!this._trafficStarted) {
          this._trafficStarted = true;
          const len = ctx.sampleRate * 3;
          const buf = ctx.createBuffer(1, len, ctx.sampleRate);
          const data = buf.getChannelData(0);
          let b0 = 0, b1 = 0, b2 = 0;
          for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + w * 0.029;
            b1 = 0.985 * b1 + w * 0.032;
            b2 = 0.950 * b2 + w * 0.048;
            data[i] = (b0 + b1 + b2 + w * 0.12) * 0.45;
          }

          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 420;

          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 55;

          const passGain = ctx.createGain();
          passGain.gain.value = 0.35;

          const master = ctx.createGain();
          master.gain.value = this._trafficEnabled ? 0.24 : 0.0;

          src.connect(hp); hp.connect(lp); lp.connect(passGain); passGain.connect(master); master.connect(ctx.destination);
          src.start();

          this._trafficLp = lp;
          this._trafficPassGain = passGain;
          this._trafficMaster = master;
        }
      } catch (e) {}
    }

    _updateTrafficAudio(t) {
      if (!this._trafficStarted || !this._trafficCtx || !this._trafficMaster || !this._trafficEnabled) return;
      if (this._trafficCtx.state === 'suspended') this._trafficCtx.resume().catch(() => {});
      let peakProx = 0, peakSpeed = 0.08;
      if (this._cars && this._cars.length) {
        const camX = this.camera ? this.camera.position.x : 0;
        const camZ = this.camera ? this.camera.position.z : 22;
        for (const c of this._cars) {
          const dist = Math.hypot(c.g.position.x - camX, c.g.position.z - camZ);
          const prox = Math.max(0, Math.min(1, 1 - (dist - 6) / 34));
          if (prox > peakProx) { peakProx = prox; peakSpeed = Math.abs(c.speed); }
        }
      }
      const swell = 0.65 + 0.35 * Math.sin(t * 0.0014) * Math.cos(t * 0.00063);
      const targetVol = (0.14 + peakProx * 0.52) * swell;
      const targetFreq = 240 + peakProx * 340 + peakSpeed * 900 + Math.sin(t * 0.0021) * 45;
      const now = this._trafficCtx.currentTime;
      this._trafficPassGain.gain.setTargetAtTime(targetVol, now, 0.12);
      this._trafficLp.frequency.setTargetAtTime(Math.min(900, Math.max(160, targetFreq)), now, 0.12);
    }

    _initThree() {
      const T = window.THREE;
      this.scene = new T.Scene();
      this.scene.background = new T.Color('#dbeeff');
      this.scene.fog = new T.Fog('#dbeeff', 52, 128);

      this.camera = new T.PerspectiveCamera(35, 16 / 9, 0.5, 180);
      this.camera.position.set(0.5, 22, 23.5);

      this.renderer = new T.WebGLRenderer({ canvas: this.cv, antialias: true, powerPreference: 'default' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = T.PCFSoftShadowMap;

      if (T.OrbitControls) {
        this.controls = new T.OrbitControls(this.camera, this.cv);
        this.controls.enableRotate = true;
        this.controls.enableZoom = true;
        this.controls.enablePan = true;
        this.controls.rotateSpeed = 0.85;
        this.controls.zoomSpeed = 1.05;
        this.controls.panSpeed = 0.8;
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.08;
        this.controls.maxPolarAngle = Math.PI / 2.18;
        this.controls.minDistance = 3.5;
        this.controls.maxDistance = 85;
        this.controls.target.set(0.4, 0.5, 0.3);
        if (T.MOUSE) {
          this.controls.mouseButtons = { LEFT: T.MOUSE.ROTATE, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.PAN };
        }
        this.controls.update();
      }

      this.cv.style.cursor = 'grab';
      this.cv.addEventListener('pointerdown', () => { this.cv.style.cursor = 'grabbing'; });
      window.addEventListener('pointerup', () => { this.cv.style.cursor = 'grab'; });
      this.cv.addEventListener('contextmenu', e => e.preventDefault());

      this._hemiLight = new T.HemisphereLight('#fffdf8', '#c8d4e6', 0.90);
      this.scene.add(this._hemiLight);
      const sun = new T.DirectionalLight('#fff6e5', 0.70);
      sun.position.set(16, 28, 18);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.left = -20; sun.shadow.camera.right = 20;
      sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
      sun.shadow.bias = -0.0005;
      this.scene.add(sun);
      this._sunLight = sun;

      this._indoorLights = [
        new T.PointLight('#ffd89b', 0, 26, 1.5),
        new T.PointLight('#ffe0a8', 0, 26, 1.5),
        new T.PointLight('#ffdf9e', 0, 22, 1.5)
      ];
      this._indoorLights[0].position.set(-6.5, 4.2, 0.5);
      this._indoorLights[1].position.set(7.0, 4.2, 0.5);
      this._indoorLights[2].position.set(0.0, 2.8, 9.2);
      this._indoorLights.forEach(l => this.scene.add(l));

      const starPos = new Float32Array(90 * 3);
      for (let i = 0; i < 90; i++) {
        const ang = (i * 2.39996) % (Math.PI * 2);
        const rad = 28 + (i % 7) * 4.5;
        starPos[i * 3] = Math.cos(ang) * rad;
        starPos[i * 3 + 1] = 16 + (i % 5) * 4.2;
        starPos[i * 3 + 2] = Math.sin(ang) * rad;
      }
      const starGeo = new T.BufferGeometry();
      starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3));
      this._starMat = new T.PointsMaterial({ color: '#fef9c3', size: 0.45, transparent: true, opacity: 0 });
      this.scene.add(new T.Points(starGeo, this._starMat));

      this._outlineMat = new T.LineBasicMaterial({ color: '#2b2540', transparent: true, opacity: 0.55 });
    }

    resetCamera() {
      this._viewFloor = 1;
      if (this._f2Group) this._f2Group.visible = false;
      if (this._floorBtn) this._floorBtn.textContent = '\u{1F3E2} Lt. 1';
      this.camera.position.set(0.5, 22, 23.5);
      if (this.controls) { this.controls.target.set(0.4, 0.5, 0.3); this.controls.update(); }
    }

    _resize() {
      const w = this.cv.clientWidth || 800;
      const h = this.cv.clientHeight || 450;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      this.ov.width = Math.round(w * dpr);
      this.ov.height = Math.round(h * dpr);
      this.og.setTransform(dpr, 0, 0, dpr, 0, 0);
      this._vw = w; this._vh = h;
    }

    _addBoxTo(group, x1, y1, x2, y2, h, color, yBase = 0, opt = {}) {
      const T = window.THREE;
      const w = Math.max(0.06, (x2 - x1) * WORLD_W);
      const d = Math.max(0.06, (y2 - y1) * WORLD_D);
      const geo = new T.BoxGeometry(w, h, d);
      const mat = new T.MeshLambertMaterial({ color, ...(opt.mat || {}) });
      const m = new T.Mesh(geo, mat);
      m.position.set(toX((x1 + x2) / 2), yBase + h / 2, toZ((y1 + y2) / 2));
      if (opt.cast !== false) m.castShadow = true;
      if (opt.recv !== false) m.receiveShadow = true;
      if (opt.outline !== false) m.add(new T.LineSegments(new T.EdgesGeometry(geo), this._outlineMat));
      group.add(m);
      return m;
    }

    _box(x1, y1, x2, y2, h, color, yBase = 0, opt = {}) {
      return this._addBoxTo(this.scene, x1, y1, x2, y2, h, color, yBase, opt);
    }

    _glassWall(x1, y1, x2, y2, h = 2.6) {
      this._box(x1, y1, x2, y2, h, '#cceeff', 0, {
        mat: { transparent: true, opacity: 0.24 }, cast: false, outline: false
      });
      this._box(x1, y1, x2, y2, 0.11, '#262335', h, { cast: false });
      this._box(x1, y1, x2, y2, 0.11, '#262335', 0, { cast: false });
    }

    _plant(nx, ny, s = 1) {
      const T = window.THREE;
      const g = new T.Group();
      const pot = new T.Mesh(new T.CylinderGeometry(0.28 * s, 0.21 * s, 0.45 * s, 10), new T.MeshLambertMaterial({ color: '#e5dcd2' }));
      pot.position.y = 0.22 * s; pot.castShadow = true; g.add(pot);
      const soil = new T.Mesh(new T.CylinderGeometry(0.24 * s, 0.24 * s, 0.05 * s, 10), new T.MeshLambertMaterial({ color: '#5c4033' }));
      soil.position.y = 0.45 * s; g.add(soil);
      const leafMat = new T.MeshLambertMaterial({ color: '#2f9e44' });
      const leafMat2 = new T.MeshLambertMaterial({ color: '#40c057' });
      [[0, 0.85, 0, 0.38], [0.22, 0.72, 0.15, 0.26], [-0.22, 0.74, -0.12, 0.28], [0.1, 0.7, -0.22, 0.24]].forEach(([x, y, z, r], i) => {
        const l = new T.Mesh(new T.DodecahedronGeometry(r * s, 0), i % 2 ? leafMat2 : leafMat);
        l.position.set(x * s, y * s, z * s); l.castShadow = true; g.add(l);
      });
      g.position.set(toX(nx), 0, toZ(ny));
      this.scene.add(g);
    }

    _desk(cx, cy) {
      this._box(cx - 0.038, cy - 0.025, cx + 0.038, cy + 0.025, 0.10, '#e3be8e', 0.76);
      [[-0.033, -0.020], [0.033, -0.020], [-0.033, 0.020], [0.033, 0.020]].forEach(([dx, dy]) => {
        this._box(cx + dx - 0.003, cy + dy - 0.003, cx + dx + 0.003, cy + dy + 0.003, 0.76, '#b88c5a', 0, { outline: false });
      });
      this._box(cx - 0.015, cy - 0.007, cx + 0.015, cy + 0.012, 0.04, '#334155', 0.86, { outline: false });
      this._box(cx - 0.015, cy - 0.009, cx + 0.015, cy - 0.004, 0.36, '#1e293b', 0.88);
      this._box(cx - 0.012, cy - 0.0035, cx + 0.012, cy - 0.003, 0.28, '#7dd3fc', 0.92, { cast: false, outline: false });
      this._box(cx + 0.020, cy - 0.010, cx + 0.031, cy + 0.010, 0.03, '#ffffff', 0.86, { outline: false });
      this._box(cx - 0.016, cy + 0.028, cx + 0.016, cy + 0.052, 0.09, '#27272a', 0.45);
      this._box(cx - 0.015, cy + 0.047, cx + 0.015, cy + 0.054, 0.52, '#18181b', 0.50);
      this._box(cx - 0.004, cy + 0.036, cx + 0.004, cy + 0.044, 0.45, '#52525b', 0, { outline: false });
    }

    _sofa(x1, y1, x2, y2, orient = 'h') {
      const col = '#c85a48', cush = '#d86d5b';
      this._box(x1, y1, x2, y2, 0.42, col, 0);
      if (orient === 'h') {
        this._box(x1, y2 - 0.016, x2, y2, 0.55, col, 0.42);
        this._box(x1, y1, x1 + 0.012, y2, 0.32, col, 0.42);
        this._box(x2 - 0.012, y1, x2, y2, 0.32, col, 0.42);
        this._box(x1 + 0.014, y1 + 0.005, x2 - 0.014, y2 - 0.018, 0.14, cush, 0.42, { outline: false });
      } else {
        this._box(x1, y1, x1 + 0.016, y2, 0.55, col, 0.42);
        this._box(x1, y1, x2, y1 + 0.014, 0.32, col, 0.42);
        this._box(x1, y2 - 0.014, x2, y2, 0.32, col, 0.42);
        this._box(x1 + 0.018, y1 + 0.016, x2 - 0.004, y2 - 0.016, 0.14, cush, 0.42, { outline: false });
      }
    }

    _tree(wx, wz, s = 1) {
      const T = window.THREE;
      const g = new T.Group();
      const trunk = new T.Mesh(new T.CylinderGeometry(0.22 * s, 0.32 * s, 1.5 * s, 7), new T.MeshLambertMaterial({ color: '#8d5b34' }));
      trunk.position.y = 0.75 * s; trunk.castShadow = true; g.add(trunk);
      const m1 = new T.MeshLambertMaterial({ color: '#3ea34b' });
      const m2 = new T.MeshLambertMaterial({ color: '#52bd5c' });
      const c1 = new T.Mesh(new T.DodecahedronGeometry(1.15 * s, 0), m1);
      c1.position.set(0, 2.05 * s, 0); c1.castShadow = true; g.add(c1);
      const c2 = new T.Mesh(new T.DodecahedronGeometry(0.82 * s, 0), m2);
      c2.position.set(0.45 * s, 2.45 * s, 0.25 * s); c2.castShadow = true; g.add(c2);
      g.position.set(wx, -0.45, wz);
      this.scene.add(g);
    }

    _bush(wx, wz, s = 1) {
      const T = window.THREE;
      const b = new T.Mesh(new T.DodecahedronGeometry(0.55 * s, 0), new T.MeshLambertMaterial({ color: '#4cb856' }));
      b.scale.set(1.2, 0.75, 1.1);
      b.position.set(wx, -0.15, wz);
      b.castShadow = true;
      this.scene.add(b);
    }

    _buildYard() {
      const T = window.THREE;
      const grass = new T.Mesh(
        new T.PlaneGeometry(140, 140),
        new T.MeshLambertMaterial({ map: makeGrassTex() })
      );
      grass.rotation.x = -Math.PI / 2;
      grass.position.set(0, -0.46, 0);
      grass.receiveShadow = true;
      this.scene.add(grass);

      const patio = new T.Mesh(
        new T.BoxGeometry(WORLD_W * 1.04, 0.08, WORLD_D * 0.90),
        new T.MeshLambertMaterial({ color: '#e5ddd0' })
      );
      patio.position.set(toX(0.51), -0.42, toZ(0.51));
      patio.receiveShadow = true;
      this.scene.add(patio);

      for (let i = 0; i < 4; i++) {
        const st = new T.Mesh(
          new T.BoxGeometry(2.2, 0.06, 0.95),
          new T.MeshLambertMaterial({ color: '#d6cdc0' })
        );
        st.position.set(0, -0.43, 9.2 + i * 1.45);
        st.receiveShadow = true;
        this.scene.add(st);
      }

      [
        [-19.5, -9.5, 1.15], [-21.0, 2.5, 0.95], [-18.5, 10.5, 1.1],
        [20.0, -9.0, 1.2],   [21.5, 3.0, 1.0],   [19.0, 10.5, 1.05],
        [-9.5, -11.5, 1.0],  [3.5, -12.0, 1.15], [12.5, -11.2, 0.95],
        [-11.5, 11.2, 0.9],  [10.5, 11.5, 1.0]
      ].forEach(([x, z, s]) => this._tree(x, z, s));

      [
        [-17.2, -5.0, 0.9], [-17.2, 6.5, 1.0], [18.2, -4.5, 1.0],
        [-4.5, -9.5, 0.85], [8.0, -9.5, 0.9],  [-6.0, 9.5, 0.9], [6.0, 9.5, 0.85]
      ].forEach(([x, z, s]) => this._bush(x, z, s));

      [[-3.2, 9.2], [3.2, 9.2], [-16.6, 8.2], [17.4, 8.2]].forEach(([x, z]) => this._lampPost(x, z));

      const road = new T.Mesh(
        new T.PlaneGeometry(140, 6.2),
        new T.MeshLambertMaterial({ map: makeRoadTex() })
      );
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, -0.44, 17.6);
      road.receiveShadow = true;
      this.scene.add(road);

      [14.25, 20.95].forEach(cz => {
        const curb = new T.Mesh(
          new T.BoxGeometry(140, 0.14, 0.65),
          new T.MeshLambertMaterial({ color: '#cbd5e1' })
        );
        curb.position.set(0, -0.40, cz);
        curb.receiveShadow = true;
        this.scene.add(curb);
      });

      [-18, -6, 6, 18].forEach(lx => this._lampPost(lx, 14.1));
      this._spawnCar('#ef4444', 16.2, 0.085, -24);
      this._spawnCar('#3b82f6', 19.0, -0.072, 22);
    }

    _spawnCar(color, z, speed, startX) {
      const T = window.THREE;
      const g = new T.Group();
      const body = new T.Mesh(new T.BoxGeometry(2.6, 0.65, 1.35), new T.MeshLambertMaterial({ color }));
      body.position.y = 0.45; body.castShadow = true; g.add(body);
      const cabin = new T.Mesh(new T.BoxGeometry(1.4, 0.52, 1.15), new T.MeshLambertMaterial({ color: '#e2e8f0' }));
      cabin.position.set(-0.1, 1.0, 0); cabin.castShadow = true; g.add(cabin);
      const wMat = new T.MeshLambertMaterial({ color: '#1e293b' });
      [[-0.8, -0.68], [0.8, -0.68], [-0.8, 0.68], [0.8, 0.68]].forEach(([wx, wz]) => {
        const w = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.18, 8), wMat);
        w.rotation.x = Math.PI / 2; w.position.set(wx, 0.24, wz); g.add(w);
      });
      const hlMat = new T.MeshBasicMaterial({ color: '#fef08a' });
      const dir = speed > 0 ? 1 : -1;
      [-0.42, 0.42].forEach(hz => {
        const hl = new T.Mesh(new T.BoxGeometry(0.1, 0.16, 0.22), hlMat);
        hl.position.set(dir * 1.32, 0.48, hz); g.add(hl);
      });
      g.position.set(startX, -0.44, z);
      this.scene.add(g);
      this._cars.push({ g, speed });
    }

    _wallLamp(nx, ny, yHeight = 2.05) {
      const T = window.THREE;
      const g = new T.Group();
      const mount = new T.Mesh(new T.BoxGeometry(0.24, 0.36, 0.16), new T.MeshLambertMaterial({ color: '#1e293b' }));
      g.add(mount);
      const bulbMat = new T.MeshBasicMaterial({ color: '#e2e8f0' });
      const bulb = new T.Mesh(new T.BoxGeometry(0.18, 0.24, 0.18), bulbMat);
      bulb.position.set(0, -0.02, 0.10);
      g.add(bulb);
      this._lampBulbs.push(bulbMat);
      g.position.set(toX(nx), yHeight, toZ(ny));
      this.scene.add(g);
    }

    _lampPost(wx, wz) {
      const T = window.THREE;
      const g = new T.Group();
      const pole = new T.Mesh(new T.CylinderGeometry(0.08, 0.11, 2.2, 7), new T.MeshLambertMaterial({ color: '#334155' }));
      pole.position.y = 1.1; pole.castShadow = true; g.add(pole);
      const cap = new T.Mesh(new T.ConeGeometry(0.32, 0.22, 8), new T.MeshLambertMaterial({ color: '#1e293b' }));
      cap.position.y = 2.38; g.add(cap);
      const bulbMat = new T.MeshBasicMaterial({ color: '#e2e8f0' });
      const bulb = new T.Mesh(new T.SphereGeometry(0.22, 8, 8), bulbMat);
      bulb.position.y = 2.18; g.add(bulb);
      this._lampBulbs.push(bulbMat);
      g.position.set(wx, -0.45, wz);
      this.scene.add(g);
    }

    _buildOffice() {
      const T = window.THREE;
      this._buildYard();

      // Alas dasar + lantai papan kayu Lantai 1
      this._box(0.04, 0.11, 0.985, 0.905, 0.45, '#e8dcc8', -0.45, { cast: false });
      const floor = new T.Mesh(
        new T.PlaneGeometry(WORLD_W * 0.92, WORLD_D * 0.77),
        new T.MeshLambertMaterial({ map: makeWoodFloorTex() })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(toX(0.51), 0.01, toZ(0.51));
      floor.receiveShadow = true;
      this.scene.add(floor);

      // Dinding luar Lantai 1
      const woodWall = makeWoodWallTex();
      this._box(0.05, 0.12, 0.28, 0.145, 3.6, '#ffffff', 0, { mat: { map: woodWall } });
      this._box(0.28, 0.12, 0.70, 0.145, 3.6, '#f5ebe0', 0);
      this._box(0.70, 0.12, 0.97, 0.145, 3.6, '#ffffff', 0, { mat: { map: woodWall } });
      this._box(0.05, 0.12, 0.068, 0.90, 3.4, '#ede0d4', 0);
      this._box(0.955, 0.12, 0.97, 0.56, 3.4, '#ede0d4', 0);

      // Sekat kaca antar ruangan
      this._glassWall(0.28, 0.14, 0.292, 0.44, 2.8);
      this._glassWall(0.70, 0.14, 0.712, 0.44, 2.8);
      this._glassWall(0.71, 0.445, 0.86, 0.458, 2.6);
      this._glassWall(0.26, 0.545, 0.272, 0.89, 2.6);
      this._glassWall(0.455, 0.545, 0.467, 0.89, 2.6);
      this._glassWall(0.655, 0.545, 0.667, 0.89, 2.6);
      this._glassWall(0.855, 0.545, 0.867, 0.89, 2.6);

      // 1. RUANG SYUTING / STUDIO REKAMAN (Terang merata + Softbox + Kamera)
      this._box(0.072, 0.16, 0.088, 0.36, 2.25, '#22c55e', 0);
      this._box(0.072, 0.16, 0.17, 0.36, 0.04, '#22c55e', 0.01, { cast: false, outline: false });
      this._box(0.075, 0.39, 0.205, 0.455, 0.85, '#7c9a67', 0);
      [[0.145, 0.19], [0.245, 0.19]].forEach(([x, y]) => {
        this._box(x - 0.004, y - 0.004, x + 0.004, y + 0.004, 1.65, '#27272a', 0, { outline: false });
        this._box(x - 0.014, y - 0.014, x + 0.014, y + 0.014, 0.48, '#fef08a', 1.55, { mat: { emissive: new T.Color('#fef08a'), emissiveIntensity: 0.45 } });
      });
      this._box(0.11, 0.22, 0.23, 0.32, 0.12, '#ffffff', 2.65, { mat: { emissive: new T.Color('#ffffff'), emissiveIntensity: 0.65 } });
      const studioLight = new T.PointLight('#fffbeb', 1.55, 13, 1.2);
      studioLight.position.set(toX(0.175), 2.55, toZ(0.28));
      this.scene.add(studioLight);
      this._box(0.215, 0.315, 0.223, 0.325, 1.05, '#27272a', 0, { outline: false });
      this._box(0.205, 0.30, 0.232, 0.34, 0.34, '#18181b', 1.02);

      // 2. RUANG KERJA: 6 meja kayu + laptop + kursi
      [[0.39, 0.24], [0.50, 0.24], [0.60, 0.24], [0.38, 0.36], [0.49, 0.36], [0.59, 0.36]].forEach(([x, y]) => this._desk(x, y));

      // 3. RUANG DISKUSI: Meja rapat + laptop + whiteboard
      this._box(0.765, 0.275, 0.855, 0.35, 0.10, '#deb887', 0.74);
      this._box(0.775, 0.285, 0.845, 0.34, 0.74, '#b88c5a', 0, { outline: false });
      this._box(0.78, 0.295, 0.805, 0.325, 0.04, '#334155', 0.84, { outline: false });
      this._box(0.82, 0.295, 0.845, 0.325, 0.04, '#334155', 0.84, { outline: false });
      this._box(0.755, 0.146, 0.875, 0.162, 1.25, '#ffffff', 1.05, { mat: { map: makeWhiteboardTex() } });

      // 4. RUANG SANTAI
      this._box(0.072, 0.545, 0.225, 0.565, 2.05, '#ffffff', 0, { mat: { map: woodWall } });
      this._box(0.12, 0.570, 0.198, 0.640, 0.52, '#c69362', 0);
      this._box(0.128, 0.585, 0.19, 0.60, 0.85, '#18181b', 0.54);
      this._box(0.132, 0.601, 0.186, 0.604, 0.74, '#334155', 0.59, { cast: false, outline: false });
      this._sofa(0.070, 0.685, 0.118, 0.825, 'v');
      this._sofa(0.105, 0.825, 0.20, 0.885, 'h');
      this._box(0.135, 0.73, 0.195, 0.775, 0.40, '#e3be8e', 0);
      this._plant(0.165, 0.752, 0.42);
      this._box(0.082, 0.845, 0.092, 0.855, 1.55, '#334155', 0, { outline: false });
      const santaiShadeMat = new T.MeshLambertMaterial({ color: '#fde68a', emissive: new T.Color('#fbbf24'), emissiveIntensity: 0 });
      const santaiShade = new T.Mesh(new T.ConeGeometry(0.34, 0.36, 10), santaiShadeMat);
      santaiShade.position.set(toX(0.087), 1.62, toZ(0.850));
      this.scene.add(santaiShade);
      const santaiLight = new T.PointLight('#ffd27d', 0, 12, 1.4);
      santaiLight.position.set(toX(0.115), 1.55, toZ(0.820));
      this.scene.add(santaiLight);
      this._nightOnlyLights.push(santaiLight);
      this._nightOnlyBulbs.push(santaiShadeMat);

      // 5. RUANG GAME
      this._box(0.33, 0.545, 0.452, 0.565, 2.15, '#ffffff', 0, { mat: { map: makeNeonWallTex() } });
      const arc1 = makeArcadeTex('#0ea5e9'), arc2 = makeArcadeTex('#ec4899'), arc3 = makeArcadeTex('#8b5cf6');
      this._box(0.345, 0.580, 0.388, 0.680, 1.72, '#ffffff', 0, { mat: { map: arc1 } });
      this._box(0.398, 0.580, 0.441, 0.680, 1.72, '#ffffff', 0, { mat: { map: arc2 } });
      this._box(0.278, 0.685, 0.308, 0.800, 1.62, '#ffffff', 0, { mat: { map: arc3 } });
      [[0.345, 0.82, '#e17076'], [0.425, 0.82, '#3b8ea5']].forEach(([x, y, col]) => {
        const bb = new T.Mesh(new T.SphereGeometry(0.56, 12, 10), new T.MeshLambertMaterial({ color: col }));
        bb.scale.set(1, 0.64, 1); bb.position.set(toX(x), 0.34, toZ(y)); bb.castShadow = true; this.scene.add(bb);
      });
      this._box(0.372, 0.79, 0.398, 0.835, 0.40, '#e3be8e', 0);

      // 6. RUANG NGOPI
      this._box(0.52, 0.545, 0.65, 0.565, 2.1, '#ffffff', 0, { mat: { map: makeWoodWallTex('#8c5e3c', '#754c2e') } });
      this._box(0.605, 0.566, 0.642, 0.574, 0.78, '#ffffff', 1.15, { mat: { map: makeMenuTex() }, outline: false });
      this._box(0.525, 0.575, 0.645, 0.630, 0.82, '#b07d4f', 0);
      this._box(0.535, 0.580, 0.575, 0.620, 0.52, '#475569', 0.82);
      this._box(0.528, 0.685, 0.645, 0.745, 0.96, '#d4a373', 0);
      [0.548, 0.585, 0.622].forEach(bx => {
        const st = new T.Mesh(new T.CylinderGeometry(0.26, 0.22, 0.58, 10), new T.MeshLambertMaterial({ color: '#b5835a' }));
        st.position.set(toX(bx), 0.29, toZ(0.768)); st.castShadow = true; this.scene.add(st);
      });
      this._box(0.472, 0.83, 0.535, 0.88, 0.68, '#a47148', 0);

      // 7. MUSHOLA (Tembok lengkap + Mimbar + Rak Al-Quran + Sajadah + Cahaya Syahdu)
      this._box(0.665, 0.545, 0.858, 0.562, 2.75, '#e8f5e9', 0);
      this._box(0.665, 0.878, 0.858, 0.896, 2.65, '#e8f5e9', 0);
      this._box(0.675, 0.565, 0.850, 0.875, 0.04, '#3d7a49', 0.01, { cast: false });
      const mihrab = new T.Mesh(new T.BoxGeometry(2.35, 2.35, 0.45), new T.MeshLambertMaterial({ map: makeMihrabTex() }));
      mihrab.position.set(toX(0.75), 1.18, toZ(0.578)); mihrab.castShadow = true;
      mihrab.add(new T.LineSegments(new T.EdgesGeometry(mihrab.geometry), this._outlineMat));
      this.scene.add(mihrab);
      this._box(0.682, 0.588, 0.715, 0.638, 0.88, '#8b5a2b', 0.04);
      this._box(0.678, 0.582, 0.719, 0.642, 0.08, '#eab308', 0.92);
      this._box(0.715, 0.612, 0.735, 0.646, 0.36, '#a87b4f', 0.04);
      this._box(0.795, 0.570, 0.846, 0.606, 1.35, '#ffffff', 0.04, { mat: { map: makeQuranShelfTex() } });
      const sajTex = makeSajadahTex();
      [[0.708, 0.725], [0.755, 0.725], [0.802, 0.725], [0.708, 0.815], [0.755, 0.815], [0.802, 0.815]].forEach(([x, y]) => {
        this._box(x - 0.017, y - 0.030, x + 0.017, y + 0.030, 0.02, '#ffffff', 0.05, { mat: { map: sajTex }, cast: false, outline: false });
      });
      this._box(0.812, 0.81, 0.852, 0.87, 0.66, '#c69362', 0);
      this._musalaLight = new T.PointLight('#ffcf87', 0.75, 11, 1.5);
      this._musalaLight.position.set(toX(0.755), 2.35, toZ(0.71));
      this.scene.add(this._musalaLight);

      // 8. KOLAM RENANG
      this._box(0.885, 0.625, 0.99, 0.895, 0.08, '#e2e8f0', 0.01, { cast: false });
      this._waterTex = makeWaterTex();
      const pool = new T.Mesh(new T.PlaneGeometry(WORLD_W * 0.088, WORLD_D * 0.235), new T.MeshLambertMaterial({ map: this._waterTex }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(toX(0.942), 0.095, toZ(0.765)); this.scene.add(pool);
      this._buoy = new T.Mesh(new T.TorusGeometry(0.45, 0.16, 10, 20), new T.MeshLambertMaterial({ color: '#ef4444' }));
      this._buoy.rotation.x = Math.PI / 2; this._buoy.position.set(toX(0.942), 0.18, toZ(0.72)); this._buoy.castShadow = true; this.scene.add(this._buoy);
      this._box(0.942, 0.45, 0.978, 0.56, 0.28, '#deb887', 0);

      // Tanaman hias
      [[0.31, 0.43], [0.68, 0.43], [0.09, 0.59], [0.64, 0.85], [0.90, 0.46], [0.31, 0.18], [0.67, 0.18]].forEach(([x, y]) => this._plant(x, y));

      // 9. PAGAR PRIVASI KOLAM RENANG
      const fenceWood = makeWoodWallTex('#b07d4f', '#9a683e');
      this._box(0.980, 0.555, 0.992, 0.895, 1.75, '#ffffff', 0, { mat: { map: fenceWood } });
      this._box(0.862, 0.888, 0.992, 0.900, 1.75, '#ffffff', 0, { mat: { map: fenceWood } });
      this._box(0.928, 0.555, 0.992, 0.568, 1.75, '#ffffff', 0, { mat: { map: fenceWood } });
      [[0.986, 0.56], [0.986, 0.72], [0.986, 0.894], [0.868, 0.894], [0.930, 0.56]].forEach(([px, py]) => {
        this._box(px - 0.005, py - 0.005, px + 0.005, py + 0.005, 1.85, '#1f1a2e', 0, { outline: false });
      });

      // 10. AREA DEPAN KANTOR: PILAR + PINTU DEPAN + LAMPU TEMBOK
      this._box(0.468, 0.890, 0.475, 0.902, 2.65, '#1e293b', 0);
      this._box(0.525, 0.890, 0.532, 0.902, 2.65, '#1e293b', 0);
      this._box(0.468, 0.890, 0.532, 0.904, 0.14, '#1e293b', 2.65);
      this._box(0.476, 0.894, 0.499, 0.899, 2.60, '#bae6fd', 0.02, { mat: { transparent: true, opacity: 0.38 }, cast: false, outline: false });
      this._box(0.501, 0.894, 0.524, 0.899, 2.60, '#bae6fd', 0.02, { mat: { transparent: true, opacity: 0.38 }, cast: false, outline: false });
      this._box(0.494, 0.898, 0.497, 0.906, 0.35, '#fbbf24', 0.95, { outline: false });
      this._box(0.503, 0.898, 0.506, 0.906, 0.35, '#fbbf24', 0.95, { outline: false });
      this._box(0.455, 0.892, 0.545, 0.945, 0.16, '#2b2540', 2.78);

      [0.14, 0.32, 0.455, 0.545, 0.69, 0.84].forEach(lx => {
        this._box(lx - 0.009, 0.888, lx + 0.009, 0.902, 3.4, '#e8d8c3', 0);
        this._wallLamp(lx, 0.905, 2.05);
      });

      // TANGGA KHUSUS KE LANTAI 2
      for (let s = 0; s < 10; s++) {
        const frac = s / 9;
        const sy = frac * (FLOOR2_Y - 0.25);
        const sz = 0.535 - frac * 0.085;
        this._box(0.272, sz - 0.014, 0.300, sz + 0.014, 0.16, '#8d5b34', sy);
      }
      this._box(0.270, 0.45, 0.275, 0.54, 0.85, '#1f1a2e', FLOOR2_Y - 0.35);

      // LANTAI 2 (disembunyikan saat di Lantai 1 agar tidak menghalangi tampilan 3D)
      this._buildFloor2();

      // EKSTERIOR BANGUNAN UTUH (muncul saat zoom jauh)
      this._buildExteriorShell();
    }

    _buildFloor2() {
      const T = window.THREE;
      this._f2Group = new T.Group();
      const addF2 = (x1, y1, x2, y2, h, color, yRel = 0, opt = {}) => {
        return this._addBoxTo(this._f2Group, x1, y1, x2, y2, h, color, FLOOR2_Y + yRel, opt);
      };

      // Lantai kayu Lantai 2 dibuat terbagi mengelilingi lubang tangga (x: 0.268..0.306, y: 0.42..0.55)
      const f2WoodMat = new T.MeshLambertMaterial({ map: makeWoodFloorTex() });
      const addF2Slab = (sx1, sy1, sx2, sy2) => {
        const w = Math.max(0.1, (sx2 - sx1) * WORLD_W);
        const d = Math.max(0.1, (sy2 - sy1) * WORLD_D);
        const p = new T.Mesh(new T.PlaneGeometry(w, d), f2WoodMat);
        p.rotation.x = -Math.PI / 2;
        p.position.set(toX((sx1 + sx2) / 2), FLOOR2_Y + 0.02, toZ((sy1 + sy2) / 2));
        p.receiveShadow = true;
        this._f2Group.add(p);
      };
      addF2Slab(0.065, 0.145, 0.268, 0.885); // Kiri lubang tangga
      addF2Slab(0.306, 0.145, 0.860, 0.885); // Kanan lubang tangga
      addF2Slab(0.268, 0.145, 0.306, 0.420); // Belakang lubang tangga
      addF2Slab(0.268, 0.550, 0.306, 0.885); // Depan lubang tangga
      // Bingkai pembatas lubang tangga agar lubang terlihat jelas dari atas & bawah
      addF2(0.266, 0.420, 0.272, 0.550, 0.28, '#3b2516', -0.10);
      addF2(0.302, 0.420, 0.308, 0.550, 0.28, '#3b2516', -0.10);
      addF2(0.266, 0.420, 0.308, 0.426, 0.28, '#3b2516', -0.10);

      const cafeFloor = new T.Mesh(
        new T.PlaneGeometry(WORLD_W * 0.30, WORLD_D * 0.34),
        new T.MeshLambertMaterial({ map: makeCafeFloorTex() })
      );
      cafeFloor.rotation.x = -Math.PI / 2;
      cafeFloor.position.set(toX(0.705), FLOOR2_Y + 0.03, toZ(0.715));
      cafeFloor.receiveShadow = true;
      this._f2Group.add(cafeFloor);

      const wall2Tex = makeWoodWallTex('#e5c398', '#cfa36e');
      addF2(0.055, 0.13, 0.865, 0.15, 3.15, '#ffffff', 0, { mat: { map: wall2Tex } });
      addF2(0.055, 0.13, 0.072, 0.89, 3.15, '#efe2cf', 0);
      addF2(0.852, 0.55, 0.868, 0.89, 3.15, '#efe2cf', 0);
      addF2(0.285, 0.15, 0.298, 0.43, 2.85, '#d6b48a', 0);
      addF2(0.545, 0.15, 0.558, 0.45, 2.85, '#d6b48a', 0);
      addF2(0.545, 0.55, 0.558, 0.88, 2.85, '#d6b48a', 0);

      // Zona A: Ruang Pemisah antara Dubbing & Rekaman + Lampu Terang Malam
      addF2(0.252, 0.15, 0.264, 0.34, 2.95, '#d6b48a', 0);
      addF2(0.252, 0.41, 0.264, 0.44, 2.95, '#d6b48a', 0);
      addF2(0.252, 0.34, 0.264, 0.41, 0.45, '#d6b48a', 2.50);

      // Area Dubbing & Area Rekaman
      addF2(0.085, 0.17, 0.240, 0.19, 2.3, '#475569', 0);
      addF2(0.145, 0.22, 0.225, 0.27, 0.10, '#e3be8e', 0.76);
      addF2(0.180, 0.23, 0.190, 0.25, 0.38, '#18181b', 0.86, { outline: false });
      addF2(0.155, 0.20, 0.215, 0.215, 0.42, '#0f172a', 0.92);

      // Lampu hangat di area Dubbing & Rekaman (menyala malam/sore, padam saat siang)
      const dubLampMat = new T.MeshLambertMaterial({ color: '#fde68a', emissive: new T.Color('#fbbf24'), emissiveIntensity: 0 });
      addF2(0.14, 0.25, 0.21, 0.31, 0.12, '#fde68a', 2.75, { mat: dubLampMat, outline: false });
      const dubLight = new T.PointLight('#ffe09e', 0, 14, 1.3);
      dubLight.position.set(toX(0.175), FLOOR2_Y + 2.55, toZ(0.28));
      this._f2Group.add(dubLight);
      this._nightOnlyLights.push(dubLight);
      this._nightOnlyBulbs.push(dubLampMat);

      const recLampMat = new T.MeshLambertMaterial({ color: '#fde68a', emissive: new T.Color('#fbbf24'), emissiveIntensity: 0 });
      addF2(0.32, 0.17, 0.38, 0.21, 0.12, '#fde68a', 2.75, { mat: recLampMat, outline: false });
      const recLight = new T.PointLight('#ffe09e', 0, 14, 1.3);
      recLight.position.set(toX(0.35), FLOOR2_Y + 2.55, toZ(0.22));
      this._f2Group.add(recLight);
      this._nightOnlyLights.push(recLight);
      this._nightOnlyBulbs.push(recLampMat);

      // Zona B: Meja Naskah Narasi & Generate Video AI
      addF2(0.325, 0.20, 0.405, 0.26, 0.10, '#e3be8e', 0.76);
      addF2(0.350, 0.21, 0.380, 0.24, 0.34, '#1e293b', 0.86);
      addF2(0.425, 0.20, 0.505, 0.26, 0.10, '#e3be8e', 0.76);
      addF2(0.450, 0.21, 0.480, 0.24, 0.34, '#38bdf8', 0.86);

      // Zona C: Kafe Luas Lantai 2 + PS & PC Gaming di Ruang Kosong + Karpet Rebahan
      addF2(0.585, 0.57, 0.835, 0.615, 0.95, '#9c6644', 0);
      addF2(0.605, 0.575, 0.655, 0.610, 0.48, '#475569', 0.95);
      addF2(0.745, 0.575, 0.780, 0.590, 0.72, '#ffffff', 1.15, { mat: { map: makeMenuTex() }, outline: false });

      // Karpet empuk untuk rebahan santai di area bawah Kafe Lt.2
      addF2(0.600, 0.790, 0.825, 0.875, 0.04, '#b45309', 0.03, { cast: false });
      addF2(0.608, 0.798, 0.817, 0.867, 0.02, '#fbbf24', 0.07, { cast: false, outline: false });

      // PS & Komputer Gaming di ruang kosong Kafe Lt.2
      addF2(0.600, 0.655, 0.650, 0.680, 0.50, '#1e293b', 0.03);
      addF2(0.608, 0.662, 0.642, 0.670, 0.68, '#0f172a', 0.53);
      const psScreen = addF2(0.612, 0.664, 0.638, 0.668, 0.54, '#38bdf8', 0.60, {
        cast: false, outline: false, mat: { emissive: new T.Color('#38bdf8'), emissiveIntensity: 0 }
      });
      this._gamingScreens.push({ rig: 'ps', mat: psScreen.material, color: '#38bdf8' });
      addF2(0.612, 0.695, 0.638, 0.718, 0.46, '#2563eb', 0.03);

      [[0.715, 'pc1', '#c084fc'], [0.805, 'pc2', '#4ade80']].forEach(([gx, rigId, ledCol]) => {
        addF2(gx - 0.034, 0.655, gx + 0.034, 0.685, 0.10, '#1e293b', 0.77);
        addF2(gx - 0.030, 0.659, gx + 0.030, 0.681, 0.74, '#334155', 0.03, { outline: false });
        addF2(gx + 0.036, 0.657, gx + 0.048, 0.681, 0.58, ledCol, 0.87);
        addF2(gx - 0.022, 0.661, gx + 0.022, 0.667, 0.56, '#090d16', 0.87);
        const scr = addF2(gx - 0.018, 0.663, gx + 0.018, 0.665, 0.44, ledCol, 0.93, {
          cast: false, outline: false, mat: { emissive: new T.Color(ledCol), emissiveIntensity: 0 }
        });
        this._gamingScreens.push({ rig: rigId, mat: scr.material, color: ledCol });
        addF2(gx - 0.015, 0.695, gx + 0.015, 0.718, 0.48, '#1e1b2e', 0.03);
      });

      // Zona D: Area Tempat Tidur Malam (8 ranjang)
      const bedCoords = [
        [0.11, 0.68], [0.20, 0.68], [0.29, 0.68], [0.38, 0.68],
        [0.11, 0.80], [0.20, 0.80], [0.29, 0.80], [0.38, 0.80]
      ];
      const quiltCols = ['#60a5fa', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#fb7185', '#38bdf8', '#f97316'];
      bedCoords.forEach(([bx, by], idx) => {
        addF2(bx - 0.028, by - 0.042, bx + 0.028, by + 0.042, 0.24, '#8d5b34', 0);
        addF2(bx - 0.024, by - 0.036, bx + 0.024, by + 0.036, 0.14, quiltCols[idx % quiltCols.length], 0.24);
        addF2(bx - 0.018, by - 0.032, bx + 0.018, by - 0.014, 0.08, '#ffffff', 0.38, { outline: false });
      });

      this._f2Group.visible = false;
      this.scene.add(this._f2Group);
    }

    _buildExteriorShell() {
      const T = window.THREE;
      this._exteriorGroup = new T.Group();
      this._extMats = [];
      const addExtBox = (x1, y1, x2, y2, h, color, yBase, opt = {}) => {
        const w = Math.max(0.06, (x2 - x1) * WORLD_W);
        const d = Math.max(0.06, (y2 - y1) * WORLD_D);
        const geo = new T.BoxGeometry(w, h, d);
        const baseOp = opt.opacity !== undefined ? opt.opacity : 1;
        const mat = new T.MeshLambertMaterial({ color, transparent: true, opacity: 0, ...(opt.mat || {}) });
        mat.userData.baseOpacity = baseOp;
        this._extMats.push(mat);
        const m = new T.Mesh(geo, mat);
        m.position.set(toX((x1 + x2) / 2), yBase + h / 2, toZ((y1 + y2) / 2));
        this._exteriorGroup.add(m);
        return m;
      };

      addExtBox(0.068, 0.892, 0.468, 0.900, 3.25, '#bae6fd', 0.15, { opacity: 0.42 });
      addExtBox(0.532, 0.892, 0.858, 0.900, 3.25, '#bae6fd', 0.15, { opacity: 0.42 });
      addExtBox(0.05, 0.888, 0.468, 0.904, 0.22, '#d8c3a5', 0, { opacity: 1 });
      addExtBox(0.532, 0.888, 0.865, 0.904, 0.22, '#d8c3a5', 0, { opacity: 1 });

      addExtBox(0.045, 0.115, 0.875, 0.912, 0.30, '#e8dcc8', 3.55, { opacity: 1 });
      addExtBox(0.875, 0.115, 0.975, 0.565, 0.30, '#e8dcc8', 3.55, { opacity: 1 });
      addExtBox(0.045, 0.895, 0.875, 0.916, 0.22, '#1f1a2e', 3.59, { opacity: 1 });

      addExtBox(0.05, 0.12, 0.97, 0.145, 2.75, '#e8d8c3', 3.85, { opacity: 1 });
      addExtBox(0.05, 0.12, 0.068, 0.90, 2.75, '#ede0d4', 3.85, { opacity: 1 });
      addExtBox(0.858, 0.555, 0.872, 0.90, 2.75, '#ede0d4', 3.85, { opacity: 1 });
      addExtBox(0.955, 0.12, 0.97, 0.56, 2.75, '#ede0d4', 3.85, { opacity: 1 });
      addExtBox(0.068, 0.892, 0.858, 0.900, 2.55, '#93c5fd', 3.95, { opacity: 0.45 });
      addExtBox(0.05, 0.888, 0.865, 0.908, 0.24, '#1f1a2e', 6.47, { opacity: 1 });

      addExtBox(0.045, 0.115, 0.875, 0.908, 0.30, '#f1e7d8', 6.60, { opacity: 1 });
      addExtBox(0.875, 0.115, 0.975, 0.565, 0.30, '#f1e7d8', 6.60, { opacity: 1 });
      addExtBox(0.045, 0.895, 0.875, 0.914, 0.48, '#3b3454', 6.87, { opacity: 1 });
      addExtBox(0.32, 0.30, 0.68, 0.68, 0.08, '#93c5fd', 6.91, { opacity: 0.55 });
      this._signMesh = addExtBox(0.33, 0.912, 0.67, 0.928, 0.82, '#ffffff', 6.73, { opacity: 1, mat: { map: makeSignTex() } });

      this._exteriorGroup.visible = false;
      this.scene.add(this._exteriorGroup);
    }

    _createChar3D(p) {
      const T = window.THREE;
      const root = new T.Group();
      const bodyPivot = new T.Group();
      root.add(bodyPivot);

      const skinCol = '#f7cba4';
      const shirtCol = p.col || '#2f6fed';
      const hairCol = p.hr || '#1e1e26';

      const skinMat = new T.MeshLambertMaterial({ color: skinCol });
      const shirtMat = new T.MeshLambertMaterial({ color: shirtCol });
      const pantsMat = new T.MeshLambertMaterial({ color: '#2d3748' });
      const shoeMat = new T.MeshLambertMaterial({ color: '#18181b' });
      const hairMat = new T.MeshLambertMaterial({ color: hairCol });

      // Badan (torso 3D)
      const torsoGeo = new T.BoxGeometry(0.66, 0.72, 0.42);
      const torso = new T.Mesh(torsoGeo, shirtMat);
      torso.position.y = 0.86;
      torso.castShadow = true;
      torso.add(new T.LineSegments(new T.EdgesGeometry(torsoGeo), this._outlineMat));
      bodyPivot.add(torso);

      // Aksesori baju (dasi / tas)
      if (p.acc === 'tie') {
        const tie = new T.Mesh(new T.BoxGeometry(0.11, 0.42, 0.06), new T.MeshLambertMaterial({ color: '#e11d48' }));
        tie.position.set(0, 0.88, 0.22);
        bodyPivot.add(tie);
      } else if (p.acc === 'bag') {
        const bag = new T.Mesh(new T.BoxGeometry(0.24, 0.26, 0.14), new T.MeshLambertMaterial({ color: '#92400e' }));
        bag.position.set(0.42, 0.78, 0.04);
        bodyPivot.add(bag);
      }

      // Kepala kotak bergaya Roblox (blocky head)
      const headGroup = new T.Group();
      headGroup.position.y = 1.56;
      bodyPivot.add(headGroup);

      const headGeo = new T.BoxGeometry(0.68, 0.68, 0.64);
      const head = new T.Mesh(headGeo, p.hj ? shirtMat : skinMat);
      head.castShadow = true;
      head.add(new T.LineSegments(new T.EdgesGeometry(headGeo), this._outlineMat));
      headGroup.add(head);

      if (p.hj) {
        const face = new T.Mesh(new T.BoxGeometry(0.50, 0.52, 0.12), skinMat);
        face.position.set(0, -0.02, 0.28);
        headGroup.add(face);
      } else {
        const hairTop = new T.Mesh(new T.BoxGeometry(0.72, 0.22, 0.68), hairMat);
        hairTop.position.set(0, 0.27, -0.01);
        hairTop.add(new T.LineSegments(new T.EdgesGeometry(hairTop.geometry), this._outlineMat));
        headGroup.add(hairTop);
        const hairBack = new T.Mesh(new T.BoxGeometry(0.70, 0.56, 0.14), hairMat);
        hairBack.position.set(0, 0.06, -0.27);
        headGroup.add(hairBack);
      }

      // Mata kotak gaya Roblox di depan wajah
      const eyeMat = new T.MeshBasicMaterial({ color: '#18181b' });
      [-0.14, 0.14].forEach(ex => {
        const eye = new T.Mesh(new T.BoxGeometry(0.09, 0.13, 0.05), eyeMat);
        eye.position.set(ex, 0.02, 0.33);
        headGroup.add(eye);
      });

      // Aksesori kepala (kacamata, topi, beret, headset)
      if (p.acc === 'glasses') {
        const gMat = new T.MeshBasicMaterial({ color: '#1e1b2e' });
        [-0.14, 0.14].forEach(gx => {
          const rim = new T.Mesh(new T.BoxGeometry(0.20, 0.16, 0.06), gMat);
          rim.position.set(gx, 0.02, 0.34);
          headGroup.add(rim);
        });
      } else if (p.acc === 'cap') {
        const cap = new T.Mesh(new T.BoxGeometry(0.72, 0.14, 0.68), new T.MeshLambertMaterial({ color: '#ffffff' }));
        cap.position.set(0, 0.38, 0.02);
        const brim = new T.Mesh(new T.BoxGeometry(0.68, 0.06, 0.28), shirtMat);
        brim.position.set(0, 0.34, 0.42);
        headGroup.add(cap); headGroup.add(brim);
      } else if (p.acc === 'beret') {
        const beret = new T.Mesh(new T.BoxGeometry(0.76, 0.16, 0.72), new T.MeshLambertMaterial({ color: '#3b0764' }));
        beret.position.set(-0.02, 0.40, 0); beret.rotation.z = -0.12;
        headGroup.add(beret);
      } else if (p.acc === 'headset') {
        const hsMat = new T.MeshLambertMaterial({ color: '#27272a' });
        [-0.38, 0.38].forEach(hx => {
          const cup = new T.Mesh(new T.BoxGeometry(0.10, 0.28, 0.22), hsMat);
          cup.position.set(hx, 0.02, 0);
          headGroup.add(cup);
        });
      }

      // Kaki kiri & kanan (pivot di pinggul y=0.50)
      const makeLeg = side => {
        const piv = new T.Group();
        piv.position.set(side * 0.18, 0.50, 0);
        const leg = new T.Mesh(new T.BoxGeometry(0.22, 0.34, 0.24), pantsMat);
        leg.position.y = -0.17; leg.castShadow = true; piv.add(leg);
        const shoe = new T.Mesh(new T.BoxGeometry(0.24, 0.15, 0.32), shoeMat);
        shoe.position.set(0, -0.42, 0.04); shoe.castShadow = true; piv.add(shoe);
        bodyPivot.add(piv);
        return piv;
      };
      const legL = makeLeg(-1);
      const legR = makeLeg(1);

      // Lengan kiri & kanan (pivot di bahu y=1.16)
      const makeArm = side => {
        const piv = new T.Group();
        piv.position.set(side * 0.44, 1.16, 0);
        const arm = new T.Mesh(new T.BoxGeometry(0.20, 0.44, 0.20), shirtMat);
        arm.position.y = -0.20; arm.castShadow = true; piv.add(arm);
        const hand = new T.Mesh(new T.SphereGeometry(0.11, 8, 8), skinMat);
        hand.position.y = -0.44; piv.add(hand);
        bodyPivot.add(piv);
        return piv;
      };
      const armL = makeArm(-1);
      const armR = makeArm(1);

      // Ban renang 3D saat berenang
      const swimRing = new T.Mesh(
        new T.TorusGeometry(0.56, 0.15, 8, 18),
        new T.MeshLambertMaterial({ color: '#fb7185' })
      );
      swimRing.rotation.x = Math.PI / 2;
      swimRing.position.y = 0.52;
      swimRing.visible = false;
      bodyPivot.add(swimRing);

      // Batang rokok + kepulan asap 3D saat merokok di area kafe
      const cigGroup = new T.Group();
      cigGroup.position.set(0, -0.44, 0.06);
      const cigStick = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.22, 6), new T.MeshBasicMaterial({ color: '#ffffff' }));
      cigStick.rotation.x = Math.PI / 2;
      cigStick.position.z = 0.11;
      cigGroup.add(cigStick);
      const cigTip = new T.Mesh(new T.SphereGeometry(0.032, 6, 6), new T.MeshBasicMaterial({ color: '#ff5722' }));
      cigTip.position.z = 0.22;
      cigGroup.add(cigTip);
      cigGroup.visible = false;
      armR.add(cigGroup);

      const smokePuffs = [];
      const smokeMat = new T.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.48 });
      for (let s = 0; s < 4; s++) {
        const pf = new T.Mesh(new T.SphereGeometry(0.12 + s * 0.04, 8, 8), smokeMat.clone());
        pf.visible = false;
        this.scene.add(pf);
        smokePuffs.push(pf);
      }

      return { root, bodyPivot, headGroup, legL, legR, armL, armR, swimRing, cigGroup, smokePuffs };
    }

    _initChars() {
      const T = window.THREE;
      Object.entries(CAST).forEach(([id, p], i) => {
        const mesh3d = this._createChar3D(p);
        this.scene.add(mesh3d.root);

        const ring = new T.Mesh(
          new T.RingGeometry(0.55, 0.72, 20),
          new T.MeshBasicMaterial({ color: p.dot || '#16a34a', side: T.DoubleSide, transparent: true, opacity: 0.85 })
        );
        ring.rotation.x = -Math.PI / 2; ring.visible = false; this.scene.add(ring);

        const spot = REST_SPOTS[(i * 2) % REST_SPOTS.length];
        this.a[id] = {
          ...p, id, idx: i,
          x: spot.x, y: spot.y,
          floor: 1, path: [], busy: 0, praying: 0, swimming: 0, sleeping: 0, preaching: 0, lounging: 0, smoking: 0, gamingRig: null, pendingSwim: null, pendingRig: null, txt: '',
          wait: 90 + i * 55, facing: 1,
          mesh3d, ring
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
          { name: 'Subuh',   time: clean(tm.Fajr),    dur: 20 },
          { name: 'Dzuhur',  time: clean(tm.Dhuhr),   dur: 25 },
          { name: 'Ashar',   time: clean(tm.Asr),     dur: 20 },
          { name: 'Maghrib', time: clean(tm.Maghrib), dur: 20 },
          { name: 'Isya',    time: clean(tm.Isha),    dur: 20 }
        ];
      } catch (e) {}
    }

    async _fetchShubuhTopics() {
      try {
        const res = await fetch('https://text.pollinations.ai/' + encodeURIComponent('Beri 4 topik ceramah singkat waktu Shubuh berbahasa Indonesia (1 kalimat per topik, ramah dan menenangkan). Balas HANYA array JSON berisi 4 string.'));
        if (!res.ok) return;
        const txt = await res.text();
        const m = txt.match(/\[[\s\S]*\]/);
        if (!m) return;
        const arr = JSON.parse(m[0]);
        if (Array.isArray(arr) && arr.length) this._shubuhTopics = arr.map(String);
      } catch (e) {}
    }

    setFloor(fl) {
      this._viewFloor = fl === 2 ? 2 : 1;
      if (this._f2Group) this._f2Group.visible = this._viewFloor === 2;
      if (this._floorBtn) {
        this._floorBtn.textContent = this._viewFloor === 2 ? '\u{1F3E2} Lt. 2' : '\u{1F3E2} Lt. 1';
      }
      if (this.controls) {
        this.controls.target.y = this._viewFloor === 2 ? FLOOR2_Y + 0.6 : 0.5;
        this.camera.position.y = this._viewFloor === 2 ? 24.5 : 22;
        this.controls.update();
      }
    }

    testPrayer(name) {
      this._forcedPrayer = name || null;
      this._lastPrayerCheck = 0;
      this._updatePrayerSchedule(performance.now());
    }

    _updatePrayerSchedule(nowMs) {
      if (nowMs - this._lastPrayerCheck < 1000) return;
      this._lastPrayerCheck = nowMs;

      const jkt = getJakartaNow();
      const { hh, mm, mins, isFriday } = jkt;

      let current = null, nextP = null;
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
        ? `\u{1F552} ${hh}:${mm} WIB \u2022 \u{1F54C} Waktu ${current.name}`
        : `\u{1F552} ${hh}:${mm} WIB \u2022 \u{1F54C} ${nextP.name} ${nextP.time}`;

      const prevName = this.activePrayer ? this.activePrayer.name : null;
      const curName = current ? current.name : null;
      this.activePrayer = current;

      const isShubuh = curName && curName.toLowerCase().includes('shubuh');
      if (isShubuh) {
        const preachers = ['allfin', 'rida', 'ayi', 'sarmain', 'bima', 'ikhsan'];
        const slot = Math.floor(nowMs / 12000);
        this._shubuhPreacher = preachers[slot % preachers.length];
        this._shubuhTopic = this._shubuhTopics[slot % this._shubuhTopics.length];
      } else {
        this._shubuhPreacher = null;
        this._shubuhTopic = '';
      }

      if (curName) {
        Object.values(this.a).forEach(a => {
          if (!a.busy && !a.praying) {
            a.praying = 1; a.swimming = 0; a.sleeping = 0; a.lounging = 0; a.smoking = 0; a.gamingRig = null; a.pendingSwim = null; a.pendingRig = null;
            if (isShubuh && a.id === this._shubuhPreacher) {
              a.preaching = 1;
              a.path = this._planMove(a, 0.702, 0.615, 1);
            } else {
              a.preaching = 0;
              const shaf = MUSALA_SHAF[a.idx % MUSALA_SHAF.length];
              a.path = this._planMove(a, shaf.x, shaf.y, 1);
            }
          } else if (a.praying && isShubuh) {
            const wasPreacher = a.preaching === 1;
            const nowPreacher = a.id === this._shubuhPreacher;
            if (wasPreacher !== nowPreacher) {
              a.preaching = nowPreacher ? 1 : 0;
              const tgt = nowPreacher ? { x: 0.702, y: 0.615 } : MUSALA_SHAF[a.idx % MUSALA_SHAF.length];
              a.path = this._planMove(a, tgt.x, tgt.y, 1);
            }
          }
        });
      } else if (prevName && !curName) {
        Object.values(this.a).forEach(a => {
          if (a.praying) { a.praying = 0; a.preaching = 0; a.wait = 40 + Math.random() * 140; }
        });
      }

      const sleepWindow = !curName && (mins >= 22 * 60 || mins < 4 * 60 + 25);
      this._isSleepingNight = sleepWindow;
      if (sleepWindow) {
        Object.values(this.a).forEach(a => {
          if (!a.busy && !a.praying && !a.sleeping) {
            a.sleeping = 1; a.swimming = 0; a.lounging = 0; a.smoking = 0; a.gamingRig = null; a.pendingSwim = null; a.pendingRig = null;
            const bed = F2_BED_SPOTS[a.idx % F2_BED_SPOTS.length];
            a.path = this._planMove(a, bed.x, bed.y, 2);
          }
        });
      } else {
        Object.values(this.a).forEach(a => {
          if (a.sleeping) { a.sleeping = 0; a.wait = 30 + Math.random() * 120; }
        });
      }
    }

    _planMove(a, tx, ty, targetFloor = 1) {
      const curFloor = a.floor || 1;
      if (curFloor === targetFloor) {
        return findPath(a.x, a.y, tx, ty).map(pt => ({ ...pt, floor: targetFloor }));
      }
      if (curFloor === 1 && targetFloor === 2) {
        const p1 = findPath(a.x, a.y, STAIR_BOTTOM.x, STAIR_BOTTOM.y).map(pt => ({ ...pt, floor: 1 }));
        const p2 = findPath(STAIR_TOP.x, STAIR_TOP.y, tx, ty).map(pt => ({ ...pt, floor: 2 }));
        return [...p1, ...p2];
      }
      const p1 = findPath(a.x, a.y, STAIR_TOP.x, STAIR_TOP.y).map(pt => ({ ...pt, floor: 2 }));
      const p2 = findPath(STAIR_BOTTOM.x, STAIR_BOTTOM.y, tx, ty).map(pt => ({ ...pt, floor: 1 }));
      return [...p1, ...p2];
    }

    wakeAll(note = 'Bangun & siap kerja!') {
      const allfin = this.a['allfin'];
      if (allfin) {
        allfin.busy = 1;
        allfin.sleeping = 0;
        allfin.txt = 'Bangunkan tim!';
        allfin.path = this._planMove(allfin, 0.34, 0.51, 1);
      }
      Object.values(this.a).forEach((a, i) => {
        if (a.id === 'allfin') return;
        a.sleeping = 0;
        a.busy = 1;
        a.txt = note;
        const f2 = F2_WORK_SPOTS[a.id];
        if (f2) a.path = this._planMove(a, f2.x, f2.y, 2);
        else a.path = this._planMove(a, a.w[0], a.w[1], 1);
        setTimeout(() => {
          if (a.busy) {
            a.busy = 0;
            a.txt = '';
            a.wait = 90 + i * 35;
          }
        }, 4200 + i * 250);
      });
      setTimeout(() => {
        if (allfin) {
          allfin.busy = 0;
          allfin.txt = '';
          allfin.path = this._planMove(allfin, allfin.w[0], allfin.w[1], 1);
        }
      }, 3600);
    }

    work(id, t) {
      const a = this.a[id]; if (!a) return;
      a.busy = 1; a.praying = 0; a.swimming = 0; a.sleeping = 0; a.lounging = 0; a.smoking = 0; a.smoking = 0; a.lounging = 0; a.preaching = 0; a.gamingRig = null; a.pendingSwim = null; a.pendingRig = null; a.txt = t || '';
      const f2Spot = F2_WORK_SPOTS[id];
      if (f2Spot && Math.random() < 0.55) {
        a.path = this._planMove(a, f2Spot.x, f2Spot.y, 2);
      } else {
        a.path = this._planMove(a, a.w[0], a.w[1], 1);
      }
    }

    say(id, t) { if (this.a[id]) this.a[id].txt = t || ''; }

    rest(id) {
      const a = this.a[id]; if (!a) return;
      a.busy = 0; a.txt = ''; a.wait = 45;
      if (this.activePrayer) {
        a.praying = 1;
        const shaf = MUSALA_SHAF[a.idx % MUSALA_SHAF.length];
        a.path = this._planMove(a, shaf.x, shaf.y, 1);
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
      const hideInterior = this._extAlpha > 0.65;

      if (!hideInterior) {
        g.font = 'bold 10px system-ui, sans-serif'; g.textAlign = 'center';
        ROOM_LABELS.forEach(r => {
          if ((r.floor || 1) !== this._viewFloor) return;
          const wy = r.floor === 2 ? FLOOR2_Y + 0.12 : 0.1;
          const p = this._project(toX(r.x), wy, toZ(r.y));
          if (!p.visible) return;
          const tw = g.measureText(r.t).width + 12;
          g.fillStyle = 'rgba(30,27,46,0.74)';
          g.beginPath(); g.roundRect(p.x - tw / 2, p.y - 8, tw, 16, 8); g.fill();
          g.fillStyle = '#fff'; g.fillText(r.t, p.x, p.y + 3.5);
        });

        Object.values(this.a).forEach(a => {
          if ((a.floor || 1) !== this._viewFloor) return;
          const baseY = (a.floor === 2 ? FLOOR2_Y : 0) + 2.38;
          const head = this._project(toX(a.x), baseY, toZ(a.y));
          if (!head.visible) return;
          const showBubble = a.txt || a.busy || (a.praying && this.activePrayer) || a.swimming || a.sleeping || a.gamingRig || a.lounging || a.smoking;
          if (!showBubble) {
            g.font = 'bold 10px system-ui, sans-serif'; g.textAlign = 'center';
            const tw = g.measureText(a.n).width + 10;
            g.fillStyle = 'rgba(255,255,255,0.9)';
            g.beginPath(); g.roundRect(head.x - tw / 2, head.y - 8, tw, 15, 6); g.fill();
            g.fillStyle = '#2b2540'; g.fillText(a.n, head.x, head.y + 2.5);
            return;
          }
          let line2 = a.txt;
          if (!a.txt && !a.busy) {
            if (a.praying && this.activePrayer) {
              if (a.preaching && !a.path.length) {
                const shortTop = (this._shubuhTopic || 'Keberkahan waktu Shubuh').slice(0, 38);
                line2 = `Sedang berkhotbah: ${shortTop}`;
              } else {
                line2 = a.path.length ? `Ke Musala (${this.activePrayer.name})` : `Sholat ${this.activePrayer.name} \u{1F54C}`;
              }
            } else if (a.swimming) {
              line2 = a._drinking ? 'Minum di kolam \u{1F379}' : 'Berenang santai \u{1F3CA}';
            } else if (a.gamingRig) {
              const gLabel = a.gamingRig === 'ps' ? 'Main PS di Kafe \u{1F3AE}' : 'Main PC Gaming di Kafe \u{1F5A5}\uFE0F';
              line2 = a.path.length ? 'Menuju area gaming Lt.2' : gLabel;
            } else if (a.lounging) {
              line2 = a.path.length ? 'Menuju karpet Kafe Lt.2' : 'Rebahan santai di karpet \u{1F6CB}\uFE0F';
            } else if (a.smoking) {
              line2 = a.path.length ? 'Ke area merokok Kafe Lt.2' : 'Merokok santai di kafe \u{1F6AC}';
            } else if (a.sleeping) {
              line2 = a.path.length ? 'Menuju kamar tidur Lt.2' : 'Tidur lelap (22:00) \u{1F634}';
            }
          }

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
      }

      if (this._clockLabel) {
        g.font = 'bold 11.5px system-ui, sans-serif';
        const tw = g.measureText(this._clockLabel).width + 18;
        g.fillStyle = this.activePrayer ? 'rgba(22, 163, 74, 0.92)' : 'rgba(30, 27, 46, 0.82)';
        g.beginPath(); g.roundRect(10, 10, tw, 24, 12); g.fill();
        g.fillStyle = '#fff'; g.textAlign = 'left';
        g.fillText(this._clockLabel, 19, 25.5);
      }
    }

    setTimeMode(mode) {
      this.timeMode = ['auto', 'day', 'sunset', 'night'].includes(mode) ? mode : 'auto';
      if (this._timeBtn) {
        const labels = { auto: '\u{1F552} Auto', day: '\u2600\uFE0F Siang', sunset: '\u{1F305} Sore', night: '\u{1F319} Malam' };
        this._timeBtn.textContent = labels[this.timeMode];
      }
    }

    _getTargetPhase() {
      if (this.timeMode !== 'auto') return this.timeMode;
      const { hNum: h } = getJakartaNow();
      if (h >= 5 && h < 10) return 'morning';
      if (h >= 10 && h < 16) return 'day';
      if (h >= 16 && h < 18) return 'sunset';
      return 'night';
    }

    _updateDayNight() {
      const T = window.THREE;
      const phase = this._getTargetPhase();
      this._curPhase = phase;
      const th = TIME_THEMES[phase] || TIME_THEMES.day;
      const k = 0.05;

      const targetSky = new T.Color(th.sky);
      this.scene.background.lerp(targetSky, k);
      if (this.scene.fog) this.scene.fog.color.lerp(targetSky, k);

      this._hemiLight.color.lerp(new T.Color(th.hemiSky), k);
      this._hemiLight.groundColor.lerp(new T.Color(th.hemiGnd), k);
      this._hemiLight.intensity += (th.hemiInt - this._hemiLight.intensity) * k;

      this._sunLight.color.lerp(new T.Color(th.sunCol), k);
      this._sunLight.intensity += (th.sunInt - this._sunLight.intensity) * k;
      this._sunLight.position.lerp(new T.Vector3(...th.sunPos), k);

      this._indoorLights.forEach(l => { l.intensity += (th.indoorInt - l.intensity) * k; });
      if (this._starMat) this._starMat.opacity += (th.night * 0.9 - this._starMat.opacity) * k;

      const bulbTarget = new T.Color(th.night > 0.2 ? '#fde047' : '#e2e8f0');
      this._lampBulbs.forEach(m => m.color.lerp(bulbTarget, k));

      if (this._signMesh && this._signMesh.material) {
        const sm = this._signMesh.material;
        const glow = Math.max(th.night, th.indoorInt * 0.65);
        sm.color.lerp(new T.Color('#ffffff'), k);
        if (sm.emissive) {
          sm.emissive.lerp(new T.Color('#ff9d42'), k);
          sm.emissiveIntensity += (glow * 0.95 - sm.emissiveIntensity) * k;
        }
      }

      const isDayBright = (phase === 'day' || phase === 'morning');
      const targetNightLamp = isDayBright ? 0 : (th.night > 0.5 ? 1.35 : 0.75);
      this._nightOnlyLights.forEach(l => {
        l.intensity += (targetNightLamp - l.intensity) * k;
      });
      this._nightOnlyBulbs.forEach(m => {
        const targetEm = isDayBright ? 0 : (th.night > 0.5 ? 0.85 : 0.45);
        m.emissiveIntensity += (targetEm - m.emissiveIntensity) * k;
      });
    }

    _tick(t) {
      this._updatePrayerSchedule(t);
      this._updateDayNight();
      if (this.controls) this.controls.update();

      if (this._exteriorGroup && this.controls) {
        const dist = this.camera.position.distanceTo(this.controls.target);
        const targetExt = dist > 34 ? 1 : 0;
        this._extAlpha += (targetExt - this._extAlpha) * 0.1;
        this._exteriorGroup.visible = this._extAlpha > 0.02;
        if (this._exteriorGroup.visible) {
          this._extMats.forEach(m => { m.opacity = m.userData.baseOpacity * this._extAlpha; });
        }
      }

      this._updateTrafficAudio(t);

      this._cars.forEach(c => {
        c.g.position.x += c.speed;
        if (c.g.position.x > 46) c.g.position.x = -46;
        if (c.g.position.x < -46) c.g.position.x = 46;
      });

      if (this._waterTex) this._waterTex.offset.y = (t * 0.00018) % 1;
      if (this._buoy) this._buoy.position.y = 0.18 + Math.sin(t * 0.003) * 0.04;

      const speed = this.walkSpeed;
      const chars = Object.values(this.a);
      const swimmersCount = chars.filter(c => c.swimming || c.pendingSwim).length;

      chars.forEach(a => {
        if (a.path.length) {
          const nxt = a.path[0];
          if (nxt.floor) a.floor = nxt.floor;
          const dx = nxt.x - a.x, dy = nxt.y - a.y, dist = Math.hypot(dx, dy);
          if (Math.abs(dx) > 0.0008) a.facing = dx >= 0 ? 1 : -1;
          if (dist <= speed * 1.25) { a.x = nxt.x; a.y = nxt.y; a.path.shift(); if (!a.path.length && a.pendingRig) a.pendingRig = null; }
          else { a.x += (dx / dist) * speed; a.y += (dy / dist) * speed; }
        } else if (a.pendingSwim && !a.busy && !a.praying && !a.sleeping) {
          a.path = [{ x: a.pendingSwim.x, y: a.pendingSwim.y, floor: 1 }];
          a.swimming = 1;
          a.pendingSwim = null;
          a.wait = 420 + Math.random() * 480;
        } else if (!a.busy && !a.praying && !a.sleeping) {
          if (--a.wait < 0) {
            if (a.swimming) {
              a.swimming = 0;
              const spot = REST_SPOTS[(Math.random() * REST_SPOTS.length) | 0];
              a.path = [{ x: POOL_ENTRY.x, y: POOL_ENTRY.y, floor: 1 }, ...this._planMove({ x: POOL_ENTRY.x, y: POOL_ENTRY.y, floor: 1 }, spot.x, spot.y, 1)];
              a.wait = 280 + Math.random() * 420;
            } else if (!a.gamingRig && Math.random() < 0.26) {
              const busyRigs = new Set(chars.map(c => c.gamingRig || (c.pendingRig && c.pendingRig.rig)).filter(Boolean));
              const freeRigs = F2_GAMING_SPOTS.filter(g => !busyRigs.has(g.rig));
              if (freeRigs.length) {
                const pickG = freeRigs[(Math.random() * freeRigs.length) | 0];
                a.pendingRig = pickG;
                a.gamingRig = pickG.rig;
                a.lounging = 0; a.smoking = 0;
                a.path = this._planMove(a, pickG.x, pickG.y, 2);
                a.wait = 450 + Math.random() * 450;
              } else {
                const cSpot = F2_CAFE_SPOTS[(Math.random() * F2_CAFE_SPOTS.length) | 0];
                a.path = this._planMove(a, cSpot.x, cSpot.y, 2);
                a.wait = 300 + Math.random() * 400;
              }
            } else if (Math.random() < 0.22) {
              a.gamingRig = null; a.pendingRig = null; a.lounging = 0; a.smoking = 1;
              const sSpot = F2_SMOKE_SPOTS[(Math.random() * F2_SMOKE_SPOTS.length) | 0];
              a.path = this._planMove(a, sSpot.x, sSpot.y, 2);
              a.wait = 420 + Math.random() * 420;
            } else if (Math.random() < 0.22) {
              a.gamingRig = null; a.pendingRig = null; a.lounging = 1; a.smoking = 0;
              const rSpot = F2_REBAHAN_SPOTS[(Math.random() * F2_REBAHAN_SPOTS.length) | 0];
              a.path = this._planMove(a, rSpot.x, rSpot.y, 2);
              a.wait = 420 + Math.random() * 420;
            } else if (Math.random() < 0.35) {
              a.gamingRig = null; a.pendingRig = null; a.lounging = 0; a.smoking = 0;
              const cSpot = F2_CAFE_SPOTS[(Math.random() * F2_CAFE_SPOTS.length) | 0];
              a.path = this._planMove(a, cSpot.x, cSpot.y, 2);
              a.wait = 300 + Math.random() * 400;
            } else {
              a.gamingRig = null; a.pendingRig = null; a.lounging = 0; a.smoking = 0;
              if (swimmersCount < 3 && Math.random() < 0.25) {
                const sw = SWIM_SPOTS[(Math.random() * SWIM_SPOTS.length) | 0];
                a.pendingSwim = sw;
                a.path = this._planMove(a, POOL_ENTRY.x, POOL_ENTRY.y, 1);
              } else {
                const spot = REST_SPOTS[(Math.random() * REST_SPOTS.length) | 0];
                a.path = this._planMove(a, spot.x, spot.y, 1);
                a.wait = 280 + Math.random() * 420;
              }
            }
          }
        }

        const moving = a.path.length > 0;
        const floorBase = (a.floor === 2 ? FLOOR2_Y : 0);
        const wx = toX(a.x), wz = toZ(a.y);
        const m3 = a.mesh3d;
        const onCurFloor = (a.floor || 1) === this._viewFloor;

        m3.root.visible = onCurFloor;
        m3.root.position.set(wx, floorBase, wz);

        m3.bodyPivot.rotation.set(0, 0, 0);
        m3.bodyPivot.position.set(0, 0, 0);
        m3.headGroup.rotation.set(0, 0, 0);
        m3.legL.rotation.set(0, 0, 0);
        m3.legR.rotation.set(0, 0, 0);
        m3.armL.rotation.set(0, 0, 0);
        m3.armR.rotation.set(0, 0, 0);
        m3.swimRing.visible = false;
        m3.cigGroup.visible = false;

        if (a.swimming && !moving) {
          const drinkPhase = Math.sin(t * 0.0011 + a.idx * 2.1) > 0.25;
          a._drinking = drinkPhase;
          m3.swimRing.visible = true;
          m3.bodyPivot.position.y = -0.35 + Math.sin(t * 0.004 + a.idx) * 0.06;
          m3.armL.rotation.x = -0.8 + Math.sin(t * 0.006 + a.idx) * 0.35;
          m3.armR.rotation.x = drinkPhase ? -2.2 : (-0.8 - Math.sin(t * 0.006 + a.idx) * 0.35);
        } else if (a.sleeping && !moving) {
          m3.root.position.y = floorBase + 0.36;
          m3.bodyPivot.rotation.x = -Math.PI / 2;
          m3.bodyPivot.position.set(0, 0.18, 0.28 + Math.sin(t * 0.0022 + a.idx) * 0.012);
        } else if (a.lounging && !moving) {
          m3.bodyPivot.rotation.x = -Math.PI / 2.25;
          m3.bodyPivot.position.set(0, 0.32, 0.22 + Math.sin(t * 0.0025 + a.idx) * 0.015);
        } else if (a.smoking && !moving) {
          m3.cigGroup.visible = true;
          m3.root.rotation.y = 0.25;
          const puffWave = (Math.sin(t * 0.0024 + a.idx * 1.7) + 1) * 0.5;
          m3.armR.rotation.x = -0.35 - puffWave * 1.45;
          m3.armR.rotation.z = -0.15 - puffWave * 0.35;
          m3.headGroup.rotation.x = puffWave * 0.14;
        } else if (a.preaching && !moving) {
          m3.armR.rotation.x = -1.35 + Math.sin(t * 0.005) * 0.25;
          m3.headGroup.rotation.y = Math.sin(t * 0.003) * 0.18;
        } else if (moving) {
          const step = Math.sin(t * 0.014 + a.idx);
          m3.legL.rotation.x = step * 0.65;
          m3.legR.rotation.x = -step * 0.65;
          m3.armL.rotation.x = -step * 0.55;
          m3.armR.rotation.x = step * 0.55;
          m3.bodyPivot.position.y = Math.abs(step) * 0.07;
          m3.root.rotation.y = a.facing < 0 ? -Math.PI / 2 : Math.PI / 2;
        } else if (a.busy) {
          const workSwing = Math.sin(t * 0.011 + a.idx);
          m3.armL.rotation.x = -0.85 + workSwing * 0.22;
          m3.armR.rotation.x = -0.85 - workSwing * 0.22;
          m3.bodyPivot.rotation.x = 0.14;
        } else {
          m3.bodyPivot.position.y = Math.sin(t * 0.003 + a.idx) * 0.025;
        }

        // Update kepulan asap 3D saat merokok di kafe
        m3.smokePuffs.forEach((pf, k) => {
          const activeSmoke = a.smoking && !moving && onCurFloor;
          pf.visible = activeSmoke;
          if (activeSmoke) {
            const prog = ((t * 0.00055 + k * 0.25 + a.idx * 0.17) % 1);
            pf.position.set(
              wx + 0.32 + Math.sin(t * 0.003 + k) * 0.18,
              floorBase + 1.62 + prog * 1.25,
              wz + 0.35 + prog * 0.28
            );
            const sc = 0.5 + prog * 1.4;
            pf.scale.set(sc, sc, sc);
            pf.material.opacity = (1 - prog) * 0.45;
          }
        });

        a.ring.visible = !!(a.busy && onCurFloor);
        if (a.busy && onCurFloor) {
          const s = 1 + Math.sin(t / 220) * 0.08;
          a.ring.scale.set(s, s, 1);
          a.ring.position.set(wx, floorBase + 0.05, wz);
        }
      });

      // Nyalakan layar PS & PC Gaming saat ada karakter yang sedang bermain
      if (this._gamingScreens && this._gamingScreens.length) {
        const playingSet = new Set();
        chars.forEach(c => {
          if (c.gamingRig && !c.busy && !c.praying && !c.sleeping) {
            playingSet.add(c.gamingRig);
          } else {
            c.gamingRig = null;
          }
        });
        this._gamingScreens.forEach(sc => {
          const active = playingSet.has(sc.rig);
          const pulse = active ? (1.15 + 0.35 * Math.sin(t * 0.008)) : 0;
          sc.mat.emissiveIntensity += (pulse - sc.mat.emissiveIntensity) * 0.14;
        });
      }

      this.renderer.render(this.scene, this.camera);
      this._drawOverlay();
    }
  }

  window.OfficeEngine = OfficeEngine;
})();

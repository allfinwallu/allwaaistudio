/* officeEngine.js v7.2 (+ rapat tim AI di Ruang Diskusi Lt.1) | v7.1 - Lt.1 lebih sering dikunjungi, kegiatan Lt.2 berbobot (karpet dibatasi) | karakter menyebar antar lantai, balkon merokok Lt.2, kota kecil di sekitar kantor: ruko & rumah menyambung, gedung di seberang jalan, taman + lapangan di belakang, pejalan kaki & lalu lintas hidup */
(() => {
  const GW = 64, GH = 36;
  const WORLD_W = 32, WORLD_D = 18;
  const toX = nx => (nx - 0.5) * WORLD_W;
  const toZ = ny => (ny - 0.5) * WORLD_D;

  const FLOOR2_Y = 3.85;
  const STAIR_BOTTOM = { x: 0.285, y: 0.505, floor: 1 };
  const STAIR_TOP    = { x: 0.285, y: 0.455, floor: 2 };

  // Pintu Mushola di tembok timur (celah y 0.68-0.765, menghadap lorong kolam)
  const MDOOR = [0.68, 0.765];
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
    [0.655, 0.545, 0.675, 0.89], [0.855, 0.545, 0.875, MDOOR[0]], [0.855, MDOOR[1], 0.875, 0.89],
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

  // ---- Kamar tidur Lantai 2: Cewek (kiri) & Cowok (kanan), disekat tembok ----
  // Ranjang memanjang ke arah x (kepala di dinding), panjang 2.3 & lebar 1.2 satuan dunia
  const BED_L = 2.3 / WORLD_W / 2, BED_D = 1.2 / WORLD_D / 2;
  const BEDS_F = [
    { x: 0.108, y: 0.695, head: 'w' }, { x: 0.234, y: 0.695, head: 'e' },
    { x: 0.108, y: 0.810, head: 'w' }, { x: 0.234, y: 0.810, head: 'e' }
  ].map(b => ({ ...b, floor: 2 }));
  const BEDS_M = [
    { x: 0.326, y: 0.670, head: 'w' }, { x: 0.505, y: 0.670, head: 'e' },
    { x: 0.326, y: 0.753, head: 'w' }, { x: 0.505, y: 0.753, head: 'e' },
    { x: 0.326, y: 0.836, head: 'w' }, { x: 0.505, y: 0.836, head: 'e' }
  ].map(b => ({ ...b, floor: 2 }));
  // Kafe Lt.2 dipindah ke area utara: 4 meja (masing-masing 2 bangku) + 3 bangku bar
  const CAFE_TABLES = [[0.645, 0.335], [0.775, 0.335], [0.645, 0.430], [0.775, 0.430]];
  const BED_QUILTS_F = ['#f9a8d4', '#c4b5fd', '#fda4af', '#86efac'];
  const BED_QUILTS_M = ['#60a5fa', '#34d399', '#fbbf24', '#a78bfa', '#38bdf8', '#f97316'];
  // Pintu kamar (celah di dinding utara, y 0.555-0.570)
  const DOOR_F = [0.143, 0.190], DOOR_M = [0.392, 0.440];
  const ROOM_WALL_Y = [0.620, 0.635]; // di bawah lorong yang mengitari lubang tangga (y 0.55-0.62)

  // Peta halangan Lantai 2 (dipakai pencari jalan agar karakter tidak menembus tembok/meja/ranjang)
  const BAL = { x1: 0.575, x2: 0.845, y1: 0.885, y2: 0.990, doorX1: 0.680, doorX2: 0.745 };
  const BALCONY_BLOCKS = [
    [0.558, 0.880, BAL.doorX1, 0.890], [BAL.doorX2, 0.880, 0.852, 0.890],   // tembok depan kafe (celah = pintu balkon)
    [0.575, 0.978, 0.845, 1.0],                                              // pagar selatan
    [0.572, 0.897, 0.583, 1.0], [0.837, 0.897, 0.848, 1.0],                  // pagar sisi barat & timur
    [0.660, 0.948, 0.672, 0.962], [0.760, 0.948, 0.772, 0.962],              // tiang asbak
    [0.594, 0.953, 0.610, 0.976], [0.812, 0.953, 0.828, 0.976]               // pot tanaman
  ];
  const BLOCKS2 = [
    [0, 0, 1, 0.15], [0, 0.885, 0.558, 1], [0.852, 0.885, 1, 1], [0, 0, 0.072, 1], [0.868, 0, 1, 1],
    [0.268, 0.42, 0.306, 0.55],                                   // lubang tangga
    [0.252, 0.15, 0.264, 0.34], [0.252, 0.41, 0.264, 0.44],       // sekat Dubbing & Rekaman
    [0.285, 0.15, 0.298, 0.43],
    [0.545, 0.15, 0.558, 0.45], [0.545, 0.55, 0.558, 0.88],
    [0.085, 0.17, 0.240, 0.19], [0.145, 0.22, 0.225, 0.27],       // Dubbing
    [0.325, 0.20, 0.405, 0.26], [0.425, 0.20, 0.505, 0.26],       // meja naskah
    [0.585, 0.185, 0.835, 0.232],                                 // konter/bar kafe (utara)
    [0.600, 0.655, 0.650, 0.680], [0.612, 0.695, 0.638, 0.718],   // PS
    [0.681, 0.655, 0.749, 0.685], [0.771, 0.655, 0.839, 0.685],   // meja PC
    [0.700, 0.695, 0.730, 0.718], [0.790, 0.695, 0.820, 0.718],   // kursi PC
    // dinding kamar: utara (dengan pintu) + sekat tengah
    [0.072, ROOM_WALL_Y[0], DOOR_F[0], ROOM_WALL_Y[1]], [DOOR_F[1], ROOM_WALL_Y[0], 0.286, ROOM_WALL_Y[1]],
    [0.286, ROOM_WALL_Y[0], DOOR_M[0], ROOM_WALL_Y[1]], [DOOR_M[1], ROOM_WALL_Y[0], 0.545, ROOM_WALL_Y[1]],
    [0.272, ROOM_WALL_Y[0], 0.286, 0.885]
  ];
  // Balkon merokok (depan kafe Lt.2): tembok depan berpintu kaca, pagar sisi/selatan, asbak & pot
  BALCONY_BLOCKS.forEach(b => BLOCKS2.push(b));
  BEDS_F.concat(BEDS_M).forEach(b => BLOCKS2.push([b.x - BED_L, b.y - BED_D, b.x + BED_L, b.y + BED_D]));
  CAFE_TABLES.forEach(([tx, ty]) => BLOCKS2.push([tx - 0.020, ty - 0.024, tx + 0.020, ty + 0.024]));
  const GRID2 = new Uint8Array(GW * GH);
  BLOCKS2.forEach(([x1, y1, x2, y2]) => {
    const gx1 = Math.max(0, Math.floor(x1 * GW)), gy1 = Math.max(0, Math.floor(y1 * GH));
    const gx2 = Math.min(GW - 1, Math.ceil(x2 * GW) - 1), gy2 = Math.min(GH - 1, Math.ceil(y2 * GH) - 1);
    for (let y = gy1; y <= gy2; y++) for (let x = gx1; x <= gx2; x++) GRID2[y * GW + x] = 1;
  });
  const STAIR_LAND2 = { x: 0.325, y: 0.50 }; // titik turun dari tangga di Lantai 2 (koridor, sebelah lubang tangga)

  const isWalkable = (gx, gy, G = GRID) => gx >= 0 && gx < GW && gy >= 0 && gy < GH && G[gy * GW + gx] === 0;
  function nearestWalkable(gx, gy, G = GRID) {
    if (isWalkable(gx, gy, G)) return [gx, gy];
    for (let r = 1; r <= 6; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++)
          if ((Math.abs(dx) === r || Math.abs(dy) === r) && isWalkable(gx + dx, gy + dy, G)) return [gx + dx, gy + dy];
    return [Math.max(0, Math.min(GW - 1, gx)), Math.max(0, Math.min(GH - 1, gy))];
  }

  function findPath(x1, y1, x2, y2, G = GRID) {
    const [sx, sy] = nearestWalkable(Math.floor(x1 * GW), Math.floor(y1 * GH), G);
    const [ex, ey] = nearestWalkable(Math.floor(x2 * GW), Math.floor(y2 * GH), G);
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
        if (!isWalkable(nx, ny, G)) continue;
        if (dx !== 0 && dy !== 0 && (!isWalkable(cx + dx, cy, G) || !isWalkable(cx, cy + dy, G))) continue;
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

  // Kursi kafe: posisi + arah hadap (yaw) saat duduk
  const F2_CAFE_SPOTS = [];
  CAFE_TABLES.forEach(([tx, ty]) => {
    F2_CAFE_SPOTS.push({ x: tx - 0.038, y: ty, floor: 2, yaw: Math.PI / 2 });
    F2_CAFE_SPOTS.push({ x: tx + 0.038, y: ty, floor: 2, yaw: -Math.PI / 2 });
  });
  [0.625, 0.710, 0.795].forEach(bx => F2_CAFE_SPOTS.push({ x: bx, y: 0.262, floor: 2, yaw: Math.PI }));
  // Hanya mereka yang boleh merokok
  const SMOKERS = new Set(['ikhsan', 'sarmain', 'bima', 'allfin']);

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

  // Titik merokok di BALKON terbuka depan Kafe Lantai 2 (asap tidak masuk ke dalam ruangan)
  const F2_SMOKE_SPOTS = [
    { x: 0.625, y: 0.940, floor: 2 },
    { x: 0.800, y: 0.940, floor: 2 }
  ];

  // Ranjang dipilih menurut jenis kelamin: cewek di kamar kiri, cowok di kamar kanan
  const FEM_IDS = ['syifa', 'nurma', 'dewi'];
  function bedFor(id) {
    const fem = FEM_IDS.includes(id);
    const list = fem ? BEDS_F : BEDS_M;
    const order = fem ? FEM_IDS : ['allfin', 'rida', 'ayi', 'sarmain', 'ikhsan', 'bima'];
    const k = Math.max(0, order.indexOf(id));
    return list[k % list.length];
  }
  function bedApproach(b) {
    return { x: b.head === 'w' ? b.x + BED_L + 0.02 : b.x - BED_L - 0.02, y: b.y, floor: 2 };
  }

  const CAST = {
    allfin:  { n: 'Allfin',  col: '#2f6fed', hr: '#1e1e26', acc: 'tie',     dot: '#16a34a', w: [0.740, 0.315] },
    rida:    { n: 'Rida',    col: '#f59e0b', hr: '#4a2c18', acc: 'glasses', dot: '#16a34a', w: [0.875, 0.315] },
    sarmain: { n: 'Sarmain', col: '#8b5cf6', hr: '#5a3a1a', acc: 'beret',   dot: '#ef4444', w: [0.245, 0.375] },
    syifa:   { n: 'Syifa',   col: '#ec4899', hr: '#3b2314', acc: 'headset', dot: '#16a34a', hj: 1, f: 1, w: [0.195, 0.245] },
    ayi:     { n: 'Ayi',     col: '#16a34a', hr: '#18181b', acc: 'pen',     dot: '#16a34a', w: [0.390, 0.295] },
    ikhsan:  { n: 'Ikhsan',  col: '#0ea5e9', hr: '#1e1e26', acc: 'glasses', dot: '#ef4444', w: [0.382, 0.415] },
    nurma:   { n: 'Nurma',   col: '#e8559b', hr: '#3b2314', acc: 'bag',     dot: '#ef4444', hj: 1, f: 1, w: [0.495, 0.295] },
    dewi:    { n: 'Dewi',    col: '#14b8a6', hr: '#2a1a10', acc: 'glasses', dot: '#16a34a', hj: 1, f: 1, w: [0.595, 0.295] },
    bima:    { n: 'Bima',    col: '#ef4444', hr: '#1e1e26', acc: 'cap',     dot: '#16a34a', w: [0.590, 0.415] }
  };

  /* ====== Mesin pose animasi: tiap frame menghitung pose target, lalu dihaluskan (tidak patah-patah) ====== */
  const PK = ['dx', 'dz', 'rootY', 'bodyY', 'bodyZ', 'bodyRX', 'bodyRZ', 'headRX', 'headRY', 'headRZ',
    'legLX', 'legRX', 'legLZ', 'legRZ', 'armLX', 'armRX', 'armLZ', 'armRZ'];
  const poseZero = () => { const o = {}; PK.forEach(k => { o[k] = 0; }); return o; };
  const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  // Putar badan ke depan dengan pinggul sebagai poros (hipH = tinggi pinggul dari lantai)
  function hipPose(P, th, hipH, hz = 0) {
    P.bodyRX = th;
    P.bodyY = hipH - 0.5 * Math.cos(th);
    P.bodyZ = hz - 0.5 * Math.sin(th);
  }
  // Urutan gerakan sholat (semua jamaah serempak)
  const PRAY_SEQ = [['takbir', 1500], ['qiyam', 2500], ['ruku', 2200], ['itidal', 1600], ['sujud', 2600], ['duduk', 1800], ['sujud', 2600], ['tasyahud', 3200]];
  const PRAY_TOTAL = PRAY_SEQ.reduce((n, p) => n + p[1], 0);
  function prayPhase(t) {
    let m = t % PRAY_TOTAL;
    for (const [n, d] of PRAY_SEQ) { if (m < d) return n; m -= d; }
    return 'qiyam';
  }

  // Rapat tim AI di Ruang Diskusi Lt.1: berdiri mengelilingi meja rapat (urutan: sisi utara dulu supaya wajah menghadap kamera)
  const MEET_CENTER = { x: 0.81, y: 0.312 };
  const MEET_BOARD = { x: 0.815, y: 0.195, fx: 0.815, fy: 0.14 };   // penulis di whiteboard
  const MEET_SPOTS = [
    { x: 0.790, y: 0.245 }, { x: 0.838, y: 0.245 }, { x: 0.742, y: 0.292 }, { x: 0.882, y: 0.292 },
    { x: 0.742, y: 0.338 }, { x: 0.882, y: 0.338 }, { x: 0.790, y: 0.385 }, { x: 0.838, y: 0.385 }
  ];

  // Pose target satu karakter pada waktu t. st = { moving, climbing }
  function computePose(a, t, st) {
    const S = Math.sin, id = a.idx, P = poseZero();
    let yaw = a._yawIdle, rate = 0.13, ring = false, cig = false, cup = false;

    if (a.swimming) {
      ring = true; rate = 0.2; yaw = st.moving ? a._mv : 0.35 * S(t * 0.0006 + id);
      P.bodyY = -0.35 + S(t * 0.004 + id) * 0.06;
      if (st.moving) {
        const sw = S(t * 0.009 + id);
        P.armLX = -2.2 + sw * 0.8; P.armRX = -2.2 - sw * 0.8;
        P.legLX = sw * 0.5; P.legRX = -sw * 0.5;
      } else {
        const drink = S(t * 0.0011 + id * 2.1) > 0.25; a._drinking = drink;
        P.armLX = -0.8 + S(t * 0.006 + id) * 0.35;
        P.armRX = drink ? -2.2 : (-0.8 - S(t * 0.006 + id) * 0.35);
        P.headRX = drink ? -0.25 : 0.05;
        P.legLX = S(t * 0.007 + id) * 0.3; P.legRX = -P.legLX;
      }
    } else if (a.sleeping && !st.moving) {
      // Tidur telentang di ranjang, kepala di bantal; badan dipusatkan di tengah ranjang
      rate = 0.1; yaw = a._bedYaw || 0;
      const br = S(t * 0.0022 + id);
      P.rootY = 0.40;
      P.bodyRX = -Math.PI / 2; P.bodyY = 0.18 + br * 0.012; P.bodyZ = 0.74;
      P.headRZ = (id % 2 ? 0.14 : -0.14) + br * 0.02; P.headRX = 0.05;
      if (id % 2) { P.armRX = -1.25; P.armRZ = -0.75; P.armLZ = -0.1; }   // satu tangan di perut
      else { P.armLZ = -0.12; P.armRZ = 0.12; }
      P.legLZ = -0.05; P.legRZ = 0.05;
    } else if (a.lounging && !st.moving) {
      // Rebahan santai di karpet, tangan di belakang kepala, satu lutut ditekuk
      rate = 0.12; yaw = 0;
      P.bodyRX = -Math.PI / 2.25; P.bodyY = 0.32 + S(t * 0.0025 + id) * 0.015; P.bodyZ = 0.22;
      P.armLX = -2.7; P.armRX = -2.7; P.armLZ = -0.5; P.armRZ = 0.5;
      P.legLX = -0.5 + S(t * 0.0018 + id) * 0.08; P.legRX = 0.1;
      P.headRX = 0.1;
    } else if (a.smoking && !st.moving) {
      cig = true; yaw = 0.6;
      const puff = (S(t * 0.0024 + id * 1.7) + 1) * 0.5;
      P.armRX = -0.35 - puff * 1.45; P.armRZ = -0.15 - puff * 0.35;
      P.armLX = -1.0; P.armLZ = 0.7;                 // tangan kiri menopang siku
      P.headRX = puff * 0.14; P.bodyRZ = 0.04; P.bodyY = S(t * 0.003 + id) * 0.015;
    } else if (a.preaching && !st.moving) {
      yaw = 0; rate = 0.18;
      P.armRX = -1.3 + S(t * 0.005) * 0.35; P.armRZ = 0.2;
      P.armLX = -0.8 + S(t * 0.0042 + 1) * 0.3; P.armLZ = -0.2;
      P.headRY = S(t * 0.003) * 0.25; P.headRX = S(t * 0.0023) * 0.05;
      P.bodyY = S(t * 0.003) * 0.02;
    } else if (a.praying && !st.moving) {
      yaw = Math.PI; rate = 0.12;                    // menghadap kiblat (mihrab di sisi utara)
      const ph = prayPhase(t);
      if (ph === 'takbir') { P.armLX = -2.6; P.armRX = -2.6; P.armLZ = -0.2; P.armRZ = 0.2; }
      else if (ph === 'qiyam') { P.armLX = -1.0; P.armRX = -1.0; P.armLZ = 0.85; P.armRZ = -0.85; P.headRX = 0.18; }
      else if (ph === 'ruku') {
        hipPose(P, 1.45, 0.5); P.legLX = P.legRX = -1.45;
        P.armLX = P.armRX = -1.65; P.armLZ = -0.05; P.armRZ = 0.05; P.headRX = -0.6;
      } else if (ph === 'itidal') { P.armLZ = -0.06; P.armRZ = 0.06; P.headRX = 0.05; }
      else if (ph === 'sujud') {
        hipPose(P, 1.5, 0.26, -0.05); P.legLX = P.legRX = -0.05;
        P.armLX = P.armRX = -2.4; P.armLZ = -0.12; P.armRZ = 0.12;
      } else {                                       // duduk / tasyahud
        hipPose(P, 0.05, 0.30); P.legLX = P.legRX = 1.35;
        P.armLX = -0.65; P.armRX = -0.65; P.armLZ = 0.05; P.armRZ = -0.05; P.headRX = 0.12;
        if (ph === 'tasyahud') { P.armRX = -1.25 + S(t * 0.006) * 0.05; P.armRZ = -0.1; }
      }
    } else if (st.moving) {
      // Jalan: menghadap arah jalan, ayunan tangan-kaki berlawanan, badan sedikit condong
      rate = 0.3; yaw = a._mv;
      const step = S(t * (st.climbing ? 0.016 : 0.013) + id), amp = st.climbing ? 0.95 : 0.65;
      P.legLX = step * amp; P.legRX = -step * amp;
      P.armLX = -step * 0.55; P.armRX = step * 0.55;
      P.armLZ = -0.06; P.armRZ = 0.06;
      P.bodyY = Math.abs(step) * 0.07; P.bodyRX = st.climbing ? 0.18 : 0.06; P.bodyRZ = step * 0.03;
      P.headRY = -step * 0.06;
    } else if (a.floor === 2 && a._seatIdx !== undefined && !a.busy && !a.gamingRig &&
      Math.hypot(a.x - F2_CAFE_SPOTS[a._seatIdx].x, a.y - F2_CAFE_SPOTS[a._seatIdx].y) < 0.015) {
      // Duduk di bangku kafe, menyeruput kopi sambil melihat sekeliling
      rate = 0.16; yaw = F2_CAFE_SPOTS[a._seatIdx].yaw; cup = true;
      const sip = S(t * 0.0012 + id * 2.0) > 0.55;
      P.bodyY = 0.04; P.bodyRX = 0.06; P.legLX = P.legRX = -1.3;
      P.armLX = -1.0; P.armLZ = 0.15;
      P.armRX = sip ? -2.25 : -1.05; P.armRZ = sip ? -0.2 : -0.12;
      P.headRX = sip ? -0.12 : 0.08; P.headRY = sip ? 0 : S(t * 0.0009 + id) * 0.25;
    } else if (a.gamingRig && !a.busy) {
      // Duduk di kursi/sofa menghadap layar, memegang stik / mouse
      rate = 0.18; yaw = Math.PI; P.dz = -0.32;
      const th = S(t * 0.021 + id);
      P.bodyY = 0.04; P.bodyRX = 0.1 + (S(t * 0.0021 + id) > 0.8 ? 0.1 : 0);
      P.legLX = P.legRX = -1.45;
      P.armLX = -1.15 + th * 0.05; P.armRX = -1.15 - th * 0.05; P.armLZ = 0.12; P.armRZ = -0.12;
      P.headRX = 0.1; P.headRY = S(t * 0.0013 + id) * 0.08;
    } else if (a.meeting && !st.moving) {
      // Rapat tim: berdiri di meja rapat. Pembicara bergestur, pendengar menoleh ke pembicara dan mengangguk
      const M = a.meeting, talking = !!a.txt, heat = !!M.heat;
      const tg = M.look || { x: M.fx, y: M.fy };
      rate = talking ? 0.24 : 0.18;
      yaw = Math.atan2((tg.x - a.x) * WORLD_W, (tg.y - a.y) * WORLD_D);
      if (M.board && !talking) {
        // menulis di whiteboard
        yaw = Math.PI; P.bodyRX = 0.05; P.headRX = -0.12; P.headRY = S(t * 0.003 + id) * 0.1;
        P.armRX = -2.35 + S(t * 0.007 + id) * 0.22; P.armRZ = -0.18; P.armLX = -0.3; P.armLZ = 0.1;
      } else if (talking) {
        const k = heat ? 1.6 : 1;
        P.armRX = (heat ? -1.9 : -1.15) + S(t * 0.009 + id) * 0.5 * k; P.armRZ = -0.3 + S(t * 0.007 + id) * 0.2 * k;
        P.armLX = -0.85 + S(t * 0.0075 + id + 1) * 0.4 * k; P.armLZ = 0.25;
        P.headRX = 0.05 + S(t * 0.013) * 0.07; P.headRY = S(t * 0.004 + id) * 0.16;
        P.bodyRX = heat ? 0.14 : 0.06; P.bodyY = S(t * 0.011 + id) * 0.022 * k; P.bodyRZ = heat ? S(t * 0.006 + id) * 0.05 : 0;
      } else {
        const v = Math.floor(t / 5200 + id * 1.7) % 3;
        P.bodyRX = 0.08; P.headRX = 0.06 + Math.max(0, S(t * 0.0055 + id * 2.3)) * 0.14;   // mengangguk
        P.bodyY = S(t * 0.003 + id) * 0.015;
        if (v === 0) { P.armLX = -1.0; P.armRX = -1.0; P.armLZ = 0.12; P.armRZ = -0.12; }                        // tangan di meja
        else if (v === 1) { P.armLX = -1.05; P.armRX = -1.05; P.armLZ = 0.85; P.armRZ = -0.85; }                  // tangan dilipat
        else { P.armRX = -2.0; P.armRZ = -0.5; P.armLX = -0.4; P.headRX = 0.12; }                                // memegang dagu
      }
    } else if (a.busy) {
      // Bekerja: mengetik, mengangguk, sesekali melirik
      rate = 0.22; yaw = Math.PI;
      if (a.floor === 1 && a.x > 0.70 && a.y < 0.44) yaw = Math.atan2((0.81 - a.x) * WORLD_W, (0.31 - a.y) * WORLD_D);
      const sw = S(t * 0.011 + id);
      P.armLX = -0.95 + sw * 0.2; P.armRX = -0.95 - sw * 0.2; P.armLZ = 0.12; P.armRZ = -0.12;
      P.bodyRX = 0.12; P.headRX = 0.1 + S(t * 0.0017 + id * 1.3) * 0.06; P.headRY = S(t * 0.0009 + id) * 0.12;
      if (a.txt) P.headRX += S(t * 0.014) * 0.04;
    } else {
      // Diam santai: napas, melihat-lihat, gaya tangan berganti-ganti
      rate = 0.12;
      const v = Math.floor(t / 6500 + id * 1.7) % 5;
      P.bodyY = S(t * 0.003 + id) * 0.025; P.bodyRZ = S(t * 0.0012 + id) * 0.025;
      P.headRY = S(t * 0.0007 + id * 1.9) * 0.45; P.headRX = S(t * 0.0011 + id) * 0.05;
      P.armLX = S(t * 0.0016 + id) * 0.06; P.armRX = -S(t * 0.0016 + id) * 0.06;
      P.armLZ = -0.07; P.armRZ = 0.07;
      if (v === 2) { P.armLX = -1.05; P.armRX = -1.05; P.armLZ = 0.85; P.armRZ = -0.85; }            // tangan dilipat
      else if (v === 3) { P.armRX = -2.0; P.armRZ = -0.5; P.headRX = 0.12; }                          // memegang dagu
      else if (v === 4) { P.armRX = -1.4; P.armLX = -1.2; P.armLZ = 0.3; P.armRZ = -0.3; P.headRX = 0.3; } // melihat ponsel
    }
    return { p: P, yaw, rate, ring, cig, cup };
  }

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

  // ===== Tekstur fasad bangunan sekitar kantor (ruko / rumah / gedung) =====
  function makeNbrTex(kind, wU, hU, o = {}) {
    const px = kind === 'gedung' ? 26 : 52;
    const tU = kind === 'gedung' ? 3.2 : wU, tV = kind === 'gedung' ? 3.2 : hU;   // gedung: satu ubin jendela yang diulang
    const c = document.createElement('canvas');
    c.width = Math.max(32, Math.round(tU * px)); c.height = Math.max(32, Math.round(tV * px));
    const g = c.getContext('2d'), W = c.width, H = c.height;
    const fl = o.floors || 2, fh = H / fl;
    g.fillStyle = o.wall || '#e7d9c4'; g.fillRect(0, 0, W, H);
    if (kind === 'ruko') {
      // lantai dasar: rolling door + pintu samping
      const gh = fh * 0.86;
      g.fillStyle = o.shutter || '#cbd5e1'; g.fillRect(W * 0.08, H - gh, W * 0.62, gh - 3);
      g.strokeStyle = 'rgba(0,0,0,0.20)'; g.lineWidth = 1;
      for (let y = H - gh; y < H - 3; y += 6) { g.beginPath(); g.moveTo(W * 0.08, y); g.lineTo(W * 0.70, y); g.stroke(); }
      g.fillStyle = '#475569'; g.fillRect(W * 0.08, H - gh - 3, W * 0.62, 3);
      g.fillStyle = o.door || '#7c5a3a'; g.fillRect(W * 0.77, H - gh, W * 0.15, gh - 3);
      g.fillStyle = '#fbbf24'; g.fillRect(W * 0.78, H - gh * 0.45, 3, 6);
      // lantai atas: jendela lebar + railing balkon kecil
      for (let f = 1; f < fl; f++) {
        const y0 = H - (f + 1) * fh;
        g.fillStyle = '#334155'; g.fillRect(W * 0.12, y0 + fh * 0.16, W * 0.76, fh * 0.50);
        g.fillStyle = '#9bd4f5'; g.fillRect(W * 0.12 + 3, y0 + fh * 0.16 + 3, W * 0.76 - 6, fh * 0.50 - 6);
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(W * 0.16, y0 + fh * 0.20, W * 0.14, fh * 0.42);
        g.fillStyle = '#334155'; g.fillRect(W * 0.5 - 1.5, y0 + fh * 0.16, 3, fh * 0.50);
        g.fillStyle = o.accent || '#f59e0b'; g.fillRect(W * 0.07, y0 + fh * 0.72, W * 0.86, 4);
        for (let x = W * 0.09; x < W * 0.92; x += 8) g.fillRect(x, y0 + fh * 0.72, 2, fh * 0.20);
      }
      for (let f = 1; f < fl; f++) { g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(0, H - f * fh - 3, W, 5); }
    } else if (kind === 'rumah') {
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, H - 14, W, 14);                  // plint bawah
      g.fillStyle = o.door || '#6b4423'; g.fillRect(W * 0.12, H * 0.34, W * 0.20, H * 0.66 - 14);
      g.fillStyle = '#fde68a'; g.fillRect(W * 0.15, H * 0.38, W * 0.14, H * 0.14);
      g.fillStyle = '#fbbf24'; g.fillRect(W * 0.28, H * 0.66, 3, 6);
      [0.46, 0.72].forEach(wx => {
        g.fillStyle = '#ffffff'; g.fillRect(W * wx - 2, H * 0.30 - 2, W * 0.20 + 4, H * 0.34 + 4);
        g.fillStyle = '#9bd4f5'; g.fillRect(W * wx, H * 0.30, W * 0.20, H * 0.34);
        g.fillStyle = '#ffffff'; g.fillRect(W * wx + W * 0.10 - 1, H * 0.30, 2, H * 0.34);
        g.fillStyle = o.curtain || '#fca5a5'; g.fillRect(W * wx, H * 0.30, W * 0.04, H * 0.34);
        g.fillStyle = '#94a3b8'; g.fillRect(W * wx - 4, H * 0.64 + 2, W * 0.20 + 8, 4);
      });
    } else {
      // gedung: ubin jendela kaca (diulang)
      g.fillStyle = '#94a3b8'; g.fillRect(0, 0, W, H);
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#bfe6fb'); gr.addColorStop(1, '#6fb7e6');
      g.fillStyle = gr; g.fillRect(3, 3, W - 6, H - 6);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(3, H - 3); g.lineTo(W * 0.55, 3); g.lineTo(W * 0.8, 3); g.lineTo(W * 0.28, H - 3); g.fill();
      g.fillStyle = '#64748b'; g.fillRect(W / 2 - 1, 3, 2, H - 6);
    }
    const tx = new THREE.CanvasTexture(c);
    tx.anisotropy = 4;
    if (kind === 'gedung') { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(Math.max(1, wU / 3.2), Math.max(1, hU / 3.2)); }
    return tx;
  }

  function makeShopSignTex(text, bg, fg = '#ffffff') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 256, 64);
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3; g.strokeRect(4, 4, 248, 56);
    g.fillStyle = fg; g.font = '900 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 128, 34);
    return new THREE.CanvasTexture(c);
  }

  function makeCourtTex() {
    const c = document.createElement('canvas'); c.width = 320; c.height = 200;
    const g = c.getContext('2d');
    g.fillStyle = '#2563eb'; g.fillRect(0, 0, 320, 200);
    g.fillStyle = '#1d4ed8'; g.fillRect(20, 20, 280, 160);
    g.strokeStyle = '#ffffff'; g.lineWidth = 4;
    g.strokeRect(20, 20, 280, 160);
    g.beginPath(); g.moveTo(160, 20); g.lineTo(160, 180); g.stroke();
    g.beginPath(); g.arc(160, 100, 28, 0, Math.PI * 2); g.stroke();
    g.strokeRect(20, 60, 44, 80); g.strokeRect(256, 60, 44, 80);
    return new THREE.CanvasTexture(c);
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
      sky: '#d7f0ff', skyTop: '#8ecbff', disc: '#fff0c8', cloud: '#fff8ee', hemiSky: '#fff4e0', hemiGnd: '#b7cbbd', hemiInt: 0.55,
      sunCol: '#ffe0a8', sunInt: 0.46, sunPos: [22, 20, 14], indoorInt: 0.12, night: 0
    },
    day: {
      sky: '#cfe4f8', skyTop: '#6aaeee', disc: '#fff3c4', cloud: '#ffffff', hemiSky: '#f6f4ec', hemiGnd: '#b9c6d8', hemiInt: 0.52,
      sunCol: '#fff0d6', sunInt: 0.46, sunPos: [16, 28, 18], indoorInt: 0.0, night: 0
    },
    sunset: {
      sky: '#f6b88e', skyTop: '#6c7fc4', disc: '#ffb36b', cloud: '#ffd2b0', hemiSky: '#ffdfba', hemiGnd: '#6b4c5e', hemiInt: 0.58,
      sunCol: '#ff8c42', sunInt: 0.52, sunPos: [-22, 13, 18], indoorInt: 0.55, night: 0.45
    },
    night: {
      sky: '#0f172a', skyTop: '#050913', disc: '#e8eeff', cloud: '#3b4766', hemiSky: '#3b5284', hemiGnd: '#111827', hemiInt: 0.44,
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
    { t: 'Kafe Luas Lt.2',    x: 0.71, y: 0.52, floor: 2 },
    { t: 'Gaming & Santai',   x: 0.71, y: 0.84, floor: 2 },
    { t: 'Balkon Merokok',    x: 0.71, y: 0.968, floor: 2 },
    { t: 'Kamar Cewek', x: 0.17, y: 0.92, floor: 2 },
    { t: 'Kamar Cowok', x: 0.415, y: 0.92, floor: 2 }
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
      this.scene.fog = new T.Fog('#cfe4f8', 52, 128);

      // ===== Skybox: kubah langit gradasi + matahari/bulan + awan kotak melayang =====
      this._skyMat = new T.ShaderMaterial({
        uniforms: { topC: { value: new T.Color('#6aaeee') }, botC: { value: new T.Color('#cfe4f8') } },
        vertexShader: 'varying float vH; void main(){ vH = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 topC; uniform vec3 botC; varying float vH; void main(){ float h = clamp(vH, 0.0, 1.0); gl_FragColor = vec4(mix(botC, topC, pow(h, 0.6)), 1.0); }',
        side: T.BackSide, depthWrite: false, fog: false
      });
      this._skyDome = new T.Mesh(new T.SphereGeometry(150, 24, 14), this._skyMat);
      this._skyDome.frustumCulled = false; this._skyDome.renderOrder = -10;
      this.scene.add(this._skyDome);
      this._sunDisc = new T.Mesh(new T.SphereGeometry(6, 14, 10), new T.MeshBasicMaterial({ color: '#fff3c4', fog: false, depthWrite: false }));
      this._sunDisc.frustumCulled = false; this._sunDisc.renderOrder = -9;
      this.scene.add(this._sunDisc);
      this._cloudMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, fog: false });
      this._clouds = [];
      for (let i = 0; i < 14; i++) {
        const g = new T.Group();
        const w = 5 + (i % 4) * 1.6;
        [[0, 0, 0, w, 1.5, 3.2], [-w * 0.28, 0.9, 0.2, w * 0.5, 1.4, 2.6], [w * 0.2, 1.0, -0.2, w * 0.45, 1.6, 2.4]].forEach(([x, y, z, bw, bh, bd]) => {
          const b = new T.Mesh(new T.BoxGeometry(bw, bh, bd), this._cloudMat);
          b.position.set(x, y, z); g.add(b);
        });
        const back = i % 2 === 0;
        g.position.set(back ? -60 + ((i * 29) % 120) : (i % 4 === 1 ? -1 : 1) * (40 + (i * 11) % 30),
          15 + (i * 7) % 10, back ? -62 + ((i * 13) % 34) : -30 + ((i * 17) % 60));
        this.scene.add(g);
        this._clouds.push({ g, sp: 0.006 + (i % 5) * 0.002 });
      }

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

      this._hemiLight = new T.HemisphereLight('#f6f4ec', '#b9c6d8', 0.52);
      this.scene.add(this._hemiLight);
      const sun = new T.DirectionalLight('#fff0d6', 0.46);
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

    // Tembok penuh dengan jendela kecil (pengganti sekat kaca). o.wins = titik tengah jendela (koordinat denah),
    // kalau kosong dibuat otomatis; wins: [] = tembok polos tanpa jendela.
    _windowWall(x1, y1, x2, y2, h = 2.6, o = {}) {
      const grp = o.group || this.scene, by = o.baseY || 0;
      const col = o.color || '#efe6d8';
      const alongX = (x2 - x1) * WORLD_W >= (y2 - y1) * WORLD_D;
      const a0 = alongX ? x1 : y1, a1 = alongX ? x2 : y2;
      const unit = alongX ? WORLD_W : WORLD_D;
      const Lw = (a1 - a0) * unit;
      const winW = (o.winW || 0.9) / unit;
      const sill = o.sill || 1.2, top = Math.min(o.top || 1.95, h - 0.25);
      let wins = o.wins;
      if (!wins) {
        wins = [];
        if (Lw >= 1.8) { const n = Math.max(1, Math.round(Lw / 4.5)); for (let i = 0; i < n; i++) wins.push(a0 + (a1 - a0) * (i + 0.5) / n); }
      }
      wins = wins.filter(c => c - winW / 2 > a0 && c + winW / 2 < a1).sort((m, n) => m - n);
      const seg = (s0, e0, hh, yb, color, opt) => {
        if (e0 - s0 <= 1e-4 || hh <= 0.001) return null;
        return alongX ? this._addBoxTo(grp, s0, y1, e0, y2, hh, color, by + yb, opt || {})
                      : this._addBoxTo(grp, x1, s0, x2, e0, hh, color, by + yb, opt || {});
      };
      let cur = a0;
      wins.forEach(c => {
        const ws = c - winW / 2, we = c + winW / 2;
        seg(cur, ws, h, 0, col);                                   // tembok di kiri jendela
        seg(ws, we, sill, 0, col);                                 // bawah jendela
        seg(ws, we, h - top, top, col);                            // atas jendela
        seg(ws, we, top - sill, sill, '#cfeaff', { mat: { transparent: true, opacity: 0.32 }, cast: false, outline: false }); // kaca kecil
        seg(c - 0.03 / unit, c + 0.03 / unit, top - sill, sill, '#3b2516', { cast: false, outline: false }); // kusen tengah
        seg(ws - 0.04 / unit, we + 0.04 / unit, 0.06, sill - 0.06, '#c9b79c', { cast: false, outline: false }); // ambang
        cur = we;
      });
      seg(cur, a1, h, 0, col);
      seg(a0, a1, 0.11, h, '#262335', { cast: false });            // lis atas
    }

    // Pintu berengsel yang membuka otomatis saat ada karakter mendekat
    _addDoor(o) {
      const T = window.THREE;
      const len = o.len, h = o.h || 2.0, th = 0.12;
      const pivot = new T.Group();
      pivot.position.set(o.hx, o.baseY || 0, o.hz);
      const alongX = o.axis === 'x';
      const geo = new T.BoxGeometry(alongX ? len : th, h, alongX ? th : len);
      const leaf = new T.Mesh(geo, new T.MeshLambertMaterial(o.glass ? { color: o.col || '#bfe3f5', transparent: true, opacity: 0.5 } : { color: o.col || '#a9714b' }));
      leaf.position.set(alongX ? len / 2 : 0, h / 2, alongX ? 0 : len / 2);
      leaf.castShadow = true;
      leaf.add(new T.LineSegments(new T.EdgesGeometry(geo), this._outlineMat));
      const knobMat = new T.MeshLambertMaterial({ color: '#fbbf24' });
      [-1, 1].forEach(sd => {
        const kn = new T.Mesh(new T.BoxGeometry(0.10, 0.10, 0.10), knobMat);
        kn.position.set(alongX ? len * 0.38 : sd * 0.09, -h * 0.02, alongX ? sd * 0.09 : len * 0.38);
        leaf.add(kn);
      });
      pivot.add(leaf);
      o.group.add(pivot);
      (this._doors = this._doors || []).push({
        pivot, floor: o.floor, openAng: o.openAng, t: 0, r: Math.max(1.5, len * 0.9),
        cx: o.hx + (alongX ? len / 2 : 0), cz: o.hz + (alongX ? 0 : len / 2)
      });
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
        [-18.5, 10.5, 1.1], [19.0, 10.5, 1.05], [-27.5, 10.2, 1.0], [27.8, 10.4, 1.1],
        [-11.5, 11.2, 0.9], [10.5, 11.5, 1.0]
      ].forEach(([x, z, s]) => this._tree(x, z, s));

      [
        [-6.0, 9.5, 0.9], [6.0, 9.5, 0.85], [-16.0, 9.6, 0.9], [17.0, 9.8, 0.9]
      ].forEach(([x, z, s]) => this._bush(x, z, s));

      [[-3.2, 9.2], [3.2, 9.2], [-24.5, 9.0], [24.5, 9.0]].forEach(([x, z]) => this._lampPost(x, z));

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

      this._buildNeighbors();
    }

    // ===== Bangunan sekitar: ruko (barat), rumah + gedung kecil (timur), gedung bertingkat (utara) =====
    // Semuanya menempel/menyambung dengan tembok kantor sehingga membentuk satu blok kota.
    _buildNeighbors() {
      const T = window.THREE;
      const G0 = -0.45;                        // permukaan tanah (sama dengan alas kantor)
      const lam = c => new T.MeshLambertMaterial({ color: c });
      const faces = (side, front, roof) => [side, side, roof, side, front, side];   // +x, -x, +y, -y, +z (depan/selatan), -z
      const wbox = (x1, z1, x2, z2, hTop, mats, yBase = G0, outline = true) => {
        const h = hTop - yBase;
        const geo = new T.BoxGeometry(x2 - x1, h, z2 - z1);
        const m = new T.Mesh(geo, mats);
        m.position.set((x1 + x2) / 2, yBase + h / 2, (z1 + z2) / 2);
        if (outline) m.add(new T.LineSegments(new T.EdgesGeometry(geo), this._outlineMat));
        this.scene.add(m);
        return m;
      };
      const FRONT = 7.30;                      // garis depan kantor (z)
      const BACK = -6.84;                      // dinding belakang kantor (z)
      const WX = -14.4, EX = 15.8;             // dinding barat kantor & pagar kolam (timur)

      // trotoar di depan deretan bangunan sekitar
      [[-26.4, WX], [EX, 26.4]].forEach(([a, b]) => {
        const sw = new T.Mesh(new T.BoxGeometry(b - a, 0.08, 1.7), lam('#d6cdc0'));
        sw.position.set((a + b) / 2, -0.42, FRONT + 0.85);
        sw.receiveShadow = true;
        this.scene.add(sw);
      });

      // ---- BARAT: 4 ruko menyambung ke dinding barat kantor (2-3 lantai) ----
      const RUKO = [
        { x1: -26.4, x2: -23.4, floors: 2, wall: '#f4e3c3', accent: '#ef4444', sign: ['FOTOKOPI', '#0f766e'] },
        { x1: -23.4, x2: -20.4, floors: 3, wall: '#dbeafe', accent: '#2563eb', sign: ['APOTEK', '#16a34a'] },
        { x1: -20.4, x2: -17.4, floors: 2, wall: '#fde2e4', accent: '#db2777', sign: ['WARUNG KOPI', '#92400e'] },
        { x1: -17.4, x2: WX,    floors: 3, wall: '#e9d5ff', accent: '#7c3aed', sign: ['LAUNDRY', '#0284c7'] }
      ];
      RUKO.forEach((r, i) => {
        const top = 3.6 * r.floors;            // tinggi atap (dari permukaan lantai kantor)
        const H = top - G0;
        const tex = makeNbrTex('ruko', r.x2 - r.x1, H, { floors: r.floors, wall: r.wall, accent: r.accent });
        const side = lam(shadeHex(r.wall, -14));
        wbox(r.x1, BACK, r.x2, FRONT, top, faces(side, new T.MeshLambertMaterial({ map: tex }), lam('#b8b2a7')));
        wbox(r.x1 - 0.04, BACK, r.x2 + 0.04, FRONT + 0.06, top + 0.34, lam(r.accent), top, false);   // lis atap
        // papan nama toko di atas rolling door
        const sign = new T.Mesh(new T.BoxGeometry(2.5, 0.5, 0.16), new T.MeshLambertMaterial({ map: makeShopSignTex(r.sign[0], r.sign[1]) }));
        sign.position.set((r.x1 + r.x2) / 2 - 0.25, G0 + (H / r.floors) * 0.93 + 0.1, FRONT + 0.1);
        this.scene.add(sign);
        if (i === 1) {                          // tandon air di atap
          const tank = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 1.3, 12), lam('#3b82f6'));
          tank.position.set((r.x1 + r.x2) / 2, top + 0.34 + 0.65 + 0.5, FRONT - 2.0);
          this.scene.add(tank);
          [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([dx, dz]) => {
            const leg = new T.Mesh(new T.BoxGeometry(0.1, 0.5, 0.1), lam('#475569'));
            leg.position.set((r.x1 + r.x2) / 2 + dx, top + 0.34 + 0.25, FRONT - 2.0 + dz);
            this.scene.add(leg);
          });
        }
      });

      // ---- TIMUR: 2 rumah beratap limasan (menyambung ke pagar kolam) + gedung kecil di belakangnya ----
      const HOUSES = [
        { x1: EX,   x2: 21.1, wall: '#fde8c8', roof: '#c2603a', door: '#6b4423', curtain: '#fca5a5' },
        { x1: 21.1, x2: 26.4, wall: '#d9f0e1', roof: '#b45309', door: '#3d7a49', curtain: '#93c5fd' }
      ];
      const HOUSE_BACK = 0.2, HOUSE_WALL_H = 3.4;
      HOUSES.forEach(h => {
        const tex = makeNbrTex('rumah', h.x2 - h.x1, HOUSE_WALL_H - G0, { wall: h.wall, door: h.door, curtain: h.curtain });
        wbox(h.x1, HOUSE_BACK, h.x2, FRONT, HOUSE_WALL_H, faces(lam(shadeHex(h.wall, -12)), new T.MeshLambertMaterial({ map: tex }), lam(h.roof)));
        const roofGeo = new T.ConeGeometry(Math.SQRT2, 2.0, 4); roofGeo.rotateY(Math.PI / 4);
        const roof = new T.Mesh(roofGeo, lam(h.roof));
        const hw = (h.x2 - h.x1) / 2 + 0.35, hd = (FRONT - HOUSE_BACK) / 2 + 0.45;
        roof.scale.set(hw, 1, hd);
        roof.position.set((h.x1 + h.x2) / 2, HOUSE_WALL_H + 1.0, (HOUSE_BACK + FRONT) / 2 + 0.1);
        this.scene.add(roof);
        // teras: lantai, dua tiang, atap datar kecil
        const cx = (h.x1 + h.x2) / 2;
        const porch = new T.Mesh(new T.BoxGeometry(h.x2 - h.x1 - 0.8, 0.12, 1.1), lam('#d6cdc0'));
        porch.position.set(cx, -0.36, FRONT + 0.55); this.scene.add(porch);
        [-1, 1].forEach(sd => {
          const pil = new T.Mesh(new T.BoxGeometry(0.16, 2.7, 0.16), lam('#f8fafc'));
          pil.position.set(cx + sd * ((h.x2 - h.x1) / 2 - 0.55), 0.9, FRONT + 1.0); this.scene.add(pil);
        });
        const canopy = new T.Mesh(new T.BoxGeometry(h.x2 - h.x1 - 0.5, 0.16, 1.3), lam(h.roof));
        canopy.position.set(cx, 2.3, FRONT + 0.6); this.scene.add(canopy);
        this._bush(cx, FRONT + 1.7, 0.6);
      });
      // gedung kecil (kos/kantor sewa) di belakang rumah, menyambung ke kantor & gedung utara
      {
        const top = 8.4, H = top - G0;
        const tex = makeNbrTex('gedung', 26.4 - EX, H);
        wbox(EX, BACK, 26.4, HOUSE_BACK, top, faces(lam('#cbd5e1'), new T.MeshLambertMaterial({ map: tex }), lam('#9ca3af')));
        wbox(EX - 0.04, BACK, 26.44, HOUSE_BACK + 0.04, top + 0.3, lam('#475569'), top, false);
      }

      // gedung di belakang kantor DIHAPUS: bagian utara jadi taman & lapangan, gedung pindah ke seberang jalan
      this._buildTown();
    }

    // ===== Kota kecil di sekitar kantor: seberang jalan, taman belakang, halte, kendaraan & pejalan kaki =====
    _buildTown() {
      const T = window.THREE;
      const G0 = -0.45;
      const lam = c => new T.MeshLambertMaterial({ color: c });
      const facesN = (side, front, roof) => [side, side, roof, side, side, front];   // sisi depan = utara (-z), menghadap jalan & kantor
      const wbox = (x1, z1, x2, z2, hTop, mats, yBase = G0, outline = true) => {
        const h = hTop - yBase;
        const geo = new T.BoxGeometry(x2 - x1, h, z2 - z1);
        const m = new T.Mesh(geo, mats);
        m.position.set((x1 + x2) / 2, yBase + h / 2, (z1 + z2) / 2);
        if (outline) m.add(new T.LineSegments(new T.EdgesGeometry(geo), this._outlineMat));
        this.scene.add(m);
        return m;
      };
      const flat = (x, z, w, d, col, y = -0.425, h = 0.04) => {
        const m = new T.Mesh(new T.BoxGeometry(w, h, d), typeof col === 'string' ? lam(col) : col);
        m.position.set(x, y, z); m.receiveShadow = true; this.scene.add(m); return m;
      };
      this._peds = [];

      // ---- Trotoar: sisi kantor (depan halaman) & sisi seberang jalan ----
      flat(0, 13.45, 84, 1.0, '#d6cdc0');
      flat(0, 22.15, 84, 1.7, '#d6cdc0');
      // zebra cross di depan kantor
      for (let k = -4; k <= 4; k++) flat(k * 0.72, 17.6, 0.42, 6.0, '#f1f5f9', -0.425, 0.02);

      // ---- SEBERANG JALAN: deretan toko, rumah & gedung (menghadap ke kantor) ----
      const Z1 = 23.0, DEP = 7.0;
      const ROW = [
        { k: 'rumah', x1: -30, x2: -24, wall: '#fde8c8', roof: '#c2603a', door: '#6b4423', curtain: '#fca5a5' },
        { k: 'ruko',  x1: -24, x2: -18, fl: 2, wall: '#fef3c7', accent: '#0ea5e9', sign: ['TOKO ROTI', '#b45309'] },
        { k: 'ruko',  x1: -18, x2: -12, fl: 3, wall: '#e0e7ff', accent: '#4f46e5', sign: ['BARBERSHOP', '#1d4ed8'] },
        { k: 'gedung', x1: -9, x2: 9, top: 12.2, sign: ['BANK NUSANTARA', '#1e3a8a'] },
        { k: 'ruko',  x1: 9,   x2: 15, fl: 1, wall: '#fee2e2', accent: '#dc2626', sign: ['MINIMARKET', '#dc2626'], low: true },
        { k: 'ruko',  x1: 15,  x2: 21, fl: 2, wall: '#ecfccb', accent: '#65a30d', sign: ['KAFE SENJA', '#4d7c0f'] },
        { k: 'ruko',  x1: 21,  x2: 27, fl: 3, wall: '#fce7f3', accent: '#db2777', sign: ['KLINIK SEHAT', '#0e7490'] },
        { k: 'rumah', x1: 27,  x2: 33, wall: '#d9f0e1', roof: '#b45309', door: '#3d7a49', curtain: '#93c5fd' }
      ];
      ROW.forEach(b => {
        const w = b.x2 - b.x1, cx = (b.x1 + b.x2) / 2;
        if (b.k === 'gedung') {
          const H = b.top - G0;
          const tex = makeNbrTex('gedung', w, H);
          wbox(b.x1, Z1, b.x2, Z1 + DEP, b.top, facesN(lam('#cbd5e1'), new T.MeshLambertMaterial({ map: tex }), lam('#9ca3af')));
          wbox(b.x1 - 0.04, Z1, b.x2 + 0.04, Z1 + DEP + 0.04, b.top + 0.4, lam('#475569'), b.top, false);
          const sg = new T.Mesh(new T.BoxGeometry(9, 1.1, 0.2), new T.MeshLambertMaterial({ map: makeShopSignTex(b.sign[0], b.sign[1]) }));
          sg.position.set(cx, 3.1, Z1 - 0.12); this.scene.add(sg);
          const door = new T.Mesh(new T.BoxGeometry(3.2, 2.5, 0.2), new T.MeshLambertMaterial({ color: '#bae6fd', transparent: true, opacity: 0.6 }));
          door.position.set(cx, 0.8, Z1 - 0.1); this.scene.add(door);
          const tower = new T.Mesh(new T.BoxGeometry(3.2, 2.0, 3.0), lam('#64748b'));
          tower.position.set(cx + 4, b.top + 0.4 + 1.0, Z1 + 3.5); this.scene.add(tower);
        } else if (b.k === 'ruko') {
          const top = b.low ? 4.4 : 3.4 * b.fl, H = top - G0, fl = b.low ? 1 : b.fl;
          const tex = makeNbrTex('ruko', w, H, { floors: fl, wall: b.wall, accent: b.accent });
          wbox(b.x1, Z1, b.x2, Z1 + DEP, top, facesN(lam(shadeHex(b.wall, -14)), new T.MeshLambertMaterial({ map: tex }), lam('#b8b2a7')));
          wbox(b.x1 - 0.04, Z1 - 0.06, b.x2 + 0.04, Z1 + DEP + 0.04, top + 0.34, lam(b.accent), top, false);
          const sg = new T.Mesh(new T.BoxGeometry(w * 0.8, 0.55, 0.16), new T.MeshLambertMaterial({ map: makeShopSignTex(b.sign[0], b.sign[1]) }));
          sg.position.set(cx - w * 0.04, G0 + (H / fl) * 0.93 + 0.12, Z1 - 0.1); this.scene.add(sg);
          if (b.low) {                          // kanopi minimarket
            const cn = new T.Mesh(new T.BoxGeometry(w, 0.14, 1.2), lam('#ef4444'));
            cn.position.set(cx, 3.0, Z1 - 0.6); this.scene.add(cn);
          }
        } else {
          const wallH = 3.4;
          const tex = makeNbrTex('rumah', w, wallH - G0, { wall: b.wall, door: b.door, curtain: b.curtain });
          wbox(b.x1, Z1, b.x2, Z1 + DEP, wallH, facesN(lam(shadeHex(b.wall, -12)), new T.MeshLambertMaterial({ map: tex }), lam(b.roof)));
          const rg = new T.ConeGeometry(Math.SQRT2, 2.0, 4); rg.rotateY(Math.PI / 4);
          const rf = new T.Mesh(rg, lam(b.roof));
          rf.scale.set(w / 2 + 0.35, 1, DEP / 2 + 0.45);
          rf.position.set(cx, wallH + 1.0, Z1 + DEP / 2 - 0.1); this.scene.add(rf);
          const pc = new T.Mesh(new T.BoxGeometry(w - 0.8, 0.12, 1.1), lam('#d6cdc0')); pc.position.set(cx, -0.36, Z1 - 0.55); this.scene.add(pc);
          [-1, 1].forEach(sd => { const pl = new T.Mesh(new T.BoxGeometry(0.16, 2.7, 0.16), lam('#f8fafc')); pl.position.set(cx + sd * (w / 2 - 0.55), 0.9, Z1 - 1.0); this.scene.add(pl); });
          const cp = new T.Mesh(new T.BoxGeometry(w - 0.5, 0.16, 1.3), lam(b.roof)); cp.position.set(cx, 2.3, Z1 - 0.6); this.scene.add(cp);
        }
      });
      // pohon & lampu jalan di trotoar seberang
      [-27, -21, -15, 12, 18, 24].forEach(x => this._tree(x, 21.9, 0.75));
      [-20, -6, 6, 20].forEach(x => this._lampPost(x, 21.75));
      // bangku di lorong antara toko dan gedung
      [-10.5].forEach(x => { this._tree(x, 25, 0.9); flat(x, 23.9, 1.6, 0.5, '#8d5b34', -0.1, 0.1); });

      // ---- Halte bus di sisi kantor ----
      {
        const hx = -9.5, hz = 13.35;
        const roof = new T.Mesh(new T.BoxGeometry(3.4, 0.14, 1.4), lam('#2563eb')); roof.position.set(hx, 2.55, hz); this.scene.add(roof);
        [-1.5, 1.5].forEach(dx => { const pl = new T.Mesh(new T.BoxGeometry(0.1, 2.5, 0.1), lam('#334155')); pl.position.set(hx + dx, 0.8, hz - 0.5); this.scene.add(pl); });
        const back = new T.Mesh(new T.BoxGeometry(3.2, 1.6, 0.06), new T.MeshLambertMaterial({ color: '#bae6fd', transparent: true, opacity: 0.4 })); back.position.set(hx, 1.2, hz - 0.62); this.scene.add(back);
        const bench = new T.Mesh(new T.BoxGeometry(2.4, 0.1, 0.45), lam('#8d5b34')); bench.position.set(hx, 0.35, hz - 0.3); this.scene.add(bench);
        const hs = new T.Mesh(new T.BoxGeometry(0.9, 0.9, 0.08), new T.MeshLambertMaterial({ map: makeShopSignTex('HALTE', '#1d4ed8') })); hs.position.set(hx + 2.2, 2.1, hz + 0.3); this.scene.add(hs);
      }
      // ---- Gerobak jajanan di dekat halaman kantor ----
      {
        const cx = 10.8, cz = 13.0;
        const body = new T.Mesh(new T.BoxGeometry(1.6, 0.8, 0.9), lam('#f59e0b')); body.position.set(cx, 0.45, cz); this.scene.add(body);
        const top = new T.Mesh(new T.BoxGeometry(1.7, 0.1, 1.0), lam('#fef3c7')); top.position.set(cx, 0.9, cz); this.scene.add(top);
        const pole = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.6, 6), lam('#475569')); pole.position.set(cx, 1.6, cz); this.scene.add(pole);
        const umb = new T.Mesh(new T.ConeGeometry(1.2, 0.5, 10), lam('#ef4444')); umb.position.set(cx, 2.45, cz); this.scene.add(umb);
        [-0.6, 0.6].forEach(dx => { const wh = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.1, 10), lam('#1e293b')); wh.rotation.x = Math.PI / 2; wh.position.set(cx + dx, -0.15, cz + 0.5); this.scene.add(wh); });
      }
      // ---- Motor terparkir di depan ruko barat ----
      [[-23.2, '#ef4444'], [-20.6, '#2563eb'], [-17.4, '#16a34a'], [20.5, '#f59e0b'], [23.6, '#7c3aed']].forEach(([mx, col]) => {
        const g = new T.Group();
        const bd = new T.Mesh(new T.BoxGeometry(0.4, 0.4, 1.5), lam(col)); bd.position.y = 0.55; g.add(bd);
        const st = new T.Mesh(new T.BoxGeometry(0.36, 0.12, 0.6), lam('#1f2937')); st.position.set(0, 0.82, -0.1); g.add(st);
        const hb = new T.Mesh(new T.BoxGeometry(0.7, 0.08, 0.08), lam('#334155')); hb.position.set(0, 0.95, 0.55); g.add(hb);
        [-0.6, 0.6].forEach(dz => { const wh = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.12, 10), lam('#111827')); wh.rotation.z = Math.PI / 2; wh.position.set(0, 0.28, dz); g.add(wh); });
        g.position.set(mx, -0.41, 8.5); this.scene.add(g);
      });

      // ---- TAMAN KOTA di belakang kantor (bekas lokasi gedung): jalan setapak, kolam, gazebo, taman bunga ----
      flat(0, -11.5, 2.4, 11.0, '#e5ddd0');                // setapak utara-selatan
      flat(0, -12.0, 22, 1.8, '#e5ddd0');                   // setapak melintang
      const pond = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, 0.06, 28), new T.MeshLambertMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.85 }));
      pond.scale.set(1, 1, 0.7); pond.position.set(-7.0, -0.41, -12.0); this.scene.add(pond);
      const rim = new T.Mesh(new T.CylinderGeometry(3.7, 3.7, 0.05, 28), lam('#cbd5e1')); rim.scale.set(1, 1, 0.7); rim.position.set(-7.0, -0.43, -12.0); this.scene.add(rim);
      {                                                     // gazebo
        const gx = 8.0, gz = -12.0;
        const fl = new T.Mesh(new T.CylinderGeometry(2.1, 2.1, 0.2, 16), lam('#d6cdc0')); fl.position.set(gx, -0.35, gz); this.scene.add(fl);
        [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].forEach(([dx, dz]) => { const pl = new T.Mesh(new T.BoxGeometry(0.16, 2.4, 0.16), lam('#8d5b34')); pl.position.set(gx + dx, 0.85, gz + dz); this.scene.add(pl); });
        const rg = new T.ConeGeometry(2.6, 1.3, 4); rg.rotateY(Math.PI / 4);
        const rf = new T.Mesh(rg, lam('#c2603a')); rf.position.set(gx, 2.7, gz); this.scene.add(rf);
        const bn = new T.Mesh(new T.BoxGeometry(2.0, 0.1, 0.4), lam('#8d5b34')); bn.position.set(gx, 0.3, gz + 1.2); this.scene.add(bn);
      }
      [[-3.5, -9.2], [3.5, -9.2], [-3.5, -14.8], [3.5, -14.8]].forEach(([bx, bz]) => {   // bangku taman
        const sb = new T.Mesh(new T.BoxGeometry(1.5, 0.1, 0.45), lam('#8d5b34')); sb.position.set(bx, 0.3, bz); this.scene.add(sb);
        const sk = new T.Mesh(new T.BoxGeometry(1.5, 0.4, 0.06), lam('#6b4423')); sk.position.set(bx, 0.55, bz - 0.2); this.scene.add(sk);
      });
      [[-5, -16.2, '#f472b6'], [-2, -16.4, '#fbbf24'], [3, -16.3, '#f472b6'], [6, -16.0, '#fb7185'], [11.5, -9.0, '#fbbf24'], [13, -15.5, '#c084fc']].forEach(([fx, fz, col]) => {
        const bed = new T.Mesh(new T.BoxGeometry(2.0, 0.25, 0.9), lam('#6b4423')); bed.position.set(fx, -0.3, fz); this.scene.add(bed);
        for (let k = 0; k < 6; k++) { const fw = new T.Mesh(new T.BoxGeometry(0.2, 0.2, 0.2), lam(k % 2 ? col : '#4ade80')); fw.position.set(fx - 0.8 + k * 0.32, -0.08, fz + ((k % 3) - 1) * 0.2); this.scene.add(fw); }
      });
      [[-12.5, -9.5], [-12.0, -16.0], [12.0, -11.5], [14.0, -17.0], [-2.0, -17.5], [5.0, -17.2], [-17.0, -8.0], [24, -9.5], [-27.5, -9.0]].forEach(([tx, tz]) => this._tree(tx, tz, 1.0));
      [[-13.5, -12.0], [13.5, -12.0], [0, -18.2]].forEach(([lx, lz]) => this._lampPost(lx, lz));
      // lapangan basket/futsal di barat laut
      {
        const cx = -21.0, cz = -12.5;
        const ct = new T.Mesh(new T.PlaneGeometry(11, 7), new T.MeshLambertMaterial({ map: makeCourtTex() }));
        ct.rotation.x = -Math.PI / 2; ct.position.set(cx, -0.42, cz); ct.receiveShadow = true; this.scene.add(ct);
        [-1, 1].forEach(sd => {
          const pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2.8, 6), lam('#475569')); pole.position.set(cx + sd * 5.0, 0.95, cz); this.scene.add(pole);
          const bd = new T.Mesh(new T.BoxGeometry(0.08, 0.9, 1.4), lam('#f8fafc')); bd.position.set(cx + sd * 4.85, 2.3, cz); this.scene.add(bd);
          const rg2 = new T.Mesh(new T.TorusGeometry(0.28, 0.03, 6, 14), lam('#f97316')); rg2.rotation.x = Math.PI / 2; rg2.position.set(cx + sd * 4.5, 2.0, cz); this.scene.add(rg2);
        });
      }

      // ---- Pejalan kaki (berjalan bolak-balik di trotoar) ----
      const SHIRT = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#14b8a6'];
      const SKIN = ['#f1c9a5', '#d9a77c', '#b98056'];
      [[13.45, -36, 36, 0.032], [13.45, -30, 30, 0.04], [13.45, -34, 34, 0.026], [22.15, -34, 34, 0.034], [22.15, -28, 28, 0.028], [22.15, -36, 36, 0.042],
       [7.9, -26, -14.8, 0.022], [8.85, 16.2, 26, 0.025], [-8.0, -17, 17, 0.02]].forEach(([z, mn, mx, sp], i) => {
        const g = new T.Group();
        const pants = lam(i % 2 ? '#1e293b' : '#334155');
        const mkLimb = (w, h, col, px, py) => { const piv = new T.Group(); piv.position.set(px, py, 0); const m = new T.Mesh(new T.BoxGeometry(w, h, w), col); m.position.y = -h / 2; piv.add(m); g.add(piv); return piv; };
        const legL = mkLimb(0.15, 0.62, pants, -0.1, 0.66), legR = mkLimb(0.15, 0.62, pants, 0.1, 0.66);
        const shirt = lam(SHIRT[i % SHIRT.length]);
        const body = new T.Mesh(new T.BoxGeometry(0.42, 0.56, 0.24), shirt); body.position.y = 0.96; g.add(body);
        const armL = mkLimb(0.12, 0.5, shirt, -0.27, 1.2), armR = mkLimb(0.12, 0.5, shirt, 0.27, 1.2);
        const head = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 0.3), lam(SKIN[i % SKIN.length])); head.position.y = 1.43; g.add(head);
        const hair = new T.Mesh(new T.BoxGeometry(0.32, 0.12, 0.32), lam('#1f1a2e')); hair.position.y = 1.62; g.add(hair);
        const dir = i % 2 ? -1 : 1;
        g.position.set(mn + (mx - mn) * ((i * 0.37) % 1), -0.43, z);
        g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        this.scene.add(g);
        this._peds.push({ g, legL, legR, armL, armR, dir, min: mn, max: mx, speed: sp, t: i * 17, ph: i });
      });

      // ---- Lalu lintas lebih ramai: mobil tambahan + bus kota ----
      [['#f59e0b', 16.2, 0.085, 6], ['#10b981', 16.2, 0.085, -30], ['#8b5cf6', 19.0, -0.072, -8], ['#0ea5e9', 19.0, -0.072, 34]].forEach(([col, z, sp, x]) => this._spawnCar(col, z, sp, x));
      {
        const g = new T.Group();
        const bd = new T.Mesh(new T.BoxGeometry(6.2, 1.6, 1.7), lam('#facc15')); bd.position.y = 1.0; g.add(bd);
        const wn = new T.Mesh(new T.BoxGeometry(5.6, 0.6, 1.74), lam('#bae6fd')); wn.position.y = 1.35; g.add(wn);
        const st = new T.Mesh(new T.BoxGeometry(6.2, 0.2, 1.72), lam('#dc2626')); st.position.y = 0.4; g.add(st);
        [[-2.0, -0.85], [2.0, -0.85], [-2.0, 0.85], [2.0, 0.85]].forEach(([wx, wz]) => { const wh = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.2, 10), lam('#1e293b')); wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.3, wz); g.add(wh); });
        g.position.set(18, -0.44, 19.0);
        this.scene.add(g);
        this._cars.push({ g, speed: -0.072 });
      }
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

      // Sekat antar ruangan: tembok dengan jendela kecil (bukan kaca)
      this._windowWall(0.28, 0.14, 0.292, 0.44, 2.8);
      this._windowWall(0.70, 0.14, 0.712, 0.44, 2.8);
      this._windowWall(0.71, 0.445, 0.86, 0.458, 1.7, { sill: 0.85, top: 1.4 }); // menghadap kamera: dibuat lebih rendah agar isi ruangan tetap terlihat
      this._windowWall(0.26, 0.545, 0.272, 0.89, 2.6);
      this._windowWall(0.455, 0.545, 0.467, 0.89, 2.6);
      this._windowWall(0.655, 0.545, 0.667, 0.89, 2.6);
      // Mushola: tembok timur dengan pintu (celah MDOOR) + jendela kecil
      this._windowWall(0.855, 0.545, 0.867, MDOOR[0], 2.6);
      this._windowWall(0.855, MDOOR[1], 0.867, 0.89, 2.6);
      this._box(0.855, MDOOR[0], 0.867, MDOOR[1], 0.5, '#efe6d8', 2.1);
      this._box(0.853, MDOOR[0] - 0.004, 0.869, MDOOR[0], 2.1, '#3b2516', 0, { outline: false });
      this._box(0.853, MDOOR[1], 0.869, MDOOR[1] + 0.004, 2.1, '#3b2516', 0, { outline: false });
      this._addDoor({ group: this.scene, floor: 1, baseY: 0, hx: toX(0.861), hz: toZ(MDOOR[0]), len: (MDOOR[1] - MDOOR[0]) * WORLD_D, axis: 'z', openAng: -1.5, h: 2.1, col: '#3d7a49' });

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
      this._windowWall(0.055, 0.13, 0.072, 0.89, 3.15, { group: this._f2Group, baseY: FLOOR2_Y, color: '#efe2cf', wins: [0.695, 0.810], sill: 1.3, top: 2.1 }); // dinding barat: jendela kecil di kamar cewek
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
      // Kafe dipindah ke area utara (bekas ruang kosong): lantai keramik, bar, meja + bangku, tanaman, lampu gantung
      const cafeFloorN = new T.Mesh(
        new T.PlaneGeometry(WORLD_W * 0.30, WORLD_D * 0.34),
        new T.MeshLambertMaterial({ map: makeCafeFloorTex() })
      );
      cafeFloorN.rotation.x = -Math.PI / 2;
      cafeFloorN.position.set(toX(0.708), FLOOR2_Y + 0.03, toZ(0.35));
      cafeFloorN.receiveShadow = true;
      this._f2Group.add(cafeFloorN);
      this._windowWall(0.852, 0.15, 0.868, 0.55, 3.15, { group: this._f2Group, baseY: FLOOR2_Y, color: '#efe2cf', sill: 1.2, top: 2.2, winW: 1.4 }); // tembok timur kafe
      addF2(0.585, 0.185, 0.835, 0.232, 0.95, '#9c6644', 0);                           // bar
      addF2(0.605, 0.190, 0.655, 0.226, 0.48, '#475569', 0.95);                        // mesin kopi
      addF2(0.668, 0.195, 0.690, 0.222, 0.22, '#1e293b', 0.95);                        // kasir
      addF2(0.760, 0.192, 0.820, 0.226, 0.34, '#fde68a', 0.95, { mat: { transparent: true, opacity: 0.8 }, outline: false }); // etalase roti
      addF2(0.700, 0.152, 0.782, 0.162, 0.72, '#ffffff', 1.55, { mat: { map: makeMenuTex() }, outline: false }); // papan menu di tembok
      CAFE_TABLES.forEach(([tx, ty]) => {
        addF2(tx - 0.019, ty - 0.022, tx + 0.019, ty + 0.022, 0.06, '#e3be8e', 0.72);              // meja
        addF2(tx - 0.004, ty - 0.005, tx + 0.004, ty + 0.005, 0.72, '#8d5b34', 0, { outline: false }); // kaki meja
        addF2(tx - 0.007, ty - 0.008, tx + 0.007, ty + 0.002, 0.07, '#ffffff', 0.78, { outline: false }); // cangkir
        [-1, 1].forEach(sd => addF2(tx + sd * 0.038 - 0.008, ty - 0.013, tx + sd * 0.038 + 0.008, ty + 0.013, 0.45, '#b45309', 0)); // bangku
      });
      [0.625, 0.710, 0.795].forEach(bx => addF2(bx - 0.008, 0.250, bx + 0.008, 0.275, 0.52, '#b45309', 0)); // bangku bar
      [[0.575, 0.505], [0.845, 0.505], [0.845, 0.175]].forEach(([px, py]) => {                    // tanaman
        addF2(px - 0.008, py - 0.012, px + 0.008, py + 0.012, 0.32, '#e5dcd2', 0);
        addF2(px - 0.012, py - 0.017, px + 0.012, py + 0.017, 0.55, '#2f9e44', 0.32, { outline: false });
      });
      const cafeLampMat = new T.MeshLambertMaterial({ color: '#fde68a', emissive: new T.Color('#fbbf24'), emissiveIntensity: 0 });
      [0.625, 0.710, 0.795].forEach(lx => addF2(lx - 0.008, 0.300, lx + 0.008, 0.318, 0.16, '#fde68a', 2.3, { mat: cafeLampMat, outline: false }));
      const cafeLight = new T.PointLight('#ffe09e', 0, 12, 1.4);
      cafeLight.position.set(toX(0.71), FLOOR2_Y + 2.1, toZ(0.32));
      this._f2Group.add(cafeLight);
      this._nightOnlyLights.push(cafeLight);
      this._nightOnlyBulbs.push(cafeLampMat);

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


      // ===== BALKON MEROKOK: terbuka di depan Kafe Lt.2, asap keluar ke udara luar =====
      {
        const { x1: bx1, x2: bx2, y1: by1, y2: by2, doorX1, doorX2 } = BAL;
        const deckMat = new T.MeshLambertMaterial({ map: makeWoodFloorTex() });
        const deck = new T.Mesh(new T.PlaneGeometry((bx2 - bx1) * WORLD_W, (by2 - by1) * WORLD_D), deckMat);
        deck.rotation.x = -Math.PI / 2;
        deck.position.set(toX((bx1 + bx2) / 2), FLOOR2_Y + 0.03, toZ((by1 + by2) / 2));
        deck.receiveShadow = true;
        this._f2Group.add(deck);
        addF2(bx1, by1, bx2, by2, 0.16, '#e8dcc8', -0.17, { outline: false });            // pelat balkon (tipis, di bawah dek)

        // tembok depan kafe setinggi pinggang + kusen pintu kaca balkon
        addF2(0.558, 0.880, doorX1, 0.890, 1.0, '#efe2cf', 0);
        addF2(doorX2, 0.880, 0.852, 0.890, 1.0, '#efe2cf', 0);
        addF2(doorX1 - 0.004, 0.878, doorX1, 0.892, 2.2, '#5b3a22', 0);
        addF2(doorX2, 0.878, doorX2 + 0.004, 0.892, 2.2, '#5b3a22', 0);
        addF2(doorX1 - 0.004, 0.878, doorX2 + 0.004, 0.892, 0.14, '#5b3a22', 2.2);
        this._addDoor({ group: this._f2Group, floor: 2, baseY: FLOOR2_Y, hx: toX(doorX1), hz: toZ(0.885), len: (doorX2 - doorX1) * WORLD_W, axis: 'x', openAng: 1.5, h: 2.1, col: '#bfe3f5', glass: true });

        // pagar: selatan (kaca + besi) dan dua sisi
        const railCol = '#1f2937';
        addF2(bx1, 0.978, bx2, 0.986, 0.06, railCol, 1.02, { outline: false });
        addF2(bx1, 0.980, bx2, 0.984, 0.78, '#bae6fd', 0.22, { mat: { transparent: true, opacity: 0.30 }, cast: false, outline: false });
        for (let px = bx1 + 0.012; px < bx2; px += 0.054) addF2(px - 0.003, 0.978, px + 0.003, 0.986, 1.05, railCol, 0, { outline: false });
        [[0.572, 0.583], [0.837, 0.848]].forEach(([sx1, sx2]) => {
          addF2(sx1, 0.897, sx2, by2, 0.06, railCol, 1.02, { outline: false });
          addF2(sx1 + 0.003, 0.897, sx2 - 0.003, by2 - 0.004, 0.78, '#bae6fd', 0.22, { mat: { transparent: true, opacity: 0.30 }, cast: false, outline: false });
          [0.90, 0.94, 0.984].forEach(py => addF2(sx1, py - 0.004, sx2, py + 0.004, 1.05, railCol, 0, { outline: false }));
        });

        // asbak berdiri, pot tanaman, plang "Area Merokok" di pagar depan
        [0.666, 0.766].forEach(ax => {
          addF2(ax - 0.003, 0.951, ax + 0.003, 0.959, 0.85, '#475569', 0, { outline: false });
          addF2(ax - 0.007, 0.947, ax + 0.007, 0.963, 0.07, '#94a3b8', 0.85);
          addF2(ax - 0.003, 0.951, ax + 0.003, 0.959, 0.05, '#f97316', 0.92, { outline: false });
        });
        [[0.602, '#2f9e44'], [0.820, '#2f9e44']].forEach(([px, leaf]) => {
          addF2(px - 0.007, 0.957, px + 0.007, 0.973, 0.34, '#e5dcd2', 0);
          addF2(px - 0.010, 0.954, px + 0.010, 0.976, 0.55, leaf, 0.34, { outline: false });
        });
        const signC = document.createElement('canvas'); signC.width = 256; signC.height = 80;
        { const g = signC.getContext('2d');
          g.fillStyle = '#1e293b'; g.fillRect(0, 0, 256, 80);
          g.strokeStyle = '#f97316'; g.lineWidth = 5; g.strokeRect(5, 5, 246, 70);
          g.fillStyle = '#ffffff'; g.font = 'bold 26px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('AREA MEROKOK', 128, 30);
          g.fillStyle = '#fdba74'; g.font = '18px system-ui, sans-serif';
          g.fillText('\u{1F6AC} Balkon \u2022 Lt.2', 128, 58); }
        addF2(0.680, 0.984, 0.742, 0.990, 0.42, '#ffffff', 0.55, { mat: { map: new T.CanvasTexture(signC) }, cast: false, outline: false });

        // lampu balkon di dua tiang depan (menyala sore/malam)
        const balLampMat = new T.MeshLambertMaterial({ color: '#fde68a', emissive: new T.Color('#fbbf24'), emissiveIntensity: 0 });
        [bx1 + 0.008, bx2 - 0.008].forEach(lx => {
          addF2(lx - 0.004, 0.980, lx + 0.004, 0.988, 2.15, railCol, 0, { outline: false });
          addF2(lx - 0.008, 0.977, lx + 0.008, 0.991, 0.16, '#fde68a', 2.15, { mat: balLampMat, outline: false });
        });
        const balLight = new T.PointLight('#ffe09e', 0, 11, 1.4);
        balLight.position.set(toX(0.71), FLOOR2_Y + 2.1, toZ(0.945));
        this._f2Group.add(balLight);
        this._nightOnlyLights.push(balLight);
        this._nightOnlyBulbs.push(balLampMat);
      }

      // Zona D: Dua Kamar Tidur Lantai 2 -- Cewek (kiri) & Cowok (kanan), disekat tembok berjendela kecil
      const RWH = 2.3, rWallCol = '#efe2cf';
      const rwall = (x1, y1, x2, y2, wins) => this._windowWall(x1, y1, x2, y2, RWH, { group: this._f2Group, baseY: FLOOR2_Y, color: rWallCol, wins, sill: 1.15, top: 1.85 });
      const [wy1, wy2] = ROOM_WALL_Y;
      rwall(0.072, wy1, DOOR_F[0], wy2);                 // dinding utara kamar cewek (kiri pintu)
      rwall(DOOR_F[1], wy1, 0.272, wy2);                 // (kanan pintu)
      rwall(0.272, wy1, 0.286, 0.885, []);               // sekat tengah antar kamar: polos, tanpa jendela
      rwall(0.286, wy1, DOOR_M[0], wy2);                 // dinding utara kamar cowok
      rwall(DOOR_M[1], wy1, 0.545, wy2);
      // Kusen pintu + papan penanda warna
      [[DOOR_F, '#f472b6'], [DOOR_M, '#60a5fa']].forEach(([d, col]) => {
        addF2(d[0], wy1, d[1], wy2, 0.30, '#5b3a22', RWH - 0.30);
        const cx = (d[0] + d[1]) / 2;
        addF2(cx - 0.014, wy2, cx + 0.014, wy2 + 0.006, 0.26, col, RWH - 0.62, { outline: false });
      });

      [DOOR_F, DOOR_M].forEach(d => {
        this._addDoor({ group: this._f2Group, floor: 2, baseY: FLOOR2_Y, hx: toX(d[0]), hz: toZ((wy1 + wy2) / 2), len: (d[1] - d[0]) * WORLD_W, axis: 'x', openAng: -1.5, h: 2.0, col: '#a9714b' });
      });

      const makeBed = (b, quilt) => {
        const w = b.head === 'w';
        const x1 = b.x - BED_L, x2 = b.x + BED_L, y1 = b.y - BED_D, y2 = b.y + BED_D;
        addF2(x1, y1, x2, y2, 0.22, '#8d5b34', 0);                                   // rangka
        addF2(x1 + 0.002, y1 + 0.003, x2 - 0.002, y2 - 0.003, 0.14, '#f3efe6', 0.22, { outline: false }); // kasur
        addF2(w ? x1 + 0.030 : x1 + 0.003, y1 + 0.003, w ? x2 - 0.003 : x2 - 0.030, y2 - 0.003, 0.16, quilt, 0.22, { outline: false }); // selimut
        addF2(w ? x1 : x2 - 0.006, y1, w ? x1 + 0.006 : x2, y2, 0.70, '#6b4423', 0);   // papan kepala
        addF2(w ? x1 + 0.008 : x2 - 0.028, y1 + 0.007, w ? x1 + 0.028 : x2 - 0.008, y2 - 0.007, 0.09, '#ffffff', 0.36, { outline: false }); // bantal
      };
      BEDS_F.forEach((b, i) => makeBed(b, BED_QUILTS_F[i % BED_QUILTS_F.length]));
      BEDS_M.forEach((b, i) => makeBed(b, BED_QUILTS_M[i % BED_QUILTS_M.length]));

      // Karpet lorong, lemari laci, dan lampu gantung tiap kamar
      addF2(0.146, 0.640, 0.194, 0.87, 0.03, '#fbcfe8', 0.03, { cast: false, outline: false });
      addF2(0.364, 0.640, 0.467, 0.87, 0.03, '#bfdbfe', 0.03, { cast: false, outline: false });
      addF2(0.076, 0.638, 0.130, 0.659, 0.95, '#a97c50', 0);
      addF2(0.202, 0.638, 0.264, 0.659, 0.95, '#a97c50', 0);
      [[0.172, 0.73], [0.415, 0.73]].forEach(([lx, ly]) => {
        const lm = new T.MeshLambertMaterial({ color: '#fde68a', emissive: new T.Color('#fbbf24'), emissiveIntensity: 0 });
        addF2(lx - 0.022, ly - 0.03, lx + 0.022, ly + 0.03, 0.10, '#fde68a', 2.0, { mat: lm, outline: false });
        const ll = new T.PointLight('#ffe09e', 0, 9, 1.4);
        ll.position.set(toX(lx), FLOOR2_Y + 1.85, toZ(ly));
        this._f2Group.add(ll);
        this._nightOnlyLights.push(ll);
        this._nightOnlyBulbs.push(lm);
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
      // Fasad depan Lt.2: area kamar (kiri) = tembok dengan jendela kaca kecil; area kafe (kanan) tetap kaca lebar
      const wW = 0.034;
      let fx = 0.068;
      [0.12, 0.215, 0.34, 0.415, 0.49].forEach(wx => {
        addExtBox(fx, 0.892, wx - wW / 2, 0.900, 2.6, '#e8d8c3', 3.85, { opacity: 1 });
        addExtBox(wx - wW / 2, 0.892, wx + wW / 2, 0.900, 1.2, '#e8d8c3', 3.85, { opacity: 1 });
        addExtBox(wx - wW / 2, 0.892, wx + wW / 2, 0.900, 0.55, '#e8d8c3', 5.90, { opacity: 1 });
        addExtBox(wx - wW / 2, 0.8935, wx + wW / 2, 0.8985, 0.85, '#93c5fd', 5.05, { opacity: 0.55 });
        fx = wx + wW / 2;
      });
      addExtBox(fx, 0.892, 0.548, 0.900, 2.6, '#e8d8c3', 3.85, { opacity: 1 });
      addExtBox(0.548, 0.892, BAL.doorX1, 0.900, 2.55, '#93c5fd', 3.95, { opacity: 0.45 });     // kaca kafe (kiri pintu balkon)
      addExtBox(BAL.doorX2, 0.892, 0.858, 0.900, 2.55, '#93c5fd', 3.95, { opacity: 0.45 });     // kaca kafe (kanan pintu balkon)
      addExtBox(BAL.doorX1, 0.892, BAL.doorX2, 0.900, 0.50, '#93c5fd', 6.00, { opacity: 0.45 }); // kaca atas pintu balkon
      addExtBox(BAL.doorX1 - 0.004, 0.890, BAL.doorX1, 0.902, 2.55, '#5b3a22', 3.95, { opacity: 1 });  // kusen pintu balkon
      addExtBox(BAL.doorX2, 0.890, BAL.doorX2 + 0.004, 0.902, 2.55, '#5b3a22', 3.95, { opacity: 1 });
      addExtBox(BAL.x1, 0.912, BAL.x2, BAL.y2, 0.30, '#e8dcc8', 3.55, { opacity: 1 });          // pelat balkon (menjorok ke depan)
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

      // Cangkir kopi di tangan kanan (tampil saat duduk di kafe)
      const cup = new T.Mesh(new T.BoxGeometry(0.11, 0.13, 0.11), new T.MeshLambertMaterial({ color: '#ffffff' }));
      cup.position.set(0, -0.50, 0.10); cup.visible = false;
      armR.add(cup);

      return { root, bodyPivot, headGroup, legL, legR, armL, armR, swimRing, cigGroup, smokePuffs, cup };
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
          ...p, id, idx: i, _mv: 0, _yawIdle: 0.7 * Math.sin(i * 2.3 + 1),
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
            const bed = bedFor(a.id);
            a._bedYaw = bed.head === 'w' ? Math.PI / 2 : -Math.PI / 2;
            const appr = bedApproach(bed);
            a.path = [...this._planMove(a, appr.x, appr.y, 2), { x: bed.x, y: bed.y, floor: 2 }];
          }
        });
      } else {
        Object.values(this.a).forEach(a => {
          if (a.sleeping) { a.sleeping = 0; a.wait = 30 + Math.random() * 120; }
        });
      }
    }

    // Pilih kursi kafe yang masih kosong
    _pickSeat(a, chars) {
      const taken = new Set();
      chars.forEach(c => {
        if (c === a || c._seatIdx === undefined) return;
        const st = F2_CAFE_SPOTS[c._seatIdx];
        const end = c.path.length ? c.path[c.path.length - 1] : c;
        if (Math.hypot(end.x - st.x, end.y - st.y) < 0.03) taken.add(c._seatIdx);
      });
      const all = F2_CAFE_SPOTS.map((_, i) => i);
      const free = all.filter(i => !taken.has(i));
      const pool = free.length ? free : all;
      const idx = pool[(Math.random() * pool.length) | 0];
      a._seatIdx = idx;
      return F2_CAFE_SPOTS[idx];
    }

    // Pilih lantai tujuan berikutnya: condong ke Lt.1 (sekitar 2/3 waktu) dan Lt.2 dibatasi maksimal 4 orang
    _pickIdleFloor(a, chars) {
      let n1 = 0, n2 = 0;
      chars.forEach(c => {
        if (c === a) return;
        const end = c.path.length ? c.path[c.path.length - 1] : null;
        const f = (end && end.floor) || c.floor || 1;
        if (f === 2) n2++; else n1++;
      });
      if (n2 >= 4) return 1;
      const w1 = 2.3 / (1 + n1), w2 = 1 / (1 + n2);
      return Math.random() < w1 / (w1 + w2) ? 1 : 2;
    }

    // Kegiatan santai di Lantai 1: kolam, mampir ke meja kerja (sendiri/teman), atau titik istirahat di ruangan
    _idleF1(a, swimmers) {
      a.gamingRig = null; a.pendingRig = null; a.lounging = 0; a.smoking = 0;
      const r = Math.random();
      if (r < 0.2 && swimmers < 3) {
        a.pendingSwim = SWIM_SPOTS[(Math.random() * SWIM_SPOTS.length) | 0];
        a.path = this._planMove(a, POOL_ENTRY.x, POOL_ENTRY.y, 1);
        return;
      }
      let spot;
      if (r < 0.45) {
        const all = Object.values(this.a);
        const owner = Math.random() < 0.5 ? a : all[(Math.random() * all.length) | 0];
        spot = { x: owner.w[0], y: owner.w[1] };
      } else {
        spot = REST_SPOTS[(Math.random() * REST_SPOTS.length) | 0];
      }
      a.path = this._planMove(a, spot.x, spot.y, 1);
      a.wait = 280 + Math.random() * 420;
    }

    // Kegiatan santai di Lantai 2: dipilih berbobot dari kegiatan yang masih punya tempat kosong
    // (PS/PC, merokok di balkon [khusus perokok], rebahan di karpet [maks 2 orang], duduk di kafe)
    _idleF2(a, chars) {
      a.gamingRig = null; a.pendingRig = null; a.lounging = 0; a.smoking = 0;
      const dest = c => (c.path.length ? c.path[c.path.length - 1] : c);
      const opts = [];

      const busyRigs = new Set(chars.map(c => c.gamingRig || (c.pendingRig && c.pendingRig.rig)).filter(Boolean));
      const freeRigs = F2_GAMING_SPOTS.filter(g => !busyRigs.has(g.rig));
      if (freeRigs.length) opts.push({ w: 3, run: () => {
        const pickG = freeRigs[(Math.random() * freeRigs.length) | 0];
        a.pendingRig = pickG; a.gamingRig = pickG.rig;
        a.path = this._planMove(a, pickG.x, pickG.y, 2);
        a.wait = 450 + Math.random() * 450;
      } });

      if (SMOKERS.has(a.id)) {
        const used = chars.filter(c => c !== a && c.smoking).map(dest);
        const freeS = F2_SMOKE_SPOTS.filter(sp => !used.some(u => Math.hypot(u.x - sp.x, u.y - sp.y) < 0.04));
        if (freeS.length) opts.push({ w: 2.5, run: () => {
          const sSpot = freeS[(Math.random() * freeS.length) | 0];
          a.smoking = 1;
          a.path = this._planMove(a, sSpot.x, sSpot.y, 2);
          a.wait = 380 + Math.random() * 380;
        } });
      }

      const usedR = chars.filter(c => c !== a && c.lounging).map(dest);
      const freeR = F2_REBAHAN_SPOTS.filter(rp => !usedR.some(u => Math.hypot(u.x - rp.x, u.y - rp.y) < 0.05));
      if (freeR.length) opts.push({ w: 0.8, run: () => {
        const rSpot = freeR[(Math.random() * freeR.length) | 0];
        a.lounging = 1;
        a.path = this._planMove(a, rSpot.x, rSpot.y, 2);
        a.wait = 300 + Math.random() * 300;
      } });

      opts.push({ w: 3.5, run: () => {
        const cSpot = this._pickSeat(a, chars);
        a.path = this._planMove(a, cSpot.x, cSpot.y, 2);
        a.wait = 300 + Math.random() * 400;
      } });

      let r = Math.random() * opts.reduce((t, o) => t + o.w, 0);
      for (const o of opts) { if ((r -= o.w) < 0) { o.run(); return; } }
      opts[opts.length - 1].run();
    }

    _planMove(a, tx, ty, targetFloor = 1) {
      const curFloor = a.floor || 1;
      const G = f => (f === 2 ? GRID2 : GRID);
      const seg = (x1, y1, x2, y2, f) => findPath(x1, y1, x2, y2, G(f)).map(pt => ({ ...pt, floor: f }));
      if (curFloor === targetFloor) return seg(a.x, a.y, tx, ty, targetFloor);
      if (curFloor === 1 && targetFloor === 2) {
        // naik: ke kaki tangga -> menapaki tangga (pelan) -> turun di koridor Lt.2 -> tujuan
        return [
          ...seg(a.x, a.y, STAIR_BOTTOM.x, STAIR_BOTTOM.y, 1),
          { x: STAIR_TOP.x, y: STAIR_TOP.y, floor: 2, stair: 1 },
          { x: STAIR_LAND2.x, y: STAIR_LAND2.y, floor: 2 },
          ...seg(STAIR_LAND2.x, STAIR_LAND2.y, tx, ty, 2)
        ];
      }
      // turun: ke koridor Lt.2 -> ke atas tangga -> menuruni tangga (pelan) -> tujuan di Lt.1
      return [
        ...seg(a.x, a.y, STAIR_LAND2.x, STAIR_LAND2.y, 2),
        { x: STAIR_TOP.x, y: STAIR_TOP.y, floor: 2 },
        { x: STAIR_BOTTOM.x, y: STAIR_BOTTOM.y, floor: 1, stair: 1 },
        ...seg(STAIR_BOTTOM.x, STAIR_BOTTOM.y, tx, ty, 1)
      ];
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
      if (f2Spot && Math.random() < 0.35) {
        a.path = this._planMove(a, f2Spot.x, f2Spot.y, 2);
      } else {
        a.path = this._planMove(a, a.w[0], a.w[1], 1);
      }
    }

    say(id, t) { if (this.a[id]) this.a[id].txt = t || ''; }

    /* ===== Rapat tim AI di Ruang Diskusi Lt.1 =====
       gather(ids,{presenter,focus}) -> semua jalan ke meja rapat; waitArrive(ids) -> Promise sampai tiba;
       speak(id,teks,ms,keId,panas) -> gelembung ucapan + gestur; disperse(ids) -> bubar */
    gather(ids, o = {}) {
      const list = ids.filter(id => this.a[id]);
      if (this._viewFloor !== 1) this.setFloor(1);
      const free = MEET_SPOTS.slice();
      list.forEach(id => {
        const a = this.a[id];
        a.busy = 1; a.praying = 0; a.swimming = 0; a.sleeping = 0; a.lounging = 0; a.smoking = 0; a.preaching = 0;
        a.gamingRig = null; a.pendingSwim = null; a.pendingRig = null; a.txt = '';
        const board = o.presenter === id, sp = board ? MEET_BOARD : (free.shift() || MEET_SPOTS[0]);
        a.meeting = { fx: board ? MEET_BOARD.fx : MEET_CENTER.x, fy: board ? MEET_BOARD.fy : MEET_CENTER.y, board, look: null, heat: 0 };
        a.path = this._planMove(a, sp.x, sp.y, 1);
      });
      if (o.focus !== false) this.focusRoom();
    }

    waitArrive(ids, ms = 25000) {
      return new Promise(res => {
        const t0 = Date.now();
        const iv = setInterval(() => {
          const done = ids.every(id => !this.a[id] || !this.a[id].path.length);
          if (done || Date.now() - t0 > ms) { clearInterval(iv); res(done); }
        }, 300);
      });
    }

    speak(id, text, ms = 4500, toId, heat) {
      const a = this.a[id]; if (!a) return;
      a.txt = text || '';
      if (a.meeting) {
        this._meetSpeaker = id;
        Object.values(this.a).forEach(p => { if (p.meeting) { p.meeting.look = p === a ? null : { x: a.x, y: a.y }; p.meeting.heat = 0; } });
        const to = toId && this.a[toId];
        if (to && to.meeting) a.meeting.look = { x: to.x, y: to.y };
        a.meeting.heat = heat ? 1 : 0;
      }
      clearTimeout(a._speakT);
      a._speakT = setTimeout(() => {
        if (a.txt !== text) return;
        a.txt = '';
        if (a.meeting) {
          a.meeting.heat = 0;
          if (this._meetSpeaker === id) Object.values(this.a).forEach(p => { if (p.meeting) p.meeting.look = null; });
        }
      }, ms);
    }

    disperse(ids, o = {}) {
      ids.forEach(id => { const a = this.a[id]; if (!a) return; a.meeting = null; a.txt = ''; this.rest(id); });
      if (o.focus !== false) this.unfocusRoom();
    }

    _hookCam() {
      if (this._camHooked || !this.controls) return;
      this._camHooked = 1;
      this.controls.addEventListener('start', () => { this._camGoal = null; });   // pengguna memegang kamera -> berhenti otomatis
    }
    focusRoom() {
      if (!this.controls) return;
      const T = window.THREE; this._hookCam();
      const tg = new T.Vector3(toX(0.81), 0.7, toZ(0.30));
      this._camGoal = { target: tg, pos: new T.Vector3(tg.x + 0.3, tg.y + 8.6, tg.z + 9.6) };
    }
    unfocusRoom() {
      if (!this.controls) return;
      const T = window.THREE; this._hookCam();
      this._camGoal = { target: new T.Vector3(0.4, 0.5, 0.3), pos: new T.Vector3(0.5, 22, 23.5) };
    }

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
              line2 = a.path.length ? 'Ke balkon (area merokok) Lt.2' : 'Merokok di balkon \u{1F6AC}';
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

      if (this._skyMat) {
        this._skyMat.uniforms.topC.value.lerp(new T.Color(th.skyTop), k);
        this._skyMat.uniforms.botC.value.lerp(targetSky, k);
        this._sunDisc.material.color.lerp(new T.Color(th.disc), k);
        this._cloudMat.color.lerp(new T.Color(th.cloud), k);
        this._cloudMat.opacity += ((th.night > 0.5 ? 0.7 : 0.92) - this._cloudMat.opacity) * k;
      }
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
      if (this._camGoal && this.controls) {
        const g = this._camGoal;
        this.controls.target.lerp(g.target, 0.06); this.camera.position.lerp(g.pos, 0.06);
        if (this.camera.position.distanceTo(g.pos) < 0.08 && this.controls.target.distanceTo(g.target) < 0.08) this._camGoal = null;
      }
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
      if (this._peds) {
        this._peds.forEach(pd => {
          pd.t += 1;
          const pos = pd.g.position;
          pos.x += pd.dir * pd.speed;
          if (pos.x > pd.max) { pd.dir = -1; pd.g.rotation.y = -Math.PI / 2; }
          else if (pos.x < pd.min) { pd.dir = 1; pd.g.rotation.y = Math.PI / 2; }
          const sw = Math.sin(pd.t * 0.2 + pd.ph);
          pd.legL.rotation.x = sw * 0.7; pd.legR.rotation.x = -sw * 0.7;
          pd.armL.rotation.x = -sw * 0.5; pd.armR.rotation.x = sw * 0.5;
          pos.y = -0.43 + Math.abs(sw) * 0.04;
        });
      }

      if (this._waterTex) this._waterTex.offset.y = (t * 0.00018) % 1;
      if (this._buoy) this._buoy.position.y = 0.18 + Math.sin(t * 0.003) * 0.04;

      if (this._skyDome) {
        const cp = this.camera.position;
        this._skyDome.position.copy(cp);
        const sp = this._sunLight.position;
        const len = Math.hypot(sp.x, sp.y, sp.z) || 1;
        this._sunDisc.position.set(cp.x + sp.x / len * 135, cp.y + sp.y / len * 135, cp.z + sp.z / len * 135);
        this._clouds.forEach(c => { c.g.position.x += c.sp; if (c.g.position.x > 85) c.g.position.x = -85; });
      }

      const speed = this.walkSpeed;
      const chars = Object.values(this.a);

      // Pintu otomatis: terbuka bila ada karakter di dekatnya, menutup lagi saat sudah lewat
      if (this._doors) {
        this._doors.forEach(d => {
          let near = false;
          for (const c of chars) {
            if ((c.floor || 1) !== d.floor) continue;
            const ddx = toX(c.x) - d.cx, ddz = toZ(c.y) - d.cz;
            if (ddx * ddx + ddz * ddz < d.r * d.r) { near = true; break; }
          }
          d.t += ((near ? 1 : 0) - d.t) * 0.1;
          d.pivot.rotation.y = d.t * d.openAng;
        });
      }
      const swimmersCount = chars.filter(c => c.swimming || c.pendingSwim).length;

      chars.forEach(a => {
        if (a.path.length) {
          const nxt = a.path[0];
          if (nxt.floor) a.floor = nxt.floor;
          // gerak dihitung dalam satuan dunia agar kecepatan sama ke segala arah (x lebih lebar dari y pada denah)
          const dxw = (nxt.x - a.x) * WORLD_W, dyw = (nxt.y - a.y) * WORLD_D, distw = Math.hypot(dxw, dyw);
          const stepW = speed * WORLD_W * (nxt.stair ? 0.5 : 1);
          if (distw > 0.02) a._mv = Math.atan2(dxw, dyw);
          if (distw <= stepW * 1.25) { a.x = nxt.x; a.y = nxt.y; a.path.shift(); if (!a.path.length && a.pendingRig) a.pendingRig = null; }
          else { a.x += (dxw / distw) * stepW / WORLD_W; a.y += (dyw / distw) * stepW / WORLD_D; }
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
            } else {
              const fl = this._pickIdleFloor(a, chars);
              if (fl === 2) this._idleF2(a, chars);
              else this._idleF1(a, swimmersCount);
            }
          }
        }

        const moving = a.path.length > 0;
        // tinggi lantai dihaluskan agar naik/turun tangga terlihat mulus
        const tb = (a.floor === 2 ? FLOOR2_Y : 0);
        if (a._by === undefined) a._by = tb;
        else { a._by += (tb - a._by) * 0.08; if (Math.abs(tb - a._by) < 0.02) a._by = tb; }
        const climbing = Math.abs(tb - a._by) > 0.3;
        const floorBase = a._by;
        const wx = toX(a.x), wz = toZ(a.y);
        const m3 = a.mesh3d;
        const onCurFloor = (a.floor || 1) === this._viewFloor;

        // pose target -> dihaluskan -> diterapkan ke model 3D
        const tp = computePose(a, t, { moving, climbing });
        const cur = a._p || (a._p = poseZero());
        PK.forEach(k => { cur[k] += (tp.p[k] - cur[k]) * tp.rate; });
        a._yaw = a._yaw === undefined ? tp.yaw : a._yaw + angDiff(a._yaw, tp.yaw) * Math.min(0.5, tp.rate * 1.3);

        m3.root.visible = onCurFloor;
        m3.root.position.set(wx + cur.dx, floorBase + cur.rootY, wz + cur.dz);
        m3.root.rotation.set(0, a._yaw, 0);
        m3.bodyPivot.rotation.set(cur.bodyRX, 0, cur.bodyRZ);
        m3.bodyPivot.position.set(0, cur.bodyY, cur.bodyZ);
        m3.headGroup.rotation.set(cur.headRX, cur.headRY, cur.headRZ);
        m3.legL.rotation.set(cur.legLX, 0, cur.legLZ);
        m3.legR.rotation.set(cur.legRX, 0, cur.legRZ);
        m3.armL.rotation.set(cur.armLX, 0, cur.armLZ);
        m3.armR.rotation.set(cur.armRX, 0, cur.armRZ);
        m3.swimRing.visible = tp.ring;
        m3.cigGroup.visible = tp.cig;
        m3.cup.visible = tp.cup;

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

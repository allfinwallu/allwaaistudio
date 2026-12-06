/* videoRenderer.js v4.5 (iPadOS Safari Download & captureStream(30) Fix + (Hybrid 3D WebGL + Anti-Blank 2.5D Isometric Stage Engine for iOS/iPadOS Safari + Script-Driven Action Director + 30FPS TikTok CFR + Subtitle Tonjolan 3D + 10 Instrumen & SFX + Thumbnail 3D) */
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
window.sceneDur = s => s.buf ? s.buf.duration + 0.55 : (s.clip && isFinite(s.clip.duration) && s.clip.duration >= 1 ? Math.min(s.clip.duration, 15) : (s.itt || s.dir3d ? 2.2 : 3.8));

/* ===== SCRIPT-DRIVEN 3D CINEMATIC STAGE ENGINE (Three.js WebGL Offscreen Renderer + Pixel Validation) ===== */
class R6Stage3D {
  constructor(w = 720, h = 1280) {
    this.w = w;
    this.h = h;
    this.ok = false;
    if (!window.THREE) return;
    try {
      this.canvas = document.createElement('canvas');
      this.canvas.width = w;
      this.canvas.height = h;
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, preserveDrawingBuffer: true });
      this.renderer.setSize(w, h, false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.25;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 140);

      this.amb = new THREE.AmbientLight(0x94a3b8, 0.78);
      this.scene.add(this.amb);

      this.sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
      this.sun.position.set(10, 18, 12);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(1024, 1024);
      this.scene.add(this.sun);

      this.rim = new THREE.PointLight(0x38bdf8, 1.4, 30);
      this.rim.position.set(-6, 7, -7);
      this.scene.add(this.rim);

      this.camFill = new THREE.PointLight(0xffffff, 0.9, 20);
      this.scene.add(this.camFill);

      this.setGroup = new THREE.Group();
      this.scene.add(this.setGroup);

      this.hero = this.buildR6Rig({ shirt: 0x0d9488, pants: 0x1e293b, skin: 0xf2c9a0, hair: 0x18181b, streak: true });
      this.friend = this.buildR6Rig({ shirt: 0xf97316, pants: 0x1d4ed8, skin: 0xf2c9a0, hair: 0xfacc15, scarf: 0x38bdf8 });
      this.kid = this.buildR6Rig({ shirt: 0xfde047, pants: 0x3b82f6, skin: 0xf2c9a0, hair: 0x78350f, scale: 0.82 });
      this.watcher = this.buildR6Rig({ shirt: 0x27272a, pants: 0x18181b, skin: 0x3f3f46, watcher: true, scale: 1.28 });

      this.scene.add(this.hero.root, this.friend.root, this.kid.root, this.watcher.root);
      this.currentSet = '';
      this.ok = true;
    } catch (e) {
      this.ok = false;
    }
  }

  makeFaceTexture(emo = 'neutral', isWatcher = false, mouthOpen = 0) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);

    if (isWatcher) {
      g.fillStyle = '#ffffff';
      g.shadowColor = '#ffffff';
      g.shadowBlur = 24;
      g.beginPath();
      g.ellipse(84, 112, 26, 14, -0.18, 0, Math.PI * 2);
      g.ellipse(172, 112, 26, 14, 0.18, 0, Math.PI * 2);
      g.fill();
      const tx = new THREE.CanvasTexture(c);
      tx.needsUpdate = true;
      return tx;
    }

    const horror = emo === 'horror' || emo === 'kaget' || emo === 'scared' || emo === 'panic';
    const angry = emo === 'marah' || emo === 'angry';
    const sad = emo === 'sedih' || emo === 'sad';
    const happy = emo === 'senang' || emo === 'happy';
    const focus = emo === 'mikir' || emo === 'focus';

    g.fillStyle = '#ffffff';
    [84, 172].forEach(ex => {
      g.beginPath();
      g.ellipse(ex, 114, 24, horror ? 32 : (focus ? 18 : 22), 0, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = '#09090b';
      g.stroke();
    });

    g.fillStyle = '#09090b';
    [84, 172].forEach(ex => {
      g.beginPath();
      g.arc(ex, 114, horror ? 8 : 13, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(ex - 4, 109, 4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#09090b';
    });

    g.strokeStyle = '#09090b';
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.beginPath();
    if (angry) {
      g.moveTo(58, 76); g.lineTo(108, 92);
      g.moveTo(198, 76); g.lineTo(148, 92);
    } else if (sad || horror) {
      g.moveTo(58, 92); g.lineTo(108, 76);
      g.moveTo(198, 92); g.lineTo(148, 76);
    } else if (focus) {
      g.moveTo(60, 86); g.lineTo(108, 84);
      g.moveTo(196, 76); g.lineTo(148, 84);
    } else {
      g.moveTo(60, 82); g.lineTo(108, 80);
      g.moveTo(196, 82); g.lineTo(148, 80);
    }
    g.stroke();

    g.beginPath();
    if (horror || mouthOpen > 0.35) {
      g.fillStyle = '#7f1d1d';
      const mh = horror ? 30 : Math.max(12, Math.round(mouthOpen * 28));
      g.ellipse(128, 176, 24, mh, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    } else if (happy) {
      g.arc(128, 162, 28, 0.15, Math.PI - 0.15);
      g.stroke();
    } else if (sad || angry) {
      g.arc(128, 192, 24, Math.PI + 0.25, Math.PI * 2 - 0.25);
      g.stroke();
    } else {
      g.moveTo(104, 174); g.lineTo(152, 170);
      g.stroke();
    }

    const tx = new THREE.CanvasTexture(c);
    tx.needsUpdate = true;
    return tx;
  }

  buildR6Rig(cfg = {}) {
    const root = new THREE.Group();
    const sc = cfg.scale || 1;
    root.scale.set(sc, sc, sc);

    const matSkin = new THREE.MeshStandardMaterial({ color: cfg.skin || 0xf2c9a0, roughness: 0.55 });
    const matShirt = new THREE.MeshStandardMaterial({ color: cfg.shirt || 0x0d9488, roughness: 0.65 });
    const matPants = new THREE.MeshStandardMaterial({ color: cfg.pants || 0x1e293b, roughness: 0.7 });

    const legGeo = new THREE.BoxGeometry(0.95, 2.0, 0.95);
    legGeo.translate(0, -1.0, 0);
    const legL = new THREE.Mesh(legGeo, matPants);
    legL.position.set(-0.5, 2.0, 0);
    const legR = new THREE.Mesh(legGeo, matPants);
    legR.position.set(0.5, 2.0, 0);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 1.0), matShirt);
    torso.position.set(0, 3.0, 0);

    if (cfg.scarf) {
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.42, 1.18), new THREE.MeshStandardMaterial({ color: cfg.scarf }));
      scarf.position.set(0, 3.92, 0);
      root.add(scarf);
    }

    const armGeo = new THREE.BoxGeometry(0.92, 2.0, 0.92);
    armGeo.translate(0, -0.85, 0);
    const armL = new THREE.Mesh(armGeo, cfg.watcher ? matShirt : matSkin);
    armL.position.set(-1.5, 3.85, 0);
    const armR = new THREE.Mesh(armGeo, cfg.watcher ? matShirt : matSkin);
    armR.position.set(1.5, 3.85, 0);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 4.68, 0);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.25, 24), matSkin);
    const faceMat = new THREE.MeshBasicMaterial({ map: this.makeFaceTexture('neutral', !!cfg.watcher, 0), transparent: true });
    const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), faceMat);
    facePlane.position.set(0, 0, 0.69);

    headGroup.add(head, facePlane);

    if (!cfg.watcher) {
      const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair || 0x18181b, roughness: 0.8 });
      const hairTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 1.48), hairMat);
      hairTop.position.set(0, 0.64, -0.04);
      headGroup.add(hairTop);

      const spike1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 6), hairMat);
      spike1.position.set(-0.28, 0.97, 0.1);
      spike1.rotation.z = 0.25;
      const spike2 = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.78, 6), hairMat);
      spike2.position.set(0.24, 1.0, 0.05);
      spike2.rotation.z = -0.22;
      headGroup.add(spike1, spike2);

      if (cfg.streak) {
        const streak = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 6), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        streak.position.set(0.02, 0.98, 0.28);
        streak.rotation.x = 0.25;
        headGroup.add(streak);
      }
    }

    root.add(legL, legR, torso, armL, armR, headGroup);
    return { root, legL, legR, armL, armR, torso, headGroup, faceMat, lastKey: '', isWatcher: !!cfg.watcher };
  }

  setRigFace(rig, emo, mo = 0) {
    const moStep = mo > 0.4 ? 1 : 0;
    const key = `${emo}_${moStep}`;
    if (rig.lastKey === key) return;
    rig.lastKey = key;
    rig.faceMat.map = this.makeFaceTexture(emo, rig.isWatcher, moStep ? 0.7 : 0);
    rig.faceMat.needsUpdate = true;
  }

  applyLighting(lightMood = 'night_horror') {
    const presets = {
      night_horror: { bg: 0x070b19, fog: 0x070b19, dens: 0.024, ambCol: 0x64748b, ambInt: 0.65, sunCol: 0x93c5fd, sunInt: 0.95, rimCol: 0x38bdf8, rimInt: 1.6 },
      golden_sunset: { bg: 0x451a03, fog: 0x78350f, dens: 0.018, ambCol: 0xfde68a, ambInt: 0.85, sunCol: 0xfb923c, sunInt: 1.75, rimCol: 0xfef08a, rimInt: 1.5 },
      bright_day: { bg: 0x7dd3fc, fog: 0xbae6fd, dens: 0.012, ambCol: 0xffffff, ambInt: 0.95, sunCol: 0xfffbeb, sunInt: 1.65, rimCol: 0x38bdf8, rimInt: 0.9 },
      neon_cyber: { bg: 0x090514, fog: 0x130926, dens: 0.022, ambCol: 0xa855f7, ambInt: 0.72, sunCol: 0x22d3ee, sunInt: 1.3, rimCol: 0xf43f5e, rimInt: 2.0 },
      dramatic_red: { bg: 0x1a0404, fog: 0x2b0606, dens: 0.026, ambCol: 0xfca5a5, ambInt: 0.68, sunCol: 0xef4444, sunInt: 1.5, rimCol: 0xfacc15, rimInt: 1.8 }
    };
    const L = presets[lightMood] || presets.night_horror;
    this.scene.background = new THREE.Color(L.bg);
    this.scene.fog = new THREE.FogExp2(L.fog, L.dens);
    this.amb.color.setHex(L.ambCol);
    this.amb.intensity = L.ambInt;
    this.sun.color.setHex(L.sunCol);
    this.sun.intensity = L.sunInt;
    this.rim.color.setHex(L.rimCol);
    this.rim.intensity = L.rimInt;
  }

  buildEnvironment(setType = 'malam') {
    if (this.currentSet === setType) return;
    this.currentSet = setType;
    while (this.setGroup.children.length) this.setGroup.remove(this.setGroup.children[0]);

    const addBox = (w, h, d, col, x, y, z, emissive = 0x000000) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.78, emissive, emissiveIntensity: emissive ? 0.65 : 0 })
      );
      m.position.set(x, y, z);
      this.setGroup.add(m);
      return m;
    };

    if (setType === 'kamar') {
      addBox(26, 0.5, 26, 0x78350f, 0, -0.25, 0);
      addBox(26, 12, 0.6, 0x1e3a5f, 0, 6, -8);
      addBox(0.6, 12, 26, 0x172554, -9, 6, 0);
      addBox(4.2, 1.1, 6.5, 0x334155, -5.5, 0.55, -3.5);
      addBox(4.0, 0.5, 6.2, 0x38bdf8, -5.5, 1.25, -3.5);
      addBox(2.2, 0.4, 1.2, 0xf8fafc, -5.5, 1.6, -5.6);
      addBox(4.5, 0.3, 2.2, 0x92400e, 4.8, 2.1, -5.5);
      addBox(1.6, 0.1, 1.1, 0xd4d4d8, 4.5, 2.3, -5.4);
      addBox(1.6, 1.0, 0.1, 0x38bdf8, 4.5, 2.8, -5.9, 0x0284c7);
    } else if (setType === 'dapur' || setType === 'kafe' || setType === 'kantor') {
      addBox(28, 0.5, 28, 0x44403c, 0, -0.25, 0);
      addBox(28, 12, 0.6, 0xe2e8f0, 0, 6, -9);
      addBox(7.0, 2.2, 2.6, 0x78350f, 0, 1.1, -3.6);
      addBox(1.1, 1.3, 1.1, 0xffffff, 1.6, 2.85, -3.4);
      addBox(4.5, 3.2, 0.2, 0x38bdf8, -3.5, 4.8, -8.6, 0x0284c7);
      addBox(4.5, 3.2, 0.2, 0x38bdf8, 3.5, 4.8, -8.6, 0x0284c7);
    } else if (setType === 'taman' || setType === 'siang') {
      addBox(56, 0.5, 56, 0x22c55e, 0, -0.25, 0);
      addBox(7, 0.1, 56, 0xd6d3d1, 0, 0.02, 0);
      [[-7, -6], [8, -8], [-9, 4], [9, 3], [-7, -15], [8, -15]].forEach(([px, pz]) => {
        addBox(1.1, 4.5, 1.1, 0x78350f, px, 2.25, pz);
        addBox(4.2, 3.5, 4.2, 0x15803d, px, 5.5, pz);
      });
    } else if (setType === 'void') {
      addBox(34, 0.2, 34, 0x09090b, 0, -0.1, 0);
    } else {
      addBox(14, 0.4, 70, 0x1e293b, 0, -0.2, 0);
      addBox(6, 0.6, 70, 0x475569, -9.5, 0.1, 0);
      addBox(6, 0.6, 70, 0x475569, 9.5, 0.1, 0);
      const houseCols = [0x334155, 0x1e3a8a, 0x3f3f46, 0x312e81];
      for (let k = -2; k <= 2; k++) {
        const zPos = k * 10 - 6;
        addBox(7, 9 + (Math.abs(k) % 2) * 3, 7, houseCols[Math.abs(k) % 4], -11, 4.5, zPos);
        addBox(7, 10, 7, houseCols[(Math.abs(k) + 1) % 4], 11, 5, zPos);
        addBox(0.3, 1.6, 1.4, 0xfef08a, -7.4, 4.5, zPos, 0xfacc15);
        addBox(0.3, 1.6, 1.4, 0xfef08a, 7.4, 4.5, zPos, 0xfacc15);
        addBox(0.35, 6.5, 0.35, 0x0f172a, -6.2, 3.25, zPos + 3);
        addBox(1.1, 0.5, 1.1, 0xfef9c3, -6.2, 6.6, zPos + 3, 0xfde047);
      }
      addBox(5.5, 18, 5.5, 0x1e293b, 0, 9, -26);
      addBox(3.2, 3.2, 0.4, 0xf8fafc, 0, 14, -23.1, 0xe2e8f0);
    }
  }

  animateRig(rig, cfg, p, t, mo = 0) {
    rig.root.visible = true;
    rig.root.rotation.set(0, 0, 0);
    rig.torso.rotation.set(0, 0, 0);
    rig.headGroup.rotation.set(0, 0, 0);
    rig.armL.rotation.set(0, 0, 0);
    rig.armR.rotation.set(0, 0, 0);
    rig.legL.rotation.set(0, 0, 0);
    rig.legR.rotation.set(0, 0, 0);

    const sx = cfg.from[0], sz = cfg.from[1];
    const ex = cfg.to[0], ez = cfg.to[1];
    const curX = sx + (ex - sx) * p;
    const curZ = sz + (ez - sz) * p;
    const dx = ex - sx, dz = ez - sz;
    const dist = Math.hypot(dx, dz);

    rig.root.position.set(curX, 0, curZ);
    if (dist > 0.15) {
      rig.root.rotation.y = Math.atan2(dx, dz);
    } else if (cfg.yaw !== undefined) {
      rig.root.rotation.y = cfg.yaw;
    }

    const act = cfg.action || 'walk';
    if (act === 'walk' || act === 'sneak') {
      const spd = act === 'sneak' ? 6 : 9.5;
      const amp = act === 'sneak' ? 0.38 : 0.62;
      const swing = Math.sin(t * spd) * amp;
      rig.legL.rotation.x = swing;
      rig.legR.rotation.x = -swing;
      rig.armL.rotation.x = -swing * 0.85;
      rig.armR.rotation.x = swing * 0.85;
      rig.root.position.y = Math.abs(Math.cos(t * spd)) * 0.12;
      if (act === 'sneak') rig.torso.rotation.x = 0.25;
    } else if (act === 'run' || act === 'panic') {
      const swing = Math.sin(t * 16) * 0.95;
      rig.legL.rotation.x = swing;
      rig.legR.rotation.x = -swing;
      rig.armL.rotation.x = act === 'panic' ? -2.2 + Math.sin(t * 18) * 0.3 : -swing * 1.1;
      rig.armR.rotation.x = act === 'panic' ? -2.2 - Math.sin(t * 18) * 0.3 : swing * 1.1;
      rig.torso.rotation.x = 0.28;
      rig.root.position.y = Math.abs(Math.cos(t * 16)) * 0.22;
    } else if (act === 'look_back') {
      const swing = Math.sin(t * 8) * 0.45;
      rig.legL.rotation.x = swing;
      rig.legR.rotation.x = -swing;
      rig.headGroup.rotation.y = Math.sin(p * Math.PI) * 1.35;
      rig.armR.rotation.x = -0.8;
    } else if (act === 'point') {
      rig.armR.rotation.x = -1.55;
      rig.armR.rotation.z = -0.15;
      rig.torso.rotation.y = -0.2;
    } else if (act === 'talk') {
      rig.armR.rotation.x = -0.75 - mo * 0.65 + Math.sin(t * 7) * 0.18;
      rig.armL.rotation.x = -0.35 + Math.cos(t * 5) * 0.12;
      rig.headGroup.rotation.z = Math.sin(t * 4) * 0.08;
    } else if (act === 'sit') {
      rig.root.position.y = -0.85;
      rig.legL.rotation.x = -1.45;
      rig.legR.rotation.x = -1.45;
      rig.armR.rotation.x = -0.6 + Math.sin(t * 6) * 0.15;
    }

    this.setRigFace(rig, cfg.emo || 'neutral', mo);
  }

  renderDirectedShot(shot = {}, p = 0, el = 0, t = 0, idx = 0, mo = 0) {
    if (!this.ok) return null;
    try {
      const gl = this.renderer.getContext();
      if (gl && gl.isContextLost && gl.isContextLost()) {
        this.ok = false;
        return null;
      }

      const d = shot.dir3d || shot.itt || {};
      const setType = d.set || (idx % 3 === 0 ? 'malam' : idx % 3 === 1 ? 'kamar' : 'taman');
      const lightMood = d.lighting || (setType === 'taman' ? 'bright_day' : setType === 'kafe' ? 'golden_sunset' : 'night_horror');

      this.buildEnvironment(setType);
      this.applyLighting(lightMood);

      [this.hero, this.friend, this.kid, this.watcher].forEach(r => (r.root.visible = false));

      const act = d.action || (idx % 2 === 0 ? 'walk' : 'talk');
      const emo = d.emo || 'netral';
      const cast = d.cast || (idx % 3 === 1 ? 'duo_friend' : idx % 4 === 2 ? 'duo_kid' : 'solo');

      if (act === 'walk' || act === 'run' || act === 'sneak' || act === 'look_back') {
        this.animateRig(this.hero, { from: [-0.8, 3.8], to: [-0.5, -1.8], action: act, emo }, p, t, mo);
      } else if (cast.startsWith('duo_')) {
        this.animateRig(this.hero, { from: [-1.4, 1.2], to: [-1.1, 0.4], yaw: 0.65, action: act === 'talk' ? 'talk' : 'point', emo }, p, t, mo);
      } else {
        this.animateRig(this.hero, { from: [0, 1.4], to: [0, 0.6], yaw: 0.12, action: act, emo }, p, t, mo);
      }

      if (cast === 'duo_friend' || cast === 'trio') {
        this.animateRig(this.friend, {
          from: act === 'walk' || act === 'run' ? [1.3, 4.2] : [1.4, 1.0],
          to: act === 'walk' || act === 'run' ? [1.1, -1.4] : [1.1, 0.4],
          yaw: act === 'walk' || act === 'run' ? 3.14 : -0.65,
          action: act === 'walk' || act === 'run' ? act : 'talk',
          emo: emo === 'horror' ? 'kaget' : 'senang'
        }, p, t, mo * 0.4);
      }

      if (cast === 'duo_kid' || cast === 'trio') {
        this.animateRig(this.kid, {
          from: [1.6, 2.2],
          to: [1.3, 0.8],
          yaw: -0.5,
          action: act === 'run' ? 'run' : 'walk',
          emo: emo === 'horror' ? 'sedih' : 'senang'
        }, p, t, 0);
      }

      if (d.watcher || cast === 'chase') {
        this.animateRig(this.watcher, { from: [0.4, 6.8], to: [0.2, 1.6], action: 'walk', emo: 'watcher' }, p, t, 0);
      }

      const camStyle = d.camera || ['follow_walk', 'orbit_two', 'low_angle', 'over_shoulder'][idx % 4];
      const heroPos = this.hero.root.position;

      if (camStyle === 'follow_walk') {
        this.camera.position.set(heroPos.x + 1.4, 4.3, heroPos.z + 6.4);
        this.camera.lookAt(heroPos.x + 0.3, 3.6, heroPos.z - 1.5);
      } else if (camStyle === 'orbit_two') {
        const ang = -0.45 + p * 0.9;
        this.camera.position.set(Math.sin(ang) * 7.8, 4.6, heroPos.z + Math.cos(ang) * 7.2);
        this.camera.lookAt(0, 3.5, heroPos.z);
      } else if (camStyle === 'low_angle') {
        this.camera.position.set(heroPos.x - 2.0 + p * 1.0, 2.2, heroPos.z + 5.8);
        this.camera.lookAt(heroPos.x + 0.2, 4.0, heroPos.z);
      } else if (camStyle === 'over_shoulder') {
        this.camera.position.set(heroPos.x - 1.5, 4.8, heroPos.z + 3.4);
        this.camera.lookAt(0.8, 3.8, heroPos.z - 2.0);
      } else {
        this.camera.position.set(heroPos.x + 0.2, 4.8, heroPos.z + 4.8 - p * 0.9);
        this.camera.lookAt(heroPos.x, 4.3, heroPos.z);
      }

      this.camFill.position.copy(this.camera.position);
      this.renderer.render(this.scene, this.camera);

      // Verifikasi piksel WebGL di Safari iPadOS agar tidak menyalin kanvas kosong
      if (gl && this.checkedOnce !== true) {
        const px = new Uint8Array(4);
        gl.readPixels((this.w / 2) | 0, (this.h / 2) | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (px[0] === 0 && px[1] === 0 && px[2] === 0 && px[3] === 0) {
          this.ok = false;
          return null;
        }
        this.checkedOnce = true;
      }
      return this.canvas;
    } catch (err) {
      this.ok = false;
      return null;
    }
  }
}

class VideoRenderer {
  constructor(w = 720, h = 1280) {
    this.w = w;
    this.h = h;
    this.r6_3d = null;
  }

  get3D() {
    if (!this.r6_3d) this.r6_3d = new R6Stage3D(this.w, this.h);
    return this.r6_3d;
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

  getActiveWordState(s, p, el) {
    const ws = String(s.text || '').split(/\s+/).filter(Boolean);
    if (!ws.length) return { ws: [], idx: 0, prog: 0 };

    if (Array.isArray(s.words) && s.words.length === ws.length) {
      const tSpeak = Math.max(0, el - 0.12);
      let idx = 0;
      for (let i = 0; i < s.words.length; i++) {
        if (tSpeak >= (s.words[i].t0 || 0)) idx = i;
        else break;
      }
      const cur = s.words[idx] || { t0: 0, t1: 0.3 };
      const span = Math.max(0.08, (cur.t1 || cur.t0 + 0.25) - (cur.t0 || 0));
      const prog = Math.min(1, Math.max(0, (tSpeak - (cur.t0 || 0)) / span));
      return { ws, idx, prog };
    }

    const totalP = Math.min(0.9999, Math.max(0, p * 1.06));
    const exact = totalP * ws.length;
    const idx = Math.min(ws.length - 1, Math.floor(exact));
    const prog = exact - idx;
    return { ws, idx, prog };
  }

  /* ===== Subtitle Variatif + 1 Kata Bawah dengan Tonjolan 3D ===== */
  drawSubtitles(g, s, i, p, el, t) {
    const caps = (this.opt && this.opt.caps) || 'pop1';
    if (!s.text || caps === 'none') return;

    const { w, h } = this;
    const { ws, idx, prog } = this.getActiveWordState(s, p, el);
    if (!ws.length) return;

    if (caps === 'pop1') {
      const word = ws[idx].toUpperCase();
      const spring = prog < 0.28
        ? 0.72 + (prog / 0.28) * 0.46
        : Math.max(1.0, 1.18 - (prog - 0.28) * 0.35);

      const accents = ['#facc15', '#38bdf8', '#4ade80', '#fb923c', '#f472b6', '#ef4444'];
      const isAlert = /DILARANG|AWAS|BAHAYA|JANGAN|TERNYATA|PARAH|MATI|HILANG|TERKEJUT|HATI-HATI/i.test(word);
      const pillCol = isAlert ? '#ef4444' : accents[idx % accents.length];
      const txtCol = isAlert ? '#ffffff' : '#09090b';

      g.save();
      const yPos = h * 0.84;
      const tilt = ((idx % 3) - 1) * 0.045;
      g.translate(w / 2, yPos);
      g.rotate(tilt);
      g.scale(spring, spring);

      const fontSize = Math.round(w * 0.128);
      g.font = `900 ${fontSize}px "Montserrat", "Arial Black", system-ui, sans-serif`;
      const rawW = g.measureText(word).width;
      const maxBoxW = w * 0.86;
      const textScale = rawW > maxBoxW - 64 ? (maxBoxW - 64) / rawW : 1;
      const boxW = Math.min(maxBoxW, Math.max(w * 0.34, rawW * textScale + 68));
      const boxH = fontSize * 1.42;

      g.fillStyle = '#09090b';
      g.beginPath();
      g.roundRect(-boxW / 2 + 6, -boxH / 2 + 12, boxW, boxH, 24);
      g.fill();

      g.fillStyle = pillCol;
      g.strokeStyle = '#ffffff';
      g.lineWidth = 6;
      g.beginPath();
      g.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 24);
      g.fill();
      g.stroke();

      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.beginPath();
      g.roundRect(-boxW / 2 + 10, -boxH / 2 + 6, boxW - 20, boxH * 0.32, 14);
      g.fill();

      g.scale(textScale, 1);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (isAlert) {
        g.lineJoin = 'round';
        g.lineWidth = 10;
        g.strokeStyle = '#09090b';
        g.strokeText(word, 0, 3);
      }
      g.fillStyle = txtCol;
      g.fillText(word, 0, 3);
      g.restore();
      return;
    }

    if (caps === 'neon1') {
      const word = ws[idx].toUpperCase();
      const bounce = prog < 0.25 ? 0.8 + (prog / 0.25) * 0.35 : Math.max(1.0, 1.15 - (prog - 0.25) * 0.3);
      const cols = ['#fde047', '#38bdf8', '#a3e635', '#fb7185', '#c084fc'];
      const col = cols[idx % cols.length];

      g.save();
      g.translate(w / 2, h * 0.84);
      g.scale(bounce, bounce);
      const fontSize = Math.round(w * 0.145);
      g.font = `900 ${fontSize}px "Montserrat", "Arial Black", system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = Math.round(w * 0.032);
      g.strokeStyle = '#000000';
      g.shadowColor = col;
      g.shadowBlur = 24;
      g.strokeText(word, 0, 0, w * 0.9);
      g.shadowBlur = 0;
      g.fillStyle = col;
      g.fillText(word, 0, 0, w * 0.9);
      g.restore();
      return;
    }

    if (caps === 'karaoke') {
      const chunkSize = 4;
      const chunkIdx = Math.floor(idx / chunkSize);
      const group = ws.slice(chunkIdx * chunkSize, (chunkIdx + 1) * chunkSize);
      const activeInGroup = idx % chunkSize;

      g.save();
      const fontSize = Math.round(w * 0.068);
      g.font = `900 ${fontSize}px system-ui, sans-serif`;
      g.textBaseline = 'middle';
      const upper = group.map(x => x.toUpperCase());
      const widths = upper.map(u => g.measureText(u + ' ').width);
      const totalW = widths.reduce((a, b) => a + b, 0);
      const scaleX = totalW > w * 0.88 ? (w * 0.88) / totalW : 1;

      const yPos = h * 0.84;
      const bgW = Math.min(w * 0.94, totalW * scaleX + 44);
      g.fillStyle = 'rgba(10, 10, 18, 0.78)';
      g.beginPath();
      g.roundRect(w / 2 - bgW / 2, yPos - fontSize * 0.95, bgW, fontSize * 1.9, 20);
      g.fill();

      g.translate(w / 2, yPos);
      g.scale(scaleX, 1);
      let curX = -totalW / 2;

      upper.forEach((uw, k) => {
        const isCur = k === activeInGroup;
        const wCenter = curX + widths[k] / 2;
        if (isCur) {
          const pillW = widths[k] + 8;
          g.fillStyle = '#f97316';
          g.beginPath();
          g.roundRect(wCenter - pillW / 2, -fontSize * 0.72, pillW, fontSize * 1.44, 12);
          g.fill();
        }
        g.textAlign = 'center';
        g.fillStyle = isCur ? '#ffffff' : 'rgba(255,255,255,0.72)';
        g.fillText(uw, wCenter, 2);
        curX += widths[k];
      });
      g.restore();
      return;
    }

    if (caps === 'big') {
      const k = Math.min(Math.max(0, ws.length - 1), Math.floor(Math.min(0.999, p * 1.05) * ws.length / 2) * 2);
      const ch = ws.slice(k, k + 2).join(' ').toUpperCase();
      g.save();
      g.font = `900 ${w * 0.125}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.lineJoin = 'round';
      g.lineWidth = w * 0.026;
      g.strokeStyle = '#000';
      g.fillStyle = '#fff';
      g.strokeText(ch, w / 2, h * 0.2, w * 0.92);
      g.fillText(ch, w / 2, h * 0.2, w * 0.92);
      g.restore();
      return;
    }

    g.save();
    g.font = `bold ${w * 0.056}px system-ui, sans-serif`;
    g.textAlign = 'center';
    const shown = s.text.slice(0, Math.ceil(s.text.length * Math.min(1, p * 2.4)));
    const full = this.wrap(g, s.text, w * 0.82).length;
    const ls = this.wrap(g, shown, w * 0.82);
    const y0 = h * 0.82 - (full - 1) * w * 0.04;
    g.fillStyle = 'rgba(0,0,0,.55)';
    g.beginPath();
    g.roundRect(w * 0.05, y0 - w * 0.075, w * 0.9, full * w * 0.08 + w * 0.045, 18);
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = 'rgba(0,0,0,.85)';
    g.fillStyle = '#fff';
    ls.forEach((l, k) => {
      g.strokeText(l, w / 2, y0 + k * w * 0.08);
      g.fillText(l, w / 2, y0 + k * w * 0.08);
    });
    g.restore();
  }

  /* ===== ANTI-BLANK 2.5D ISOMETRIC STAGE RENDERER (Berjalan mulus di Safari iPadOS walau WebGL terbatas) ===== */
  drawBlockyR6(g, cx, cy, R, t, mo, emo, isWatcher = false, shirtCol = '#0d9488', act = 'walk', dir = 1) {
    const walkPhase = t * (act === 'run' || act === 'panic' ? 16 : 9);
    const swing = act === 'walk' || act === 'run' || act === 'panic' || act === 'look_back' ? Math.sin(walkPhase) * R * 0.35 : 0;
    const bob = Math.abs(Math.cos(walkPhase)) * R * 0.14;
    const ol = '#09090b';

    g.save();
    g.translate(cx, cy - bob);
    g.scale(dir, 1);
    g.lineJoin = 'round';
    g.lineWidth = Math.max(3, R * 0.075);
    g.strokeStyle = ol;

    // Bayangan tanah 3D
    g.fillStyle = 'rgba(0,0,0,0.38)';
    g.beginPath();
    g.ellipse(0, R * 3.55 + bob, R * 1.45, R * 0.32, 0, 0, Math.PI * 2);
    g.fill();

    if (isWatcher) {
      // Kaki Watcher
      g.fillStyle = '#18181b';
      g.beginPath();
      g.roundRect(-R * 0.95 + swing * 0.6, R * 1.4, R * 0.82, R * 2.3, 8);
      g.roundRect(R * 0.15 - swing * 0.6, R * 1.4, R * 0.82, R * 2.3, 8);
      g.fill();
      g.stroke();
      // Torso tinggi Watcher
      g.fillStyle = '#27272a';
      g.beginPath();
      g.roundRect(-R * 1.35, -R * 1.8, R * 2.7, R * 3.4, 10);
      g.fill();
      g.stroke();
      // Lengan panjang menjulur
      g.fillStyle = '#3f3f46';
      g.beginPath();
      g.roundRect(R * 0.9, -R * 1.4, R * 2.2, R * 0.65, 8);
      g.fill();
      g.stroke();
      // Kepala kotak tinggi
      g.fillStyle = '#3f3f46';
      g.beginPath();
      g.roundRect(-R * 0.95, -R * 3.1, R * 1.9, R * 1.5, 12);
      g.fill();
      g.stroke();
      // Mata putih menyala
      g.save();
      g.shadowColor = '#ffffff';
      g.shadowBlur = 22;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(-R * 0.3, -R * 2.35, R * 0.2, R * 0.12, -0.15, 0, Math.PI * 2);
      g.ellipse(R * 0.42, -R * 2.35, R * 0.2, R * 0.12, 0.15, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.restore();
      return;
    }

    // Kaki R6 melangkah
    g.fillStyle = '#1e293b';
    g.beginPath();
    g.roundRect(-R * 0.88 - swing, R * 1.85, R * 0.82, R * 1.65, 8);
    g.roundRect(R * 0.06 + swing, R * 1.85, R * 0.82, R * 1.65, 8);
    g.fill();
    g.stroke();

    // Lengan belakang
    g.fillStyle = SK;
    g.beginPath();
    g.roundRect(-R * 1.55 - swing * 0.7, R * 0.25, R * 0.58, R * 1.75, 8);
    g.fill();
    g.stroke();

    // Torso R6 + efek bevel 3D samping
    g.fillStyle = shirtCol;
    g.beginPath();
    g.roundRect(-R * 1.02, R * 0.1, R * 2.04, R * 1.9, 10);
    g.fill();
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.fillRect(-R * 0.92, R * 0.18, R * 0.45, R * 1.72);

    // Lengan depan (mengayun / menunjuk / panik)
    g.save();
    g.translate(R * 1.15, R * 0.35);
    if (act === 'point') g.rotate(-1.25);
    else if (act === 'panic') g.rotate(-2.3 + Math.sin(t * 18) * 0.25);
    else if (act === 'talk') g.rotate(-0.65 - mo * 0.5);
    else g.rotate(swing * 0.02);
    g.fillStyle = SK;
    g.beginPath();
    g.roundRect(-R * 0.25, 0, R * 0.58, R * 1.75, 8);
    g.fill();
    g.stroke();
    g.restore();

    // Kepala R6 (tabung membulat)
    g.fillStyle = SK;
    g.beginPath();
    g.roundRect(-R * 0.9, -R * 1.45, R * 1.8, R * 1.52, 24);
    g.fill();
    g.stroke();

    // Rambut spiky hitam + streak putih
    g.fillStyle = '#18181b';
    g.beginPath();
    g.moveTo(-R * 0.98, -R * 0.95);
    g.lineTo(-R * 1.06, -R * 1.65);
    g.lineTo(-R * 0.45, -R * 1.45);
    g.lineTo(0, -R * 1.82);
    g.lineTo(R * 0.45, -R * 1.45);
    g.lineTo(R * 1.04, -R * 1.62);
    g.lineTo(R * 0.96, -R * 0.95);
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.moveTo(-R * 0.18, -R * 1.45);
    g.lineTo(0, -R * 1.78);
    g.lineTo(R * 0.22, -R * 1.45);
    g.closePath();
    g.fill();

    // Ekspresi wajah
    const lookShift = act === 'look_back' ? -R * 0.18 : R * 0.08;
    const ex = R * 0.36, ey = -R * 0.72;
    const horror = emo === 'horror' || emo === 'kaget' || emo === 'panic';
    g.fillStyle = '#ffffff';
    [-1, 1].forEach(d => {
      g.beginPath();
      g.ellipse(d * ex + lookShift, ey, R * 0.21, horror ? R * 0.27 : R * 0.19, 0, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = R * 0.045;
      g.stroke();
    });
    g.fillStyle = '#09090b';
    [-1, 1].forEach(d => {
      g.beginPath();
      g.arc(d * ex + lookShift * 1.2, ey, horror ? R * 0.07 : R * 0.11, 0, Math.PI * 2);
      g.fill();
    });

    const my = -R * 0.22;
    if (mo > 0.18 || horror) {
      g.fillStyle = '#7f1d1d';
      g.beginPath();
      g.ellipse(lookShift, my, R * 0.22, R * Math.max(0.14, 0.22 * mo), 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = ol;
      g.lineWidth = R * 0.055;
      g.stroke();
    } else {
      g.strokeStyle = ol;
      g.lineWidth = R * 0.055;
      g.beginPath();
      if (emo === 'senang') g.arc(lookShift, my - R * 0.08, R * 0.22, 0.15, Math.PI - 0.15);
      else { g.moveTo(-R * 0.2 + lookShift, my); g.lineTo(R * 0.2 + lookShift, my - R * 0.04); }
      g.stroke();
    }
    g.restore();
  }

  render25DStage(g, shot, p, el, t, i, mo) {
    const { w, h } = this;
    const d = shot.dir3d || shot.itt || {};
    const setType = d.set || (i % 3 === 0 ? 'malam' : i % 3 === 1 ? 'kamar' : 'taman');
    const light = d.lighting || (setType === 'taman' ? 'bright_day' : setType === 'kafe' ? 'golden_sunset' : 'night_horror');

    // 1. Langit & Pencahayaan Dinamis
    const skyPal = {
      night_horror: ['#050814', '#0f172a', '#1e293b'],
      golden_sunset: ['#451a03', '#b45309', '#f59e0b'],
      bright_day: ['#0284c7', '#38bdf8', '#bae6fd'],
      neon_cyber: ['#090514', '#3b0764', '#0e7490'],
      dramatic_red: ['#180303', '#450a0a', '#7f1d1d']
    }[light] || ['#050814', '#0f172a', '#1e293b'];

    const skyGrad = g.createLinearGradient(0, 0, 0, h * 0.68);
    skyGrad.addColorStop(0, skyPal[0]);
    skyGrad.addColorStop(0.6, skyPal[1]);
    skyGrad.addColorStop(1, skyPal[2]);
    g.fillStyle = skyGrad;
    g.fillRect(0, 0, w, h);

    // Efek kamera zoom & pan bergerak mengikuti aksi
    const camZoom = 1.0 + p * 0.08;
    const panX = (0.5 - p) * w * 0.08;
    g.save();
    g.translate(w / 2 + panX, h / 2);
    g.scale(camZoom, camZoom);
    g.translate(-w / 2, -h / 2);

    // 2. Latar Perspektif 2.5D Sesuai Naskah
    if (setType === 'taman' || setType === 'siang') {
      // Matahari / Bulan & Awan
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.beginPath(); g.arc(w * 0.22, h * 0.16, 48, 0, 7); g.arc(w * 0.28, h * 0.15, 58, 0, 7); g.fill();
      // Padang rumput berperspektif
      g.fillStyle = '#15803d';
      g.fillRect(-w * 0.2, h * 0.60, w * 1.4, h * 0.45);
      // Jalan setapak perspektif
      g.fillStyle = '#d6d3d1';
      g.beginPath();
      g.moveTo(w * 0.38, h * 0.60);
      g.lineTo(w * 0.62, h * 0.60);
      g.lineTo(w * 0.92, h * 1.05);
      g.lineTo(w * 0.08, h * 1.05);
      g.closePath();
      g.fill();
      // Pohon-pohon 3D blocky
      [[0.14, 0.56, 1], [0.86, 0.56, 1], [0.26, 0.58, 0.7], [0.74, 0.58, 0.7]].forEach(([px, py, sc]) => {
        g.fillStyle = '#78350f';
        g.fillRect(w * px - 14 * sc, h * py - 70 * sc, 28 * sc, 90 * sc);
        g.fillStyle = '#22c55e';
        g.beginPath();
        g.roundRect(w * px - 58 * sc, h * py - 150 * sc, 116 * sc, 95 * sc, 16);
        g.fill();
      });
    } else if (setType === 'kamar' || setType === 'kafe') {
      // Ruangan 2.5D dengan dinding, jendela, dan meja/kasur
      g.fillStyle = setType === 'kafe' ? '#451a03' : '#1e293b';
      g.fillRect(-w * 0.2, 0, w * 1.4, h * 0.64);
      g.fillStyle = setType === 'kafe' ? '#78350f' : '#334155';
      g.fillRect(-w * 0.2, h * 0.64, w * 1.4, h * 0.4);
      // Jendela besar cahaya masuk
      g.fillStyle = light === 'golden_sunset' ? '#fcd34d' : '#38bdf8';
      g.fillRect(w * 0.14, h * 0.16, w * 0.32, h * 0.26);
      g.strokeStyle = '#0f172a';
      g.lineWidth = 8;
      g.strokeRect(w * 0.14, h * 0.16, w * 0.32, h * 0.26);
      // Meja / Kasur
      g.fillStyle = '#92400e';
      g.beginPath();
      g.roundRect(w * 0.56, h * 0.56, w * 0.36, h * 0.16, 12);
      g.fill();
    } else {
      // Jalan Kota Malam + Bulan + Menara Jam + Gedung Perspektif
      g.fillStyle = '#fef08a';
      g.beginPath();
      g.arc(w * 0.78, h * 0.15, 46, 0, Math.PI * 2);
      g.fill();
      // Menara Jam di tengah jauh
      g.fillStyle = '#1e293b';
      g.fillRect(w * 0.41, h * 0.22, w * 0.18, h * 0.42);
      g.fillStyle = '#f8fafc';
      g.beginPath();
      g.arc(w * 0.50, h * 0.30, 32, 0, Math.PI * 2);
      g.fill();
      // Deretan gedung kiri & kanan
      [
        [0.02, 0.28, 0.22, 0.36, '#1e3a8a'],
        [0.22, 0.36, 0.17, 0.28, '#334155'],
        [0.61, 0.35, 0.17, 0.29, '#312e81'],
        [0.76, 0.26, 0.24, 0.38, '#1e293b']
      ].forEach(([bx, by, bw, bh, col]) => {
        g.fillStyle = col;
        g.fillRect(w * bx, h * by, w * bw, h * bh);
        g.fillStyle = '#fde047';
        for (let r = 0; r < 3; r++) {
          g.fillRect(w * bx + 18, h * by + 24 + r * 42, 22, 24);
          g.fillRect(w * bx + 54, h * by + 24 + r * 42, 22, 24);
        }
      });
      // Aspal Jalan & Trotoar Perspektif
      g.fillStyle = '#334155';
      g.fillRect(-w * 0.2, h * 0.62, w * 1.4, h * 0.42);
      g.fillStyle = '#0f172a';
      g.beginPath();
      g.moveTo(w * 0.32, h * 0.62);
      g.lineTo(w * 0.68, h * 0.62);
      g.lineTo(w * 1.05, h * 1.05);
      g.lineTo(-w * 0.05, h * 1.05);
      g.closePath();
      g.fill();
      // Garis marka jalan bergerak mengikuti langkah
      g.fillStyle = '#facc15';
      const dashOff = (p * 120) % 60;
      for (let k = 0; k < 4; k++) {
        const yMark = h * 0.65 + k * 75 + dashOff;
        g.fillRect(w * 0.49, yMark, 12, 34);
      }
    }

    // 3. Karakter R6 Bergerak Sesuai Naskah
    const act = d.action || 'walk';
    const emo = d.emo || 'kaget';
    const cast = d.cast || 'solo';
    const isMoving = act === 'walk' || act === 'run' || act === 'sneak' || act === 'look_back';
    const heroX = isMoving ? w * (0.28 + p * 0.24) : w * 0.38;
    const heroY = h * 0.56;

    // Antagonis / Watcher di belakang jika ada ancaman
    if (d.watcher || cast === 'chase') {
      const watchX = isMoving ? w * (0.14 + p * 0.22) : w * 0.68;
      this.drawBlockyR6(g, watchX, h * 0.50, w * 0.13, t, 0, 'watcher', true, '#27272a', 'walk', 1);
    }

    // Pemeran Kedua (Teman / Anak)
    if (cast === 'duo_friend' || cast === 'trio') {
      const friendX = isMoving ? heroX + w * 0.18 : w * 0.64;
      this.drawBlockyR6(g, friendX, heroY + 8, w * 0.135, t + 0.4, mo * 0.4, emo === 'horror' ? 'kaget' : 'senang', false, '#f97316', act, isMoving ? 1 : -1);
    }
    if (cast === 'duo_kid' || cast === 'trio') {
      this.drawBlockyR6(g, w * 0.72, heroY + 24, w * 0.11, t + 0.8, 0, 'sedih', false, '#facc15', 'walk', -1);
    }

    // Hero Utama (Kai)
    this.drawBlockyR6(g, heroX, heroY, w * 0.145, t, mo, emo, false, '#0d9488', act, 1);

    g.restore();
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

  /* Overlay Sinematik 3D (Badge Episode + Ikon Pop Bounce + Subtitle) */
  drawDirectedOverlay(g, s, i, p, el, t) {
    const { w, h } = this;
    const d = s.dir3d || s.itt || {};

    const vig = g.createRadialGradient(w / 2, h / 2, w * 0.32, w / 2, h / 2, h * 0.78);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.48)');
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);

    const epTag = (this.opt && this.opt.epLabel) || d.epLabel || '';
    if (epTag) {
      g.save();
      g.fillStyle = 'rgba(15, 23, 42, 0.85)';
      g.strokeStyle = '#f97316';
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(28, 34, 230, 44, 12);
      g.fill();
      g.stroke();
      g.fillStyle = '#ffedd5';
      g.font = '800 20px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(epTag.toUpperCase(), 143, 57);
      g.restore();
    }

    if (d.icon) {
      const pop = el < 0.18 ? (el / 0.18) * 1.18 : Math.max(1, 1.18 - (el - 0.18) * 0.6);
      g.save();
      g.translate(w / 2, h * 0.20);
      g.scale(pop, pop);
      const isSub = d.icon === 'sub';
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
        g.arc(0, 0, 58, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        const iconMap = {
          bedX: '🛏️❌',
          coffee: '☕⚡',
          zzz: '💤',
          years: '⏳10THN',
          glow: '👁️✨',
          warn: '⚠️',
          door: '🚪🔒',
          idea: '💡',
          fire: '🔥',
          money: '💰'
        };
        g.font = '900 40px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#ffffff';
        g.fillText(iconMap[d.icon] || d.icon, 0, 4);
      }
      g.restore();
    }

    const caps = (this.opt && this.opt.caps) || 'pop1';
    if (caps === 'itt_center') {
      if (s.text) {
        const ws = s.text.split(/\s+/).filter(Boolean);
        const chunkSize = 3;
        const totalChunks = Math.max(1, Math.ceil(ws.length / chunkSize));
        const idx = Math.min(totalChunks - 1, Math.floor(Math.min(0.999, p * 1.04) * totalChunks));
        const vis = ws.slice(idx * chunkSize, (idx + 1) * chunkSize);

        const kwMap = new Map();
        (d.keywords || []).forEach(k => {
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
    } else {
      this.drawSubtitles(g, s, i, p, el, t);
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

    // 1. MODE ADEGAN 3D SINEMATIK MENGIKUTI NASKAH (WebGL 3D dengan Auto-Fallback ke 2.5D Isometric Stage)
    if (s.dir3d || s.itt || (this.opt && (this.opt.is3DStage || this.opt.isInThisTown))) {
      const cl = s.clip && s.clip.readyState >= 2 ? s.clip : null, src = cl || s.img;
      if (src) {
        const sw = cl ? cl.videoWidth : src.width, sh = cl ? cl.videoHeight : src.height;
        const z = cl ? 1.02 : 1.08 + 0.08 * p;
        const r = Math.max(w / sw, h / sh) * z, iw = sw * r, ih = sh * r;
        g.drawImage(src, (w - iw) / 2, (h - ih) / 2, iw, ih);
      } else {
        const st3d = this.get3D();
        const cv3d = st3d.ok ? st3d.renderDirectedShot(s, p, el, t, i, mo) : null;
        if (cv3d) {
          g.drawImage(cv3d, 0, 0, w, h);
        } else {
          // Anti-Blank 2.5D Stage: Selalu tampilkan panggung berperspektif + karakter berjalan/beraksi
          this.render25DStage(g, s, p, el, t, i, mo);
        }
      }

      const d = s.dir3d || s.itt || {};
      if (d.flash && el < 0.16) {
        g.fillStyle = d.flash === 'red' ? `rgba(220,38,38,${0.65 * (1 - el / 0.16)})` : `rgba(255,255,255,${0.75 * (1 - el / 0.16)})`;
        g.fillRect(0, 0, w, h);
      }

      this.drawDirectedOverlay(g, s, i, p, el, t);
      g.fillStyle = '#f97316';
      g.fillRect(0, h - 8, w * ((i + p) / n), 8);
      return;
    }

    // 2. MODE KARTUN 2D
    const toon = this.opt && this.opt.toon && s.toon && !(s.clip && s.clip.readyState >= 2);
    if (toon) this.toonScene(g, s, P, i, p, el, t, mo, side);
    else {
      // 3. MODE GAMBAR AI EKSTERNAL
      const cl = s.clip && s.clip.readyState >= 2 ? s.clip : null, src = cl || s.img;
      if (src) {
        const sw = cl ? cl.videoWidth : src.width, sh = cl ? cl.videoHeight : src.height;
        const camType = i % 4;
        const z = cl ? 1.02 : (camType === 1 ? 1.24 - 0.08 * p : 1.14 + 0.09 * p);
        const r = Math.max(w / sw, h / sh) * z, iw = sw * r, ih = sh * r;
        const dx = cl ? 0 : (camType === 2 ? (p - 0.5) * w * 0.09 : (p - 0.5) * w * 0.07 * -side);
        const dy = cl ? 0 : (camType === 3 ? (0.5 - p) * h * 0.05 : 0);
        g.drawImage(src, (w - iw) / 2 + dx, (h - ih) / 2 + dy, iw, ih);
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
      bg.addColorStop(1, 'rgba(0,0,0,.72)');
      g.fillStyle = bg;
      g.fillRect(0, h * 0.6, w, h * 0.4);
      if (!s.clean) this.presenter(g, P, side > 0 ? w * 0.23 : w * 0.77, h * 0.53, w * 0.105, t, mo, el, side);
    }

    this.drawSubtitles(g, s, i, p, el, t);

    g.fillStyle = 'rgba(255,255,255,.85)';
    g.fillRect(0, h - 6, w * ((i + p) / n), 6);
    if (el < 0.22) {
      g.fillStyle = `rgba(0,0,0,${1 - el / 0.22})`;
      g.fillRect(0, 0, w, h);
    }
  }

  /* ===== Render Deterministik 30 FPS Konstan ===== */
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

    const st = cv.captureStream(30);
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

  /* ===== Helper 2D Toon ===== */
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
    }
    const ex = R * 0.4, ey = -R * 0.02, bl = (t % 3.6) < 0.12 ? 0.1 : 1;
    g.fillStyle = ol;
    [-1, 1].forEach(d => {
      g.beginPath();
      g.ellipse(d * ex, ey, R * 0.1, R * 0.15 * bl, 0, 0, 7);
      g.fill();
    });
    const my = R * 0.5;
    if (mo > 0.12) {
      g.fillStyle = '#7a1f2b';
      g.beginPath();
      g.ellipse(0, my, R * 0.24, R * (0.05 + 0.24 * mo), 0, 0, 7);
      g.fill();
      g.stroke();
    } else {
      g.beginPath();
      g.arc(0, my - R * 0.12, R * 0.2, 0.2, Math.PI - 0.2);
      g.stroke();
    }
    g.restore();
  }

  toonScene(g, s, P, i, p, el, t, mo, side) {
    const { w, h } = this, T = s.toon, C = { kamar: { wall: '#5aa896', wall2: '#4f9a88', floor: '#b9855a', desk: '#9c6b43' }, kantor: { wall: '#7aa2d6', wall2: '#6c93c6', floor: '#c9b79c', desk: '#8a6a4a' }, jalan: { wall: '#8fd0f0', wall2: '#7bc0e4', floor: '#6b7280', desk: '#4b5563' }, malam: { wall: '#111827', wall2: '#0f172a', floor: '#1e293b', desk: '#334155' } }[T.bg] || { wall: '#5aa896', wall2: '#4f9a88', floor: '#b9855a', desk: '#9c6b43' };
    const e = Math.min(1, el / 0.45), ease = 1 - Math.pow(1 - e, 3), z = 1 + 0.06 * p, R = w * 0.15, cx = w * (side > 0 ? 0.4 : 0.6), cy = h * 0.46, desk = h * 0.70;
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
    g.restore();
  }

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
}

/* ===== Studio Thumbnail Generator (8 Preset 3D & 2.5D Anti-Blank) ===== */
const THUMBNAIL_PRESETS = [
  { id: 'in_this_town', name: 'In This Town 3D (Hero vs Watcher)', bg: '#180404', accent: '#ef4444', badge: 'DILARANG!', mode: 'itt3d' },
  { id: 'duo_3d_action', name: 'Aksi Karakter 3D Berdua (Walk & Talk)', bg: '#0c192c', accent: '#38bdf8', badge: 'KISAH NYATA', mode: 'duo3d' },
  { id: 'barber_viral', name: 'Drama Barbershop / Tempat Kerja', bg: '#1c1205', accent: '#facc15', badge: 'PARAH!!', mode: 'scene' },
  { id: 'plot_twist', name: 'Plot Twist Terbongkar', bg: '#041a10', accent: '#22c55e', badge: 'TERNYATA...', mode: 'scene' },
  { id: 'vs_clash', name: 'Duel / Perbandingan VS', bg: '#190726', accent: '#ec4899', badge: 'VS', mode: 'scene' },
  { id: 'breaking', name: 'Breaking News / Info Penting', bg: '#7f1d1d', accent: '#ffffff', badge: 'BREAKING', mode: 'scene' },
  { id: 'cuan_bisnis', name: 'Bisnis / Cuan / Tantangan', bg: '#052e16', accent: '#4ade80', badge: '100% WORK', mode: 'scene' },
  { id: 'clean_poster', name: 'Poster 3D Bersih (Minimalis)', bg: '#0f172a', accent: '#fb923c', badge: '', mode: 'scene' }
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

  const vr = new VideoRenderer(w, h);
  if (preset.mode === 'itt3d' || preset.mode === 'duo3d') {
    const st3d = vr.get3D();
    const shotCfg = preset.mode === 'itt3d'
      ? { dir3d: { set: 'malam', lighting: 'night_horror', action: 'look_back', emo: 'horror', cast: 'solo', watcher: true, camera: 'follow_walk' } }
      : { dir3d: { set: 'taman', lighting: 'golden_sunset', action: 'walk', emo: 'senang', cast: 'duo_friend', watcher: false, camera: 'orbit_two' } };
    const cv3d = st3d.ok ? st3d.renderDirectedShot(shotCfg, 0.35, 0.5, 1.2, 0, 0.5) : null;
    if (cv3d) g.drawImage(cv3d, 0, 0, w, h);
    else vr.render25DStage(g, shotCfg, 0.35, 0.5, 1.2, 0, 0.5);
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

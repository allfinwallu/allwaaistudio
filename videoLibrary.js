/* videoLibrary.js v1 - Penyimpanan video hasil generate (di browser/aplikasi ini, IndexedDB).
   Tiap video disimpan otomatis setelah render: file video + judul + tanggal + naskah per adegan (untuk dipakai lagi).
   Data hanya ada di perangkat ini; tidak dikirim ke server mana pun.
   API: VideoLibrary.save(blob,meta) / list() / get(id) / rename(id,judul) / remove(id) / clear() / usage() */
(() => {
  const DB = 'allza-video-library', V = 1;
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('Penyimpanan browser tidak tersedia'));
    const r = indexedDB.open(DB, V);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('meta', { keyPath: 'id' }); d.createObjectStore('blob'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => { dbp = null; rej(r.error); };
  }));
  const tx = async (stores, mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(stores, mode); let out;
      Promise.resolve(fn(t)).then(v => { out = v; }, rej);
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('Gagal menyimpan (penyimpanan penuh?)'));
    });
  };
  const rq = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  /* thumbnail dari detik ke-1 video (null bila browser tidak bisa membaca videonya) */
  function thumb(blob) {
    return new Promise(res => {
      const v = document.createElement('video'), u = URL.createObjectURL(blob);
      const done = x => { URL.revokeObjectURL(u); res(x); };
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      const t = setTimeout(() => done(null), 6000);
      v.onloadeddata = () => { try { v.currentTime = Math.min(1, (v.duration || 2) / 3); } catch (e) { clearTimeout(t); done(null); } };
      v.onseeked = () => { clearTimeout(t); try { const c = document.createElement('canvas'); c.width = 135; c.height = 240; c.getContext('2d').drawImage(v, 0, 0, 135, 240); done(c.toDataURL('image/jpeg', .7)); } catch (e) { done(null); } };
      v.onerror = () => { clearTimeout(t); done(null); };
      v.src = u;
    });
  }

  const VideoLibrary = {
    async save(blob, meta = {}) {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const m = {
        id, ts: Date.now(), title: String(meta.title || 'Video tanpa judul').slice(0, 120), ext: meta.ext || 'mp4', size: blob.size,
        dur: meta.dur || 0, style: meta.style || '', topic: meta.topic || '', scenes: meta.scenes || [], thumb: await thumb(blob)
      };
      await tx(['meta', 'blob'], 'readwrite', t => { t.objectStore('meta').put(m); t.objectStore('blob').put(blob, id); });
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* abaikan */ }
      return m;
    },
    async list() { return (await tx(['meta'], 'readonly', t => rq(t.objectStore('meta').getAll()))).sort((a, b) => b.ts - a.ts); },
    async get(id) { return await tx(['blob'], 'readonly', t => rq(t.objectStore('blob').get(id))); },
    async rename(id, title) {
      await tx(['meta'], 'readwrite', async t => { const s = t.objectStore('meta'), m = await rq(s.get(id)); if (m) { m.title = String(title).slice(0, 120); s.put(m); } });
    },
    async remove(id) { await tx(['meta', 'blob'], 'readwrite', t => { t.objectStore('meta').delete(id); t.objectStore('blob').delete(id); }); },
    async clear() { await tx(['meta', 'blob'], 'readwrite', t => { t.objectStore('meta').clear(); t.objectStore('blob').clear(); }); },
    async usage() {
      const l = await this.list(), used = l.reduce((a, m) => a + (m.size || 0), 0); let quota = 0;
      try { if (navigator.storage && navigator.storage.estimate) quota = (await navigator.storage.estimate()).quota || 0; } catch (e) { /* abaikan */ }
      return { count: l.length, used, quota };
    }
  };
  window.VideoLibrary = VideoLibrary;
})();

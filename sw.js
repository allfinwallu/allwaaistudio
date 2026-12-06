/* sw.js - cache cangkang aplikasi agar bisa dipasang (PWA) dan terbuka cepat. API tidak pernah di-cache. */
const V = 'allwa-v4';
const SHELL = ['./', 'index.html', 'supabaseClient.js', 'classaiModels.js', 'aiRouter.js', 'officeEngine.js',
  'aiPipeline.js', 'aiCollab.js', 'videoRenderer.js', 'toonEngine.js', 'naturalVoice.js', 'animDirector.js', 'videoLibrary.js', 'subtitleStyles.js', 'publishKit.js', 'bridge.js', 'office-bg.jpg', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.pathname.startsWith('/api/')) return;
  const cdn = u.hostname === 'cdn.jsdelivr.net';
  if (u.origin !== location.origin && !cdn) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

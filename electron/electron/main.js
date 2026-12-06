/* electron/main.js - pembungkus desktop Allwa AI Studio.
   - Memuat aplikasi lewat skema app://allwa (origin stabil, localStorage aman).
   - Meniru /api/proxy milik Vercel di dalam aplikasi, jadi tidak perlu server dan tidak kena CORS. */
const { app, BrowserWindow, protocol, net, shell, session, Menu } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const SCHEME = 'app';
const HOST = 'allwa';
const ROOT = path.join(__dirname, '..', 'dist-app');

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
]);

const BASE_HOSTS = [
  'router.classai.id', 'api.openai.com', 'api.anthropic.com',
  'generativelanguage.googleapis.com', 'api.elevenlabs.io', 'openrouter.ai'
];
const FORWARD = ['authorization', 'x-api-key', 'anthropic-version', 'content-type', 'xi-api-key', 'x-goog-api-key', 'accept'];
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function handleProxy(req) {
  if (req.method !== 'POST') return json({ status: 405, text: 'Gunakan POST' }, 405);
  let b = null;
  try { b = await req.json(); } catch (e) {}
  if (!b || typeof b.url !== 'string') return json({ status: 400, text: 'Permintaan tidak valid' }, 400);
  let u;
  try { u = new URL(b.url); } catch (e) { return json({ status: 400, text: 'URL tidak valid' }); }
  const extra = (process.env.EXTRA_HOSTS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (u.protocol !== 'https:' || !BASE_HOSTS.concat(extra).includes(u.hostname.toLowerCase()))
    return json({ status: 403, text: 'Host ' + u.hostname + ' belum diizinkan. Setel environment variable EXTRA_HOSTS sebelum membuka aplikasi.' });

  const headers = {};
  Object.entries(b.headers || {}).forEach(([k, v]) => { if (FORWARD.includes(k.toLowerCase())) headers[k] = String(v); });
  const isGet = b.method === 'GET';
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 120000);
  try {
    const r = await net.fetch(u.toString(), {
      method: isGet ? 'GET' : 'POST', headers,
      body: isGet ? undefined : (b.body == null ? undefined : String(b.body)),
      redirect: 'manual', signal: ctl.signal
    });
    clearTimeout(timer);
    if (r.status >= 300 && r.status < 400) return json({ status: 502, text: 'Server AI mengalihkan permintaan (redirect). Tidak diikuti demi keamanan.' });
    if (b.responseType === 'binary' && r.ok) {
      const buf = Buffer.from(await r.arrayBuffer());
      return json({ status: r.status, contentType: r.headers.get('content-type') || '', b64: buf.toString('base64') });
    }
    return json({ status: r.status, text: await r.text() });
  } catch (e) {
    clearTimeout(timer);
    return json({ status: 502, text: 'Gagal menghubungi server AI: ' + (e && e.name === 'AbortError' ? 'timeout' : (e && e.message) || 'error') });
  }
}

function serveStatic(req) {
  const u = new URL(req.url);
  let rel = decodeURIComponent(u.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return new Response('Forbidden', { status: 403 });
  return net.fetch(pathToFileURL(file).toString(), { headers: req.headers });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200, height: 800, minWidth: 420, minHeight: 600,
    backgroundColor: '#110f1d', title: 'ALLZA STUDIO AI',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
  });
  win.setMenuBarVisibility(false);
  // Popup login Puter boleh terbuka; tautan lain dibuka di browser bawaan sistem.
  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const h = new URL(url).hostname;
      if (/(^|\.)puter\.com$/.test(h)) return { action: 'allow' };
    } catch (e) {}
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(SCHEME + '://') && !/supabase\.co|accounts\.google\.com/.test(url)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); }
  });
  win.loadURL(`${SCHEME}://${HOST}/index.html`);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle(SCHEME, req => (new URL(req.url).pathname === '/api/proxy' ? handleProxy(req) : serveStatic(req)));
    session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(['media', 'fullscreen', 'clipboard-sanitized-write', 'clipboard-read'].includes(perm)));
    createWindow();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}

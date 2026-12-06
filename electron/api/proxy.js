/* api/proxy.js - perantara server (Vercel) untuk memanggil API AI.
   API key dikirim browser pada setiap permintaan, diteruskan ke penyedia, lalu dibuang.
   Key tidak disimpan dan tidak dicatat di log. Hanya host yang diizinkan yang bisa dipanggil.
   Tambah host lain lewat environment variable EXTRA_HOSTS di Vercel (pisahkan dengan koma). */
const BASE_HOSTS = [
  'router.classai.id',
  'api.openai.com',
  'api.anthropic.com',
  'generativelanguage.googleapis.com',
  'api.elevenlabs.io',
  'openrouter.ai'
];
const FORWARD_HEADERS = ['authorization', 'x-api-key', 'anthropic-version', 'content-type', 'xi-api-key', 'x-goog-api-key', 'accept'];

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.status(405).json({ status: 405, text: 'Gunakan POST' });
    return;
  }

  let b = req.body;
  if (typeof b === 'string') {
    try { b = JSON.parse(b); } catch (e) { b = null; }
  }
  if (!b || typeof b.url !== 'string') {
    res.status(400).json({ status: 400, text: 'Permintaan tidak valid' });
    return;
  }

  let u;
  try { u = new URL(b.url); } catch (e) {
    res.status(200).json({ status: 400, text: 'URL tidak valid' });
    return;
  }

  const extra = (process.env.EXTRA_HOSTS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const allowed = BASE_HOSTS.concat(extra);
  if (u.protocol !== 'https:' || !allowed.includes(u.hostname.toLowerCase())) {
    res.status(200).json({
      status: 403,
      text: 'Host ' + u.hostname + ' belum diizinkan. Tambahkan di environment variable EXTRA_HOSTS pada Vercel.'
    });
    return;
  }

  const headers = {};
  Object.entries(b.headers || {}).forEach(([k, v]) => {
    if (FORWARD_HEADERS.includes(k.toLowerCase())) headers[k] = String(v);
  });

  const isGet = b.method === 'GET';
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 55000);
  try {
    const r = await fetch(u.toString(), {
      method: isGet ? 'GET' : 'POST',
      headers,
      body: isGet ? undefined : (b.body == null ? undefined : String(b.body)),
      redirect: 'manual',
      signal: ctl.signal
    });
    clearTimeout(timer);

    if (r.status >= 300 && r.status < 400) {
      res.status(200).json({ status: 502, text: 'Server AI mengalihkan permintaan (redirect). Tidak diikuti demi keamanan.' });
      return;
    }
    if (b.responseType === 'binary' && r.ok) {
      const buf = Buffer.from(await r.arrayBuffer());
      res.status(200).json({ status: r.status, contentType: r.headers.get('content-type') || '', b64: buf.toString('base64') });
      return;
    }
    const text = await r.text();
    res.status(200).json({ status: r.status, text });
  } catch (e) {
    clearTimeout(timer);
    res.status(200).json({ status: 502, text: 'Gagal menghubungi server AI: ' + (e && e.name === 'AbortError' ? 'timeout' : (e && e.message) || 'error') });
  }
};

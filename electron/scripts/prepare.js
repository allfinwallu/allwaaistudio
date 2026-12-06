/* scripts/prepare.js - menyalin file web ke dist-app/ dan mengganti CDN (three, supabase) ke salinan lokal
   supaya aplikasi desktop tetap jalan tanpa memuat ulang library dari internet. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'dist-app');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });

const files = fs.readdirSync(root).filter(f => /\.(html|js|jpg|png|webmanifest)$/.test(f) && f !== 'sw.js');
files.forEach(f => fs.copyFileSync(path.join(root, f), path.join(out, f)));
fs.cpSync(path.join(root, 'icons'), path.join(out, 'icons'), { recursive: true });

const nm = p => path.join(root, 'node_modules', p);
const vendor = {
  'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js': ['three/build/three.min.js', 'vendor/three.min.js'],
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js': ['three/examples/js/controls/OrbitControls.js', 'vendor/OrbitControls.js'],
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js': ['@supabase/supabase-js/dist/umd/supabase.js', 'vendor/supabase.js']
};
let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
for (const [cdn, [src, dst]] of Object.entries(vendor)) {
  if (!fs.existsSync(nm(src))) throw new Error('Belum ada ' + src + ' - jalankan "npm install" dulu.');
  fs.copyFileSync(nm(src), path.join(out, dst));
  html = html.split(cdn).join(dst);
}
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('dist-app siap (' + files.length + ' file + vendor).');

# ALLZA STUDIO AI – versi aplikasi

Proyek ini bisa dipakai tiga cara. Kode web asli tidak diubah selain satu baris di `aiRouter.js`
(proxy juga diizinkan di skema `app://` milik Electron).

## 1. Aplikasi desktop (Windows / macOS / Linux) – Electron
Butuh Node.js 18+.

```bash
npm install
npm start            # jalankan sebagai aplikasi untuk uji coba
npm run dist:win     # hasil: release/*.exe (installer + portable)
npm run dist:mac     # hasil: release/*.dmg   (harus dijalankan di Mac)
npm run dist:linux   # hasil: release/*.AppImage, *.deb
```
Tanpa Mac/Windows? Push ke GitHub lalu jalankan workflow **Build aplikasi desktop**
(Actions → Run workflow); installer untuk ketiga sistem muncul di Artifacts.

Cara kerja:
- `npm run prepare-app` menyalin file ke `dist-app/` dan mengganti CDN three.js & Supabase dengan salinan lokal.
- `electron/main.js` memuat `app://allwa/index.html` dan menjalankan logika `/api/proxy` di dalam aplikasi,
  jadi tidak perlu Vercel dan tidak kena CORS. API key tetap hanya di komputer pengguna.
- Host tambahan untuk proxy: setel environment variable `EXTRA_HOSTS` (pisahkan koma) sebelum membuka aplikasi.

## 2. PWA (Android / iPhone / Chrome / Edge) – tanpa build
Deploy ke Vercel seperti biasa (`vercel.json` tidak berubah). Buka situsnya lewat HTTPS lalu pilih
**Install app** (Chrome/Edge) atau **Add to Home Screen** (Android/iOS). File yang ditambahkan:
`manifest.webmanifest`, `sw.js`, folder `icons/`.

## 3. APK Android (opsional)
Setelah PWA online, buat APK dengan https://www.pwabuilder.com (masukkan URL Vercel) atau Bubblewrap.

## Catatan
- `js.puter.com/v2/` adalah layanan online, tidak bisa dibundel: fitur yang memakainya butuh internet.
- Login Google (Supabase) sering diblokir Google di jendela Electron. Di aplikasi desktop pakai login email;
  login Google tetap normal di versi PWA/web.
- Ikon bawaan (huruf "A" oranye) ada di `build/` dan `icons/`; ganti dengan logo Anda, ukuran 512×512.
- Build pertama belum diuji di komputer saya (tanpa internet untuk `npm install`); jika ada error, kirim pesannya.

## Animasi 2D hidup + suara natural (gratis)
Pilih gaya **Animasi 2D hidup (gratis)** di menu Gaya. Tidak perlu generator gambar/video berbayar; semuanya digambar di canvas.

- **Sarmain = sutradara animasi** (`animDirector.js`): membaca naskah dan menentukan per adegan latar, ekspresi, gestur, kamera, transisi,
  lalu *beat* per kata (mis. kata "uang" memunculkan 💰 + bunyi *ding* tepat saat diucapkan; "ternyata" membuat tokoh kaget).
  Memakai AI teks gratis (Puter / Pollinations) atau penyedia milik pengguna. Bila AI gagal, heuristik kata kunci bahasa Indonesia tetap jalan.
- **Syifa = suara natural** (`naturalVoice.js` + `AIPipeline.voiceScene`): angka/%/Rp/singkatan dieja lisan, naskah dibaca per kalimat,
  hening berlebih dibuang, jeda koma/titik/tanya dibuat manusiawi, dan waktu tiap kata dihitung. Rantai gratis:
  penyedia pengguna -> Puter (`gpt-4o-mini-tts` dengan instruksi emosi, lalu bawaan) -> Pollinations audio.
- **Bima = render** (`toonEngine.js`, dimuat setelah `videoRenderer.js`): gerak berbasis pegas (overshoot), lengan 2 ruas, bentuk mulut dari suara,
  kedip & arah pandang acak, anggukan di kata bertekanan, kamera push/pull/pan, transisi slide/zoom/fade/wipe, efek suara sintetis, subtitle karaoke.

Berkas baru: `animDirector.js`, `naturalVoice.js`, `toonEngine.js`. Perubahan kecil: `aiPipeline.js` (`voiceScene`, `ttsRaw`), `index.html`, `sw.js`, `aiRouter.js` (label).
Catatan: API Puter/Pollinations adalah layanan pihak ketiga; nama model/opsi bisa berubah. Bila suatu opsi gagal, pipeline otomatis lanjut ke cadangan berikutnya.

## Video Tersimpan (riwayat generate)
Tombol **📁 Video Tersimpan** (di bawah panel produksi) membuka daftar semua video yang pernah dibuat. Setiap render selesai otomatis tersimpan
(`videoLibrary.js`, IndexedDB di perangkat ini, tidak dikirim ke server). Per video: putar, unduh, ganti nama, **pakai naskah lagi** (naskah, pembawa, dan
rencana animasi dimuat ulang untuk dirender ulang), dan hapus. Ada juga "Hapus semua" dan info pemakaian penyimpanan.
Catatan: data terikat pada browser/aplikasi yang sama; membersihkan data situs akan menghapus riwayat, jadi unduh video penting.

## 🔗 Studio Sambung (hubungkan ke AI di web, lalu gabungkan di app)
Tombol **🔗 Studio Sambung** (panel produksi) membuka alur 5 langkah. Setiap langkah punya menu pilihan tujuan (Gemini, ChatGPT, Claude, Copilot,
ElevenLabs, Google AI Studio, Gemini/Veo, Google Flow, Kling, Hailuo, Runway, Pika). Tombol **✏️** di samping menu untuk mengubah link atau menambah tujuan sendiri
(harus `https://`). Pilihan tersimpan di perangkat.

1. **Ide** – prompt disalin ke clipboard dan web AI dibuka. Tempel balasannya; app membaca daftar ide (JSON, bernomor, atau bullet).
2. **Naskah** – sama; balasan dipecah jadi adegan (label "Adegan 1:", bullet, catatan `[Visual: …]` dibuang otomatis).
3. **Suara** – narasi disalin lalu ElevenLabs dibuka. Unggah **satu file audio** (otomatis dipotong per adegan memakai jeda ucapan + perkiraan durasi
   naskah, dengan tombol ◀ ▶ untuk menggeser batas) atau **satu file per adegan**. Waktu tiap kata dihitung ulang untuk subtitle karaoke & gerak mulut.
4. **Video** – prompt visual per adegan (cepat, atau ditulis AI bawaan) disalin lalu generator video dibuka. Unggah klip (atau gambar) ke adegan yang sama,
   atur "mulai di detik", urutkan (↑ ↓), hapus, atau tambah adegan.
5. **Gabung** – pilih tampilan bersih (klip + subtitle saja) atau dengan tokoh kartun, isi adegan yang belum punya klip (gambar AI / animasi 2D gratis),
   musik bawaan atau **musik sendiri**, subtitle (termasuk "Tanpa teks"), lalu render. Hasilnya masuk ke **Video Tersimpan** seperti biasa.

Catatan:
- **Tidak ada API/otomasi ke situs lain.** App menyalin prompt dan membuka tab/jendela; menempel dan mengunduh hasilnya dilakukan manual. Hanya ChatGPT dan Claude
  yang bisa langsung terisi lewat `?q=`; Gemini dan lainnya tinggal tempel (Ctrl+V / tahan lalu Tempel). Situs-situs itu tidak bisa ditanam (iframe) di dalam app.
- Adegan yang belum diunggah suaranya tetap disuarakan AI bawaan; yang belum punya klip tetap dibuat gambar AI / animasi 2D. Jadi Studio Sambung boleh dipakai sebagian.
- **Proyek tersimpan otomatis** (IndexedDB: naskah, audio, klip, gambar, musik) supaya aman bila Android menutup app saat Anda berpindah ke aplikasi lain.
  Buka lagi Studio Sambung → **Lanjutkan**. Data terhapus bila data situs dibersihkan.
- Tombol "Tempel dari clipboard" butuh izin baca clipboard dari browser; bila ditolak, tempel manual ke kotaknya.
- APK dari PWABuilder/Bubblewrap (TWA) memuat situs Vercel Anda, jadi cukup **deploy ulang** agar fitur ini muncul di APK. `sw.js` naik ke `allwa-v2` agar cache lama diganti.
- Berkas baru: `bridge.js`. Perubahan kecil: `index.html` (tombol, hook `AllwaApp`, opsi "Tanpa teks"), `videoRenderer.js` & `toonEngine.js`
  (durasi adegan tanpa suara = durasi klip, "mulai di detik", mode bersih, tanpa teks), `sw.js`, `electron/main.js` (izin baca clipboard).

## 🚀 Thumbnail, caption otomatis & kirim ke TikTok
Setelah video selesai dirender, dialog hasil punya tombol **🚀 Thumbnail & TikTok** (juga ada di **Video Tersimpan** per video).
- **Thumbnail 1080×1920**: pilih salah satu dari 6 frame video, teks sampul diusulkan AI (3 pilihan, bisa diedit), 3 gaya (Klasik, Banner, Neon). Simpan sebagai PNG.
- **Caption + hashtag AI**: 3 gaya (Penasaran, Edukatif, Santai) + 10 hashtag yang bisa di-klik on/off. Bila AI gagal, memakai contoh bawaan. Bisa dibuat ulang.
- **Kirim ke TikTok**: caption otomatis disalin. Di HP (HTTPS/PWA) lembar Bagikan terbuka dengan file video, pilih TikTok. Bila tidak didukung atau di komputer, video diunduh lalu app/halaman unggah TikTok dibuka.
- **Batasan**: TikTok tidak mengizinkan app lain mengisi caption/video langsung ke dalam app-nya (Content Posting API butuh pendaftaran & audit TikTok). Karena itu caption perlu **ditempel** sekali di TikTok.
- Berkas baru: `publishKit.js`. Perubahan kecil: `index.html`, `sw.js` (`allwa-v3`). Deploy ulang agar muncul di PWA/APK.

## 🎨 Aneka gaya subtitle
Menu **Teks** kini punya grup *Gaya subtitle lainnya* (12 gaya: Karaoke kuning, Tebal di tengah/viral, Kotak di kata aktif, Kapsul putih, Neon, Komik pop,
Minimalis, Mesin ketik, Warna-warni, Berita, Memantul, Garis bawah bergerak) di samping 3 pilihan lama. Tombol **🎨 Pratinjau** membuka galeri contoh yang bergerak;
ketuk satu gaya untuk memakainya. Pilihan diingat di perangkat. Berlaku untuk mode biasa maupun animasi 2D, serta Studio Sambung (menu Teks-nya ikut).
Berkas baru: `subtitleStyles.js`. Perubahan kecil: `videoRenderer.js` (1 baris), `toonEngine.js` (1 baris), `index.html`, `sw.js` (`allwa-v4`).

## 🎞️ Video patah-patah di editor TikTok
Perekaman kini mengirim frame tepat 30 fps (jarak rata), memprioritaskan codec H.264 (`avc1`), dan meminta keyframe tiap 1 detik bila browser mendukung.
Dialog TikTok menampilkan peringatan bila video terekam sebagai WebM/VP9/AV1 (tidak mulus di editor TikTok).

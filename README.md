# UKMC — UKM Confessions 2.0 beta

**Sasaran domain:** `ukmc.pages.dev` (disahkan oleh pemilik sebagai pilihan nama; ketersediaan belum disahkan di Cloudflare).

Versi beta ini memindahkan fungsi daripada prototaip pelayar ke Cloudflare Pages Functions, D1 dan, apabila dibenarkan, R2. Reka bentuk asal dikekalkan. Repositori ini tidak mengandungi akaun, token, kunci rahsia, atau data daripada prototaip.

## 1. GitHub
1. Repositori `P141265/ukmc` telah dipilih sebagai **public** dengan persetujuan pemilik. Jangan masukkan sebarang data pengguna, rahsia atau kata laluan.
2. Ekstrak ZIP dan muat naik **kandungan dalam folder** projek (bukan fail ZIP). Pastikan `public/`, `functions/`, `schema.sql` dan `package.json` berada pada root repositori, branch `main`.
3. Jangan commit kata laluan, token, .env atau fail rahsia.

## 2. Cloudflare Pages
Dashboard → Workers & Pages → Create application → Pages → Import an existing Git repository. Sambungkan GitHub dengan akses kepada **repositori ukmc sahaja**. Pilih:
- Project name: `ukmc`. Jika tidak tersedia, hentikan dan dapatkan persetujuan nama alternatif; jangan menukar subdomain akaun Workers.
- Production branch: `main`.
- Framework preset: None.
- Build command: `npm run check`
- Build output directory: `public`
- Root directory: root repositori.

Selepas Pages memberikan URL, semak sama ada tepat `https://ukmc.pages.dev`. Halaman boleh dipaparkan tetapi API ditutup sehingga konfigurasi disediakan. Jangan buka penghantaran awam sebelum langkah pengesahan.

## 3. D1 (data bersama)
Pada Workers & Pages/D1, cipta database `ukmc-db` pada pelan yang dibenarkan. Jalankan keseluruhan `schema.sql` dalam console database (atau melalui Wrangler yang telah diautentikasi).
Pages project → Settings → Bindings → Add D1 → variable **DB** → pilih ukmc-db.

## 4. R2 (gambar; pilihan sehingga pemilik meluluskan)
Jika pengaktifan meminta kaedah pembayaran atau persetujuan caj, **jangan teruskan tanpa kelulusan pemilik**. R2 ada kuota percuma Standard tetapi penggunaan melebihi kuota boleh dicaj. Buat bucket private `ukmc-photos`, jangan aktifkan public access atau r2.dev. Pada Pages, bind R2 kepada **PHOTOS**. Tanpa binding ini, penghantaran teks berfungsi, muat naik gambar dinyahaktifkan.

## 5. Turnstile dan secrets
Cipta widget Turnstile untuk hostname sebenar `ukmc.pages.dev` sahaja. Ambil Site Key dan Secret Key. Pada Pages → Settings → Variables and Secrets, masukkan nilai sebenar melalui dashboard:
- **TURNSTILE_SITE_KEY** — site key awam (environment variable).
- **TURNSTILE_SECRET** — secret terenkripsi.
- **SESSION_SECRET** — secret terenkripsi rawak sekurang-kurangnya 32 aksara; contoh cara menjana secara tempatan: `openssl rand -hex 32`.
- **ADMIN_PASSWORD** — secret terenkripsi, unik sekurang-kurangnya 20 aksara, simpan dalam password manager.
- **BETA_OPEN** — environment variable `false` dahulu.

Jangan hantar nilai rahsia dalam chat, repositori atau screenshot. Konfigurasi env untuk Production dan Preview dibuat berasingan. Gunakan database dan bucket ujian berasingan bagi preview. Redeploy selepas binding dan secrets ditetapkan.

## 6. Pengesahan sebelum pelancaran
- Log masuk sebagai admin melalui pautan khas moderator yang diberikan kepada pemilik; menu moderasi tidak dipaparkan dalam navigasi awam.
- Admin boleh menguji penghantaran sementara BETA_OPEN=false. Pastikan Turnstile menerima hostname, metadata JPEG dibuang, dan gambar tidak tersedia kepada pengguna lain sebelum diluluskan.
- Buka tetingkap private/incognito lain sebagai pelawat; semak status pending, interaksi, kelulusan komen, laporan dan nyahsiar serta bahawa moderator tidak boleh diakses tanpa log masuk. Jangan guna gambar atau data orang sebenar untuk ujian.
- Semak penggunaan D1/Functions/R2 dan had pelan. Pastikan moderator dan garis panduan operasi tersedia.
- Hanya selepas semakan lulus, tukar BETA_OPEN kepada `true` dan redeploy. Jika perlu hentikan pengambilan kandungan baharu, tukar semula kepada `false`.

## 7. Fungsi dan batas beta
- Confession serta komen anonim berpusat, kategori, reaksi, undian satu pilihan, bookmark, laporan dan queue moderator.
- Sesi pelawat menggunakan cookie rawak bertandatangan 30 hari; sesi admin 6 jam. Tiada nama atau nombor matrik diminta; tiada pemulihan akaun merentas pelayar. Kuki yang hilang bermakna rekod peribadi tidak lagi dapat diakses melalui sesi tersebut. Jangan anggap anonim mutlak: Cloudflare memproses trafik dan alamat IP boleh digunakan bagi pengesahan spam.
- Semua penghantaran dan komen perlu diluluskan sebelum muncul kepada komuniti. Penapisan nombor telefon/e-mel/nombor pengenalan ialah bantuan asas; kandungan dan imej perlu semakan manusia. Moderator boleh menanda imej sensitif; imej disajikan melalui endpoint berizin, bukan bucket awam. Kandungan dikeluarkan kekal dalam simpanan terhad untuk audit. Polisi retensi, penghapusan dan proses permintaan privasi mesti dipersetujui pengendali sebelum pelancaran awam.
- Hingga empat JPG/PNG/WebP asal (maksimum 10 MB setiap fail) ditukar ke JPEG dalam pelayar, maksimum 1400 px dan 800 KB setiap gambar. Pelayan mengesahkan struktur JPEG dan membuang APP/COM (metadata asal). Maklumat visual yang mengenal pasti orang masih perlu dielakkan.
- Pengesahan Turnstile dan rate limit diperlukan untuk penghantaran, komen, laporan dan login. Like/bookmark/vote hanya terhad melalui rate limit, bukan CAPTCHA. Rate limit menggunakan hash IP berputar, bukan menyimpan IP mentah dalam D1.
- Feed beta memuatkan 60 confession diluluskan terkini, 25 penghantaran sendiri, 25 bookmark dan 60 komen terkini bagi setiap confession. Tiada notifikasi push, pagination penuh, berbilang akaun moderator atau pengimbasan gambar automatik pada versi ini.
- D1 dan R2 telah diuji melalui pengganti tempatan (SQLite + stor objek dalam memori); Turnstile diuji menggunakan respons simulasi. Ujian integrasi sebenar Cloudflare, UI browser/mobile, semakan keselamatan dan semakan ketersediaan domain masih diperlukan.
- Reka bentuk ini untuk ujian beta berskala kecil, bukan jaminan penggunaan percuma atau bebas daripada penyalahgunaan.

## Semakan tempatan
Node 24 (tiada dependency tambahan):
```sh
npm run check
npm test
```
Ujian menggunakan SQLite tempatan dan R2/Turnstile simulasi. Fixture JPEG ialah imej sintetik untuk ujian metadata. Untuk ujian Cloudflare sebenar, gunakan Wrangler Pages dev dengan binding setempat dan rahsia ujian, atau preview yang berasingan.

Dokumentasi Cloudflare:
- https://developers.cloudflare.com/pages/get-started/git-integration/
- https://developers.cloudflare.com/pages/functions/bindings/
- https://developers.cloudflare.com/pages/functions/routing/
- https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
- https://developers.cloudflare.com/r2/pricing/

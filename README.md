# MISI AI ACADEMY - KOMIK PENGATURCARAAN RBT TAHUN 5

Aplikasi web interaktif statik untuk murid Tahun 5. Projek ini menggunakan HTML5, CSS3 dan Vanilla JavaScript sahaja.

## Cara menjalankan

Buka `index.html` terus dalam pelayar moden seperti Chrome, Edge atau Firefox. Projek juga boleh dimuat naik terus ke GitHub Pages kerana tiada backend diperlukan.

## Cara letak gambar komik

Letakkan 21 halaman PNG dalam folder:

`assets/comic/`

Nama fail mestilah mengikut nombor:

`1.png`, `2.png`, `3.png` sehingga `21.png`.

Aplikasi akan membaca laluan halaman secara automatik berdasarkan nombor halaman.

## Cara tambah halaman

1. Tambah fail PNG baharu dalam `assets/comic/` menggunakan nombor seterusnya.
2. Buka `app.js`.
3. Tukar nilai `TOTAL_PAGES`.
4. Tambah teks narator dalam `narration.js`.
5. Tambah laluan cache baharu dalam `service-worker.js` jika mahu sokongan offline untuk halaman tambahan.

## Cara tukar audio narator

Audio menggunakan Web Speech API. Edit teks dalam `narration.js`:

```js
const narration = [
  "teks halaman 1",
  "teks halaman 2"
];
```

Setiap item array mewakili satu halaman.

## Cara tukar kuiz

Edit `quiz.js`. Terdapat tiga jenis soalan:

- `mcq` untuk objektif
- `tf` untuk Betul/Salah
- `order` untuk susunan langkah

Pastikan medan `answer` sepadan dengan jawapan betul.

## Cara upload ke GitHub Pages

1. Buka GitHub dan cipta repository baharu, contohnya `misi-ai-academy`.
2. Muat naik semua fail dan folder projek ini ke root repository. Pastikan `index.html` berada di root, bukan di dalam subfolder lain.
3. Pastikan folder berikut turut dimuat naik:
   - `assets/comic/` bersama `1.png` hingga `21.png`
   - `icons/`
   - `manifest.json`
   - `service-worker.js`
   - `.nojekyll`
4. Pergi ke `Settings` > `Pages`.
5. Pada `Build and deployment`, pilih:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/ (root)`
6. Klik `Save`.
7. Tunggu 1 hingga 3 minit sehingga GitHub memaparkan URL seperti:

`https://NAMA-ANDA.github.io/misi-ai-academy/`

Jika aplikasi tidak berubah selepas kemas kini, buka Developer Tools > Application > Service Workers, kemudian pilih `Unregister`, atau tukar nilai `CACHE_NAME` dalam `service-worker.js`.

## Ciri utama

- Loading screen 2 saat
- Cover dan pembaca komik 21 halaman
- Flipbook CSS transform
- Keyboard, swipe, double click zoom dan pinch zoom pelayar
- Dark Mode dengan LocalStorage
- Narator AI menggunakan Web Speech API
- Aktiviti drag and drop
- Kuiz 20 soalan
- Sijil untuk markah 80% ke atas
- QR Code sijil
- Bookmark, nota digital dan statistik bacaan
- PWA dengan manifest dan service worker


# 🎮 Asesmen Sumatif Akhir Semester Simulator — SD INSAN KAMIL

Web latihan soal Asesmen Sumatif Akhir Semester (Kurikulum Merdeka, Kelas 6 SD).
Anak memilih **Dunia** (mata pelajaran), lalu **Level** (bab), lalu mengerjakan 20 soal pilihan ganda.
Setelah itu muncul nilai, bintang, XP, dan pembahasan untuk setiap jawaban yang salah.
Orang tua punya dashboard sendiri untuk memantau progres.

- 9 mata pelajaran • 31 bab • 620 soal, masing-masing dengan penjelasan
- **Fitur Belajar**: rangkuman poin-poin materi setiap bab, tips cara mudah menghafal, dan **Mode Hafalan** (kata kunci ditutup, ketuk untuk membuka)
- Login **Anak** (pilih karakter + PIN 4 angka) dan **Orang Tua** (PIN 4–6 angka)
- Ada XP, level, bintang, lencana, efek suara 8-bit, dan confetti
- Dashboard orang tua: rata-rata nilai, bab tuntas, grafik nilai, bab yang perlu diperkuat, riwayat, dan detail jawaban
- Latihan yang belum selesai bisa dilanjutkan nanti
- Tanpa server dan tanpa build: cukup file HTML/CSS/JS

---

## 🚀 Publish ke GitHub Pages (tanpa coding)

1. Masuk ke <https://github.com> lalu klik **New repository**.
   Beri nama, misalnya `asas-simulator`, pilih **Public**, lalu klik **Create repository**.
2. Di halaman repo, klik **uploading an existing file**.
   **Seret semua isi folder ini** ke sana (`index.html`, `config.js`, folder `css`, `js`, dan `data`), lalu klik **Commit changes**.
   > Yang di-upload adalah isi foldernya, bukan folder induknya. `index.html` harus berada di halaman utama repo.
3. Buka **Settings → Pages**. Di bagian *Build and deployment*, pilih **Source: Deploy from a branch**, **Branch: main**, **/(root)**, lalu klik **Save**.
4. Tunggu 1–2 menit. Web akan tersedia di:
   `https://NAMA-USER-GITHUB.github.io/asas-simulator/`

Untuk memperbarui web, upload ulang file yang diubah, lalu commit.

---

## 💾 Di mana data tersimpan?

**Bawaan (tanpa pengaturan):** data tersimpan di browser perangkat yang dipakai (localStorage).
Anak dan orang tua perlu memakai **perangkat dan browser yang sama**. Contohnya, anak latihan di laptop rumah, lalu orang tua membuka menu Orang Tua di laptop yang sama.

- Menu **Orang Tua → ⚙️ Pengaturan → Unduh cadangan** menyimpan data ke file `.json`. Lakukan secara berkala.
- **Impor cadangan** memindahkan data ke perangkat lain.
- Jika riwayat browser atau cache dihapus, data ikut hilang. Karena itu, unduh cadangan secara berkala.

### ☁️ Opsional: pantau dari HP orang tua (Firebase, gratis)

Supaya orang tua bisa memantau dari HP lain, aktifkan sinkron online:

1. Buka <https://console.firebase.google.com>, lalu buat project baru.
2. Buka **Build → Authentication → Get started**, lalu aktifkan **Email/Password**.
3. Buka **Build → Firestore Database → Create database** dan pilih lokasi `asia-southeast2 (Jakarta)`.
4. Di tab **Rules** Firestore, ganti isinya dengan kode berikut, lalu klik **Publish**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /families/{uid}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```
5. Buka **Project settings (⚙️) → General → Your apps → Web (</>)**, daftarkan aplikasi, lalu salin `firebaseConfig`.
6. Tempel `firebaseConfig` ke `config.js` di bagian `window.FIREBASE_CONFIG = { ... }`, lalu upload ulang ke GitHub.
7. Buka **Authentication → Settings → Authorized domains**, lalu tambahkan `NAMA-USER-GITHUB.github.io`.

Setelah itu, web meminta **email dan kata sandi keluarga** satu kali di setiap perangkat (HP anak dan HP orang tua memakai akun yang sama).
Selebihnya tetap memakai PIN seperti biasa. Di dashboard orang tua, tekan 🔄 untuk memuat data terbaru.

---

## ✏️ Menambah atau mengubah soal

Soal ada di folder `data/`, satu file untuk tiap mata pelajaran. Formatnya:

```js
{ q: 'Pertanyaan ...', o: ['JAWABAN BENAR', 'pengecoh 1', 'pengecoh 2', 'pengecoh 3'], e: 'Penjelasan singkat.' },
```

- **Pilihan pertama selalu jawaban yang benar.** Urutan A–D diacak otomatis saat soal tampil.
- `[ar]...[/ar]` menampilkan huruf Arab, `[su]...[/su]` menampilkan aksara Sunda, dan `**tebal**` membuat teks tebal.
- Satu bab boleh berisi lebih dari 20 soal. Setiap kali main, aplikasi mengambil 20 soal secara acak (atur di `config.js` → `soalPerSesi`).
- Untuk menambah bab baru, tambahkan objek `{ id: 'b6', title: 'Bab 6: ...', q: [ ... ] }` ke `topics`.
- Untuk menambah mata pelajaran, buat file baru di `data/`, lalu tambahkan `<script src="data/namafile.js"></script>` di `index.html`.

> ⚠️ Jangan mengganti `id` bab yang sudah dimainkan, karena riwayat nilai terhubung ke `id` tersebut.

## 📖 Mengubah rangkuman materi (fitur Belajar)

Rangkuman ada di folder `data/materi/`, satu file per mata pelajaran. Setiap bab berformat:

```js
'mtk/b1': {
  intro: 'Kalimat pembuka singkat.',
  s: [ { i: '🔢', t: 'Judul bagian', p: ['poin 1', 'poin **penting**', ...] } ],
  ingat: ['tips hafalan 1', 'tips hafalan 2']
},
```

Kunci `'mtk/b1'` = id mata pelajaran + id bab (sama dengan di bank soal). Teks bertanda `**tebal**` akan ditutup saat Mode Hafalan.

## ⚙️ Pengaturan lain (`config.js`)
`kelas`, `soalPerSesi`, `acakSoal`, `acakPilihan`, `batasLulus` (KKM, bawaan 75).

## 🔐 Catatan keamanan
PIN hanya pengaman sederhana untuk keluarga, bukan sistem keamanan tingkat tinggi.
Jangan simpan data penting selain nilai latihan.

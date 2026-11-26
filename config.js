/* =========================================================
   PENGATURAN ASESMEN SUMATIF AKHIR SEMESTER SIMULATOR
   Ubah sesuai kebutuhan, lalu simpan & upload ulang ke GitHub.
   ========================================================= */
window.APP_CONFIG = {
  appName: "Asesmen Sumatif Akhir Semester Simulator",
  sekolah: "SD INSAN KAMIL",
  subtitle: "Kurikulum Merdeka",
  kelas: "Kelas 6 SD",
  soalPerSesi: 20,          // jumlah soal per latihan (maks = jumlah soal di bab)
  soalPerHalaman: 1,        // 1 = satu soal per halaman, 5 = lima soal per halaman
  acakSoal: true,           // urutan soal diacak setiap main
  acakPilihan: true,        // urutan pilihan A-D diacak setiap main
  batasLulus: 75            // nilai minimal dianggap "lulus level"
};

/* ---------------------------------------------------------
   SINKRON ONLINE (OPSIONAL) — FIREBASE
   Biarkan null  -> data tersimpan di browser perangkat ini saja.
   Isi config    -> data tersimpan online, orang tua bisa memantau
                    dari HP/laptop lain. Lihat README.md bagian "Firebase".
   --------------------------------------------------------- */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyATehH4u19YdCUd8XCQf1giXxB63RbzEcQ",
  authDomain: "asas-simulator.firebaseapp.com",
  projectId: "asas-simulator",
  storageBucket: "asas-simulator.firebasestorage.app",
  messagingSenderId: "183331973916",
  appId: "1:183331973916:web:80fb5add5d99716ce068d9"
};
/* Contoh:
window.FIREBASE_CONFIG = {
  apiKey: "AIza....",
  authDomain: "nama-proyek.firebaseapp.com",
  projectId: "nama-proyek",
  storageBucket: "nama-proyek.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
*/

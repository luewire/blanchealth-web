# UX Changelog — BlancHealth Dashboard

Ringkasan perubahan UX pada dashboard BlancHealth (`blanchealth-web`) beserta alasan heuristik, kesesuaian persona (orang awam usia 20–45 yang membuka aplikasi 1–3 kali sehari di HP untuk menjawab *"hari ini sudah cukup belum?"*), dan rencana validasi pengguna.

---

## Ringkasan Perubahan (Kelompok A–G)

### A. Arsitektur Informasi & Navigasi
- **Beranda difokuskan untuk jawaban < 5 detik** ([DashboardClient.tsx](src/components/DashboardClient.tsx)):
  - Menampilkan 1 kartu status hari ini + 1 aksi utama (*"Langkah berikutnya"*), grid ringkasan 4 metrik (Kalori, Protein, Langkah, Hidrasi dengan tombol cepat `+250 ml`), dan 1 kartu ringkas latihan hari ini dengan tombol `Mulai`.
  - Memindahkan modul penuh *Program Hari Ini & Rencana Mingguan* ke tab **Latihan**, serta grafik *Asupan & Tren 7 Hari*, *Kalori & Makro*, dan *Catatan Makanan* ke tab **Nutrisi**.
- **Navigasi sidebar & mobile diperjelas** ([DashboardClient.tsx](src/components/DashboardClient.tsx), [sidebar.tsx](src/components/ui/sidebar.tsx)):
  - Mengganti nama `"Beranda Situs"` menjadi `"Ke situs utama"` dengan ikon `ExternalLink`, dipisahkan secara visual di area bawah sidebar.
  - Menambahkan `aria-label` dan `title` tooltip pada seluruh tombol navigasi untuk mode ikon-only.
  - Memperbarui navigasi cepat mobile (bottom bar) agar `Latihan`, `Nutrisi`, `Beranda`, `Perangkat`, dan `Target` dapat dijangkau 1 ketukan.
- **Alasan (Heuristik & Persona):** H8 (*Aesthetic & Minimalist Design*) dan H4 (*Consistency & Standards*). Menghilangkan beban scroll panjang di Beranda agar pengguna mobile langsung melihat status kecukupan harian tanpa tersesat.

### B. Modul Program Latihan (`TodayProgramCard`)
- **Panel `"Atur program"` terpusat** ([TodayProgramCard.tsx](src/components/workout/TodayProgramCard.tsx)):
  - Memindahkan 4 set toggle sekaligus (fokus program, peralatan, pengalaman, varian interval) serta pemilih porsi kesiapan ke dalam satu dialog/drawer `"Atur program"` yang dibuka dari tombol pengaturan.
- **Insight tidur & berat digabung menjadi satu baris singkat**:
  - Mengganti 2 kartu terpisah (*"Kesiapan Tidur → Porsi Latihan"* & *"Patokan Badan → Nutrisi"*) dengan satu baris insight yang langsung dapat dibaca (mis. *"Tidurmu 6j 48m, cukup. Latihan penuh hari ini. Target protein 110 g."*).
- **Pola accordion langkah & responsif mobile**:
  - Mengganti tombol `"Tampil"` / `"Lihat"` dengan satu ikon chevron (`ChevronDown`) yang berputar saat aktif.
  - Pada desktop, panel animasi di kanan mengikuti langkah aktif; pada mobile (`< 768px`), animasi tampil langsung di dalam accordion langkah yang sedang dibuka.
- **Hierarki tombol & progres sesi**:
  - `Selesai` = tombol utama (`default`), `Lewati` = tombol sekunder (`secondary`) dengan konfirmasi ringan + tombol `Urungkan`, `Peta Otot & Volume` = tautan teks, dan status `"Langkah X dari Y"`.
  - Logika pemisahan data rencana vs pelaksanaan serta aturan streak tetap dipertahankan.
- **Alasan (Heuristik & Persona):** H8 (*Minimalist Design*), H3 (*User Control & Freedom*), dan H6 (*Recognition Rather Than Recall*). Mengurangi beban kognitif sebelum mulai bergerak.

### C. Visualisasi Data
- **Kartu Kalori & Protein** ([DashboardClient.tsx](src/components/DashboardClient.tsx)):
  - Menambahkan progress bar langsung di kartu Beranda & Nutrisi, menampilkan format eksplisit `X / 2.000 kkal`, dan menghapus ikon `ArrowUp` oranye yang ambigu.
- **Grafik Batang `"Asupan & Tren 7 Hari"`** ([DataViz.tsx](src/components/DataViz.tsx)):
  - Mengganti grafik pita bergelombang (`<polygon>`) dengan `CalorieBarChart`: dilengkapi sumbu Y, garis putus-putus target harian, legenda eksplisit, sorotan hari terpilih, panel readout di atas grafik (tidak menutupi batang), pola garis diagonal (`svg <pattern>`) untuk hari melebihi target agar tidak bergantung pada warna saja, serta ringkasan teks `sr-only` untuk pembaca layar.
- **Menghilangkan carousel Aktivitas & Zona** ([DashboardClient.tsx](src/components/DashboardClient.tsx)):
  - Menampilkan 1 insight utama langsung di tab Latihan, sementara ringkasan lainnya diakses lewat dialog `"Lihat semua"`.
- **Alasan (Heuristik):** H6 (*Recognition Rather Than Recall*) dan H1 (*Visibility of System Status*).

### D. Bahasa & Istilah
- **Penghilangan jargon & konsistensi bahasa Indonesia** ([workoutProgram.ts](src/lib/workoutProgram.ts), [DashboardClient.tsx](src/components/DashboardClient.tsx), [TodayProgramCard.tsx](src/components/workout/TodayProgramCard.tsx)):
  - `AZM` → `mnt aktif` dengan tooltip penjelasan; `RPE 7/10` → `Usaha 7/10`; `Interval 1:1` / `1:1 ×6` → `Lari-Jalan 1:1` / `Lari-Jalan ×6`; `Norwegian 4×4` → `Interval 4×4 Menit`; `Easy Run` → `Lari Santai`; `Mesin A/B` → `Latihan A/B`; `Hybrid` → `Campuran`; `Morning Coach` → `Ringkasan Pagi`.
  - Menghapus tanda seru pada judul Beranda (`"Halo, ...!"` → `"Ringkasan Hari Ini"`).
- **Alasan (Heuristik):** H2 (*Match Between System and the Real World*).

### E. Interaksi & Umpan Balik
- **Pemisahan catat air & input berat badan + Toast dengan Urungkan** ([DashboardClient.tsx](src/components/DashboardClient.tsx)):
  - Aksi `+250 ml` / `+500 ml` air dipisahkan dari formulir berat badan.
  - Menambahkan validasi inline pada input berat badan (menerima format desimal Indonesia `68,5` atau `68.5`, rentang 20–350 kg).
  - Menambahkan toast `"Tersimpan"` dengan tombol `Urungkan` untuk catat air, berat badan, dan perubahan status sesi latihan.
- **Penanda Data Contoh & Banner Ringkas**:
  - Menambahkan banner `DATA CONTOH` yang jelas saat mode demo aktif, serta banner program aktif yang ringkas dan dapat ditutup.
- **Alasan (Heuristik):** H1 (*Visibility of System Status*), H3 (*User Control & Freedom*), dan H5 (*Error Prevention*).

### F & G. Visual, Aksesibilitas, Token, & Responsif
- **Kontras & Tipografi** ([blanc.tokens.css](src/app/blanc.tokens.css), [DataViz.tsx](src/components/DataViz.tsx), [WorkoutAnimationPlayer.tsx](src/components/workout/WorkoutAnimationPlayer.tsx), [MuscleVolumeMap.tsx](src/components/workout/MuscleVolumeMap.tsx)):
  - Menaikkan kontras `--p-muted` di tema gelap (`#a5a59e`, rasio > 6:1 di atas permukaan `#232320`) dan tema terang (`#52524d`).
  - Mengganti seluruh teks `10px`/`11px` di komponen dashboard dan latihan menjadi minimal `12px` (`text-xs`).
- **Gerak & Sentuhan** ([globals.css](src/app/(user)/globals.css), [sidebar.tsx](src/components/ui/sidebar.tsx), [WorkoutAnimationPlayer.tsx](src/components/workout/WorkoutAnimationPlayer.tsx)):
  - Menambahkan aturan `@media (prefers-reduced-motion: reduce)` dan `useReducedMotion()` agar animasi gerakan & transisi sidebar berhenti/instan saat pengguna memilih pengurangan gerak.
  - Target sentuh kontrol utama, tab hari (geser horizontal di 360px), dan tombol aksi dipastikan ≥ 44×44px (`min-h-11` / `min-h-12`).

---

## Rencana Validasi Pengguna (Berdasarkan `ux-research-methods.md`)

Karena perubahan ini berfokus pada fase **Design** (memperbaiki alur harian & mengurangi beban kognitif), metode yang paling sesuai adalah kombinasi **Moderated Usability Testing (Kualitatif, Scripted Use)** dan **Usability Benchmarking ringan (Waktu Tugas)**:

1. **Peserta:** 5 pengguna representatif (usia 20–45 tahun, bukan atlet, terbiasa memakai ponsel untuk aplikasi harian).
2. **Tugas Pengujian (3 skenario inti):**
   - **Tugas 1 — Status harian (< 5 detik):** *"Buka halaman Beranda. Menurutmu, hari ini asupan dan hidrasimu sudah cukup atau belum? Apa satu hal yang perlu dilakukan sekarang?"*
     - **Target:** Terjawab benar dalam < 5 detik tanpa membuka tab lain.
   - **Tugas 2 — Catat air minum (≤ 2 ketukan):** *"Catat bahwa kamu baru saja minum 250 ml air, lalu batalkan catatan tersebut karena salah pencet."*
     - **Target:** Pengguna langsung menekan `+250 ml` dan menggunakan tombol `Urungkan` pada toast tanpa kebingungan.
   - **Tugas 3 — Lihat latihan & ubah peralatan:** *"Buka jadwal latihan hari ini, cek gerakan pertama, lalu ubah peralatan latihanmu menjadi Dumbbell."*
     - **Target:** Pengguna menemukan tab `Latihan` / tombol `Mulai`, membuka accordion langkah, dan menemukan dialog `Atur program` tanpa mencari-cari ke tab `Target`.
3. **Metrik yang Dicatat:**
   - Tingkat keberhasilan tugas (*Task Completion Rate*, target ≥ 90%).
   - Waktu hingga jawaban pertama di Beranda (*Time to Answer*, target < 5 detik).
   - Jumlah ketukan untuk catat air, cek protein, dan mulai latihan (target ≤ 2 ketukan).
   - Keluhan bahasa/jargon (apakah masih ada istilah yang tidak dipahami orang awam).

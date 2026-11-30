# Flowchart — SIPEMAS (Sistem Pengaduan Masyarakat)

> Diagram alur disusun berdasarkan logika di `app/Http/Controllers` dan `routes/api.php`.

## 1. Alur Utama Sistem (End-to-End)

```mermaid
flowchart TD
    A([Mulai]) --> B[Warga membuka Landing Page]
    B --> C{Ingin membuat aduan?}
    C -- Tidak --> D[Lihat daftar aduan publik,<br/>peta, statistik, peringatan bencana]
    D --> D1{Dukung aduan?}
    D1 -- Ya --> D2[POST /public/complaints/:ticket/support]
    D1 -- Tidak --> Z([Selesai])
    D2 --> Z
    C -- Ya --> E[Isi form aduan + lampiran foto]
    E --> F[POST /v1/complaints]
    F --> G{Validasi lolos?}
    G -- Tidak --> E
    G -- Ya --> H[Simpan aduan<br/>status = pending]
    H --> I[Tampilkan kode tiket ADU-YYYYMM-XXXX]
    I --> J[Admin menerima notifikasi]
    J --> K{Admin verifikasi}
    K -- Tolak --> L[status = rejected<br/>simpan rejection_reason]
    L --> Z
    K -- Setujui --> M[status = verified<br/>disposisi ke Dinas/OPD]
    M --> N[Petugas dinas melihat penugasan]
    N --> O[Petugas update progres<br/>status = in_progress]
    O --> P{Penanganan tuntas?}
    P -- Belum --> O
    P -- Ya --> Q[status = resolved<br/>unggah foto bukti after_image]
    Q --> R[Warga memberi rating & ulasan]
    R --> S[status = closed]
    S --> Z
```

## 2. Alur Pengajuan Aduan (Warga)

```mermaid
flowchart TD
    A([Mulai]) --> B[Isi judul, deskripsi, tanggal,<br/>lokasi, koordinat, No. WhatsApp, privasi]
    B --> C[Pilih kategori & unggah lampiran]
    C --> D[Kirim ke POST /v1/complaints]
    D --> E{Validasi input}
    E -- Gagal --> F[Tampilkan pesan error] --> B
    E -- Berhasil --> G[Resolve kategori by id / slug]
    G --> H[Generate ticket_code]
    H --> I{privacy = anonymous?}
    I -- Ya --> J[author_display = Warga Peduli Anonim]
    I -- Tidak --> K[author_display = nama pelapor]
    J --> L
    K --> L[Normalisasi nomor telepon ke 62xxx]
    L --> M[Simpan complaints<br/>status = pending<br/>department_id = default kategori<br/>is_emergency = kategori.is_disaster]
    M --> N{Ada lampiran?}
    N -- Ya --> O[Simpan ke complaint_attachments<br/>lampiran pertama jadi thumbnail & before_image]
    N -- Tidak --> P
    O --> P[Catat complaint_responses<br/>Laporan diajukan]
    P --> Q{is_emergency?}
    Q -- Ya --> R[Notifikasi type = emergency<br/>Siaga Darurat]
    Q -- Tidak --> S[Notifikasi type = verify<br/>Verifikasi Admin]
    R --> T
    S --> T[Response 201 + ticket_code]
    T --> U([Selesai])
```

## 3. Alur Verifikasi & Disposisi (Admin)

```mermaid
flowchart TD
    A([Mulai]) --> B[Admin membuka daftar aduan pending]
    B --> C[Lihat detail aduan]
    C --> D[POST /admin/complaints/:ticket/verify]
    D --> E{action}
    E -- reject --> F[Isi catatan penolakan]
    F --> G[Update status = rejected<br/>status_label = Aduan Ditolak<br/>rejection_reason = notes]
    G --> H[Catat complaint_responses<br/>status_after = rejected]
    E -- approve --> I{department_id diisi?}
    I -- Tidak --> J[Gunakan dinas default aduan<br/>atau dinas pertama]
    I -- Ya --> K
    J --> K[Validasi department exists]
    K --> L[Update status = verified<br/>status_label = Terverifikasi & Didisposisi<br/>set department_id & is_emergency]
    L --> M[Catat complaint_responses<br/>Didisposisikan ke dinas]
    H --> N([Selesai])
    M --> N
```

## 4. Alur Penanganan (Petugas Dinas)

```mermaid
flowchart TD
    A([Mulai]) --> B[Login sebagai officer]
    B --> C[GET /officer/assignments]
    C --> D[Tampilkan aduan milik dinas petugas<br/>status: verified, in_progress, resolved, closed]
    D --> E[Pilih aduan & isi progres]
    E --> F[POST /officer/complaints/:ticket/progress]
    F --> G{Aduan milik dinas petugas?}
    G -- Tidak --> H[403 Bukan penugasan dinas Anda] --> Z([Selesai])
    G -- Ya --> I{Ada foto bukti?}
    I -- Ya --> J[Simpan foto ke storage]
    I -- Tidak --> K
    J --> K{status_after}
    K -- in_progress --> L[status_label = Sedang Ditangani Petugas]
    K -- resolved --> M[status_label = Tuntas Ditangani<br/>after_image = foto bukti]
    L --> N
    M --> N[Catat complaint_responses]
    N --> Z
```

## 5. Alur Rating & Penutupan (Warga)

```mermaid
flowchart TD
    A([Mulai]) --> B[Warga melacak tiket<br/>GET /track/:ticket]
    B --> C{status = resolved?}
    C -- Tidak --> D[Tampilkan timeline progres] --> Z([Selesai])
    C -- Ya --> E[Isi bintang 1-5 & ulasan]
    E --> F[POST /citizen/complaints/:ticket/rating]
    F --> G[updateOrCreate complaint_ratings]
    G --> H[Update status = closed<br/>status_label = Selesai & Ditutup]
    H --> Z
```

## 6. Alur Autentikasi

```mermaid
flowchart TD
    A([Mulai]) --> B{Sudah punya akun?}
    B -- Belum --> C[POST /auth/register]
    C --> D{Validasi OK?}
    D -- Tidak --> C
    D -- Ya --> E
    B -- Sudah --> E[POST /auth/login]
    E --> F{Kredensial valid?}
    F -- Tidak --> E
    F -- Ya --> G[Terbitkan token Sanctum]
    G --> H{role}
    H -- admin --> I[Dashboard Admin]
    H -- officer --> J[Dashboard Petugas]
    H -- citizen --> K[Dashboard Warga]
    I --> Z([Selesai])
    J --> Z
    K --> Z
```

## 7. Diagram Status Aduan

```mermaid
stateDiagram-v2
    [*] --> pending : Warga mengajukan
    pending --> verified : Admin setujui & disposisi
    pending --> rejected : Admin tolak
    verified --> in_progress : Petugas mulai menangani
    in_progress --> in_progress : Update progres
    in_progress --> resolved : Penanganan tuntas
    verified --> resolved : Langsung tuntas
    resolved --> closed : Warga memberi rating
    rejected --> [*]
    closed --> [*]
```

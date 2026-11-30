# 📋 DOKUMENTASI SISTEM PENGADUAN MASYARAKAT & TANGGAP BENCANA
> **Satu Dokumen Terpadu**: Konfigurasi Database, Skema Data, Alur Sistem (Flow), dan Spesifikasi Lengkap RESTful API.

---

## DAFTAR ISI
1. [Konfigurasi Basis Data (Database Configuration)](#1-konfigurasi-basis-data-database-configuration)
2. [Skema & Struktur Tabel (Database Schema & ERD)](#2-skema--struktur-tabel-database-schema--erd)
3. [Alur & Cara Kerja Sistem (End-to-End System Flow)](#3-alur--cara-kerja-sistem-end-to-end-system-flow)
4. [Mekanisme Fitur Bencana & Masalah di Landing Page](#4-mekanisme-fitur-bencana--masalah-di-landing-page)
5. [Spesifikasi Lengkap RESTful API](#5-spesifikasi-lengkap-restful-api)
   - [Standar Response JSON](#standar-response-json)
   - [Kumpulan Endpoint Public (Tanpa Login / Landing Page)](#a-public-endpoints-landing-page--tracking)
   - [Kumpulan Endpoint Autentikasi (Auth)](#b-authentication-endpoints)
   - [Kumpulan Endpoint Pelapor / Masyarakat (Citizen)](#c-citizen-endpoints-masyarakat)
   - [Kumpulan Endpoint Petugas Lapangan (Officer)](#d-officer-endpoints-petugas-dinas)
   - [Kumpulan Endpoint Administrator](#e-administrator-endpoints)

---

## 1. Konfigurasi Basis Data (Database Configuration)

Aplikasi dibangun menggunakan **Laravel** dan mendukung basis data **MySQL / MariaDB**. 

### 1.1. Konfigurasi File `.env`
Buka file `.env` di direktori root proyek dan sesuaikan konfigurasi database berikut:

```env
# Koneksi Database
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=pengaduan_masyarakat
DB_USERNAME=root
DB_PASSWORD=

# Konfigurasi Storage & Upload Berkas
FILESYSTEM_DISK=public
```

### 1.2. Perintah Inisialisasi Database
Jalankan perintah berikut di terminal untuk menyiapkan database:

```bash
# 1. Buat database di MySQL (opsional jika belum ada)
mysql -u root -e "CREATE DATABASE IF NOT EXISTS pengaduan_masyarakat CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 2. Jalankan migrasi seluruh tabel
php artisan migrate

# 3. Jalankan seeder untuk data awal (kategori, instansi dinas, akun admin default)
php artisan db:seed

# 4. Hubungkan storage publik untuk upload foto bukti pengaduan
php artisan storage:link
```

---

## 2. Skema & Struktur Tabel (Database Schema & ERD)

### 2.1. Diagram Relasi Antar Tabel (Entity Relationship Diagram)

```mermaid
erDiagram
    users ||--o{ complaints : "membuat"
    departments ||--o{ users : "menaungi (officer)"
    departments ||--o{ complaints : "menangani"
    categories ||--o{ complaints : "mengelompokkan"
    complaints ||--o{ complaint_attachments : "memiliki bukti"
    complaints ||--o{ complaint_responses : "memiliki riwayat tindak lanjut"
    complaints ||--o{ complaint_supports : "didukung oleh warga"
    complaints ||--o| complaint_ratings : "dinilai oleh pelapor"
![alt text](image.png)
    users {
        bigint id PK
        string nik UK
        string name
        string email UK
        string phone
        string password
        enum role "admin, officer, citizen"
        bigint department_id FK
        string avatar_url
    }

    departments {
        bigint id PK
        string name
        string code UK
        text description
        string contact_phone
        string contact_email
    }

    categories {
        bigint id PK
        bigint default_department_id FK
        string name
        string slug UK
        string icon
        text description
        boolean is_disaster "Tandai kategori bencana/darurat"
        boolean is_active
    }

    complaints {
        bigint id PK
        string ticket_code UK "ADU-202610-0001"
        bigint user_id FK
        bigint category_id FK
        bigint department_id FK
        string title
        text description
        date incident_date
        text location_name
        decimal latitude
        decimal longitude
        enum privacy "public, anonymous, secret"
        enum status "pending, verified, in_progress, resolved, rejected, closed"
        boolean is_emergency "Highlight darurat di landing page"
        int support_count "Total dukungan warga"
        text rejection_reason
    }

    complaint_attachments {
        bigint id PK
        bigint complaint_id FK
        string file_path
        string file_name
        string file_type "image, document, video"
        int file_size
    }

    complaint_responses {
        bigint id PK
        bigint complaint_id FK
        bigint user_id FK
        text message
        string status_after
        string proof_image_path "Foto bukti penanganan dinas"
        boolean is_internal "Catatan rahasia antar admin/dinas"
    }

    complaint_supports {
        bigint id PK
        bigint complaint_id FK
        bigint user_id FK
        string ip_address
    }

    complaint_ratings {
        bigint id PK
        bigint complaint_id FK
        bigint user_id FK
        tinyint stars "1 sampai 5"
        text review
    }
```

### 2.2. Kamus Data (Data Dictionary)

#### 1. Tabel `users`
| Nama Kolom | Tipe Data | Modifiers | Keterangan |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK, Auto Increment | ID Pengguna |
| `nik` | VARCHAR(16) | Unique, Index | Nomor Induk Kependudukan (16 digit) |
| `name` | VARCHAR(255) | Not Null | Nama Lengkap |
| `email` | VARCHAR(255) | Unique, Not Null | Alamat Email |
| `phone` | VARCHAR(20) | Nullable | Nomor WhatsApp / Telepon |
| `password` | VARCHAR(255) | Not Null | Kata sandi terenkripsi (Hash::make) |
| `role` | ENUM | Default: `'citizen'` | `'admin'`, `'officer'`, `'citizen'` |
| `department_id` | BIGINT UNSIGNED | FK Nullable | Terisi jika role adalah `'officer'` |
| `avatar_url` | VARCHAR(255) | Nullable | URL foto profil pengguna |

#### 2. Tabel `departments` (Dinas / OPD / Instansi)
| Nama Kolom | Tipe Data | Modifiers | Keterangan |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK, Auto Increment | ID Instansi |
| `name` | VARCHAR(255) | Not Null | Nama Instansi (misal: Dinas PUPR, BPBD) |
| `code` | VARCHAR(50) | Unique | Kode Singkatan (misal: `BPBD`, `PUPR`) |
| `description` | TEXT | Nullable | Tugas pokok & fungsi |
| `contact_phone` | VARCHAR(50) | Nullable | Kontak darurat dinas |
| `contact_email` | VARCHAR(100) | Nullable | Email dinas |

#### 3. Tabel `categories`
| Nama Kolom | Tipe Data | Modifiers | Keterangan |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK, Auto Increment | ID Kategori |
| `default_department_id` | BIGINT UNSIGNED | FK Nullable | Instansi default penerima aduan |
| `name` | VARCHAR(100) | Not Null | Nama Kategori (Bencana Alam, Jalan Rusak, dll) |
| `slug` | VARCHAR(120) | Unique | Slug URL (`bencana-alam`) |
| `icon` | VARCHAR(100) | Nullable | Nama icon (Lucide/FontAwesome) |
| `is_disaster` | BOOLEAN | Default: `false` | `true` = Kategori bencana alam / kedaruratan |
| `is_active` | BOOLEAN | Default: `true` | Status keaktifan kategori |

#### 4. Tabel `complaints` (Inti Pengaduan)
| Nama Kolom | Tipe Data | Modifiers | Keterangan |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK, Auto Increment | ID Pengaduan |
| `ticket_code` | VARCHAR(30) | Unique, Index | Kode Tiket unik: `ADU-YYYYMM-XXXX` |
| `user_id` | BIGINT UNSIGNED | FK, Index | ID Pelapor (`users.id`) |
| `category_id` | BIGINT UNSIGNED | FK, Index | ID Kategori Pengaduan |
| `department_id` | BIGINT UNSIGNED | FK Nullable, Index | ID Dinas Penanggung Jawab |
| `title` | VARCHAR(255) | Not Null | Judul pengaduan / insiden |
| `description` | TEXT | Not Null | Uraian lengkap / kronologi kejadian |
| `incident_date` | DATE | Not Null | Tanggal terjadinya peristiwa |
| `location_name` | TEXT | Not Null | Alamat atau patokan lokasi kejadian |
| `latitude` | DECIMAL(10, 7) | Nullable | Titik koordinat Latitude (Peta) |
| `longitude` | DECIMAL(10, 7) | Nullable | Titik koordinat Longitude (Peta) |
| `privacy` | ENUM | Default: `'public'` | `'public'`, `'anonymous'`, `'secret'` |
| `status` | ENUM | Default: `'pending'` | `'pending'`, `'verified'`, `'in_progress'`, `'resolved'`, `'rejected'`, `'closed'` |
| `is_emergency` | BOOLEAN | Default: `false` | Menampilkan pin darurat di landing page |
| `support_count` | INT UNSIGNED | Default: `0` | Jumlah warga yang menekan "Saya Terdampak" |
| `rejection_reason`| TEXT | Nullable | Alasan jika laporan ditolak admin |

#### 5. Tabel `complaint_attachments` (Lampiran Bukti Pengaduan Awal)
| Nama Kolom | Tipe Data | Modifiers | Keterangan |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK, Auto Increment | ID Lampiran |
| `complaint_id` | BIGINT UNSIGNED | FK, Index | ID Pengaduan |
| `file_path` | VARCHAR(255) | Not Null | Lokasi path file di storage |
| `file_name` | VARCHAR(255) | Not Null | Nama asli file lampiran |
| `file_type` | VARCHAR(50) | Not Null | Tipe MIME (`image/jpeg`, `application/pdf`) |
| `file_size` | INT UNSIGNED | Not Null | Ukuran file dalam bytes |

#### 6. Tabel `complaint_responses` (Histori Progres & Tanggapan Dinas)
| Nama Kolom | Tipe Data | Modifiers | Keterangan |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK, Auto Increment | ID Tanggapan |
| `complaint_id` | BIGINT UNSIGNED | FK, Index | ID Pengaduan |
| `user_id` | BIGINT UNSIGNED | FK | Petugas / Admin yang merespons |
| `message` | TEXT | Not Null | Catatan progres pengerjaan / jawaban |
| `status_after` | VARCHAR(30) | Not Null | Status aduan setelah respon diberikan |
| `proof_image_path` | VARCHAR(255) | Nullable | Foto dokumentasi hasil perbaikan di lapangan |
| `is_internal` | BOOLEAN | Default: `false` | Catatan internal antar instansi |

#### 7. Tabel `complaint_supports` (Dukungan Warga / Upvote)
| Nama Kolom | Tipe Data | Modifiers | Keterangan |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK, Auto Increment | ID Record |
| `complaint_id` | BIGINT UNSIGNED | FK, Index | ID Pengaduan |
| `user_id` | BIGINT UNSIGNED | FK Nullable | ID Warga yang login (opsional) |
| `ip_address` | VARCHAR(45) | Not Null | Mencegah spam upvote dari koneksi yang sama |

#### 8. Tabel `complaint_ratings` (Kepuasan Pelapor)
| Nama Kolom | Tipe Data | Modifiers | Keterangan |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK, Auto Increment | ID Rating |
| `complaint_id` | BIGINT UNSIGNED | FK, Unique | 1 Laporan hanya memiliki 1 Rating |
| `user_id` | BIGINT UNSIGNED | FK | Pelapor yang memberikan rating |
| `stars` | TINYINT UNSIGNED | Not Null | Nilai bintang (1 s/d 5) |
| `review` | TEXT | Nullable | Ulasan / komentar testimoni |

---

## 3. Alur & Cara Kerja Sistem (End-to-End System Flow)

```
[Masyarakat] 
     │
     ├── 1. Kirim Laporan (Judul, Foto Bukti, Lokasi, Pilihan Privasi)
     │
[Sistem] 
     │
     ├── 2. Generate No. Tiket: "ADU-202610-0001" 
     │      (Status: PENDING)
     │
[Admin / Verifikator]
     │
     ├── 3A. Validasi: TIDAK VALID / HOAX ───> Ubah status DITOLAK (+ Catatan Alasan)
     │
     └── 3B. Validasi: VALID ───────────────> Ubah status DIVERIFIKASI
                                              Disposisi ke Dinas (Contoh: BPBD / Dinas PUPR)
                                              (Jika mode Publik/Anonim -> Tampil di Landing Page)
[Petugas Dinas / Lapangan]
     │
     ├── 4. Mengubah Status: SEDANG DIPROSES
     │      - Tim diterjunkan ke lokasi
     │      - Unggah progres berkala
     │
     └── 5. Penanganan Tuntas: Ubah status SELESAI
            - Unggah Foto Bukti Hasil Pengerjaan (Before vs After)
            - Tulis laporan penyelesaian
     │
[Masyarakat / Pelapor]
     │
     └── 6. Menerima Notifikasi Tuntas & Memberikan Rating Kepuasan (1-5 Bintang)
            Status akhir menjadi DITUTUP (CLOSED).
```

---

## 4. Mekanisme Fitur Bencana & Masalah di Landing Page

Agar Landing Page menjadi portal informasi yang hidup dan bermanfaat bagi masyarakat umum:

1. **Sumber Data Otomatis**:
   - Diambil dari aduan yang memenuhi syarat: `privacy IN ('public', 'anonymous')` DAN `status IN ('verified', 'in_progress', 'resolved', 'closed')`.
2. **Perlakuan Khusus Kategori Bencana Alam (`is_disaster = true`)**:
   - Jika terdapat aduan bencana yang aktif berstatus `verified` atau `in_progress`, sistem otomatis memunculkan **Banner Siaga Bencana (Alert Header)** di bagian atas web.
   - Peta Interaktif menampilkan pin berdenyut (pulsing red marker) untuk membedakan bencana alam dengan aduan infrastruktur biasa.
3. **Privasi Pelapor Terjaga**:
   - Jika pelapor memilih mode `anonymous`, nama pelapor pada kartu publik ditampilkan sebagai `Warga Peduli (Identitas Disamarkan)`.
   - Data NIK, nomor telepon, dan email tidak pernah diekspos melalui API publik.
4. **Validasi Warga Terdampak (`support_count`)**:
   - Setiap pengunjung (baik login maupun tamu dengan validasi IP) dapat menekan tombol **"Saya Terdampak"**.
   - Setiap klik menambah jumlah dukungan secara real-time, memberi sinyal kepada Admin bahwa masalah tersebut mendesak untuk segera diselesaikan.

---

## 5. Spesifikasi Lengkap RESTful API

- **Base URL**: `http://localhost:8000/api/v1`
- **Default Headers**:
  - `Accept: application/json`
  - `Content-Type: application/json` (atau `multipart/form-data` saat upload berkas)
  - `Authorization: Bearer <token_sanctum>` (untuk endpoint terautentikasi)

### Standar Response JSON

#### Response Berhasil (Success)
```json
{
  "success": true,
  "message": "Data berhasil dimuat.",
  "data": { ... }
}
```

#### Response Gagal / Validasi (Error)
```json
{
  "success": false,
  "message": "Validasi gagal.",
  "errors": {
    "nik": ["Format NIK harus 16 digit angka."]
  }
}
```

---

### A. Public Endpoints (Landing Page & Tracking)

#### 1. Mengambil Feed Masalah & Laporan Terkini
- **Endpoint**: `GET /public/complaints`
- **Query Params**:
  - `category` (string, opsional): slug kategori (contoh: `bencana-alam`)
  - `status` (string, opsional): `verified`, `in_progress`, `resolved`
  - `search` (string, opsional): kata kunci judul atau lokasi
  - `page` (int, opsional): nomor halaman (default: 1)
- **Contoh Response 200 OK**:
```json
{
  "success": true,
  "data": {
    "current_page": 1,
    "data": [
      {
        "ticket_code": "ADU-202610-0012",
        "title": "Banjir Luapan Sungai Citarik Merendam Jalan Utama",
        "category": {
          "name": "Bencana Alam",
          "slug": "bencana-alam",
          "is_disaster": true
        },
        "department": {
          "name": "Badan Penanggulangan Bencana Daerah (BPBD)",
          "code": "BPBD"
        },
        "incident_date": "2026-10-03",
        "location_name": "Jl. Raya Citarik KM 14, Desa Mekarsari",
        "latitude": -6.917464,
        "longitude": 107.619123,
        "status": "in_progress",
        "status_label": "Sedang Ditangani Petugas",
        "author_display": "Warga Peduli (Anonim)",
        "support_count": 48,
        "thumbnail": "http://localhost:8000/storage/complaints/banjir-1.jpg",
        "created_at": "2026-10-03T08:30:00Z"
      }
    ],
    "total": 35
  }
}
```

#### 2. Mengambil Informasi Khusus Bencana & Peringatan Darurat
- **Endpoint**: `GET /public/disaster-alerts`
- **Deskripsi**: Menghasilkan daftar insiden darurat/bencana alam yang sedang aktif untuk widget peringatan di landing page.
- **Contoh Response 200 OK**:
```json
{
  "success": true,
  "data": [
    {
      "ticket_code": "ADU-202610-0012",
      "alert_level": "SIAGA 1",
      "title": "Banjir Luapan Sungai Citarik Merendam Jalan Utama",
      "location": "Desa Mekarsari, RT 02/04",
      "handling_agency": "BPBD & Dinas Sosial",
      "latest_status": "Tim evakuasi perahu karet telah berada di lokasi",
      "updated_at": "2026-10-03T10:15:00Z"
    }
  ]
}
```

#### 3. Detail Lengkap Aduan Publik (Beserta Dokumentasi & Timeline)
- **Endpoint**: `GET /public/complaints/{ticket_code}`
- **Contoh Response 200 OK**:
```json
{
  "success": true,
  "data": {
    "ticket_code": "ADU-202610-0012",
    "title": "Banjir Luapan Sungai Citarik Merendam Jalan Utama",
    "description": "Ketinggian air mencapai 80cm akibat hujan deras semalam, akses mobil dan motor terputus total.",
    "location_name": "Jl. Raya Citarik KM 14, Desa Mekarsari",
    "latitude": -6.917464,
    "longitude": 107.619123,
    "status": "in_progress",
    "support_count": 48,
    "attachments": [
      {
        "url": "http://localhost:8000/storage/complaints/banjir-1.jpg",
        "type": "image"
      },
      {
        "url": "http://localhost:8000/storage/complaints/banjir-2.jpg",
        "type": "image"
      }
    ],
    "timeline": [
      {
        "time": "2026-10-03T08:30:00Z",
        "actor": "Masyarakat",
        "status": "Laporan Dikirim",
        "notes": "Laporan diterima oleh sistem."
      },
      {
        "time": "2026-10-03T09:00:00Z",
        "actor": "Admin Helpdesk",
        "status": "Diverifikasi & Didisposisikan",
        "notes": "Laporan valid, ditugaskan ke Satgas BPBD."
      },
      {
        "time": "2026-10-03T09:45:00Z",
        "actor": "Petugas BPBD",
        "status": "Sedang Ditangani",
        "notes": "Personel telah tiba di lokasi dengan perahu karet untuk membuka jalur alternatif.",
        "proof_image": "http://localhost:8000/storage/responses/evakuasi-truk.jpg"
      }
    ]
  }
}
```

#### 4. Titik Geospasial untuk Peta Interaktif
- **Endpoint**: `GET /public/map-markers`
- **Contoh Response 200 OK**:
```json
{
  "success": true,
  "data": [
    {
      "ticket_code": "ADU-202610-0012",
      "title": "Banjir Luapan Sungai",
      "category": "Bencana Alam",
      "is_disaster": true,
      "lat": -6.917464,
      "lng": 107.619123,
      "status": "in_progress"
    }
  ]
}
```

#### 5. Statistik Publik untuk Counter Angka di Landing Page
- **Endpoint**: `GET /public/statistics`
- **Contoh Response 200 OK**:
```json
{
  "success": true,
  "data": {
    "total_complaints": 1240,
    "resolved_complaints": 1080,
    "in_progress_complaints": 115,
    "verified_complaints": 45,
    "disaster_cases_handled": 32,
    "average_response_time_hours": 3.5,
    "satisfaction_rating": 4.8
  }
}
```

#### 6. Dukungan Warga ("Saya Juga Terdampak / Mengalami")
- **Endpoint**: `POST /public/complaints/{ticket_code}/support`
- **Contoh Response 200 OK**:
```json
{
  "success": true,
  "message": "Terima kasih, dukungan Anda telah dicatat.",
  "new_support_count": 49
}
```

#### 7. Quick Tracking Tiket
- **Endpoint**: `GET /track/{ticket_code}`
- **Contoh Response 200 OK**:
```json
{
  "success": true,
  "data": {
    "ticket_code": "ADU-202610-0012",
    "status": "in_progress",
    "status_label": "Sedang Ditangani oleh BPBD",
    "progress_percent": 65,
    "last_updated": "2026-10-03T10:15:00Z"
  }
}
```

---

### B. Authentication Endpoints

#### 1. Registrasi Akun Masyarakat
- **Endpoint**: `POST /auth/register`
- **Payload**:
```json
{
  "nik": "3204123456780001",
  "name": "Budi Santoso",
  "email": "budi@example.com",
  "phone": "081234567890",
  "password": "Password123!",
  "password_confirmation": "Password123!"
}
```
- **Response 201 Created**: Mengembalikan data user dan Bearer Token otomatis.

#### 2. Login
- **Endpoint**: `POST /auth/login`
- **Payload**:
```json
{
  "email": "budi@example.com",
  "password": "Password123!"
}
```
- **Response 200 OK**:
```json
{
  "success": true,
  "token": "1|sanctum_token_string_here...",
  "user": {
    "id": 12,
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "role": "citizen"
  }
}
```

#### 3. Profil Pengguna & Logout
- `GET /auth/me` : Cek identitas & token yang aktif.
- `POST /auth/logout` : Mencabut akses token saat ini.

---

### C. Citizen Endpoints (Masyarakat)
*(Wajib Header `Authorization: Bearer <token>`)*

#### 1. Mengirim Pengaduan Baru (Dengan Upload Bukti)
- **Endpoint**: `POST /complaints`
- **Content-Type**: `multipart/form-data`
- **Form Data Fields**:
  - `title` (text): "Jembatan Penyeberangan Rusak Parah"
  - `category_id` (int): 3
  - `description` (text): "Papan kayu jembatan patah tergerus air sungai, membahayakan anak sekolah."
  - `incident_date` (date): "2026-10-02"
  - `location_name` (text): "Kp. Babakan RT 01 RW 03"
  - `latitude` (decimal, opsional): -6.92012
  - `longitude` (decimal, opsional): 107.62145
  - `privacy` (string): `public` | `anonymous` | `secret`
  - `attachments[]` (file): File gambar bukti (JPEG, PNG, WebP maks 5MB)
- **Response 201 Created**:
```json
{
  "success": true,
  "message": "Pengaduan berhasil dikirim dan menunggu verifikasi petugas.",
  "data": {
    "ticket_code": "ADU-202610-0015",
    "status": "pending"
  }
}
```

#### 2. Riwayat Pengaduan Saya
- **Endpoint**: `GET /citizen/complaints`
- Mengembalikan seluruh aduan milik user yang login beserta status saat ini.

#### 3. Memberi Rating & Ulasan Pelayanan
- **Endpoint**: `POST /citizen/complaints/{ticket_code}/rating`
- **Payload**:
```json
{
  "stars": 5,
  "review": "Penanganan oleh dinas PUPR sangat cepat, jembatan sudah dipasangi kayu baru dalam 2 hari."
}
```

---

### D. Officer Endpoints (Petugas Dinas)
*(Wajib Header `Authorization: Bearer <token>` dengan role `officer`)*

#### 1. Daftar Tugas Aduan yang Masuk ke Dinas Terkait
- **Endpoint**: `GET /officer/assignments`
- **Query**: `?status=verified|in_progress|resolved`

#### 2. Input Progres & Upload Foto Bukti Penanganan di Lapangan
- **Endpoint**: `POST /officer/complaints/{ticket_code}/progress`
- **Content-Type**: `multipart/form-data`
- **Form Data Fields**:
  - `message` (text): "Pemasangan bronjong penahan longsor telah mencapai 80%."
  - `status_after` (text): `in_progress` atau `resolved`
  - `proof_image` (file): Foto kondisi terkini pengerjaan lapangan

---

### E. Administrator Endpoints
*(Wajib Header `Authorization: Bearer <token>` dengan role `admin`)*

#### 1. Verifikasi Laporan Masuk
- **Endpoint**: `PATCH /admin/complaints/{ticket_code}/verify`
- **Payload**:
```json
{
  "is_valid": true,
  "department_id": 2,
  "is_emergency": true,
  "admin_notes": "Prioritas darurat penanganan longsor."
}
```
*(Jika ditolak)*:
```json
{
  "is_valid": false,
  "rejection_reason": "Foto bukti tidak jelas dan lokasi tidak berada dalam yurisdiksi daerah ini."
}
```

#### 2. Dashboard Analitik
- **Endpoint**: `GET /admin/dashboard/metrics`
- Mengembalikan statistik aduan per kategori, per dinas, rata-rata durasi penyelesaian, dan tren bulanan.

---

## 6. Struktur Folder Rekomendasi di Laravel

```
app/
├── Http/
│   ├── Controllers/
│   │   ├── Api/
│   │   │   ├── AuthController.php
│   │   │   ├── PublicComplaintController.php   <-- Feed Landing Page & Peta
│   │   │   ├── CitizenComplaintController.php  <-- Form Kirim Aduan
│   │   │   ├── OfficerComplaintController.php  <-- Update Progres Dinas
│   │   │   └── AdminComplaintController.php    <-- Verifikasi & Disposisi
│   ├── Requests/
│   │   ├── StoreComplaintRequest.php
│   │   └── VerifyComplaintRequest.php
│   └── Resources/
│       ├── ComplaintResource.php
│       └── ComplaintDetailResource.php
├── Models/
│   ├── User.php
│   ├── Department.php
│   ├── Category.php
│   ├── Complaint.php
│   ├── ComplaintAttachment.php
│   ├── ComplaintResponse.php
│   ├── ComplaintSupport.php
│   └── ComplaintRating.php
```

---
*Dokumen ini merupakan acuan tunggal arsitektur basis data, alur bisnis, dan spesifikasi API untuk implementasi Web Pengaduan Masyarakat & Tanggap Bencana.*

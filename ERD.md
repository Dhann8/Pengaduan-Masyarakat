# ERD — SIPEMAS (Sistem Pengaduan Masyarakat)

> Entity Relationship Diagram disusun berdasarkan file migrasi di `database/migrations`.

## 1. Diagram Relasi

```mermaid
erDiagram
    departments ||--o{ users : "menaungi (officer)"
    departments ||--o{ categories : "default disposisi"
    departments ||--o{ complaints : "menangani"
    categories  ||--o{ complaints : "mengelompokkan"
    users       |o--o{ complaints : "melaporkan"
    complaints  ||--o{ complaint_attachments : "memiliki lampiran"
    complaints  ||--o{ complaint_responses : "riwayat tindak lanjut"
    users       |o--o{ complaint_responses : "menulis tanggapan"
    complaints  ||--o{ complaint_supports : "didukung"
    users       |o--o{ complaint_supports : "memberi dukungan"
    complaints  ||--o| complaint_ratings : "dinilai"
    users       |o--o{ complaint_ratings : "memberi rating"
    complaints  ||--o{ notifications : "memicu"
    users       |o--o{ notifications : "terkait"

    departments {
        bigint id PK
        string name
        string code UK
        text description
        string contact_phone
        string contact_email
        string head_officer
        string status "default: active"
        timestamp created_at
        timestamp updated_at
    }

    categories {
        bigint id PK
        bigint default_department_id FK "nullable"
        string name
        string slug UK
        string icon
        text description
        boolean is_disaster "default: false"
        boolean is_active "default: true"
        string color "default: teal"
        timestamp created_at
        timestamp updated_at
    }

    users {
        bigint id PK
        string nik UK "16 digit, nullable"
        string name
        string email UK
        string phone
        timestamp email_verified_at
        string password
        enum role "admin | officer | citizen"
        bigint department_id FK "nullable"
        string avatar_url
        string remember_token
        timestamp created_at
        timestamp updated_at
    }

    complaints {
        bigint id PK
        string ticket_code UK "ADU-YYYYMM-XXXX"
        bigint user_id FK "nullable"
        bigint category_id FK
        bigint department_id FK "nullable"
        string title
        text description
        date incident_date
        text location_name
        string province
        string region
        decimal latitude
        decimal longitude
        enum privacy "public | anonymous | secret"
        string author_display
        string reporter_phone
        enum status "pending | verified | in_progress | resolved | rejected | closed"
        string status_label
        boolean is_emergency
        int support_count
        text rejection_reason
        string thumbnail
        string before_image
        string after_image
        timestamp created_at
        timestamp updated_at
    }

    complaint_attachments {
        bigint id PK
        bigint complaint_id FK
        string file_path
        string file_name
        string file_type
        int file_size
        timestamp created_at
        timestamp updated_at
    }

    complaint_responses {
        bigint id PK
        bigint complaint_id FK
        bigint user_id FK "nullable"
        string actor_name
        text message
        string status_after
        string proof_image_path
        boolean is_internal
        timestamp created_at
        timestamp updated_at
    }

    complaint_supports {
        bigint id PK
        bigint complaint_id FK
        bigint user_id FK "nullable"
        string ip_address "UK bersama complaint_id"
        timestamp created_at
        timestamp updated_at
    }

    complaint_ratings {
        bigint id PK
        bigint complaint_id FK, UK
        bigint user_id FK "nullable"
        tinyint stars "1-5"
        text review
        timestamp created_at
        timestamp updated_at
    }

    notifications {
        bigint id PK
        bigint user_id FK "nullable"
        bigint complaint_id FK "nullable"
        string ticket_code
        string title
        text message
        string type "emergency | verify | resolved | sla | review | info"
        string category
        boolean is_read
        timestamp created_at
        timestamp updated_at
    }
```

## 2. Ringkasan Relasi

| Tabel Induk | Tabel Anak | Kardinalitas | Foreign Key | Aksi saat Induk Dihapus |
|---|---|---|---|---|
| `departments` | `users` | 1 : N | `users.department_id` | SET NULL |
| `departments` | `categories` | 1 : N | `categories.default_department_id` | SET NULL |
| `departments` | `complaints` | 1 : N | `complaints.department_id` | SET NULL |
| `categories` | `complaints` | 1 : N | `complaints.category_id` | CASCADE |
| `users` | `complaints` | 1 : N (opsional) | `complaints.user_id` | SET NULL |
| `complaints` | `complaint_attachments` | 1 : N | `complaint_attachments.complaint_id` | CASCADE |
| `complaints` | `complaint_responses` | 1 : N | `complaint_responses.complaint_id` | CASCADE |
| `users` | `complaint_responses` | 1 : N (opsional) | `complaint_responses.user_id` | SET NULL |
| `complaints` | `complaint_supports` | 1 : N | `complaint_supports.complaint_id` | CASCADE |
| `users` | `complaint_supports` | 1 : N (opsional) | `complaint_supports.user_id` | SET NULL |
| `complaints` | `complaint_ratings` | 1 : 0..1 | `complaint_ratings.complaint_id` (unique) | CASCADE |
| `users` | `complaint_ratings` | 1 : N (opsional) | `complaint_ratings.user_id` | SET NULL |
| `complaints` | `notifications` | 1 : N | `notifications.complaint_id` | CASCADE |
| `users` | `notifications` | 1 : N (opsional) | `notifications.user_id` | SET NULL |

## 3. Catatan Desain

- **Pelapor anonim**: `complaints.user_id` nullable, sehingga warga dapat melapor tanpa login.
- **Satu dukungan per IP**: unique index `(complaint_id, ip_address)` di `complaint_supports`.
- **Satu rating per aduan**: `complaint_ratings.complaint_id` bersifat unique.
- **Disposisi otomatis**: saat aduan dibuat, `department_id` diisi dari `categories.default_department_id`.
- **Status darurat**: `complaints.is_emergency` diwarisi dari `categories.is_disaster`.
- Tabel bawaan Laravel (`password_reset_tokens`, `sessions`, `cache`, `jobs`, `personal_access_tokens`) tidak ditampilkan karena tidak terkait domain bisnis.

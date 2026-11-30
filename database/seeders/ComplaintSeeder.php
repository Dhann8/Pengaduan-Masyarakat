<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Complaint;
use App\Models\ComplaintAttachment;
use App\Models\ComplaintRating;
use App\Models\ComplaintResponse;
use App\Models\Department;
use App\Models\User;
use Illuminate\Database\Seeder;

class ComplaintSeeder extends Seeder
{
    public function run(): void
    {
        $citizen = User::where('role', 'citizen')->first();
        $admin = User::where('role', 'admin')->first();
        $bpbdOfficer = User::where('email', 'officer.bpbd@sipemas.go.id')->first();
        $puprOfficer = User::where('email', 'officer.pupr@sipemas.go.id')->first();

        $catBencana = Category::where('slug', 'bencana-alam')->first();
        $catInfrastruktur = Category::where('slug', 'infrastruktur')->first();
        $catLingkungan = Category::where('slug', 'lingkungan-hidup')->first();
        $catFasilitas = Category::where('slug', 'fasilitas-umum')->first();

        $deptBPBD = Department::where('code', 'BPBD')->first();
        $deptPUPR = Department::where('code', 'PUPR')->first();
        $deptDLHK = Department::where('code', 'DLHK')->first();
        $deptDISHUB = Department::where('code', 'DISHUB')->first();

        $complaintsData = [
            [
                'ticket_code' => 'ADU-202610-0012',
                'user_id' => $citizen?->id,
                'category_id' => $catBencana?->id,
                'department_id' => $deptBPBD?->id,
                'title' => 'Tebing Curam Cadas Pangeran Longsor Menutup Sebagian Jalur Utama',
                'description' => 'Material bebatuan dan tanah longsor dari lereng bukit tebing Cadas Pangeran menutupi sebagian badan jalan raya Bandung-Cirebon pasca hujan deras. Alat berat loader dan tim TRC BPBD telah siaga membersihkan badan jalan.',
                'incident_date' => '2026-10-03',
                'location_name' => 'Jalur Cadas Pangeran Atas KM 36, Kec. Pamulihan / Sumedang Selatan',
                'province' => 'Jawa Barat',
                'region' => 'Cadas Pangeran',
                'latitude' => -6.8872,
                'longitude' => 107.8767,
                'privacy' => 'public',
                'author_display' => 'Warga Peduli (Anonim)',
                'status' => 'in_progress',
                'status_label' => 'Pembersihan Alat Berat',
                'is_emergency' => true,
                'support_count' => 58,
                'thumbnail' => 'https://images.unsplash.com/photo-1618083707368-b3823daa2726?auto=format&fit=crop&w=800&q=80',
                'before_image' => 'https://images.unsplash.com/photo-1618083707368-b3823daa2726?auto=format&fit=crop&w=800&q=80',
                'after_image' => null,
                'timeline' => [
                    ['time' => '03 Okt 2026, 06:15 WIB', 'actor' => 'Warga Pengguna Jalan', 'status' => 'Laporan Diterima', 'notes' => 'Laporan insiden longsor tebing diajukan melalui portal web.'],
                    ['time' => '03 Okt 2026, 06:40 WIB', 'actor' => 'Admin Command Center Sumedang', 'status' => 'Diverifikasi', 'notes' => 'Status diverifikasi sebagai SIAGA DARURAT BENCANA dan didisposisikan ke BPBD.'],
                    ['time' => '03 Okt 2026, 07:30 WIB', 'actor' => 'Tim Reaksi Cepat BPBD Sumedang', 'status' => 'Sedang Ditangani', 'notes' => '1 unit excavator mini dan 8 personil TRC BPBD membersihkan batuan di titik longsor.']
                ]
            ],
            [
                'ticket_code' => 'ADU-202610-0018',
                'user_id' => $citizen?->id,
                'category_id' => $catBencana?->id,
                'department_id' => $deptBPBD?->id,
                'title' => 'Banjir Luapan Sungai Cikeruh Merendam Pemukiman & Akses Kampus Jatinangor',
                'description' => 'Debit air kiriman sungai Cikeruh meluap setinggi 70 cm merendam puluhan rumah warga dan menutup akses jalan penghubung kawasan kampus. Satgas BPBD dan relawan mengerahkan pompa portabel.',
                'incident_date' => '2026-10-03',
                'location_name' => 'Desa Sayang & Kawasan Hegarmanah, Kec. Jatinangor',
                'province' => 'Jawa Barat',
                'region' => 'Jatinangor',
                'latitude' => -6.9320,
                'longitude' => 107.7750,
                'privacy' => 'public',
                'author_display' => 'Faisal Ramli (Mahasiswa)',
                'status' => 'in_progress',
                'status_label' => 'Penyedotan Pompa Portabel',
                'is_emergency' => true,
                'support_count' => 94,
                'thumbnail' => 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80',
                'before_image' => 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80',
                'after_image' => null,
                'timeline' => [
                    ['time' => '03 Okt 2026, 05:00 WIB', 'actor' => 'Warga', 'status' => 'Laporan Diterima', 'notes' => 'Air meluap cepat setelah hujan deras semalaman di hulu Manglayang.'],
                    ['time' => '03 Okt 2026, 06:45 WIB', 'actor' => 'Satgas BPBD Kab. Sumedang', 'status' => 'Dalam Penanganan', 'notes' => '2 unit pompa celup berkapasitas besar dikerahkan untuk membuang genangan air ke kanal sekunder.']
                ]
            ],
            [
                'ticket_code' => 'ADU-202610-0015',
                'user_id' => $citizen?->id,
                'category_id' => $catInfrastruktur?->id,
                'department_id' => $deptPUPR?->id,
                'title' => 'Jalan Rusak Berlubang Parah Jalur Tanjungsari Menuju Sukasari',
                'description' => 'Aspal jalan amblas dan berlubang sedalam 20 cm akibat dilalui kendaraan berat sayuran dan sistem drainase tersumbat. Sering menyebabkan pengendara motor tergelincir saat hujan deras.',
                'incident_date' => '2026-10-01',
                'location_name' => 'Jl. Raya Tanjungsari KM 4 (Dekat Pasar Hewan), Kec. Tanjungsari',
                'province' => 'Jawa Barat',
                'region' => 'Tanjungsari',
                'latitude' => -6.9015,
                'longitude' => 107.8012,
                'privacy' => 'public',
                'author_display' => 'Hadi Kusuma (Warga Tanjungsari)',
                'status' => 'in_progress',
                'status_label' => 'Pengurukan & Patching Aspal',
                'is_emergency' => false,
                'support_count' => 76,
                'thumbnail' => 'https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=800&q=80',
                'before_image' => 'https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=800&q=80',
                'after_image' => null,
                'timeline' => [
                    ['time' => '01 Okt 2026, 09:20 WIB', 'actor' => 'Warga', 'status' => 'Laporan Masuk', 'notes' => 'Aduan jalan berlubang diajukan warga dengan foto kondisi jalan.'],
                    ['time' => '02 Okt 2026, 10:00 WIB', 'actor' => 'Dinas PUTR Kab. Sumedang', 'status' => 'Pekerjaan Dimulai', 'notes' => 'Material aspal cold-mix dan batu agregat didatangkan untuk pengurukan sementara.']
                ]
            ],
            [
                'ticket_code' => 'ADU-202609-0092',
                'user_id' => $citizen?->id,
                'category_id' => $catFasilitas?->id,
                'department_id' => $deptDISHUB?->id,
                'title' => 'Penerangan Jalan Umum (PJU) Padam di Seputar Bundaran Alun-Alun Sumedang',
                'description' => 'Sebanyak 6 titik lampu penerangan jalan utama mati total selama 3 malam, membuat kawasan pusat kota gelap dan mengkhawatirkan pejalan kaki. Petugas Dishub telah mengganti komponen trafo dan 6 modul lampu LED baru.',
                'incident_date' => '2026-09-28',
                'location_name' => 'Kawasan Alun-alun Sumedang & Gedung Negara, Kec. Sumedang Selatan',
                'province' => 'Jawa Barat',
                'region' => 'Sumedang Kota',
                'latitude' => -6.8587,
                'longitude' => 107.9209,
                'privacy' => 'public',
                'author_display' => 'Bambang Sudibyo (Pedagang Kuliner)',
                'status' => 'resolved',
                'status_label' => 'Tuntas Diperbaiki',
                'is_emergency' => false,
                'support_count' => 62,
                'thumbnail' => 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=80',
                'before_image' => 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=80',
                'after_image' => 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=800&q=80',
                'timeline' => [
                    ['time' => '28 Sep 2026, 21:00 WIB', 'actor' => 'Warga', 'status' => 'Laporan Dikirim', 'notes' => 'Laporan PJU mati masuk ke sistem pengaduan Sumedang.'],
                    ['time' => '29 Sep 2026, 14:00 WIB', 'actor' => 'Dishub Kab. Sumedang', 'status' => 'Pergantian Selesai', 'notes' => 'Tim teknis PJU Dishub telah mengganti trafo dan bohlam modul LED. Jalur Alun-alun kini terang kembali.']
                ]
            ],
            [
                'ticket_code' => 'ADU-202609-0085',
                'user_id' => $citizen?->id,
                'category_id' => $catLingkungan?->id,
                'department_id' => $deptDLHK?->id,
                'title' => 'Tumpukan Sampah Liar Menumpuk dan Bau Menyengat di Belakang Pasar Inpres',
                'description' => 'Sampah sisa dagangan dan limbah plastik menumpuk di lahan kosong belakang pasar inpres, menimbulkan bau menyengat ke pemukiman warga. DLHK telah mengangkut 4 truk sampah dan memasang papan larangan.',
                'incident_date' => '2026-09-29',
                'location_name' => 'Jl. Mayor Abdurrahman, Kotakaler, Kec. Sumedang Utara',
                'province' => 'Jawa Barat',
                'region' => 'Sumedang Kota',
                'latitude' => -6.8450,
                'longitude' => 107.9240,
                'privacy' => 'public',
                'author_display' => 'Wayan Sudarsana',
                'status' => 'resolved',
                'status_label' => 'Tuntas Dibersihkan',
                'is_emergency' => false,
                'support_count' => 45,
                'thumbnail' => 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80',
                'before_image' => 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80',
                'after_image' => 'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?auto=format&fit=crop&w=800&q=80',
                'timeline' => [
                    ['time' => '29 Sep 2026, 08:00 WIB', 'actor' => 'Warga', 'status' => 'Laporan Diterima', 'notes' => 'Keluhan bau sampah dan tumpukan liar di bahu jalan.'],
                    ['time' => '30 Sep 2026, 12:00 WIB', 'actor' => 'DLHK Kab. Sumedang', 'status' => 'Selesai Angkut', 'notes' => 'Total 4 truk sampah berhasil diangkut ke TPA Cijeruk. Lokasi disemprot desinfektan.']
                ]
            ],
            [
                'ticket_code' => 'ADU-202610-0045',
                'user_id' => $citizen?->id,
                'category_id' => $catBencana?->id,
                'department_id' => $deptBPBD?->id,
                'title' => 'Pohon Rindang Tumbang Tersangkut Kabel PLN di Ruas Jalan Cimalaka - Paseh',
                'description' => 'Pohon trembesi tua tumbang tertiup angin kencang menimpa jaringan kabel listrik PLN dan menutup lajur kendaraan. Tim Damkar dan regu PLN melakukan pemotongan memakai gergaji mesin.',
                'incident_date' => '2026-10-02',
                'location_name' => 'Jl. Raya Cimalaka KM 7 (Dekat Kaki Tampomas), Kec. Cimalaka',
                'province' => 'Jawa Barat',
                'region' => 'Cimalaka',
                'latitude' => -6.8180,
                'longitude' => 107.9460,
                'privacy' => 'public',
                'author_display' => 'Rizal Firmansyah',
                'status' => 'in_progress',
                'status_label' => 'Evakuasi Batang Pohon',
                'is_emergency' => true,
                'support_count' => 51,
                'thumbnail' => 'https://images.unsplash.com/photo-1546853020-ca4909aef454?auto=format&fit=crop&w=800&q=80',
                'before_image' => 'https://images.unsplash.com/photo-1546853020-ca4909aef454?auto=format&fit=crop&w=800&q=80',
                'after_image' => null,
                'timeline' => [
                    ['time' => '02 Okt 2026, 14:15 WIB', 'actor' => 'Warga', 'status' => 'Laporan Diterima', 'notes' => 'Pohon tumbang menghalangi jalan utama Cimalaka.'],
                    ['time' => '02 Okt 2026, 15:00 WIB', 'actor' => 'Damkar & BPBD Sumedang', 'status' => 'Dalam Penanganan', 'notes' => 'Tim Damkar mengevakuasi potongan batang pohon.']
                ]
            ],
            [
                'ticket_code' => 'ADU-202610-0062',
                'user_id' => $citizen?->id,
                'category_id' => $catBencana?->id,
                'department_id' => $deptBPBD?->id,
                'title' => 'Tanggul Penahan Tebing Retak Terancam Abrasi Arus Waduk Jatigede',
                'description' => 'Retakan sepanjang 25 meter pada pondasi bibir tebing penahan air waduk Jatigede akibat pengikisan gelombang air pasang. Dikhawatirkan ambrol dan memutus jalan lingkar Darmaraja-Wado.',
                'incident_date' => '2026-10-02',
                'location_name' => 'Desa Cipaku, Pesisir Lingkar Waduk Jatigede, Kec. Darmaraja',
                'province' => 'Jawa Barat',
                'region' => 'Jatigede',
                'latitude' => -6.8980,
                'longitude' => 108.0850,
                'privacy' => 'public',
                'author_display' => 'Endang Sujana',
                'status' => 'in_progress',
                'status_label' => 'Pemasangan Cerucuk & Karung Pasir',
                'is_emergency' => true,
                'support_count' => 67,
                'thumbnail' => 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
                'before_image' => 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
                'after_image' => null,
                'timeline' => [
                    ['time' => '02 Okt 2026, 11:00 WIB', 'actor' => 'Warga', 'status' => 'Laporan Diterima', 'notes' => 'Pergeseran tanah bibir waduk Jatigede.'],
                    ['time' => '02 Okt 2026, 13:30 WIB', 'actor' => 'BPBD & Satker Jatigede', 'status' => 'Penanganan Darurat', 'notes' => 'Pemasangan karung pasir dan cerucuk bambu sebagai penahan gelombang.']
                ]
            ]
        ];

        foreach ($complaintsData as $cData) {
            $timeline = $cData['timeline'] ?? [];
            unset($cData['timeline']);

            $complaint = Complaint::updateOrCreate(
                ['ticket_code' => $cData['ticket_code']],
                $cData
            );

            // Add attachments
            ComplaintAttachment::updateOrCreate(
                ['complaint_id' => $complaint->id, 'file_name' => 'dokumentasi-awal.jpg'],
                [
                    'file_path' => $cData['thumbnail'],
                    'file_type' => 'image/jpeg',
                    'file_size' => 1024000
                ]
            );

            // Add responses
            foreach ($timeline as $t) {
                $createdAt = now();
                if (!empty($t['time'])) {
                    try {
                        $clean = trim(str_ireplace(['WIB', 'WITA', 'WIT'], '', $t['time']));
                        $monthsMap = [
                            'Jan' => 'Jan', 'Feb' => 'Feb', 'Mar' => 'Mar', 'Apr' => 'Apr',
                            'Mei' => 'May', 'Jun' => 'Jun', 'Jul' => 'Jul', 'Agu' => 'Aug',
                            'Sep' => 'Sep', 'Okt' => 'Oct', 'Nov' => 'Nov', 'Des' => 'Dec'
                        ];
                        $clean = strtr($clean, $monthsMap);
                        $createdAt = \Carbon\Carbon::parse($clean);
                    } catch (\Throwable $e) {
                        $createdAt = now();
                    }
                }

                ComplaintResponse::create([
                    'complaint_id' => $complaint->id,
                    'actor_name' => $t['actor'],
                    'message' => $t['notes'],
                    'status_after' => $t['status'],
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt
                ]);
            }

            // Add citizen rating if resolved
            if ($complaint->status === 'resolved') {
                ComplaintRating::updateOrCreate(
                    ['complaint_id' => $complaint->id],
                    [
                        'user_id' => $citizen?->id,
                        'stars' => 5,
                        'review' => 'Pelayanan pemkab Sumedang sangat memuaskan, perbaikan selesai tepat waktu dan laporan ditindaklanjuti secara nyata.',
                    ]
                );
            }
        }
    }
}

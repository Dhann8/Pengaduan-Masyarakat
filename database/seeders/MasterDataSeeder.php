<?php

namespace Database\Seeders;

use App\Models\RejectionReason;
use App\Models\SystemSetting;
use Illuminate\Database\Seeder;

class MasterDataSeeder extends Seeder
{
    /**
     * Seeder terpadu untuk seluruh fondasi Master Data SIPEMAS Kabupaten Sumedang:
     * 1. Master Wilayah & Desa (5 Kluster, 26 Kecamatan, 277 Desa/Kelurahan)
     * 2. Master Dinas & Satuan OPD (9 OPD Kab. Sumedang)
     * 3. Master Kategori Pengaduan
     * 4. Master Tingkat Kedaruratan & SLA (4 Level + relasi default_urgency_id)
     * 5. Master Alasan Penolakan Baku (rejection_reasons)
     * 6. Konfigurasi Global Sistem (system_settings)
     */
    public function run(): void
    {
        $this->call([
            RegionSeeder::class,
            DepartmentSeeder::class,
            CategorySeeder::class,
            UrgencyLevelSeeder::class,
        ]);

        // 5. Master Alasan Penolakan Baku
        $reasons = [
            [
                'title' => 'Laporan Hoax / Informasi Tidak Valid',
                'description' => 'Data atau foto bukti yang dilampirkan tidak sesuai dengan kondisi faktual di lapangan atau terindikasi rekayasa.',
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'title' => 'Duplikat Laporan (Sudah Ditangani)',
                'description' => 'Permasalahan pada lokasi dan waktu yang sama sudah dilaporkan sebelumnya dan sedang dalam proses penanganan OPD terkait.',
                'sort_order' => 2,
                'is_active' => true,
            ],
            [
                'title' => 'Di Luar Kewenangan Pemkab Sumedang',
                'description' => 'Objek pengaduan berada di luar wilayah administratif Kabupaten Sumedang atau merupakan kewenangan instansi vertikal/pusat/swasta.',
                'sort_order' => 3,
                'is_active' => true,
            ],
            [
                'title' => 'Data Lokasi & Bukti Tidak Lengkap',
                'description' => 'Alamat kejadian, titik lokasi, atau uraian masalah tidak cukup jelas untuk ditindaklanjuti oleh tim lapangan.',
                'sort_order' => 4,
                'is_active' => true,
            ],
            [
                'title' => 'Spam / Mengandung Unsur SARA & Ujaran Kebencian',
                'description' => 'Laporan tidak terkait layanan publik, bersifat spam, atau melanggar etika pelaporan warga.',
                'sort_order' => 5,
                'is_active' => true,
            ],
        ];

        foreach ($reasons as $reason) {
            RejectionReason::updateOrCreate(
                ['title' => $reason['title']],
                $reason
            );
        }

        // 6. Konfigurasi Global Sistem (system_settings)
        $settings = [
            [
                'key' => 'max_initial_response_hours',
                'value' => '4.0',
                'label' => 'Target Maksimal Waktu Respon Awal (Jam)',
                'description' => 'Batas waktu maksimal respon verifikasi awal oleh Admin Command Center SIPEMAS Kabupaten Sumedang.',
            ],
            [
                'key' => 'watchlist_critical_threshold_percent',
                'value' => '20',
                'label' => 'Ambang Batas Peringatan Kritis SLA (%)',
                'description' => 'Persentase sisa waktu SLA minimal sebelum tiket aktif masuk kategori Kritis di SLA Watchlist.',
            ],
            [
                'key' => 'region_scope_name',
                'value' => 'Kabupaten Sumedang',
                'label' => 'Wilayah Cakupan Layanan',
                'description' => 'Nama wilayah administratif utama yang dilayani oleh aplikasi SIPEMAS.',
            ],
        ];

        foreach ($settings as $setting) {
            SystemSetting::updateOrCreate(
                ['key' => $setting['key']],
                $setting
            );
        }
    }
}

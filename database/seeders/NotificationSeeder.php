<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Notification;
use App\Models\Complaint;
use Carbon\Carbon;

class NotificationSeeder extends Seeder
{
    public function run(): void
    {
        Notification::truncate();

        $c1 = Complaint::where('ticket_code', 'ADU-202610-0012')->first();
        $c2 = Complaint::where('ticket_code', 'ADU-202610-0018')->first();
        $c3 = Complaint::where('ticket_code', 'ADU-202610-0015')->first();
        $c4 = Complaint::where('ticket_code', 'ADU-202609-0092')->first();

        $notifications = [
            [
                'complaint_id' => $c1?->id,
                'ticket_code' => $c1?->ticket_code ?? 'ADU-202610-0012',
                'title' => 'Aduan Darurat: Banjir Luapan Sungai Citarik',
                'message' => 'Laporan status Siaga 1 terbit di Kab. Bandung. Luapan merendam jalan raya utama sedalam 50cm, penanganan pompa darurat dikerahkan.',
                'type' => 'emergency',
                'category' => 'Siaga Darurat',
                'is_read' => false,
                'created_at' => Carbon::now()->subMinutes(6),
                'updated_at' => Carbon::now()->subMinutes(6),
            ],
            [
                'complaint_id' => $c2?->id,
                'ticket_code' => $c2?->ticket_code ?? 'ADU-202610-0018',
                'title' => 'Aduan Darurat: Tanah Longsor Kelok Jalur Wisata',
                'message' => 'Material longsor menutup total akses jalan provinsi di Lembah Anai. Diteruskan ke Tim Reaksi Cepat BPBD dan alat berat.',
                'type' => 'emergency',
                'category' => 'Siaga Darurat',
                'is_read' => false,
                'created_at' => Carbon::now()->subMinutes(22),
                'updated_at' => Carbon::now()->subMinutes(22),
            ],
            [
                'complaint_id' => $c3?->id,
                'ticket_code' => $c3?->ticket_code ?? 'ADU-202610-0015',
                'title' => 'Aduan Baru Perlu Verifikasi Admin',
                'message' => 'Tiket ADU-202610-0015 (Jembatan Kayu Penghubung Dusun Ambruk) menunggu peninjauan dan disposisi ke dinas teknis PUPR.',
                'type' => 'verify',
                'category' => 'Verifikasi Admin',
                'is_read' => false,
                'created_at' => Carbon::now()->subMinutes(48),
                'updated_at' => Carbon::now()->subMinutes(48),
            ],
            [
                'complaint_id' => $c1?->id,
                'ticket_code' => $c1?->ticket_code ?? 'ADU-202610-0012',
                'title' => 'Ulasan Warga CSAT: Rating Bintang 5',
                'message' => 'Ahmad Fauzi memberi rating 5/5: "Penanganan banjir di jalan utama sangat cepat. Dalam waktu 2 jam pompa sedot dari dinas sudah di lokasi."',
                'type' => 'review',
                'category' => 'Ulasan Kepuasan',
                'is_read' => false,
                'created_at' => Carbon::now()->subHours(1)->subMinutes(15),
                'updated_at' => Carbon::now()->subHours(1)->subMinutes(15),
            ],
            [
                'complaint_id' => $c3?->id,
                'ticket_code' => $c3?->ticket_code ?? 'ADU-202610-0015',
                'title' => 'Peringatan SLA Penugasan Tim Lapangan',
                'message' => 'Tiket ADU-202610-0015 berjalan selama 2 jam. Batas standar tanggap awal instansi PUPR tersisa 2 jam sebelum batas waktu SLA.',
                'type' => 'sla',
                'category' => 'Peringatan SLA',
                'is_read' => true,
                'created_at' => Carbon::now()->subHours(2)->subMinutes(30),
                'updated_at' => Carbon::now()->subHours(2)->subMinutes(30),
            ],
            [
                'complaint_id' => $c4?->id,
                'ticket_code' => $c4?->ticket_code ?? 'ADU-202609-0092',
                'title' => 'Laporan Tuntas: PJU Protokol Berfungsi Normal',
                'message' => 'Dinas Perhubungan telah menyelesaikan penggantian lampu penerangan dan jaringan kabel dengan foto bukti pengerjaan before-after.',
                'type' => 'resolved',
                'category' => 'Selesai Tuntas',
                'is_read' => true,
                'created_at' => Carbon::now()->subHours(5),
                'updated_at' => Carbon::now()->subHours(5),
            ],
        ];

        foreach ($notifications as $n) {
            Notification::create($n);
        }
    }
}

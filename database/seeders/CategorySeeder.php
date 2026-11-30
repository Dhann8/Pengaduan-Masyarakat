<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Department;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $bpbd = Department::where('code', 'BPBD')->first();
        $pupr = Department::where('code', 'PUPR')->first();
        $dlhk = Department::where('code', 'DLHK')->first();
        $dishub = Department::where('code', 'DISHUB')->first();
        $satpol = Department::where('code', 'SATPOL-PP')->first();
        $dinkes = Department::where('code', 'DINKES')->first();
        $disdik = Department::where('code', 'DISDIK')->first();
        $dinsos = Department::where('code', 'DINSOS')->first();
        $disdukcapil = Department::where('code', 'DISDUKCAPIL')->first();

        $categories = [
            [
                'name' => 'Bencana Alam & Tanggap Darurat',
                'slug' => 'bencana-alam',
                'default_department_id' => $bpbd?->id,
                'icon' => 'Flame',
                'description' => 'Banjir, tanah longsor, kebakaran, angin puting beliung, dan gempa bumi.',
                'is_disaster' => true,
                'sla_hours' => 2,
                'priority_level' => 'critical',
                'is_active' => true,
                'color' => 'rose',
            ],
            [
                'name' => 'Jalan, Jembatan & Drainase',
                'slug' => 'infrastruktur',
                'default_department_id' => $pupr?->id,
                'icon' => 'Hammer',
                'description' => 'Jalan berlubang, jembatan ambles, saluran drainase mampet, dan talud rusak.',
                'is_disaster' => false,
                'sla_hours' => 24,
                'priority_level' => 'high',
                'is_active' => true,
                'color' => 'amber',
            ],
            [
                'name' => 'Kebersihan & Persampahan',
                'slug' => 'lingkungan-hidup',
                'default_department_id' => $dlhk?->id,
                'icon' => 'TreePine',
                'description' => 'TPS liar, penumpukan sampah di saluran air, dan pencemaran limbah.',
                'is_disaster' => false,
                'sla_hours' => 12,
                'priority_level' => 'medium',
                'is_active' => true,
                'color' => 'emerald',
            ],
            [
                'name' => 'Fasilitas Umum & Penerangan Jalan',
                'slug' => 'fasilitas-umum',
                'default_department_id' => $dishub?->id,
                'icon' => 'Zap',
                'description' => 'Lampu PJU padam, rambu jalan rusak, dan fasilitas trotoar.',
                'is_disaster' => false,
                'sla_hours' => 18,
                'priority_level' => 'medium',
                'is_active' => true,
                'color' => 'sky',
            ],
            [
                'name' => 'Ketertiban Umum & PKL',
                'slug' => 'ketertiban',
                'default_department_id' => $satpol?->id,
                'icon' => 'Shield',
                'description' => 'Gangguan ketenteraman warga dan pedagang liar di trotoar.',
                'is_disaster' => false,
                'sla_hours' => 6,
                'priority_level' => 'high',
                'is_active' => true,
                'color' => 'purple',
            ],
            [
                'name' => 'Kesehatan & Layanan Medis Darurat',
                'slug' => 'kesehatan',
                'default_department_id' => $dinkes?->id,
                'icon' => 'HeartPulse',
                'description' => 'Ambulans darurat, layanan puskesmas, wabah penyakit, dan posko kesehatan.',
                'is_disaster' => true,
                'sla_hours' => 4,
                'priority_level' => 'critical',
                'is_active' => true,
                'color' => 'rose',
            ],
            [
                'name' => 'Air Bersih & Irigasi',
                'slug' => 'air-bersih-irigasi',
                'default_department_id' => $pupr?->id,
                'icon' => 'Droplets',
                'description' => 'Pipa air bersih bocor, krisis air, saluran irigasi sawah rusak, dan bendung jebol.',
                'is_disaster' => false,
                'sla_hours' => 24,
                'priority_level' => 'high',
                'is_active' => true,
                'color' => 'sky',
            ],
            [
                'name' => 'Pendidikan & Sarana Sekolah',
                'slug' => 'pendidikan',
                'default_department_id' => $disdik?->id,
                'icon' => 'GraduationCap',
                'description' => 'Bangunan sekolah rusak, pungutan liar, dan akses layanan pendidikan.',
                'is_disaster' => false,
                'sla_hours' => 48,
                'priority_level' => 'medium',
                'is_active' => true,
                'color' => 'teal',
            ],
            [
                'name' => 'Bantuan Sosial & Kesejahteraan',
                'slug' => 'bantuan-sosial',
                'default_department_id' => $dinsos?->id,
                'icon' => 'HandHeart',
                'description' => 'Penyaluran bansos tidak tepat sasaran, warga terlantar, dan pengajuan DTKS.',
                'is_disaster' => false,
                'sla_hours' => 48,
                'priority_level' => 'medium',
                'is_active' => true,
                'color' => 'amber',
            ],
            [
                'name' => 'Administrasi Kependudukan',
                'slug' => 'administrasi-kependudukan',
                'default_department_id' => $disdukcapil?->id,
                'icon' => 'IdCard',
                'description' => 'Keluhan KTP-el, Kartu Keluarga, akta, dan lambatnya layanan adminduk.',
                'is_disaster' => false,
                'sla_hours' => 72,
                'priority_level' => 'low',
                'is_active' => true,
                'color' => 'purple',
            ],
            [
                'name' => 'Pohon Tumbang & Ruang Terbuka Hijau',
                'slug' => 'pohon-tumbang',
                'default_department_id' => $dlhk?->id,
                'icon' => 'TreePine',
                'description' => 'Pohon tumbang menutup jalan, pohon rawan roboh, dan taman kota rusak.',
                'is_disaster' => false,
                'sla_hours' => 6,
                'priority_level' => 'high',
                'is_active' => true,
                'color' => 'emerald',
            ],
        ];

        foreach ($categories as $cat) {
            $existing = Category::withTrashed()->where('slug', $cat['slug'])->first();
            if ($existing) {
                $existing->update($cat);
            } else {
                Category::create($cat);
            }
        }
    }
}

<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $bpbd = Department::where('code', 'BPBD')->first();
        $pupr = Department::where('code', 'PUPR')->first();

        // 1. Super Admin
        User::updateOrCreate(
            ['email' => 'admin@sipemas.go.id'],
            [
                'name' => 'Ramdhani (Super Administrator)',
                'nik' => '3204101201880001',
                'phone' => '081234567890',
                'role' => 'admin',
                'status' => 'active',
                'position' => 'Koordinator Pusat Kendali SIPEMAS',
                'department_id' => null,
                'avatar_url' => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
                'password' => Hash::make('password'),
            ]
        );

        // 2. Officer BPBD
        User::updateOrCreate(
            ['email' => 'officer.bpbd@sipemas.go.id'],
            [
                'name' => 'Kapten Surya Atmaja (Satgas BPBD)',
                'nik' => '3204101505900003',
                'phone' => '081388776655',
                'role' => 'officer',
                'status' => 'active',
                'position' => 'Komandan Tim Reaksi Cepat (TRC)',
                'department_id' => $bpbd?->id,
                'avatar_url' => 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
                'password' => Hash::make('password'),
            ]
        );

        // 3. Officer PUPR
        User::updateOrCreate(
            ['email' => 'officer.pupr@sipemas.go.id'],
            [
                'name' => 'Indra Permana (Teknisi Jalan PUPR)',
                'nik' => '3204102208920002',
                'phone' => '081566778899',
                'role' => 'officer',
                'status' => 'active',
                'position' => 'Pengawas Lapangan Bina Marga',
                'department_id' => $pupr?->id,
                'avatar_url' => 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
                'password' => Hash::make('password'),
            ]
        );

        // 4. Citizen / Masyarakat
        User::updateOrCreate(
            ['email' => 'citizen@sipemas.go.id'],
            [
                'name' => 'Budi Santoso (Masyarakat)',
                'nik' => '3204101907950005',
                'phone' => '081298877665',
                'role' => 'citizen',
                'status' => 'active',
                'position' => 'Warga Kabupaten Sumedang',
                'department_id' => null,
                'avatar_url' => 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=200&q=80',
                'password' => Hash::make('password'),
            ]
        );
    }
}

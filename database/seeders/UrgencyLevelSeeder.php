<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Complaint;
use App\Models\ComplaintClassification;
use App\Models\SlaSetting;
use App\Models\UrgencyLevel;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class UrgencyLevelSeeder extends Seeder
{
    public function run(): void
    {
        // 0. Seed Master Klasifikasi Laporan (Tab 2)
        $classificationsData = [
            [
                'name' => 'Bencana Alam & Kedaruratan',
                'slug' => 'bencana-alam-kedaruratan',
                'is_emergency' => true,
                'is_active' => true,
            ],
            [
                'name' => 'Aspirasi & Fasilitas Publik',
                'slug' => 'aspirasi-fasilitas-publik',
                'is_emergency' => false,
                'is_active' => true,
            ],
            [
                'name' => 'Pelayanan Administrasi',
                'slug' => 'pelayanan-administrasi',
                'is_emergency' => false,
                'is_active' => true,
            ],
        ];

        $classificationMap = [];
        foreach ($classificationsData as $cls) {
            $record = ComplaintClassification::updateOrCreate(
                ['slug' => $cls['slug']],
                $cls
            );
            $classificationMap[$cls['slug']] = $record;
        }

        // 1. Seed Master 4 Tingkat Prioritas & Target SLA (Tab 3)
        $levels = [
            [
                'code' => 'emergency',
                'name' => 'Kritis (Siaga 1)',
                'sla_hours' => 2,
                'max_response_hours' => 2,
                'max_resolution_hours' => 12,
                'badge_color' => 'red',
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'code' => 'high',
                'name' => 'Prioritas Tinggi',
                'sla_hours' => 6,
                'max_response_hours' => 6,
                'max_resolution_hours' => 24,
                'badge_color' => 'amber',
                'sort_order' => 2,
                'is_active' => true,
            ],
            [
                'code' => 'medium',
                'name' => 'Prioritas Sedang',
                'sla_hours' => 24,
                'max_response_hours' => 24,
                'max_resolution_hours' => 72,
                'badge_color' => 'blue',
                'sort_order' => 3,
                'is_active' => true,
            ],
            [
                'code' => 'low',
                'name' => 'Prioritas Ringan',
                'sla_hours' => 48,
                'max_response_hours' => 48,
                'max_resolution_hours' => 168,
                'badge_color' => 'slate',
                'sort_order' => 4,
                'is_active' => true,
            ],
        ];

        $urgencyMap = [];
        foreach ($levels as $level) {
            $record = UrgencyLevel::updateOrCreate(
                ['code' => $level['code']],
                $level
            );
            $urgencyMap[$level['code']] = $record;
        }

        // 2. Seed Pengaturan Global SLA (Target Respon Awal 4.0 Jam)
        SlaSetting::updateOrCreate(
            ['key' => 'target_initial_response_hours'],
            [
                'value' => '4.0',
                'unit' => 'Jam',
                'label' => 'Target Maksimal Waktu Respon Awal',
                'description' => 'Batas maksimal rata-rata waktu respon verifikasi awal oleh Admin Command Center SIPEMAS Kabupaten Sumedang.',
            ]
        );

        SlaSetting::updateOrCreate(
            ['key' => 'watchlist_critical_threshold_percent'],
            [
                'value' => '20',
                'unit' => '%',
                'label' => 'Ambang Batas Peringatan Kritis SLA',
                'description' => 'Tiket aktif dengan sisa waktu SLA di bawah persentase ini masuk ke daftar SLA Watchlist.',
            ]
        );

        // 3. Hubungkan Master Kategori ke classification_id & default_urgency_id
        $adminSlugs = ['pendidikan', 'sosial', 'kependudukan'];
        $categories = Category::all();
        foreach ($categories as $category) {
            if ($category->is_disaster || $category->priority_level === 'critical') {
                $code = 'emergency';
            } elseif ($category->priority_level === 'high') {
                $code = 'high';
            } elseif ($category->priority_level === 'low') {
                $code = 'low';
            } else {
                $code = 'medium';
            }

            if ($category->is_disaster) {
                $clsSlug = 'bencana-alam-kedaruratan';
            } elseif (in_array($category->slug, $adminSlugs, true)) {
                $clsSlug = 'pelayanan-administrasi';
            } else {
                $clsSlug = 'aspirasi-fasilitas-publik';
            }

            $urgencyRecord = $urgencyMap[$code] ?? null;
            $clsRecord = $classificationMap[$clsSlug] ?? null;

            $category->updateQuietly([
                'classification_id' => $category->classification_id ?: $clsRecord?->id,
                'default_urgency_id' => $category->default_urgency_id ?: $urgencyRecord?->id,
                'sla_hours' => $urgencyRecord?->sla_hours ?? $category->sla_hours,
            ]);
        }

        // 4. Backfill urgency_id & timestamp tahapan SLA pada data complaints yang sudah ada
        $complaints = Complaint::with('category')->get();
        foreach ($complaints as $index => $complaint) {
            $urgency = $this->resolveUrgencyForComplaint($complaint, $urgencyMap);

            $createdAt = $complaint->created_at ? Carbon::parse($complaint->created_at) : now()->subDays(2);
            $slaHours = $urgency->max_resolution_hours;

            $verifiedAt = $complaint->verified_at;
            $dispatchedAt = $complaint->dispatched_at;
            $inProgressAt = $complaint->in_progress_at;
            $resolvedAt = $complaint->resolved_at;
            $slaDeadlineAt = $complaint->sla_deadline_at;

            // Variasi durasi realistis (deterministik berdasarkan ID) agar analitik funnel & SLA hidup
            $verifyMinutes = 18 + (($complaint->id * 7) % 45);      // 18 - 62 menit
            $dispatchMinutes = 12 + (($complaint->id * 5) % 35);    // 12 - 46 menit
            $fieldMinutes = 45 + (($complaint->id * 13) % 150);     // 45 - 194 menit
            $resolveMinutes = 90 + (($complaint->id * 29) % 360);   // 1.5 - 7.5 jam

            if (in_array($complaint->status, ['verified', 'in_progress', 'resolved', 'closed'], true)) {
                $verifiedAt = $verifiedAt ?: $createdAt->copy()->addMinutes($verifyMinutes);
            }

            if ($complaint->department_id && in_array($complaint->status, ['verified', 'in_progress', 'resolved', 'closed'], true)) {
                $base = $verifiedAt ?: $createdAt->copy()->addMinutes($verifyMinutes);
                $dispatchedAt = $dispatchedAt ?: $base->copy()->addMinutes($dispatchMinutes);
            }

            if (in_array($complaint->status, ['in_progress', 'resolved', 'closed'], true)) {
                $base = $dispatchedAt ?: ($verifiedAt ?: $createdAt->copy()->addMinutes($verifyMinutes));
                $inProgressAt = $inProgressAt ?: $base->copy()->addMinutes($fieldMinutes);
            }

            if (in_array($complaint->status, ['resolved', 'closed'], true)) {
                $base = $inProgressAt ?: $createdAt->copy()->addHours(2);
                $resolvedAt = $resolvedAt ?: $base->copy()->addMinutes($resolveMinutes);
            }

            if (! $slaDeadlineAt) {
                $slaDeadlineAt = $createdAt->copy()->addHours($slaHours);
            }

            $complaint->updateQuietly([
                'urgency_id' => $urgency->id,
                'verified_at' => $verifiedAt,
                'dispatched_at' => $dispatchedAt,
                'in_progress_at' => $inProgressAt,
                'resolved_at' => $resolvedAt,
                'sla_deadline_at' => $slaDeadlineAt,
            ]);
        }
    }

    private function resolveUrgencyForComplaint(Complaint $complaint, array $urgencyMap): UrgencyLevel
    {
        if ($complaint->is_emergency) {
            return $urgencyMap['emergency'];
        }

        if ($complaint->category?->default_urgency_id) {
            foreach ($urgencyMap as $u) {
                if ($u->id === $complaint->category->default_urgency_id) {
                    return $u;
                }
            }
        }

        if ($complaint->category?->is_disaster) {
            return $urgencyMap['emergency'];
        }

        return match ($complaint->category?->priority_level) {
            'critical' => $urgencyMap['emergency'],
            'high' => $urgencyMap['high'],
            'low' => $urgencyMap['low'],
            default => $urgencyMap['medium'],
        };
    }
}

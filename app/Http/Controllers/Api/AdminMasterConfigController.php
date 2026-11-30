<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Complaint;
use App\Models\ComplaintClassification;
use App\Models\RejectionReason;
use App\Models\SystemSetting;
use App\Models\UrgencyLevel;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminMasterConfigController extends Controller
{
    // =========================================================================
    // TAB 2: MASTER KLASIFIKASI LAPORAN (complaint_classifications)
    // =========================================================================

    public function classifications()
    {
        $items = ComplaintClassification::withCount('categories')
            ->orderBy('id')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $items,
        ]);
    }

    public function storeClassification(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:120',
            'is_emergency' => 'nullable|boolean',
        ], [
            'name.required' => 'Nama klasifikasi laporan wajib diisi.',
        ]);

        $baseSlug = Str::slug($validated['name']) ?: 'klasifikasi';
        $slug = $baseSlug;
        $counter = 2;
        while (ComplaintClassification::where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $classification = ComplaintClassification::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'is_emergency' => (bool) ($validated['is_emergency'] ?? false),
            'is_active' => true,
        ]);

        $classification->loadCount('categories');

        return response()->json([
            'success' => true,
            'message' => 'Klasifikasi laporan berhasil ditambahkan.',
            'data' => $classification,
        ], 201);
    }

    public function updateClassification(Request $request, string $id)
    {
        $classification = ComplaintClassification::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:120',
            'is_emergency' => 'nullable|boolean',
            'is_active' => 'nullable|boolean',
        ]);

        $classification->update([
            'name' => $validated['name'] ?? $classification->name,
            'is_emergency' => array_key_exists('is_emergency', $validated)
                ? (bool) $validated['is_emergency']
                : $classification->is_emergency,
            'is_active' => array_key_exists('is_active', $validated)
                ? (bool) $validated['is_active']
                : $classification->is_active,
        ]);

        // Sinkronkan status darurat kategori yang terhubung
        Category::where('classification_id', $classification->id)->update([
            'is_disaster' => $classification->is_emergency,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Klasifikasi laporan berhasil diperbarui.',
            'data' => $classification->fresh()->loadCount('categories'),
        ]);
    }

    public function destroyClassification(string $id)
    {
        $classification = ComplaintClassification::withCount('categories')->findOrFail($id);

        if ($classification->categories_count > 0) {
            return response()->json([
                'success' => false,
                'message' => "Klasifikasi \"{$classification->name}\" tidak dapat dihapus karena sedang digunakan oleh {$classification->categories_count} kategori pengaduan.",
            ], 422);
        }

        $classification->delete();

        return response()->json([
            'success' => true,
            'message' => 'Klasifikasi laporan berhasil dihapus.',
        ]);
    }

    // =========================================================================
    // TAB 3: MASTER TINGKAT PRIORITAS & SLA (urgency_levels)
    // =========================================================================

    public function urgencyLevels()
    {
        $levels = UrgencyLevel::withCount(['categories', 'complaints'])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(function (UrgencyLevel $level) {
                if (! $level->sla_hours) {
                    $level->sla_hours = $level->max_response_hours;
                }

                return $level;
            });

        return response()->json([
            'success' => true,
            'data' => $levels,
        ]);
    }

    public function storeUrgencyLevel(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:120',
            'sla_hours' => 'required|integer|min:1|max:720',
            'badge_color' => 'required|in:red,amber,blue,slate',
        ], [
            'name.required' => 'Nama tingkat prioritas wajib diisi.',
            'sla_hours.required' => 'Target SLA (Jam) wajib diisi.',
            'sla_hours.min' => 'Target SLA minimal 1 jam.',
        ]);

        $baseCode = Str::slug($validated['name'], '_') ?: 'priority';
        $code = $baseCode;
        $counter = 2;
        while (UrgencyLevel::where('code', $code)->exists()) {
            $code = "{$baseCode}_{$counter}";
            $counter++;
        }

        $slaHours = (int) $validated['sla_hours'];
        $level = UrgencyLevel::create([
            'code' => $code,
            'name' => $validated['name'],
            'sla_hours' => $slaHours,
            'max_response_hours' => $slaHours,
            'max_resolution_hours' => min(720, max($slaHours * 3, 12)),
            'badge_color' => $validated['badge_color'],
            'sort_order' => (int) UrgencyLevel::max('sort_order') + 1,
            'is_active' => true,
        ]);

        $level->loadCount(['categories', 'complaints']);

        return response()->json([
            'success' => true,
            'message' => 'Tingkat prioritas & SLA berhasil ditambahkan.',
            'data' => $level,
        ], 201);
    }

    public function updateUrgencyLevel(Request $request, string $id)
    {
        $level = UrgencyLevel::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:120',
            'sla_hours' => 'sometimes|required|integer|min:1|max:720',
            'badge_color' => 'sometimes|required|in:red,amber,blue,slate',
            'is_active' => 'nullable|boolean',
        ]);

        $slaHours = isset($validated['sla_hours']) ? (int) $validated['sla_hours'] : ($level->sla_hours ?: $level->max_response_hours);

        $level->update([
            'name' => $validated['name'] ?? $level->name,
            'sla_hours' => $slaHours,
            'max_response_hours' => $slaHours,
            'badge_color' => $validated['badge_color'] ?? $level->badge_color,
            'is_active' => array_key_exists('is_active', $validated)
                ? (bool) $validated['is_active']
                : $level->is_active,
        ]);

        // Sinkronkan sla_hours pada kategori yang menggunakan level prioritas ini
        Category::where('default_urgency_id', $level->id)->update([
            'sla_hours' => $slaHours,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Tingkat prioritas & SLA berhasil diperbarui.',
            'data' => $level->fresh()->loadCount(['categories', 'complaints']),
        ]);
    }

    public function destroyUrgencyLevel(string $id)
    {
        $level = UrgencyLevel::withCount(['categories', 'complaints'])->findOrFail($id);

        if ($level->categories_count > 0 || $level->complaints_count > 0) {
            return response()->json([
                'success' => false,
                'message' => "Prioritas \"{$level->name}\" tidak dapat dihapus karena sedang digunakan oleh {$level->categories_count} kategori dan {$level->complaints_count} pengaduan.",
            ], 422);
        }

        $level->delete();

        return response()->json([
            'success' => true,
            'message' => 'Tingkat prioritas & SLA berhasil dihapus.',
        ]);
    }

    // =========================================================================
    // TAB 4: MASTER ALASAN PENOLAKAN BAKU (rejection_reasons)
    // =========================================================================

    public function rejectionReasons()
    {
        $reasons = RejectionReason::orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (RejectionReason $r) => $this->transformRejectionReason($r));

        return response()->json([
            'success' => true,
            'data' => $reasons,
        ]);
    }

    public function storeRejectionReason(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:150',
            'description' => 'nullable|string|max:1000',
            'is_active' => 'nullable|boolean',
        ], [
            'title.required' => 'Teks alasan penolakan wajib diisi.',
        ]);

        $reason = RejectionReason::create([
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'sort_order' => (int) RejectionReason::max('sort_order') + 1,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Alasan penolakan berhasil ditambahkan.',
            'data' => $this->transformRejectionReason($reason),
        ], 201);
    }

    public function updateRejectionReason(Request $request, string $id)
    {
        $reason = RejectionReason::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:150',
            'description' => 'nullable|string|max:1000',
            'is_active' => 'nullable|boolean',
        ]);

        $reason->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Alasan penolakan berhasil diperbarui.',
            'data' => $this->transformRejectionReason($reason->fresh()),
        ]);
    }

    public function destroyRejectionReason(string $id)
    {
        $reason = RejectionReason::findOrFail($id);
        $usageCount = $this->countRejectionReasonUsage($reason);

        if ($usageCount > 0) {
            return response()->json([
                'success' => false,
                'message' => "Alasan penolakan \"{$reason->title}\" tidak dapat dihapus karena sedang digunakan pada {$usageCount} laporan pengaduan.",
            ], 422);
        }

        $reason->delete();

        return response()->json([
            'success' => true,
            'message' => 'Alasan penolakan berhasil dihapus.',
        ]);
    }

    private function countRejectionReasonUsage(RejectionReason $reason): int
    {
        return Complaint::where('rejection_reason_id', $reason->id)
            ->orWhere(function ($q) use ($reason) {
                $q->whereNotNull('rejection_reason')
                    ->where('rejection_reason', 'like', '%'.$reason->title.'%');
            })
            ->count();
    }

    private function transformRejectionReason(RejectionReason $reason): array
    {
        return [
            'id' => $reason->id,
            'title' => $reason->title,
            'description' => $reason->description,
            'is_active' => (bool) $reason->is_active,
            'usage_count' => $this->countRejectionReasonUsage($reason),
            'created_at' => $reason->created_at,
            'updated_at' => $reason->updated_at,
        ];
    }

    // =========================================================================
    // PENGATURAN GLOBAL SISTEM (system_settings)
    // =========================================================================

    public function systemSettings()
    {
        $settings = SystemSetting::orderBy('key')->get();

        return response()->json([
            'success' => true,
            'data' => $settings,
        ]);
    }

    public function updateSystemSetting(Request $request, string $key)
    {
        $setting = SystemSetting::findOrFail($key);

        $validated = $request->validate([
            'value' => 'required|string|max:255',
            'label' => 'sometimes|string|max:150',
            'description' => 'nullable|string|max:1000',
        ]);

        $setting->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Pengaturan sistem berhasil diperbarui.',
            'data' => $setting->fresh(),
        ]);
    }
}

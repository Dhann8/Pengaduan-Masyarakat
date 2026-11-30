<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\ComplaintClassification;
use App\Models\ComplaintRating;
use App\Models\Department;
use App\Models\UrgencyLevel;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * CategoriesController
 *
 * Berisi logika validasi, transformasi data, dan operasi bisnis
 * untuk pengelolaan data Kategori di seluruh sistem SIPEMAS.
 */
class CategoriesController extends Controller
{
    // =========================================================================
    // VALIDASI
    // =========================================================================

    protected function validateCategoryStore(Request $request): array
    {
        return $this->validateProtected($request, [
            'name' => 'required|string|max:100',
            'slug' => 'nullable|string|max:120|unique:categories,slug',
            'default_department' => 'nullable|string',
            'default_department_id' => 'nullable|exists:departments,id',
            'classification_id' => 'nullable|exists:complaint_classifications,id',
            'default_urgency_id' => 'nullable|exists:urgency_levels,id',
            'icon' => 'nullable|string|max:100',
            'is_disaster' => 'nullable|boolean',
            'sla_hours' => 'nullable|integer|min:1|max:720',
            'priority_level' => 'nullable|in:critical,high,medium,low',
            'is_active' => 'nullable|boolean',
            'color' => 'nullable|string|max:30',
            'description' => 'nullable|string',
        ], [
            'name.required' => 'Nama kategori pengaduan wajib diisi.',
            'name.max' => 'Nama kategori maksimal 100 karakter.',
            'slug.unique' => 'Slug pengenal kategori sudah terdaftar.',
            'default_department_id.exists' => 'Instansi OPD yang dipilih tidak ditemukan dalam sistem.',
            'sla_hours.min' => 'Target SLA minimal 1 jam.',
        ]);
    }

    protected function validateCategoryUpdate(Request $request, Category $category): array
    {
        return $this->validateProtected($request, [
            'name' => 'sometimes|required|string|max:100',
            'slug' => ['sometimes', 'required', 'string', 'max:120', Rule::unique('categories', 'slug')->ignore($category->id)],
            'default_department' => 'nullable|string',
            'default_department_id' => 'nullable|exists:departments,id',
            'classification_id' => 'nullable|exists:complaint_classifications,id',
            'default_urgency_id' => 'nullable|exists:urgency_levels,id',
            'icon' => 'nullable|string|max:100',
            'is_disaster' => 'nullable|boolean',
            'sla_hours' => 'nullable|integer|min:1|max:720',
            'priority_level' => 'nullable|in:critical,high,medium,low',
            'is_active' => 'nullable|boolean',
            'color' => 'nullable|string|max:30',
            'description' => 'nullable|string',
        ], [
            'name.required' => 'Nama kategori pengaduan wajib diisi.',
            'slug.unique' => 'Slug kategori sudah digunakan oleh kategori lain.',
            'default_department_id.exists' => 'Instansi OPD yang dipilih tidak valid.',
            'sla_hours.min' => 'Target SLA minimal 1 jam.',
        ]);
    }

    // =========================================================================
    // TRANSFORMASI DATA
    // =========================================================================

    protected function transformCategory(Category $cat): array
    {
        $avgRating = ComplaintRating::whereHas('complaint', fn ($q) => $q->where('category_id', $cat->id))
            ->avg('stars');

        $classification = $cat->classification;
        $urgency = $cat->defaultUrgency;
        $isEmergency = $classification ? (bool) $classification->is_emergency : (bool) $cat->is_disaster;
        $slaHours = (int) ($urgency?->sla_hours ?? $urgency?->max_response_hours ?? $cat->sla_hours ?? ($isEmergency ? 2 : 24));
        $priorityLevel = match ($urgency?->code) {
            'emergency' => 'critical',
            'high' => 'high',
            'medium' => 'medium',
            'low' => 'low',
            default => $cat->priority_level ?? ($isEmergency ? 'critical' : 'medium'),
        };

        return [
            'id' => $cat->id,
            'name' => $cat->name,
            'slug' => $cat->slug,
            'default_department' => $cat->defaultDepartment?->code ?? 'BPBD',
            'default_department_name' => $cat->defaultDepartment?->name ?? 'Belum Ditentukan',
            'default_department_id' => $cat->default_department_id,
            'classification_id' => $cat->classification_id,
            'classification_name' => $classification?->name ?? ($isEmergency ? 'Bencana Alam & Kedaruratan' : 'Aspirasi & Fasilitas Publik'),
            'classification' => $classification ? [
                'id' => $classification->id,
                'name' => $classification->name,
                'slug' => $classification->slug,
                'is_emergency' => (bool) $classification->is_emergency,
            ] : null,
            'default_urgency_id' => $cat->default_urgency_id,
            'urgency_name' => $urgency?->name ?? ($isEmergency ? 'Kritis (Siaga 1)' : 'Prioritas Sedang'),
            'default_urgency' => $urgency ? [
                'id' => $urgency->id,
                'code' => $urgency->code,
                'name' => $urgency->name,
                'sla_hours' => (int) ($urgency->sla_hours ?: $urgency->max_response_hours),
                'max_response_hours' => $urgency->max_response_hours,
                'max_resolution_hours' => $urgency->max_resolution_hours,
                'badge_color' => $urgency->badge_color,
            ] : null,
            'icon' => $cat->icon ?? 'Layers',
            'is_disaster' => $isEmergency,
            'sla_hours' => $slaHours,
            'priority_level' => $priorityLevel,
            'is_active' => (bool) $cat->is_active,
            'color' => $cat->color ?? ($isEmergency ? 'rose' : 'teal'),
            'description' => $cat->description ?? '',
            'total_reports' => (int) ($cat->complaints_count ?? 0),
            'active_reports' => (int) ($cat->active_reports_count ?? 0),
            'resolved_reports' => (int) ($cat->resolved_reports_count ?? 0),
            'avg_rating' => $avgRating ? round((float) $avgRating, 1) : 0,
            'created_at' => $cat->created_at,
            'updated_at' => $cat->updated_at,
        ];
    }

    // =========================================================================
    // LOGIKA BISNIS
    // =========================================================================

    protected function resolveDefaultDepartmentId(array $validated): ?int
    {
        $deptId = $validated['default_department_id'] ?? null;
        if (! $deptId && ! empty($validated['default_department'])) {
            $dept = Department::where('code', strtoupper($validated['default_department']))->first();
            $deptId = $dept?->id;
        }

        return $deptId;
    }

    protected function getCategoriesList(Request $request)
    {
        $query = Category::with(['defaultDepartment', 'defaultUrgency', 'classification'])->withCount([
            'complaints',
            'complaints as active_reports_count' => fn ($q) => $q->whereIn('status', ['pending', 'verified', 'in_progress']),
            'complaints as resolved_reports_count' => fn ($q) => $q->whereIn('status', ['resolved', 'closed']),
        ]);

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                    ->orWhere('slug', 'like', "%{$s}%")
                    ->orWhereHas('defaultDepartment', function ($dq) use ($s) {
                        $dq->where('name', 'like', "%{$s}%")
                            ->orWhere('code', 'like', "%{$s}%");
                    });
            });
        }

        if ($request->filled('classification')) {
            if ($request->classification === 'disaster') {
                $query->where('is_disaster', true);
            } elseif ($request->classification === 'regular') {
                $query->where('is_disaster', false);
            }
        }

        if ($request->filled('status') && $request->status !== 'all') {
            $isActive = $request->status === 'active';
            $query->where('is_active', $isActive);
        }

        if ($request->has('per_page') && $request->per_page !== 'all') {
            $perPage = min(max((int) $request->input('per_page', 10), 1), 100);
            $paginated = $query->latest()->paginate($perPage);
            $paginated->getCollection()->transform(fn ($cat) => $this->transformCategory($cat));

            return $paginated;
        }

        return $query->latest()->get()->map(fn ($cat) => $this->transformCategory($cat));
    }

    protected function createCategory(array $validated, Request $request): Category
    {
        $slug = ! empty($validated['slug'])
            ? Str::slug($validated['slug'])
            : Str::slug($validated['name']);

        $deptId = $this->resolveDefaultDepartmentId($validated);

        $classificationId = $validated['classification_id'] ?? null;
        $classification = $classificationId ? ComplaintClassification::find($classificationId) : null;
        $isDisaster = $classification ? (bool) $classification->is_emergency : $request->boolean('is_disaster');

        if (! $classification) {
            $classification = ComplaintClassification::where('is_emergency', $isDisaster)->first();
            $classificationId = $classification?->id;
        }

        $urgencyId = $validated['default_urgency_id'] ?? null;
        $urgency = $urgencyId ? UrgencyLevel::find($urgencyId) : null;
        if (! $urgency) {
            $urgencyCode = match ($validated['priority_level'] ?? ($isDisaster ? 'critical' : 'medium')) {
                'critical' => 'emergency',
                'high' => 'high',
                'low' => 'low',
                default => 'medium',
            };
            $urgency = UrgencyLevel::where('code', $urgencyCode)->first() ?? UrgencyLevel::first();
            $urgencyId = $urgency?->id;
        }

        $slaHours = (int) ($urgency?->sla_hours ?? $urgency?->max_response_hours ?? $validated['sla_hours'] ?? ($isDisaster ? 2 : 24));
        $priorityLevel = match ($urgency?->code) {
            'emergency' => 'critical',
            'high' => 'high',
            'low' => 'low',
            default => $validated['priority_level'] ?? ($isDisaster ? 'critical' : 'medium'),
        };

        $category = Category::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'icon' => $validated['icon'] ?? 'Layers',
            'default_department_id' => $deptId,
            'classification_id' => $classificationId,
            'default_urgency_id' => $urgencyId,
            'is_disaster' => $isDisaster,
            'sla_hours' => $slaHours,
            'priority_level' => $priorityLevel,
            'is_active' => $request->has('is_active') ? $request->boolean('is_active') : true,
            'color' => $validated['color'] ?? ($isDisaster ? 'rose' : 'teal'),
            'description' => $validated['description'] ?? null,
        ]);

        $category->load(['defaultDepartment', 'defaultUrgency', 'classification'])->loadCount([
            'complaints',
            'complaints as active_reports_count' => fn ($q) => $q->whereIn('status', ['pending', 'verified', 'in_progress']),
            'complaints as resolved_reports_count' => fn ($q) => $q->whereIn('status', ['resolved', 'closed']),
        ]);

        return $category;
    }

    protected function updateCategory(Category $category, array $validated): Category
    {
        if (isset($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['slug']);
        }

        if (isset($validated['default_department']) && ! isset($validated['default_department_id'])) {
            $dept = Department::where('code', strtoupper($validated['default_department']))->first();
            $validated['default_department_id'] = $dept?->id;
        }
        unset($validated['default_department']);

        if (! empty($validated['classification_id'])) {
            $classification = ComplaintClassification::find($validated['classification_id']);
            if ($classification) {
                $validated['is_disaster'] = (bool) $classification->is_emergency;
            }
        }

        if (! empty($validated['default_urgency_id'])) {
            $urgency = UrgencyLevel::find($validated['default_urgency_id']);
            if ($urgency) {
                $validated['sla_hours'] = (int) ($urgency->sla_hours ?: $urgency->max_response_hours);
                $validated['priority_level'] = match ($urgency->code) {
                    'emergency' => 'critical',
                    'high' => 'high',
                    'low' => 'low',
                    default => 'medium',
                };
            }
        }

        $category->update($validated);
        $category->load(['defaultDepartment', 'defaultUrgency', 'classification'])->loadCount([
            'complaints',
            'complaints as active_reports_count' => fn ($q) => $q->whereIn('status', ['pending', 'verified', 'in_progress']),
            'complaints as resolved_reports_count' => fn ($q) => $q->whereIn('status', ['resolved', 'closed']),
        ]);

        return $category;
    }

    protected function deleteCategory(string $id): void
    {
        $category = Category::findOrFail($id);
        $category->delete();
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Complaint;
use App\Models\Department;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * DepartmentsController
 *
 * Berisi logika validasi, transformasi data, dan operasi bisnis
 * untuk pengelolaan data Instansi (Department) di seluruh sistem SIPEMAS.
 */
class DepartmentsController extends Controller
{
    // =========================================================================
    // VALIDASI
    // =========================================================================

    protected function validateDepartmentStore(Request $request): array
    {
        return $this->validateProtected($request, [
            'name' => 'required|string|max:255',
            'code' => 'required|string|max:50|unique:departments,code',
            'unit_type' => 'nullable|in:dinas,satuan_opd',
            'head_officer' => 'nullable|string|max:255',
            'office_address' => 'nullable|string|max:255',
            'service_area' => 'nullable|string|max:120',
            'contact_phone' => 'nullable|string|max:50',
            'contact_email' => 'nullable|email|max:100',
            'description' => 'nullable|string|max:1000',
            'status' => 'nullable|in:active,inactive',
            'sla_target_hours' => 'nullable|integer|min:1|max:720',
        ], [
            'name.required' => 'Nama instansi dinas (OPD) wajib diisi.',
            'code.required' => 'Kode unik instansi dinas wajib diisi.',
            'code.unique' => 'Kode instansi ini sudah terdaftar.',
            'contact_email.email' => 'Format email kontak tidak valid.',
            'sla_target_hours.min' => 'Target SLA minimal 1 jam.',
        ]);
    }

    protected function validateDepartmentUpdate(Request $request, Department $department): array
    {
        return $this->validateProtected($request, [
            'name' => 'sometimes|required|string|max:255',
            'code' => ['sometimes', 'required', 'string', 'max:50', Rule::unique('departments', 'code')->ignore($department->id)],
            'unit_type' => 'nullable|in:dinas,satuan_opd',
            'head_officer' => 'nullable|string|max:255',
            'office_address' => 'nullable|string|max:255',
            'service_area' => 'nullable|string|max:120',
            'contact_phone' => 'nullable|string|max:50',
            'contact_email' => 'nullable|email|max:100',
            'description' => 'nullable|string|max:1000',
            'status' => 'nullable|in:active,inactive',
            'sla_target_hours' => 'nullable|integer|min:1|max:720',
        ], [
            'name.required' => 'Nama instansi dinas wajib diisi.',
            'code.required' => 'Kode dinas wajib diisi.',
            'code.unique' => 'Kode instansi sudah digunakan oleh dinas lain.',
            'contact_email.email' => 'Format alamat email tidak valid.',
            'sla_target_hours.min' => 'Target SLA minimal 1 jam.',
        ]);
    }

    // =========================================================================
    // TRANSFORMASI DATA
    // =========================================================================

    protected function transformDepartment(Department $dept): array
    {
        $totalComplaints = (int) ($dept->complaints_count ?? $dept->complaints()->count());
        $activeCases = (int) ($dept->active_cases_count ?? Complaint::where('department_id', $dept->id)
            ->whereIn('status', ['pending', 'verified', 'in_progress'])
            ->count());
        $resolvedCases = (int) ($dept->resolved_cases_count ?? Complaint::where('department_id', $dept->id)
            ->whereIn('status', ['resolved', 'closed'])
            ->count());
        $completionRate = $totalComplaints > 0 ? round(($resolvedCases / $totalComplaints) * 100, 1) : 100;

        return [
            'id' => $dept->id,
            'name' => $dept->name,
            'code' => $dept->code,
            'unit_type' => $dept->unit_type ?? 'dinas',
            'description' => $dept->description ?? '',
            'contact_phone' => $dept->contact_phone ?? '-',
            'contact_email' => $dept->contact_email ?? '-',
            'head_officer' => $dept->head_officer ?? 'Belum Ditentukan',
            'office_address' => $dept->office_address ?? '-',
            'service_area' => $dept->service_area ?? 'Kabupaten Sumedang',
            'sla_target_hours' => (int) ($dept->sla_target_hours ?? 24),
            'status' => $dept->status ?? 'active',
            'officers_count' => (int) ($dept->officers_count ?? 0),
            'categories_count' => (int) ($dept->categories_count ?? 0),
            'active_cases' => $activeCases,
            'resolved_cases' => $resolvedCases,
            'total_complaints' => $totalComplaints,
            'completion_rate' => $completionRate,
            'created_at' => $dept->created_at,
            'updated_at' => $dept->updated_at,
        ];
    }

    // =========================================================================
    // LOGIKA BISNIS
    // =========================================================================

    protected function getDepartmentsList(Request $request)
    {
        $query = Department::withCount([
            'complaints',
            'officers',
            'categories',
            'complaints as active_cases_count' => fn ($q) => $q->whereIn('status', ['pending', 'verified', 'in_progress']),
            'complaints as resolved_cases_count' => fn ($q) => $q->whereIn('status', ['resolved', 'closed']),
        ]);

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                    ->orWhere('code', 'like', "%{$s}%")
                    ->orWhere('head_officer', 'like', "%{$s}%")
                    ->orWhere('office_address', 'like', "%{$s}%")
                    ->orWhere('service_area', 'like', "%{$s}%")
                    ->orWhere('contact_phone', 'like', "%{$s}%")
                    ->orWhere('contact_email', 'like', "%{$s}%");
            });
        }

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if ($request->filled('unit_type') && $request->unit_type !== 'all') {
            $query->where('unit_type', $request->unit_type);
        }

        if ($request->has('per_page') && $request->per_page !== 'all') {
            $perPage = min(max((int) $request->input('per_page', 10), 1), 100);
            $paginated = $query->latest()->paginate($perPage);
            $paginated->getCollection()->transform(fn ($dept) => $this->transformDepartment($dept));

            return $paginated;
        }

        return $query->latest()->get()->map(fn ($dept) => $this->transformDepartment($dept));
    }

    protected function createDepartment(array $validated): Department
    {
        $department = Department::create([
            'name' => $validated['name'],
            'code' => strtoupper($validated['code']),
            'unit_type' => $validated['unit_type'] ?? 'dinas',
            'head_officer' => $validated['head_officer'] ?? 'Belum Ditentukan',
            'office_address' => $validated['office_address'] ?? null,
            'service_area' => $validated['service_area'] ?? 'Kabupaten Sumedang',
            'contact_phone' => $validated['contact_phone'] ?? '-',
            'contact_email' => $validated['contact_email'] ?? '-',
            'description' => $validated['description'] ?? null,
            'sla_target_hours' => (int) ($validated['sla_target_hours'] ?? 24),
            'status' => $validated['status'] ?? 'active',
        ]);

        return $department->loadCount([
            'complaints',
            'officers',
            'categories',
            'complaints as active_cases_count' => fn ($q) => $q->whereIn('status', ['pending', 'verified', 'in_progress']),
            'complaints as resolved_cases_count' => fn ($q) => $q->whereIn('status', ['resolved', 'closed']),
        ]);
    }

    protected function updateDepartment(Department $department, array $validated): Department
    {
        if (isset($validated['code'])) {
            $validated['code'] = strtoupper($validated['code']);
        }

        $department->update($validated);

        return $department->fresh()->loadCount([
            'complaints',
            'officers',
            'categories',
            'complaints as active_cases_count' => fn ($q) => $q->whereIn('status', ['pending', 'verified', 'in_progress']),
            'complaints as resolved_cases_count' => fn ($q) => $q->whereIn('status', ['resolved', 'closed']),
        ]);
    }

    protected function deleteDepartment(string $id): void
    {
        $department = Department::findOrFail($id);
        $department->delete();
    }
}

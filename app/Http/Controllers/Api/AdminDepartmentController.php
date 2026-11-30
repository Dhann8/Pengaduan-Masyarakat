<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\DepartmentsController;
use App\Models\Department;
use Illuminate\Http\Request;

class AdminDepartmentController extends DepartmentsController
{
    /**
     * Display a listing of departments (OPD).
     */
    public function index(Request $request)
    {
        $result = $this->getDepartmentsList($request);

        if ($request->has('per_page') && $request->per_page !== 'all') {
            return response()->json([
                'success' => true,
                'data' => $result,
            ]);
        }

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }

    /**
     * Store a newly created department.
     */
    public function store(Request $request)
    {
        $validated = $this->validateDepartmentStore($request);
        $department = $this->createDepartment($validated);

        return response()->json([
            'success' => true,
            'message' => 'Instansi OPD berhasil didaftarkan.',
            'data' => $this->transformDepartment($department),
        ], 201);
    }

    /**
     * Display the specified department.
     */
    public function show(string $id)
    {
        $department = Department::withCount([
            'complaints',
            'officers',
            'categories',
            'complaints as active_cases_count' => fn ($q) => $q->whereIn('status', ['pending', 'verified', 'in_progress']),
            'complaints as resolved_cases_count' => fn ($q) => $q->whereIn('status', ['resolved', 'closed']),
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $this->transformDepartment($department),
        ]);
    }

    /**
     * Update the specified department.
     */
    public function update(Request $request, string $id)
    {
        $department = Department::findOrFail($id);
        $validated = $this->validateDepartmentUpdate($request, $department);

        $updatedDepartment = $this->updateDepartment($department, $validated);

        return response()->json([
            'success' => true,
            'message' => 'Data instansi berhasil diperbarui.',
            'data' => $this->transformDepartment($updatedDepartment),
        ]);
    }

    /**
     * Remove the specified department.
     */
    public function destroy(string $id)
    {
        $this->deleteDepartment($id);

        return response()->json([
            'success' => true,
            'message' => 'Instansi berhasil dihapus dari sistem.',
        ]);
    }
}

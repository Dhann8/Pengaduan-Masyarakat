<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\CategoriesController;
use Illuminate\Http\Request;

class AdminCategoryController extends CategoriesController
{
    /**
     * Display a listing of categories.
     */
    public function index(Request $request)
    {
        $result = $this->getCategoriesList($request);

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
     * Store a newly created category.
     */
    public function store(Request $request)
    {
        $validated = $this->validateCategoryStore($request);
        $category = $this->createCategory($validated, $request);

        return response()->json([
            'success' => true,
            'message' => 'Kategori pengaduan berhasil ditambahkan.',
            'data' => $this->transformCategory($category),
        ], 201);
    }

    /**
     * Display the specified category.
     */
    public function show(string $id)
    {
        $category = \App\Models\Category::with('defaultDepartment')->withCount('complaints')->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $this->transformCategory($category),
        ]);
    }

    /**
     * Update the specified category.
     */
    public function update(Request $request, string $id)
    {
        $category = \App\Models\Category::findOrFail($id);
        $validated = $this->validateCategoryUpdate($request, $category);
        $updatedCategory = $this->updateCategory($category, $validated);

        return response()->json([
            'success' => true,
            'message' => 'Kategori pengaduan berhasil diperbarui.',
            'data' => $this->transformCategory($updatedCategory),
        ]);
    }

    /**
     * Remove the specified category.
     */
    public function destroy(string $id)
    {
        $this->deleteCategory($id);

        return response()->json([
            'success' => true,
            'message' => 'Kategori pengaduan berhasil dihapus.',
        ]);
    }
}

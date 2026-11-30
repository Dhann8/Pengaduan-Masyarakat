<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\UsersController;
use Illuminate\Http\Request;

class AdminUserController extends UsersController
{
    /**
     * Display a listing of users.
     */
    public function index(Request $request)
    {
        $result = $this->getUsersList($request);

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
     * Store a newly created user.
     */
    public function store(Request $request)
    {
        $validated = $this->validateUserStore($request);
        $user = $this->createUser($validated);

        return response()->json([
            'success' => true,
            'message' => 'Pengguna baru berhasil didaftarkan.',
            'data' => $this->transformUser($user),
        ], 201);
    }

    /**
     * Update the specified user.
     */
    public function update(Request $request, string $id)
    {
        $user = \App\Models\User::findOrFail($id);
        $validated = $this->validateUserUpdate($request, $user);
        $updatedUser = $this->updateUser($user, $validated);

        return response()->json([
            'success' => true,
            'message' => 'Data pengguna berhasil diperbarui.',
            'data' => $this->transformUser($updatedUser),
        ]);
    }

    /**
     * Remove the specified user.
     */
    public function destroy(string $id)
    {
        $this->deleteUser($id);

        return response()->json([
            'success' => true,
            'message' => 'Pengguna berhasil dihapus.',
        ]);
    }
}

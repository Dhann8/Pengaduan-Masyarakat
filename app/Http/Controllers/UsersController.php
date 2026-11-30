<?php

namespace App\Http\Controllers;

use App\Models\Complaint;
use App\Models\Department;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UsersController extends Controller
{
    /**
     * Aturan validasi untuk membuat pengguna baru.
     */
    protected function validateUserStore(Request $request): array
    {
        return $this->validateProtected($request, [
            'name' => 'required|string|max:255',
            'nik' => 'nullable|string|size:16|unique:users,nik',
            'email' => 'required|email|max:255|unique:users,email',
            'phone' => 'nullable|string|max:20',
            'role' => 'required|in:admin,officer,citizen',
            'status' => 'nullable|in:active,inactive',
            'position' => 'nullable|string|max:100',
            'department_id' => 'nullable|exists:departments,id',
            'department' => 'nullable|string',
            'password' => 'nullable|string|min:6',
        ], [
            'name.required' => 'Nama lengkap pengguna wajib diisi.',
            'email.required' => 'Alamat email pengguna wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Alamat email ini sudah terdaftar.',
            'nik.size' => 'Nomor Induk Kependudukan (NIK) harus tepat 16 digit.',
            'nik.unique' => 'NIK sudah digunakan oleh akun lain.',
            'role.required' => 'Peran pengguna (Role) wajib dipilih.',
            'department_id.exists' => 'Instansi OPD yang dipilih tidak ditemukan.',
            'password.min' => 'Kata sandi minimal 6 karakter.',
        ]);
    }

    /**
     * Aturan validasi untuk memperbarui data pengguna.
     */
    protected function validateUserUpdate(Request $request, User $user): array
    {
        return $this->validateProtected($request, [
            'name' => 'sometimes|required|string|max:255',
            'nik' => ['nullable', 'string', 'size:16', Rule::unique('users', 'nik')->ignore($user->id)],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => 'nullable|string|max:20',
            'role' => 'sometimes|required|in:admin,officer,citizen',
            'status' => 'nullable|in:active,inactive',
            'position' => 'nullable|string|max:100',
            'department_id' => 'nullable|exists:departments,id',
            'department' => 'nullable|string',
            'password' => 'nullable|string|min:6',
        ], [
            'name.required' => 'Nama pengguna wajib diisi.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'email.unique' => 'Alamat email ini sudah terdaftar di akun lain.',
            'nik.size' => 'Nomor NIK harus 16 digit.',
            'nik.unique' => 'Nomor NIK ini sudah terdaftar.',
            'department_id.exists' => 'Instansi OPD tidak valid.',
        ]);
    }

    // =========================================================================
    // TRANSFORMASI DATA
    // =========================================================================

    /**
     * Format data User menjadi array respons standar.
     */
    protected function transformUser(User $user): array
    {
        $assignedActiveCases = 0;
        if ($user->role === 'officer' && $user->department_id) {
            $assignedActiveCases = Complaint::where('department_id', $user->department_id)
                ->whereIn('status', ['pending', 'verified', 'in_progress'])
                ->count();
        }

        return [
            'id' => $user->id,
            'name' => $user->name,
            'nik' => $user->nik ?? '-',
            'email' => $user->email,
            'phone' => $user->phone ?? '-',
            'role' => $user->role,
            'position' => $user->position ?? ($user->role === 'admin' ? 'Administrator Pusat' : ($user->role === 'officer' ? 'Petugas Lapangan OPD' : 'Warga Pelapor')),
            'department' => $user->department?->code ?? '-',
            'department_name' => $user->department?->name ?? '-',
            'department_id' => $user->department_id,
            'status' => $user->status ?? 'active',
            'is_verified' => $user->email_verified_at !== null,
            'complaints_count' => (int) ($user->complaints_count ?? 0),
            'assigned_active_cases' => $assignedActiveCases,
            'avatar' => $user->avatar_url ?? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
            'verified_at' => $user->email_verified_at ? $user->email_verified_at->format('Y-m-d') : null,
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ];
    }

    // =========================================================================
    // LOGIKA BISNIS
    // =========================================================================

    /**
     * Resolve department_id dari kode string atau langsung dari ID.
     */
    protected function resolveDepartmentId(array $validated): ?int
    {
        $deptId = $validated['department_id'] ?? null;
        if (! $deptId && ! empty($validated['department']) && $validated['department'] !== '-') {
            $dept = Department::where('code', strtoupper($validated['department']))->first();
            $deptId = $dept?->id;
        }

        return $deptId;
    }

    /**
     * Ambil daftar pengguna dengan search, filter role, status, dan pagination.
     */
    protected function getUsersList(Request $request)
    {
        $query = User::with('department')->withCount('complaints');

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                    ->orWhere('email', 'like', "%{$s}%")
                    ->orWhere('nik', 'like', "%{$s}%")
                    ->orWhere('phone', 'like', "%{$s}%")
                    ->orWhere('position', 'like', "%{$s}%");
            });
        }

        if ($request->filled('role') && $request->role !== 'all') {
            $query->where('role', $request->role);
        }

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if ($request->has('per_page') && $request->per_page !== 'all') {
            $perPage = min(max((int) $request->input('per_page', 10), 1), 100);
            $paginated = $query->latest()->paginate($perPage);
            $paginated->getCollection()->transform(fn ($u) => $this->transformUser($u));

            return $paginated;
        }

        return $query->latest()->get()->map(fn ($u) => $this->transformUser($u));
    }

    /**
     * Buat pengguna baru di database.
     */
    protected function createUser(array $validated): User
    {
        $deptId = $this->resolveDepartmentId($validated);

        $user = User::create([
            'name' => $validated['name'],
            'nik' => $validated['nik'] ?? null,
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'role' => $validated['role'],
            'status' => $validated['status'] ?? 'active',
            'position' => $validated['position'] ?? null,
            'department_id' => $deptId,
            'password' => Hash::make($validated['password'] ?? 'password123'),
        ]);

        $user->load('department')->loadCount('complaints');

        return $user;
    }

    /**
     * Perbarui data pengguna yang sudah ada.
     */
    protected function updateUser(User $user, array $validated): User
    {
        if (isset($validated['department']) && ! isset($validated['department_id'])) {
            if ($validated['department'] === '-') {
                $validated['department_id'] = null;
            } else {
                $dept = Department::where('code', strtoupper($validated['department']))->first();
                $validated['department_id'] = $dept?->id;
            }
        }
        unset($validated['department']);

        if (! empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $user->update($validated);
        if (($user->status ?? 'active') === 'inactive') {
            $user->tokens()->delete();
        }
        $user->load('department')->loadCount('complaints');

        return $user;
    }

    /**
     * Hapus pengguna dari sistem (soft delete).
     */
    protected function deleteUser(string $id): void
    {
        $user = User::findOrFail($id);
        $user->tokens()->delete();
        $user->delete();
    }
}

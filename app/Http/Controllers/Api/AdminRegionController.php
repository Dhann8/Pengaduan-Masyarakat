<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Complaint;
use App\Models\District;
use App\Models\RegionCluster;
use App\Models\Village;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminRegionController extends Controller
{
    // =========================================================================
    // SUMMARY & BACKWARD-COMPATIBLE DISTRICTS LIST
    // =========================================================================

    public function summary()
    {
        return response()->json([
            'success' => true,
            'data' => [
                'clusters_count' => RegionCluster::count(),
                'active_clusters_count' => RegionCluster::where('is_active', true)->count(),
                'districts_count' => District::count(),
                'active_districts_count' => District::where('is_active', true)->count(),
                'villages_count' => Village::count(),
                'active_villages_count' => Village::where('is_active', true)->count(),
                'desa_count' => Village::where('type', 'Desa')->count(),
                'kelurahan_count' => Village::where('type', 'Kelurahan')->count(),
            ],
        ]);
    }

    /**
     * Backward-compatible endpoint (/api/v1/admin/regions) -> returns Districts.
     */
    public function index(Request $request)
    {
        return $this->indexDistricts($request);
    }

    // =========================================================================
    // TAB 1: MASTER KLUSTER WILAYAH (region_clusters)
    // =========================================================================

    public function indexClusters(Request $request)
    {
        $query = RegionCluster::query()->with(['districts' => fn ($q) => $q->orderBy('name')]);

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                    ->orWhere('subtitle', 'like', "%{$s}%")
                    ->orWhere('slug', 'like', "%{$s}%");
            });
        }

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('is_active', $request->status === 'active');
        }

        $allComplaints = Complaint::select(['id', 'district_id', 'village_id', 'location_name', 'region', 'title', 'status'])->get();

        $clusters = $query->orderBy('id')->get()
            ->map(fn (RegionCluster $cluster) => $this->transformCluster($cluster, $allComplaints));

        return response()->json([
            'success' => true,
            'data' => $clusters,
        ]);
    }

    public function storeCluster(Request $request)
    {
        $validated = $this->validateProtected($request, [
            'name' => 'required|string|max:120',
            'subtitle' => 'nullable|string|max:255',
            'color' => ['nullable', 'string', 'max:20', 'regex:/^#[0-9a-fA-F]{3,8}$/'],
            'is_active' => 'nullable|boolean',
            'district_ids' => 'nullable|array',
            'district_ids.*' => 'integer|exists:districts,id',
        ], [
            'name.required' => 'Nama kluster wilayah wajib diisi.',
            'color.regex' => 'Format warna aksen harus berupa kode hex yang valid (contoh: #3b82f6).',
        ]);

        $cluster = RegionCluster::create([
            'slug' => $this->generateUniqueClusterSlug($validated['name']),
            'name' => trim($validated['name']),
            'subtitle' => isset($validated['subtitle']) ? trim($validated['subtitle']) : null,
            'color' => $validated['color'] ?? '#0ea5e9',
            'is_active' => $request->has('is_active') ? $request->boolean('is_active') : true,
        ]);

        if (! empty($validated['district_ids'])) {
            District::whereIn('id', $validated['district_ids'])
                ->update(['region_cluster_id' => $cluster->id]);
        }

        $cluster->load(['districts' => fn ($q) => $q->orderBy('name')]);
        $allComplaints = Complaint::select(['id', 'district_id', 'village_id', 'location_name', 'region', 'title', 'status'])->get();

        return response()->json([
            'success' => true,
            'message' => 'Kluster wilayah berhasil ditambahkan.',
            'data' => $this->transformCluster($cluster, $allComplaints),
        ], 201);
    }

    public function updateCluster(Request $request, string $id)
    {
        $cluster = RegionCluster::findOrFail($id);

        $validated = $this->validateProtected($request, [
            'name' => 'sometimes|required|string|max:120',
            'subtitle' => 'nullable|string|max:255',
            'color' => ['nullable', 'string', 'max:20', 'regex:/^#[0-9a-fA-F]{3,8}$/'],
            'is_active' => 'nullable|boolean',
            'district_ids' => 'nullable|array',
            'district_ids.*' => 'integer|exists:districts,id',
        ], [
            'name.required' => 'Nama kluster wilayah wajib diisi.',
            'color.regex' => 'Format warna aksen harus berupa kode hex yang valid.',
        ]);

        $updatePayload = [];
        if (array_key_exists('name', $validated)) {
            $updatePayload['name'] = trim($validated['name']);
        }
        if (array_key_exists('subtitle', $validated)) {
            $updatePayload['subtitle'] = $validated['subtitle'] !== null ? trim($validated['subtitle']) : null;
        }
        if (array_key_exists('color', $validated) && $validated['color']) {
            $updatePayload['color'] = $validated['color'];
        }
        if ($request->has('is_active')) {
            $updatePayload['is_active'] = $request->boolean('is_active');
        } elseif ($request->filled('status')) {
            $updatePayload['is_active'] = $request->status === 'active';
        }

        if ($updatePayload !== []) {
            $cluster->update($updatePayload);
        }

        // Bulk Assign Kecamatan ke Kluster ini (memindahkan kecamatan terpilih ke kluster ini)
        if ($request->has('district_ids') && is_array($validated['district_ids'] ?? null)) {
            if (! empty($validated['district_ids'])) {
                District::whereIn('id', $validated['district_ids'])
                    ->update(['region_cluster_id' => $cluster->id]);
            }
        }

        $cluster->load(['districts' => fn ($q) => $q->orderBy('name')]);
        $allComplaints = Complaint::select(['id', 'district_id', 'village_id', 'location_name', 'region', 'title', 'status'])->get();

        return response()->json([
            'success' => true,
            'message' => 'Kluster wilayah berhasil diperbarui.',
            'data' => $this->transformCluster($cluster, $allComplaints),
        ]);
    }

    public function destroyCluster(string $id)
    {
        $cluster = RegionCluster::withCount('districts')->findOrFail($id);

        if ($cluster->districts_count > 0) {
            return response()->json([
                'success' => false,
                'message' => "Kluster \"{$cluster->name}\" tidak dapat dihapus karena masih menaungi {$cluster->districts_count} kecamatan. Pindahkan seluruh kecamatan ke kluster lain terlebih dahulu atau nonaktifkan status kluster ini.",
                'safeguard' => true,
                'blocking_count' => $cluster->districts_count,
            ], 422);
        }

        $cluster->delete();

        return response()->json([
            'success' => true,
            'message' => "Kluster \"{$cluster->name}\" berhasil dihapus (soft delete).",
        ]);
    }

    // =========================================================================
    // TAB 2: MASTER KECAMATAN (districts)
    // =========================================================================

    public function indexDistricts(Request $request)
    {
        $query = District::query()
            ->with(['cluster'])
            ->withCount('villages');

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                    ->orWhere('kemendagri_code', 'like', "%{$s}%")
                    ->orWhereHas('cluster', fn ($cq) => $cq->where('name', 'like', "%{$s}%"));
            });
        }

        if ($request->filled('cluster_id') && $request->cluster_id !== 'all') {
            $query->where('region_cluster_id', $request->cluster_id);
        }

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('is_active', $request->status === 'active');
        }

        $allComplaints = Complaint::select(['id', 'district_id', 'village_id', 'location_name', 'region', 'title', 'status'])->get();

        $districts = $query->orderBy('kemendagri_code')->orderBy('name')->get()
            ->map(fn (District $district) => $this->transformDistrict($district, $allComplaints));

        return response()->json([
            'success' => true,
            'data' => $districts,
        ]);
    }

    public function storeDistrict(Request $request)
    {
        $validated = $this->validateProtected($request, [
            'region_cluster_id' => 'required|integer|exists:region_clusters,id',
            'kemendagri_code' => [
                'required',
                'string',
                'max:20',
                Rule::unique('districts', 'kemendagri_code')->whereNull('deleted_at'),
            ],
            'name' => 'required|string|max:100',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'is_active' => 'nullable|boolean',
        ], [
            'region_cluster_id.required' => 'Kluster wilayah wajib dipilih.',
            'region_cluster_id.exists' => 'Kluster wilayah yang dipilih tidak ditemukan.',
            'kemendagri_code.required' => 'Kode Kemendagri kecamatan wajib diisi (contoh: 32.11.15).',
            'kemendagri_code.unique' => 'Kode Kemendagri kecamatan ini sudah terdaftar.',
            'name.required' => 'Nama kecamatan wajib diisi.',
            'latitude.between' => 'Latitude harus berada di antara -90 hingga 90.',
            'longitude.between' => 'Longitude harus berada di antara -180 hingga 180.',
        ]);

        // Jika kode pernah soft-deleted, pulihkan atau pastikan tidak bentrok unique constraint di DB
        $trashed = District::onlyTrashed()->where('kemendagri_code', trim($validated['kemendagri_code']))->first();
        $payload = [
            'region_cluster_id' => (int) $validated['region_cluster_id'],
            'kemendagri_code' => trim($validated['kemendagri_code']),
            'name' => trim($validated['name']),
            'latitude' => isset($validated['latitude']) && $validated['latitude'] !== '' ? (float) $validated['latitude'] : null,
            'longitude' => isset($validated['longitude']) && $validated['longitude'] !== '' ? (float) $validated['longitude'] : null,
            'is_active' => $request->has('is_active') ? $request->boolean('is_active') : true,
        ];

        if ($trashed) {
            $trashed->restore();
            $trashed->update($payload);
            $district = $trashed;
        } else {
            $district = District::create($payload);
        }

        $district->load('cluster')->loadCount('villages');
        $allComplaints = Complaint::select(['id', 'district_id', 'village_id', 'location_name', 'region', 'title', 'status'])->get();

        return response()->json([
            'success' => true,
            'message' => "Kecamatan {$district->name} berhasil ditambahkan.",
            'data' => $this->transformDistrict($district, $allComplaints),
        ], 201);
    }

    public function updateDistrict(Request $request, string $id)
    {
        $district = District::findOrFail($id);

        $validated = $this->validateProtected($request, [
            'region_cluster_id' => 'sometimes|required|integer|exists:region_clusters,id',
            'kemendagri_code' => [
                'sometimes',
                'required',
                'string',
                'max:20',
                Rule::unique('districts', 'kemendagri_code')->ignore($district->id),
            ],
            'name' => 'sometimes|required|string|max:100',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'is_active' => 'nullable|boolean',
        ], [
            'kemendagri_code.unique' => 'Kode Kemendagri sudah digunakan oleh kecamatan lain.',
            'name.required' => 'Nama kecamatan wajib diisi.',
        ]);

        $updatePayload = [];
        if (array_key_exists('region_cluster_id', $validated)) {
            $updatePayload['region_cluster_id'] = (int) $validated['region_cluster_id'];
        }
        if (array_key_exists('kemendagri_code', $validated)) {
            $updatePayload['kemendagri_code'] = trim($validated['kemendagri_code']);
        }
        if (array_key_exists('name', $validated)) {
            $updatePayload['name'] = trim($validated['name']);
        }
        if (array_key_exists('latitude', $validated)) {
            $updatePayload['latitude'] = $validated['latitude'] !== null && $validated['latitude'] !== '' ? (float) $validated['latitude'] : null;
        }
        if (array_key_exists('longitude', $validated)) {
            $updatePayload['longitude'] = $validated['longitude'] !== null && $validated['longitude'] !== '' ? (float) $validated['longitude'] : null;
        }
        if ($request->has('is_active')) {
            $updatePayload['is_active'] = $request->boolean('is_active');
        } elseif ($request->filled('status')) {
            $updatePayload['is_active'] = $request->status === 'active';
        }

        $district->update($updatePayload);
        $district->load('cluster')->loadCount('villages');
        $allComplaints = Complaint::select(['id', 'district_id', 'village_id', 'location_name', 'region', 'title', 'status'])->get();

        return response()->json([
            'success' => true,
            'message' => "Data Kecamatan {$district->name} berhasil diperbarui.",
            'data' => $this->transformDistrict($district, $allComplaints),
        ]);
    }

    public function destroyDistrict(string $id)
    {
        $district = District::withCount('villages')->findOrFail($id);

        $allComplaints = Complaint::select(['id', 'district_id', 'location_name', 'region', 'title'])->get();
        $linkedComplaints = $this->matchDistrictComplaints($district, $allComplaints)->count();

        if ($linkedComplaints > 0) {
            return response()->json([
                'success' => false,
                'message' => "Kecamatan \"{$district->name}\" tidak dapat dihapus karena sudah memiliki {$linkedComplaints} data pengaduan yang terhubung. Silakan nonaktifkan status kecamatan ini sebagai gantinya.",
                'safeguard' => true,
                'blocking_count' => $linkedComplaints,
            ], 422);
        }

        if ($district->villages_count > 0) {
            return response()->json([
                'success' => false,
                'message' => "Kecamatan \"{$district->name}\" tidak dapat dihapus karena masih memiliki {$district->villages_count} desa/kelurahan di dalamnya. Pindahkan atau hapus desa/kelurahan terlebih dahulu, atau nonaktifkan status kecamatan ini.",
                'safeguard' => true,
                'blocking_count' => $district->villages_count,
            ], 422);
        }

        $district->delete();

        return response()->json([
            'success' => true,
            'message' => "Kecamatan \"{$district->name}\" berhasil dihapus (soft delete).",
        ]);
    }

    // =========================================================================
    // TAB 3: MASTER DESA / KELURAHAN (villages)
    // =========================================================================

    public function indexVillages(Request $request)
    {
        $query = Village::query()
            ->with(['district.cluster'])
            ->withCount('complaints');

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                    ->orWhere('kemendagri_code', 'like', "%{$s}%")
                    ->orWhere('postal_code', 'like', "%{$s}%")
                    ->orWhereHas('district', fn ($dq) => $dq->where('name', 'like', "%{$s}%"));
            });
        }

        if ($request->filled('district_id') && $request->district_id !== 'all') {
            $query->where('district_id', $request->district_id);
        }

        if ($request->filled('cluster_id') && $request->cluster_id !== 'all') {
            $query->whereHas('district', fn ($dq) => $dq->where('region_cluster_id', $request->cluster_id));
        }

        if ($request->filled('type') && $request->type !== 'all') {
            $query->where('type', $request->type);
        }

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('is_active', $request->status === 'active');
        }

        $villages = $query->orderBy('kemendagri_code')->orderBy('name')->get()
            ->map(fn (Village $village) => $this->transformVillage($village));

        return response()->json([
            'success' => true,
            'data' => $villages,
        ]);
    }

    public function storeVillage(Request $request)
    {
        $validated = $this->validateProtected($request, [
            'district_id' => 'required|integer|exists:districts,id',
            'kemendagri_code' => [
                'required',
                'string',
                'max:25',
                Rule::unique('villages', 'kemendagri_code')->whereNull('deleted_at'),
            ],
            'name' => 'required|string|max:120',
            'type' => 'required|in:Desa,Kelurahan',
            'postal_code' => 'nullable|string|max:10',
            'is_active' => 'nullable|boolean',
        ], [
            'district_id.required' => 'Kecamatan wajib dipilih.',
            'district_id.exists' => 'Kecamatan yang dipilih tidak ditemukan.',
            'kemendagri_code.required' => 'Kode Kemendagri desa/kelurahan wajib diisi (contoh: 32.11.15.2001).',
            'kemendagri_code.unique' => 'Kode Kemendagri desa/kelurahan ini sudah terdaftar.',
            'name.required' => 'Nama desa/kelurahan wajib diisi.',
            'type.in' => 'Jenis wilayah harus berupa Desa atau Kelurahan.',
        ]);

        $trashed = Village::onlyTrashed()->where('kemendagri_code', trim($validated['kemendagri_code']))->first();
        $payload = [
            'district_id' => (int) $validated['district_id'],
            'kemendagri_code' => trim($validated['kemendagri_code']),
            'name' => trim($validated['name']),
            'type' => $validated['type'],
            'postal_code' => isset($validated['postal_code']) && trim($validated['postal_code']) !== '' ? trim($validated['postal_code']) : null,
            'is_active' => $request->has('is_active') ? $request->boolean('is_active') : true,
        ];

        if ($trashed) {
            $trashed->restore();
            $trashed->update($payload);
            $village = $trashed;
        } else {
            $village = Village::create($payload);
        }

        $village->load(['district.cluster'])->loadCount('complaints');

        return response()->json([
            'success' => true,
            'message' => "{$village->type} {$village->name} berhasil ditambahkan.",
            'data' => $this->transformVillage($village),
        ], 201);
    }

    public function updateVillage(Request $request, string $id)
    {
        $village = Village::findOrFail($id);

        $validated = $this->validateProtected($request, [
            'district_id' => 'sometimes|required|integer|exists:districts,id',
            'kemendagri_code' => [
                'sometimes',
                'required',
                'string',
                'max:25',
                Rule::unique('villages', 'kemendagri_code')->ignore($village->id),
            ],
            'name' => 'sometimes|required|string|max:120',
            'type' => 'sometimes|required|in:Desa,Kelurahan',
            'postal_code' => 'nullable|string|max:10',
            'is_active' => 'nullable|boolean',
        ], [
            'kemendagri_code.unique' => 'Kode Kemendagri sudah digunakan oleh desa/kelurahan lain.',
            'name.required' => 'Nama desa/kelurahan wajib diisi.',
        ]);

        $updatePayload = [];
        if (array_key_exists('district_id', $validated)) {
            $updatePayload['district_id'] = (int) $validated['district_id'];
        }
        if (array_key_exists('kemendagri_code', $validated)) {
            $updatePayload['kemendagri_code'] = trim($validated['kemendagri_code']);
        }
        if (array_key_exists('name', $validated)) {
            $updatePayload['name'] = trim($validated['name']);
        }
        if (array_key_exists('type', $validated)) {
            $updatePayload['type'] = $validated['type'];
        }
        if (array_key_exists('postal_code', $validated)) {
            $updatePayload['postal_code'] = $validated['postal_code'] !== null && trim($validated['postal_code']) !== '' ? trim($validated['postal_code']) : null;
        }
        if ($request->has('is_active')) {
            $updatePayload['is_active'] = $request->boolean('is_active');
        } elseif ($request->filled('status')) {
            $updatePayload['is_active'] = $request->status === 'active';
        }

        $village->update($updatePayload);
        $village->load(['district.cluster'])->loadCount('complaints');

        return response()->json([
            'success' => true,
            'message' => "Data {$village->type} {$village->name} berhasil diperbarui.",
            'data' => $this->transformVillage($village),
        ]);
    }

    public function destroyVillage(string $id)
    {
        $village = Village::withCount('complaints')->findOrFail($id);

        if ($village->complaints_count > 0) {
            return response()->json([
                'success' => false,
                'message' => "{$village->type} \"{$village->name}\" tidak dapat dihapus karena sudah terhubung dengan {$village->complaints_count} data pengaduan. Silakan nonaktifkan statusnya sebagai gantinya.",
                'safeguard' => true,
                'blocking_count' => $village->complaints_count,
            ], 422);
        }

        $village->delete();

        return response()->json([
            'success' => true,
            'message' => "{$village->type} \"{$village->name}\" berhasil dihapus (soft delete).",
        ]);
    }

    // =========================================================================
    // HELPERS & TRANSFORMERS
    // =========================================================================

    private function generateUniqueClusterSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'kluster';
        $candidate = $base;
        $counter = 1;

        while (RegionCluster::withTrashed()->where('slug', $candidate)->exists()) {
            $candidate = $base.'-'.$counter;
            $counter++;
        }

        return $candidate;
    }

    private function matchDistrictComplaints(District $district, Collection $allComplaints): Collection
    {
        $needle = strtolower($district->name);

        return $allComplaints->filter(function ($item) use ($district, $needle) {
            if ($item->district_id !== null) {
                return (int) $item->district_id === (int) $district->id;
            }

            $haystack = strtolower(implode(' ', array_filter([$item->location_name, $item->region, $item->title])));

            return str_contains($haystack, $needle);
        });
    }

    private function transformCluster(RegionCluster $cluster, Collection $allComplaints): array
    {
        $districts = $cluster->districts ?? collect();
        $districtIds = $districts->pluck('id')->map(fn ($id) => (int) $id)->values()->all();
        $districtNames = $districts->pluck('name')->values()->all();
        $lowerNames = array_map('strtolower', $districtNames);

        $matched = $allComplaints->filter(function ($item) use ($districtIds, $lowerNames, $cluster) {
            if ($item->district_id !== null) {
                return in_array((int) $item->district_id, $districtIds, true);
            }

            $haystack = strtolower(implode(' ', array_filter([$item->location_name, $item->region, $item->title])));
            if ($cluster->slug && str_contains($haystack, strtolower($cluster->slug))) {
                return true;
            }
            foreach ($lowerNames as $dName) {
                if (str_contains($haystack, $dName)) {
                    return true;
                }
            }

            return false;
        });

        return [
            'id' => $cluster->id,
            'slug' => $cluster->slug,
            'name' => $cluster->name,
            'subtitle' => $cluster->subtitle ?? '',
            'color' => $cluster->color ?? '#0ea5e9',
            'is_active' => (bool) $cluster->is_active,
            'status' => $cluster->is_active ? 'active' : 'inactive',
            'districts_count' => $districts->count(),
            'district_ids' => $districtIds,
            'district_names' => $districtNames,
            'total_complaints' => $matched->count(),
            'active_complaints' => $matched->whereIn('status', ['pending', 'verified', 'in_progress'])->count(),
            'resolved_complaints' => $matched->whereIn('status', ['resolved', 'closed'])->count(),
            'created_at' => $cluster->created_at,
            'updated_at' => $cluster->updated_at,
        ];
    }

    private function transformDistrict(District $district, Collection $allComplaints): array
    {
        $matched = $this->matchDistrictComplaints($district, $allComplaints);

        return [
            'id' => $district->id,
            'region_cluster_id' => $district->region_cluster_id,
            'cluster_name' => $district->cluster?->name ?? 'Tanpa Kluster',
            'cluster_subtitle' => $district->cluster?->subtitle ?? '',
            'cluster_color' => $district->cluster?->color ?? '#0ea5e9',
            'kemendagri_code' => $district->kemendagri_code,
            'code' => $district->kemendagri_code,
            'name' => $district->name,
            'latitude' => $district->latitude,
            'longitude' => $district->longitude,
            'villages_count' => (int) ($district->villages_count ?? 0),
            'is_active' => (bool) $district->is_active,
            'status' => $district->is_active ? 'active' : 'inactive',
            'total_complaints' => $matched->count(),
            'active_complaints' => $matched->whereIn('status', ['pending', 'verified', 'in_progress'])->count(),
            'resolved_complaints' => $matched->whereIn('status', ['resolved', 'closed'])->count(),
            'created_at' => $district->created_at,
            'updated_at' => $district->updated_at,
        ];
    }

    private function transformVillage(Village $village): array
    {
        return [
            'id' => $village->id,
            'district_id' => $village->district_id,
            'district_name' => $village->district?->name ?? '-',
            'region_cluster_id' => $village->district?->region_cluster_id,
            'cluster_name' => $village->district?->cluster?->name ?? '-',
            'cluster_color' => $village->district?->cluster?->color ?? '#0ea5e9',
            'kemendagri_code' => $village->kemendagri_code,
            'name' => $village->name,
            'type' => $village->type ?? 'Desa',
            'postal_code' => $village->postal_code ?? '',
            'is_active' => (bool) $village->is_active,
            'status' => $village->is_active ? 'active' : 'inactive',
            'complaints_count' => (int) ($village->complaints_count ?? 0),
            'created_at' => $village->created_at,
            'updated_at' => $village->updated_at,
        ];
    }
}

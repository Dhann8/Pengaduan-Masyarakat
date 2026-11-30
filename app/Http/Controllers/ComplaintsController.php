<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Complaint;
use App\Models\ComplaintAttachment;
use App\Models\ComplaintResponse;
use App\Models\Department;
use App\Models\District;
use App\Models\Notification;
use App\Models\RejectionReason;
use App\Models\UrgencyLevel;
use App\Models\Village;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * ComplaintsController
 *
 * Berisi logika bisnis, validasi, dan transformasi untuk kelola pengaduan
 * dari sisi Admin, Warga (Citizen), Petugas (Officer), dan Publik.
 */
class ComplaintsController extends Controller
{
    // =========================================================================
    // VALIDASI
    // =========================================================================

    protected function validateCitizenStore(Request $request): array
    {
        if ($request->hasFile('attachments') && ! is_array($request->file('attachments'))) {
            $request->files->set('attachments', [$request->file('attachments')]);
        }

        return $this->validateProtected($request, [
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'incident_date' => 'required|date',
            'location_name' => 'required|string|max:255',
            'province' => 'nullable|string|max:100',
            'region' => 'nullable|string|max:100',
            'district_id' => 'nullable|integer|exists:districts,id',
            'village_id' => 'nullable|integer|exists:villages,id',
            'latitude' => 'required_without:district_id|nullable|numeric|between:-90,90',
            'longitude' => 'required_without:district_id|nullable|numeric|between:-180,180',
            'reporter_phone' => ['required', 'string', 'regex:/^(\+62|62|0)8[0-9]{7,12}$/'],
            'privacy' => 'required|in:public,anonymous,secret',
            'author_name' => 'nullable|string|max:100',
            'attachments.*' => 'nullable|file|mimes:jpeg,png,jpg,webp,pdf|max:5120',
        ], [
            'title.required' => 'Judul laporan pengaduan wajib diisi.',
            'description.required' => 'Deskripsi detail laporan wajib diisi.',
            'incident_date.required' => 'Tanggal kejadian wajib diisi.',
            'location_name.required' => 'Lokasi kejadian wajib diisi.',
            'latitude.required_without' => 'Koordinat lokasi wajib terdeteksi atau pilih Kecamatan sebagai titik pusat peta.',
            'longitude.required_without' => 'Koordinat lokasi wajib terdeteksi atau pilih Kecamatan sebagai titik pusat peta.',
            'reporter_phone.required' => 'Nomor WhatsApp wajib diisi.',
            'reporter_phone.regex' => 'Format nomor WhatsApp tidak valid (contoh: 081234567890).',
            'privacy.required' => 'Tingkat visibilitas aduan wajib ditentukan.',
            'attachments.*.mimes' => 'Format berkas lampiran harus berupa JPG, PNG, WEBP, atau PDF.',
            'attachments.*.max' => 'Ukuran setiap berkas lampiran maksimal 5MB.',
        ]);
    }

    protected function validateFeedback(Request $request): array
    {
        return $this->validateProtected($request, [
            'stars' => 'required|integer|min:1|max:5',
            'review' => 'nullable|string|max:500',
        ], [
            'stars.required' => 'Jumlah bintang penilaian kepuasan wajib diisi.',
            'stars.integer' => 'Nilai bintang harus berupa angka bulat 1 sampai 5.',
            'stars.min' => 'Rating kepuasan minimal 1 bintang.',
            'stars.max' => 'Rating kepuasan maksimal 5 bintang.',
            'review.max' => 'Ulasan kepuasan maksimal 500 karakter.',
        ]);
    }

    protected function validateOfficerProgress(Request $request): array
    {
        return $this->validateProtected($request, [
            'message' => 'required|string|max:2000',
            'status_after' => 'required|in:in_progress,resolved',
            'proof_image' => 'nullable|file|mimes:jpeg,png,jpg,webp|max:5120',
        ], [
            'message.required' => 'Pesan tindak lanjut progres penanganan wajib diisi.',
            'message.max' => 'Pesan tindak lanjut maksimal 2000 karakter.',
            'status_after.required' => 'Status tindak lanjut wajib dipilih.',
            'proof_image.mimes' => 'Format foto bukti harus JPG, JPEG, PNG, atau WEBP.',
            'proof_image.max' => 'Ukuran foto bukti lapangan maksimal 5MB.',
        ]);
    }

    // =========================================================================
    // LOGIKA BISNIS: ADMIN
    // =========================================================================

    protected function getAdminComplaints(Request $request)
    {
        $query = Complaint::with(['category', 'department', 'urgency', 'district.cluster', 'village', 'user', 'attachments', 'responses']);

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }
        if ($request->filled('category_id') && $request->category_id !== 'all') {
            $query->where('category_id', $request->category_id);
        }
        if ($request->filled('department_id') && $request->department_id !== 'all') {
            $query->where('department_id', $request->department_id);
        }
        if ($request->filled('urgency') && $request->urgency !== 'all') {
            $urgencyCode = $request->urgency;
            $query->whereHas('urgency', fn ($q) => $q->where('code', $urgencyCode));
        }
        if ($request->boolean('is_emergency')) {
            $query->where('is_emergency', true);
        }

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('title', 'like', "%{$s}%")
                    ->orWhere('ticket_code', 'like', "%{$s}%")
                    ->orWhere('location_name', 'like', "%{$s}%")
                    ->orWhere('author_display', 'like', "%{$s}%")
                    ->orWhere('description', 'like', "%{$s}%");
            });
        }

        if ($request->input('per_page') === 'all') {
            $all = $query->latest()->limit(500)->get();
            $all->each->makeVisible('reporter_phone');

            return $all;
        }

        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);
        $paginated = $query->latest()->paginate($perPage);
        $paginated->getCollection()->each->makeVisible('reporter_phone');

        return $paginated;
    }

    protected function verifyDisposal(Request $request, string $ticketCode): array
    {
        $complaint = Complaint::where('ticket_code', $ticketCode)->firstOrFail();
        $admin = $request->user();

        // Normalisasi
        if (! $request->has('action')) {
            $action = ($request->input('status') === 'rejected') ? 'reject' : 'approve';
            $request->merge(['action' => $action]);
        }
        if (! $request->has('notes') || empty($request->input('notes'))) {
            $notes = $request->input('admin_notes') ?: $request->input('rejection_reason') ?: 'Laporan telah diverifikasi oleh admin.';
            $request->merge(['notes' => $notes]);
        }
        if (! $request->has('department_id') && $request->has('department_name')) {
            $deptName = $request->input('department_name');
            $dept = is_numeric($deptName)
                ? Department::find($deptName)
                : Department::where('name', $deptName)->orWhere('code', $deptName)->first();
            if ($dept) {
                $request->merge(['department_id' => $dept->id]);
            }
        }
        if (! $request->has('department_id') && $request->input('action') === 'approve') {
            $defaultDeptId = $complaint->department_id ?: Department::value('id');
            if ($defaultDeptId) {
                $request->merge(['department_id' => $defaultDeptId]);
            }
        }

        $validated = $request->validate([
            'action' => 'required|in:approve,reject',
            'department_id' => 'required_if:action,approve|nullable|exists:departments,id',
            'notes' => 'required|string',
            'is_emergency' => 'nullable|boolean',
            'priority' => 'nullable|in:low,medium,high,critical',
        ]);

        if ($validated['action'] === 'approve') {
            $dept = Department::findOrFail($validated['department_id']);
            $isEmergency = $validated['is_emergency'] ?? false;
            $now = now();

            $urgencyId = $complaint->urgency_id;
            $slaDeadlineAt = $complaint->sla_deadline_at;

            if ($isEmergency) {
                $emergencyLevel = UrgencyLevel::where('code', 'emergency')->first();
                if ($emergencyLevel) {
                    $urgencyId = $emergencyLevel->id;
                    $slaDeadlineAt = ($complaint->created_at ?? $now)->copy()->addHours($emergencyLevel->max_resolution_hours);
                }
            } elseif (! $urgencyId) {
                $defaultUrgency = $complaint->category?->defaultUrgency
                    ?? UrgencyLevel::where('code', 'medium')->first();
                if ($defaultUrgency) {
                    $urgencyId = $defaultUrgency->id;
                    $slaDeadlineAt = ($complaint->created_at ?? $now)->copy()->addHours($defaultUrgency->max_resolution_hours);
                }
            }

            $complaint->update([
                'status' => 'verified',
                'status_label' => 'Terverifikasi & Didisposisi',
                'department_id' => $dept->id,
                'urgency_id' => $urgencyId,
                'is_emergency' => $isEmergency,
                'rejection_reason' => null,
                'verified_at' => $complaint->verified_at ?? $now,
                'dispatched_at' => $complaint->dispatched_at ?? $now,
                'sla_deadline_at' => $slaDeadlineAt,
            ]);

            ComplaintResponse::create([
                'complaint_id' => $complaint->id,
                'user_id' => $admin?->id,
                'actor_name' => $admin?->name ?? 'Admin SIPEMAS',
                'status_after' => 'verified',
                'message' => "Laporan diverifikasi oleh Admin. Telah didisposisikan kepada {$dept->name}. Catatan: ".$validated['notes'],
            ]);

            return [
                'success' => true,
                'message' => "Aduan berhasil diverifikasi dan didisposisikan ke {$dept->name}.",
                'data' => $complaint->fresh(['category', 'department', 'urgency', 'responses']),
            ];
        } else {
            $matchedReason = RejectionReason::where('title', $validated['notes'])
                ->orWhere(fn ($q) => $q->whereRaw('? LIKE CONCAT("%", title, "%")', [$validated['notes']]))
                ->first();

            $complaint->update([
                'status' => 'rejected',
                'status_label' => 'Aduan Ditolak',
                'rejection_reason' => $validated['notes'],
                'rejection_reason_id' => $request->input('rejection_reason_id') ?: $matchedReason?->id,
            ]);

            ComplaintResponse::create([
                'complaint_id' => $complaint->id,
                'user_id' => $admin?->id,
                'actor_name' => $admin?->name ?? 'Admin SIPEMAS',
                'status_after' => 'rejected',
                'message' => 'Aduan tidak dapat diproses: '.$validated['notes'],
            ]);

            return [
                'success' => true,
                'message' => 'Aduan berhasil ditolak dengan catatan resmi.',
                'data' => $complaint->fresh(['category', 'department', 'responses']),
            ];
        }
    }

    protected function getAdminMetrics(): array
    {
        $total = Complaint::count();
        $resolved = Complaint::where('status', 'resolved')->count();

        $categoryBreakdown = Category::withCount('complaints')->get()->map(function ($cat) {
            return [
                'id' => $cat->id,
                'name' => $cat->name,
                'count' => $cat->complaints_count,
                'color' => $cat->color,
                'icon' => $cat->icon,
            ];
        });

        $departmentPerformance = Department::withCount('complaints')->get()->map(function ($dept) {
            $deptResolved = Complaint::where('department_id', $dept->id)->where('status', 'resolved')->count();

            return [
                'id' => $dept->id,
                'name' => $dept->name,
                'code' => $dept->code,
                'total' => $dept->complaints_count,
                'resolved' => $deptResolved,
                'completion_rate' => $dept->complaints_count > 0 ? round(($deptResolved / $dept->complaints_count) * 100) : 100,
            ];
        });

        return [
            'total' => $total,
            'submitted' => Complaint::whereIn('status', ['pending', 'submitted'])->count(),
            'verified' => Complaint::where('status', 'verified')->count(),
            'in_progress' => Complaint::where('status', 'in_progress')->count(),
            'resolved' => $resolved,
            'rejected' => Complaint::where('status', 'rejected')->count(),
            'emergencies' => Complaint::where('is_emergency', true)->whereIn('status', ['pending', 'submitted', 'verified', 'in_progress'])->count(),
            'resolution_rate' => $total > 0 ? round(($resolved / $total) * 100) : 0,
            'categories' => $categoryBreakdown,
            'departments' => $departmentPerformance,
            'recent' => Complaint::with(['category', 'department'])->latest()->take(5)->get(),
        ];
    }

    // =========================================================================
    // LOGIKA BISNIS: WARGA (CITIZEN)
    // =========================================================================

    protected function resolveCategoryInput($categoryInput)
    {
        $category = is_numeric($categoryInput)
            ? Category::find($categoryInput)
            : Category::where('slug', $categoryInput)->first();

        return $category ?: Category::firstOrFail();
    }

    /**
     * Normalisasi nomor WhatsApp ke format internasional tanpa plus (628xxxx).
     */
    protected function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/\D/', '', $phone);
        if (str_starts_with($digits, '0')) {
            return '62'.substr($digits, 1);
        }

        return $digits;
    }

    protected function storeCitizenComplaint(Request $request, array $validated)
    {
        $category = $this->resolveCategoryInput($request->input('category_id'));
        $user = $request->user();

        $ticketCode = 'ADU-'.date('Ym').'-'.strtoupper(Str::random(4));
        $authorDisplay = $validated['privacy'] === 'anonymous'
            ? 'Warga Peduli (Anonim)'
            : ($validated['author_name'] ?? $user?->name ?? 'Masyarakat');

        $district = ! empty($validated['district_id']) ? District::find($validated['district_id']) : null;
        $village = ! empty($validated['village_id']) ? Village::find($validated['village_id']) : null;

        if ($village && ! $district) {
            $district = $village->district;
        }

        // Gunakan koordinat centroid Kecamatan jika warga tidak mengaktifkan GPS
        $latitude = $validated['latitude'] ?? $district?->latitude;
        $longitude = $validated['longitude'] ?? $district?->longitude;

        $regionLabel = $validated['region'] ?? ($district ? "Kec. {$district->name}, Kab. Sumedang" : 'Kab. Sumedang');
        $locationName = $validated['location_name'];
        if ($village && ! str_contains(strtolower($locationName), strtolower($village->name))) {
            $locationName .= ", {$village->type} {$village->name}";
        }
        if ($district && ! str_contains(strtolower($locationName), strtolower($district->name))) {
            $locationName .= ", Kec. {$district->name}";
        }

        $defaultUrgency = $category->defaultUrgency
            ?? UrgencyLevel::where('code', $category->is_disaster ? 'emergency' : 'medium')->first();
        $slaHours = $defaultUrgency?->max_resolution_hours ?? ($category->sla_hours ?: 24);

        $complaint = Complaint::create([
            'ticket_code' => $ticketCode,
            'user_id' => $user?->id,
            'category_id' => $category->id,
            'department_id' => $category->default_department_id,
            'urgency_id' => $defaultUrgency?->id,
            'title' => $validated['title'],
            'description' => $validated['description'],
            'incident_date' => $validated['incident_date'],
            'location_name' => $locationName,
            'province' => $validated['province'] ?? 'Jawa Barat',
            'region' => $regionLabel,
            'district_id' => $district?->id,
            'village_id' => $village?->id,
            'latitude' => $latitude,
            'longitude' => $longitude,
            'reporter_phone' => $this->normalizePhone($validated['reporter_phone']),
            'privacy' => $validated['privacy'],
            'author_display' => $authorDisplay,
            'status' => 'pending',
            'status_label' => 'Menunggu Verifikasi',
            'is_emergency' => $category->is_disaster,
            'support_count' => 0,
            'sla_deadline_at' => now()->addHours($slaHours),
        ]);

        if ($request->hasFile('attachments')) {
            $first = true;
            $files = $request->file('attachments');
            if (! is_array($files)) {
                $files = [$files];
            }
            foreach ($files as $file) {
                if (! $file || ! $file->isValid()) {
                    continue;
                }
                $path = $file->store('complaints', 'public');
                $url = '/storage/'.$path;

                ComplaintAttachment::create([
                    'complaint_id' => $complaint->id,
                    'file_path' => $url,
                    'file_name' => $file->getClientOriginalName(),
                    'file_type' => $file->getClientMimeType(),
                    'file_size' => $file->getSize(),
                ]);

                if ($first) {
                    $complaint->update(['thumbnail' => $url, 'before_image' => $url]);
                    $first = false;
                }
            }
        }

        ComplaintResponse::create([
            'complaint_id' => $complaint->id,
            'actor_name' => 'Warga Pelapor',
            'message' => 'Laporan pengaduan diajukan melalui sistem.',
            'status_after' => 'pending',
            'proof_image_path' => $complaint->thumbnail,
        ]);

        Notification::create([
            'user_id' => $complaint->user_id,
            'complaint_id' => $complaint->id,
            'ticket_code' => $complaint->ticket_code,
            'title' => $complaint->is_emergency
                ? "Aduan Darurat: {$complaint->title}"
                : 'Aduan Baru Perlu Verifikasi',
            'message' => $complaint->is_emergency
                ? "Laporan status Siaga 1 terbit di {$complaint->location_name}. Diperlukan tindakan cepat!"
                : "Tiket {$complaint->ticket_code} ({$complaint->title}) menunggu peninjauan dan disposisi ke dinas.",
            'type' => $complaint->is_emergency ? 'emergency' : 'verify',
            'category' => $complaint->is_emergency ? 'Siaga Darurat' : 'Verifikasi Admin',
            'is_read' => false,
        ]);

        return $complaint;
    }

    // =========================================================================
    // LOGIKA BISNIS: PETUGAS (OFFICER)
    // =========================================================================

    protected function getOfficerAssignments(Request $request)
    {
        $user = $request->user();
        $query = Complaint::with(['category', 'department', 'responses', 'rating']);

        if ($user->department_id) {
            $query->where('department_id', $user->department_id);
        }
        $query->whereIn('status', ['pending', 'verified', 'in_progress', 'resolved', 'closed']);

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('title', 'like', "%{$s}%")
                    ->orWhere('ticket_code', 'like', "%{$s}%")
                    ->orWhere('location_name', 'like', "%{$s}%")
                    ->orWhere('description', 'like', "%{$s}%")
                    ->orWhere('author_display', 'like', "%{$s}%");
            });
        }

        if ($request->input('per_page') === 'all') {
            $complaints = $query->latest()->get();
            $complaints->each->makeVisible('reporter_phone');

            return $complaints;
        }

        $perPage = min(max((int) $request->input('per_page', 50), 1), 200);
        $paginated = $query->latest()->paginate($perPage);
        $paginated->getCollection()->each->makeVisible('reporter_phone');

        return $paginated;
    }

    protected function storeOfficerProgress(Request $request, string $ticketCode, array $validated): array
    {
        $complaint = Complaint::where('ticket_code', $ticketCode)->firstOrFail();
        $user = $request->user();

        if ($user->department_id && $complaint->department_id !== $user->department_id) {
            abort(403, 'Tiket ini bukan penugasan dinas Anda.');
        }

        $proofUrl = null;
        if ($request->hasFile('proof_image')) {
            $path = $request->file('proof_image')->store('responses', 'public');
            $proofUrl = '/storage/'.$path;
        }

        $statusLabel = $validated['status_after'] === 'resolved'
            ? 'Tuntas Ditangani'
            : 'Sedang Ditangani Petugas';

        $now = now();
        $updateData = [
            'status' => $validated['status_after'],
            'status_label' => $statusLabel,
        ];

        if ($validated['status_after'] === 'in_progress' && ! $complaint->in_progress_at) {
            $updateData['in_progress_at'] = $now;
        }
        if ($validated['status_after'] === 'resolved') {
            if (! $complaint->in_progress_at) {
                $updateData['in_progress_at'] = $now;
            }
            if (! $complaint->resolved_at) {
                $updateData['resolved_at'] = $now;
            }
        }

        if ($proofUrl && $validated['status_after'] === 'resolved') {
            $updateData['after_image'] = $proofUrl;
        }

        $complaint->update($updateData);

        $response = ComplaintResponse::create([
            'complaint_id' => $complaint->id,
            'user_id' => $user->id,
            'actor_name' => $user->name,
            'message' => $validated['message'],
            'status_after' => $validated['status_after'],
            'proof_image_path' => $proofUrl,
            'is_internal' => false,
        ]);

        return [
            'complaint' => $complaint->fresh(['responses']),
            'response' => $response,
        ];
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\ComplaintsController;
use App\Models\Complaint;
use App\Models\ComplaintRating;
use Illuminate\Http\Request;

class CitizenComplaintController extends ComplaintsController
{
    /**
     * Kirim Pengaduan Baru (Dengan Upload Bukti)
     */
    public function store(Request $request)
    {
        $validated = $this->validateCitizenStore($request);
        $complaint = $this->storeCitizenComplaint($request, $validated);
        $complaint->load(['category', 'department', 'attachments']);

        return response()->json([
            'success' => true,
            'message' => 'Pengaduan berhasil diajukan dan sedang menunggu verifikasi.',
            'data' => [
                'id' => $complaint->id,
                'ticket_code' => $complaint->ticket_code,
                'title' => $complaint->title,
                'status' => $complaint->status,
                'status_label' => $complaint->status_label,
                'thumbnail' => $complaint->thumbnail,
                'before_image' => $complaint->before_image,
                'department_name' => $complaint->department?->name,
                'category' => $complaint->category,
                'attachments' => $complaint->attachments,
            ]
        ], 201);
    }

    /**
     * Riwayat Pengaduan Milik User yang Login (Dengan Pagination)
     */
    public function myComplaints(Request $request)
    {
        $perPage = min(max((int) $request->input('per_page', 10), 1), 50);

        $complaints = Complaint::with(['category', 'department'])
            ->where('user_id', $request->user()->id)
            ->latest()
            ->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $complaints
        ]);
    }

    /**
     * Beri Rating & Ulasan Kepuasan
     */
    public function feedback(Request $request, string $ticketCode)
    {
        $complaint = Complaint::where('ticket_code', $ticketCode)->firstOrFail();
        $validated = $this->validateFeedback($request);

        $rating = ComplaintRating::updateOrCreate(
            ['complaint_id' => $complaint->id],
            [
                'user_id' => $request->user()?->id,
                'stars' => $validated['stars'],
                'review' => $validated['review'] ?? null,
            ]
        );

        $complaint->update([
            'status' => 'closed',
            'status_label' => 'Selesai & Ditutup',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Terima kasih atas ulasan kepuasan yang Anda berikan.',
            'data' => $rating
        ]);
    }
}

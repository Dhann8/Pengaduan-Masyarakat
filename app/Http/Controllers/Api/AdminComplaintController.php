<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\ComplaintsController;
use App\Models\Complaint;
use App\Models\ComplaintResponse;
use App\Models\Notification;
use Illuminate\Http\Request;

class AdminComplaintController extends ComplaintsController
{
    /**
     * Daftar Semua Pengaduan untuk Administrator
     */
    public function index(Request $request)
    {
        $result = $this->getAdminComplaints($request);

        return response()->json([
            'success' => true,
            'data' => $result
        ]);
    }

    /**
     * Detail Pengaduan Lengkap
     */
    public function show(string $ticketCode)
    {
        $complaint = Complaint::with([
            'category',
            'department',
            'urgency',
            'user',
            'attachments',
            'responses.user',
            'rating',
        ])
        ->where('ticket_code', $ticketCode)
        ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $complaint
        ]);
    }

    /**
     * Verifikasi & Disposisi Aduan ke Dinas Terkait
     */
    public function verify(Request $request, string $ticketCode)
    {
        $result = $this->verifyDisposal($request, $ticketCode);

        return response()->json($result);
    }

    /**
     * Perbarui Status Secara Langsung
     */
    public function updateStatus(Request $request, string $ticketCode)
    {
        $complaint = Complaint::where('ticket_code', $ticketCode)->firstOrFail();
        $admin = $request->user();

        $validated = $this->validateProtected($request, [
            'status' => 'required|in:pending,verified,in_progress,resolved,rejected,closed',
            'notes' => 'nullable|string|max:2000',
            'after_image' => 'nullable|string',
        ], [
            'status.required' => 'Status pengaduan wajib ditentukan.',
            'status.in' => 'Status yang dipilih tidak valid dalam alur sistem.',
            'notes.max' => 'Catatan progres penanganan maksimal 2000 karakter.',
        ]);

        $statusLabels = [
            'pending' => 'Menunggu Verifikasi',
            'verified' => 'Terverifikasi & Didisposisi',
            'in_progress' => 'Sedang Ditangani Petugas',
            'resolved' => 'Tuntas Ditangani',
            'rejected' => 'Aduan Ditolak',
            'closed' => 'Selesai & Ditutup',
        ];

        $now = now();
        $updateData = [
            'status' => $validated['status'],
            'status_label' => $statusLabels[$validated['status']],
        ];
        if (in_array($validated['status'], ['verified', 'in_progress', 'resolved', 'closed'], true) && ! $complaint->verified_at) {
            $updateData['verified_at'] = $now;
        }
        if (in_array($validated['status'], ['verified', 'in_progress', 'resolved', 'closed'], true) && $complaint->department_id && ! $complaint->dispatched_at) {
            $updateData['dispatched_at'] = $now;
        }
        if (in_array($validated['status'], ['in_progress', 'resolved', 'closed'], true) && ! $complaint->in_progress_at) {
            $updateData['in_progress_at'] = $now;
        }
        if (in_array($validated['status'], ['resolved', 'closed'], true) && ! $complaint->resolved_at) {
            $updateData['resolved_at'] = $now;
        }
        if (! empty($validated['after_image'])) {
            $updateData['after_image'] = $validated['after_image'];
        }

        $complaint->update($updateData);

        if (! empty($validated['notes'])) {
            ComplaintResponse::create([
                'complaint_id' => $complaint->id,
                'user_id' => $admin?->id,
                'actor_name' => $admin?->name ?? 'Admin Pusat',
                'status_after' => $validated['status'],
                'message' => $validated['notes'],
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Status aduan berhasil diperbarui.',
            'data' => $complaint->fresh(['category', 'department', 'urgency', 'responses']),
        ]);
    }

    /**
     * Kirim Peringatan Eskalasi SLA ke Instansi OPD Penanggung Jawab
     */
    public function sendSlaWarning(Request $request, string $ticketCode)
    {
        $complaint = Complaint::with(['department', 'urgency'])
            ->where('ticket_code', $ticketCode)
            ->firstOrFail();

        $admin = $request->user();
        $deptName = $complaint->department?->name ?? 'Instansi OPD Terkait';
        $urgencyName = $complaint->urgency?->name ?? 'Prioritas Standar';

        $warningMessage = "PERINGATAN ESKALASI SLA: Tiket {$complaint->ticket_code} ({$urgencyName}) mendekati/melewati batas waktu SLA. Mohon {$deptName} segera menindaklanjuti di lapangan.";

        ComplaintResponse::create([
            'complaint_id' => $complaint->id,
            'user_id' => $admin?->id,
            'actor_name' => $admin?->name ?? 'Admin Command Center',
            'status_after' => $complaint->status,
            'message' => $warningMessage,
            'is_internal' => true,
        ]);

        Notification::create([
            'user_id' => $admin?->id,
            'complaint_id' => $complaint->id,
            'ticket_code' => $complaint->ticket_code,
            'title' => "Eskalasi SLA: {$complaint->ticket_code}",
            'message' => "Peringatan percepatan penanganan telah dikirim ke {$deptName} untuk laporan \"{$complaint->title}\".",
            'type' => 'emergency',
            'category' => 'Eskalasi SLA',
            'is_read' => false,
        ]);

        return response()->json([
            'success' => true,
            'message' => "Peringatan eskalasi SLA berhasil dikirim ke {$deptName}.",
            'data' => [
                'ticket_code' => $complaint->ticket_code,
                'department' => $deptName,
                'sent_at' => now()->toIso8601String(),
            ],
        ]);
    }

    /**
     * Hapus Aduan (Spam/Palsu)
     */
    public function destroy(string $ticketCode)
    {
        $complaint = Complaint::where('ticket_code', $ticketCode)->firstOrFail();
        $complaint->delete();

        return response()->json([
            'success' => true,
            'message' => 'Aduan berhasil dihapus dari sistem.'
        ]);
    }

    /**
     * Ringkasan Metrik KPI Eksekutif untuk Dashboard Utama
     */
    public function metrics()
    {
        $metrics = $this->getAdminMetrics();

        return response()->json([
            'success' => true,
            'data' => $metrics
        ]);
    }

    /**
     * Export Laporan dalam Format CSV
     */
    public function export(Request $request)
    {
        $complaints = Complaint::with(['category', 'department'])->latest()->get();

        $csvData = [];
        $csvData[] = ['Nomor Tiket', 'Judul', 'Kategori', 'Dinas Terkait', 'Lokasi', 'Provinsi', 'Status', 'Prioritas', 'Tanggal Kejadian', 'Tanggal Lapor'];

        foreach ($complaints as $c) {
            $csvData[] = [
                $c->ticket_code,
                $c->title,
                $c->category?->name ?? '-',
                $c->department?->name ?? 'Belum Didisposisikan',
                $c->location_name,
                $c->province ?? '-',
                $c->status,
                $c->priority,
                $c->incident_date,
                $c->created_at->format('Y-m-d H:i:s'),
            ];
        }

        $filename = "rekap-pengaduan-" . date('Ymd-His') . ".csv";
        $handle = fopen('php://temp', 'r+');
        foreach ($csvData as $row) {
            fputcsv($handle, $row);
        }
        rewind($handle);
        $content = stream_get_contents($handle);
        fclose($handle);

        return response($content)
            ->header('Content-Type', 'text/csv')
            ->header('Content-Disposition', "attachment; filename=\"{$filename}\"");
    }
}

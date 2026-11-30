<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\ComplaintsController;
use Illuminate\Http\Request;

class OfficerComplaintController extends ComplaintsController
{
    /**
     * Daftar Penugasan yang Masuk ke Dinas Terkait
     */
    public function assignments(Request $request)
    {
        $complaints = $this->getOfficerAssignments($request);

        return response()->json([
            'success' => true,
            'data' => $complaints
        ]);
    }

    /**
     * Input Progres Penanganan & Foto Bukti Lapangan
     */
    public function updateProgress(Request $request, string $ticketCode)
    {
        $validated = $this->validateOfficerProgress($request);
        $data = $this->storeOfficerProgress($request, $ticketCode, $validated);

        return response()->json([
            'success' => true,
            'message' => 'Progres penanganan berhasil diperbarui.',
            'data' => $data
        ]);
    }
}

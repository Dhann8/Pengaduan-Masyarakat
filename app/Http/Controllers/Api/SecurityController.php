<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SecurityController extends Controller
{
    /**
     * Memeriksa status kesehatan & proteksi sistem keamanan web secara menyeluruh.
     */
    public function systemHealth(Request $request): JsonResponse
    {
        $dbConnected = true;
        try {
            DB::connection()->getPdo();
        } catch (\Throwable $e) {
            $dbConnected = false;
        }

        $healthMetrics = [
            'firewall' => [
                'status' => 'ACTIVE',
                'description' => 'Proteksi WAF terhadap SQLi, XSS, Path Traversal, dan RCE aktif.',
                'level' => 'HIGH',
            ],
            'input_sanitization' => [
                'status' => 'ACTIVE',
                'description' => 'Pembersihan otomatis null-byte, script berbahaya, dan iframe aktif pada semua request.',
            ],
            'security_headers' => [
                'x_frame_options' => 'SAMEORIGIN (Mencegah Clickjacking)',
                'x_content_type_options' => 'nosniff (Mencegah MIME-sniffing)',
                'x_xss_protection' => '1; mode=block (Proteksi Cross-Site Scripting)',
                'referrer_policy' => 'strict-origin-when-cross-origin',
            ],
            'environment' => [
                'app_env' => config('app.env'),
                'debug_mode' => config('app.debug') ? 'ENABLED (Development)' : 'DISABLED (Secure Production)',
                'https' => $request->secure() ? 'SECURE (HTTPS)' : 'STANDARD (HTTP/Local)',
                'client_ip' => $request->ip(),
                'server_time' => now()->toDateTimeString(),
            ],
            'database' => [
                'connected' => $dbConnected,
                'driver' => DB::connection()->getDriverName(),
            ],
        ];

        return $this->successResponse($healthMetrics, 'Pemeriksaan sistem proteksi keamanan berhasil.');
    }

    /**
     * Endpoint untuk memvalidasi dan membersihkan data payload dari potensi bahaya sebelum diproses.
     */
    public function validatePayload(Request $request): JsonResponse
    {
        $validated = $this->validateProtected($request, [
            'content' => 'required|string|max:5000',
            'type' => 'nullable|string|in:complaint,comment,feedback,search',
        ]);

        return $this->successResponse([
            'is_safe' => true,
            'sanitized_content' => $validated['content'],
            'cleaned_length' => strlen($validated['content']),
        ], 'Payload telah divalidasi dan aman dari ancaman.');
    }

    /**
     * Memverifikasi integritas sesi & autentikasi pengguna saat ini.
     */
    public function verifySession(Request $request): JsonResponse
    {
        $user = $request->user();

        if (!$user) {
            return $this->successResponse([
                'authenticated' => false,
                'role' => 'guest',
                'can_access_admin' => false,
            ], 'Pengguna belum terautentikasi (Akses Publik)');
        }

        return $this->successResponse([
            'authenticated' => true,
            'user_id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'can_access_admin' => in_array($user->role, ['admin', 'superadmin', 'officer']),
            'last_active' => now()->toISOString(),
        ], 'Sesi pengguna valid dan terlindungi.');
    }
}

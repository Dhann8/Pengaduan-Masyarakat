<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

abstract class Controller
{
    /**
     * Sanitasi data input secara rekursif untuk mencegah XSS & injeksi kode berbahaya.
     */
    public function sanitizeInput(mixed $data): mixed
    {
        if (is_array($data)) {
            $cleaned = [];
            foreach ($data as $key => $val) {
                $cleanedKey = is_string($key) ? strip_tags($key) : $key;
                $cleaned[$cleanedKey] = $this->sanitizeInput($val);
            }
            return $cleaned;
        }

        if (is_string($data)) {
            // Hapus null byte characters (\0)
            $data = str_replace(chr(0), '', $data);

            // Bersihkan tag script, iframe, onload, onerror, javascript:
            $dangerousPatterns = [
                '/<script\b[^>]*>(.*?)<\/script>/is',
                '/<iframe\b[^>]*>(.*?)<\/iframe>/is',
                '/<object\b[^>]*>(.*?)<\/object>/is',
                '/<embed\b[^>]*>(.*?)<\/embed>/is',
                '/javascript\s*:/i',
                '/vbscript\s*:/i',
                '/data\s*:\s*text\/html/i',
                '/on(load|error|click|mouseover|submit|keydown|keyup)\s*=/i',
            ];

            $cleaned = preg_replace($dangerousPatterns, '', $data);

            // Strip tag HTML dasar kecuali baris baru / teks aman
            return trim(strip_tags($cleaned));
        }

        return $data;
    }

    /**
     * Memvalidasi request sekaligus melakukan proteksi sanitasi input otomatis.
     *
     * @throws ValidationException
     */
    public function validateProtected(Request $request, array $rules, array $messages = [], array $attributes = []): array
    {
        // 1. Sanitasi seluruh input terlebih dahulu
        $rawInput = $request->all();
        $sanitizedInput = $this->sanitizeInput($rawInput);

        // Timpa parameter request dengan input yang sudah disanitasi
        $request->merge($sanitizedInput);

        // 2. Jalankan validasi standar Laravel
        $validator = Validator::make($sanitizedInput, $rules, $messages, $attributes);

        if ($validator->fails()) {
            $this->logSecurityEvent('validation_failed', [
                'ip' => $request->ip(),
                'path' => $request->path(),
                'errors' => $validator->errors()->toArray(),
            ], 'info');

            throw new ValidationException($validator);
        }

        return $validator->validated();
    }

    /**
     * Format respon standar sukses untuk API.
     */
    public function successResponse(mixed $data = null, string $message = 'Operasi berhasil dilakukan', int $code = 200): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
            'timestamp' => now()->toISOString(),
        ], $code);
    }

    /**
     * Format respon standar error/gagal untuk API.
     */
    public function errorResponse(string $message = 'Terjadi kesalahan pada sistem', mixed $errors = null, int $code = 400): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $message,
            'errors' => $errors,
            'timestamp' => now()->toISOString(),
        ], $code);
    }

    /**
     * Mencatat log keamanan (Security Audit Trail).
     */
    public function logSecurityEvent(string $event, array $context = [], string $level = 'warning'): void
    {
        $logData = array_merge([
            'security_event' => $event,
            'timestamp' => now()->toDateTimeString(),
            'user_id' => auth()->id() ?? 'guest',
        ], $context);

        Log::log($level, "[SECURITY] {$event}: " . json_encode($logData));
    }
}

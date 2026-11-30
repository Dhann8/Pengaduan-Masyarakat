<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class SecurityProtectionMiddleware
{
    /**
     * Pola berbahaya yang sering digunakan oleh peretas / bot luar.
     */
    protected array $blacklistedPatterns = [
        // SQL Injection patterns
        '/(\b(union\s+all\s+select|union\s+select|select\s+.*\s+from\s+information_schema|benchmark\s*\(|sleep\s*\()\b)/i',
        // Directory Traversal
        '/(\.\.\/|\.\.\\\\)/i',
        // Command / Code Injection
        '/(<\?php|<script\b|phpinfo\s*\(|base64_decode\s*\(|eval\s*\(|passthru\s*\(|shell_exec\s*\()/i',
    ];

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        // 1. Periksa Query String & Body untuk deteksi percobaan serangan luar
        $queryString = urldecode($request->getQueryString() ?? '');
        $bodyContent = urldecode($request->getContent() ?? '');

        foreach ($this->blacklistedPatterns as $pattern) {
            if (preg_match($pattern, $queryString) || preg_match($pattern, $bodyContent)) {
                Log::warning('[SECURITY FIREWALL BLOCKED] Serangan terdeteksi dari luar.', [
                    'ip' => $request->ip(),
                    'method' => $request->method(),
                    'path' => $request->path(),
                    'user_agent' => $request->userAgent(),
                    'query' => substr($queryString, 0, 200),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Permintaan ditolak oleh sistem keamanan (Proteksi Firewall Aktif).',
                    'incident_id' => 'SEC-' . strtoupper(substr(md5(uniqid()), 0, 8)),
                    'timestamp' => now()->toISOString(),
                ], 403);
            }
        }

        // 2. Lanjutkan pemrosesan request
        $response = $next($request);

        // 3. Tambahkan Security Headers standar OWASP ke setiap respon
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'SAMEORIGIN');
        $response->headers->set('X-XSS-Protection', '1; mode=block');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');

        return $response;
    }
}

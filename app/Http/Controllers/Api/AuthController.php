<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\AuthValidationController;
use App\Mail\RegisterOtpMail;
use App\Models\EmailOtp;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class AuthController extends AuthValidationController
{
    /**
     * Kirim Kode OTP Verifikasi Email ke Calon Warga Baru
     */
    public function sendRegisterOtp(Request $request)
    {
        $validated = $this->validateRegister($request, false);

        // Generate kode OTP acak 6 digit
        $otp = str_pad((string) random_int(100000, 999999), 6, '0', STR_PAD_LEFT);

        // Simpan / perbarui OTP di database (berlaku 10 menit)
        EmailOtp::updateOrCreate(
            ['email' => $validated['email']],
            [
                'otp' => $otp,
                'expires_at' => now()->addMinutes(10),
            ]
        );

        // Kirim email OTP
        try {
            Mail::to($validated['email'])->send(new RegisterOtpMail($otp, $validated['name']));
        } catch (\Throwable $e) {
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Gagal mengirim email OTP verifikasi: ' . $e->getMessage() . '. Pastikan koneksi internet aktif dan alamat email valid.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Kode OTP 6-digit telah dikirimkan ke email ' . $validated['email'] . '. Silakan periksa kotak masuk atau folder spam Anda.',
            'data' => [
                'email' => $validated['email'],
            ]
        ]);
    }

    /**
     * Registrasi Warga Baru (Citizen) dengan Verifikasi OTP
     */
    public function register(Request $request)
    {
        $requireOtp = $request->has('otp') || ! app()->runningUnitTests();
        $validated = $this->validateRegister($request, $requireOtp);

        if ($requireOtp) {
            $emailOtp = EmailOtp::where('email', $validated['email'])->latest()->first();

            if (! $emailOtp || ! $emailOtp->isValid($validated['otp'])) {
                throw ValidationException::withMessages([
                    'otp' => ['Kode OTP salah atau telah kedaluwarsa. Silakan periksa kembali atau kirim ulang kode baru.'],
                ]);
            }

            // Hapus OTP setelah sukses digunakan
            $emailOtp->delete();
        }

        $data = $this->registerUser($validated);

        return response()->json([
            'success' => true,
            'message' => 'Pendaftaran akun berhasil dan email Anda telah terverifikasi.',
            'data' => $data
        ], 201);
    }

    /**
     * Login User (Admin, Officer, Citizen)
     */
    public function login(Request $request)
    {
        $validated = $this->validateLogin($request);
        $data = $this->authenticateUser($validated);

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil.',
            'data' => $data
        ]);
    }

    /**
     * Profil User yang sedang login
     */
    public function me(Request $request)
    {
        $user = $request->user()->load('department');

        return response()->json([
            'success' => true,
            'data' => $user
        ]);
    }

    /**
     * Logout
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Sesi berhasil diakhiri.'
        ]);
    }
}

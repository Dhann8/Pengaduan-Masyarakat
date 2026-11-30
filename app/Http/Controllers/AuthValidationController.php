<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthValidationController extends Controller
{
    protected function validateRegister(Request $request, bool $requireOtp = false): array
    {
        if (is_string($request->input('phone')) && $request->input('phone') !== '') {
            $request->merge(['phone' => $this->normalizeRegisteredPhone($request->input('phone'))]);
        }

        $rules = [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'nik' => [
                'required',
                'digits:16',
                'unique:users',
                function (string $attribute, mixed $value, \Closure $fail) {
                    if (! $this->isValidNikStructure((string) $value)) {
                        $fail('NIK tidak valid. Periksa kembali kode wilayah dan tanggal lahir pada NIK Anda.');
                    }
                },
            ],
            'phone' => ['required', 'string', 'regex:/^(\+62|62|0)8[0-9]{7,12}$/', 'unique:users'],
            'password' => 'required|string|min:8|confirmed',
        ];

        $messages = [
            'name.required' => 'Nama lengkap wajib diisi.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Alamat email ini sudah terdaftar. Silakan login.',
            'nik.required' => 'Nomor Induk Kependudukan (NIK) wajib diisi.',
            'nik.digits' => 'Nomor Induk Kependudukan (NIK) harus tepat 16 digit angka.',
            'nik.unique' => 'NIK sudah digunakan oleh akun lain.',
            'phone.required' => 'Nomor HP/WhatsApp wajib diisi.',
            'phone.regex' => 'Format nomor HP tidak valid (contoh: 081234567890).',
            'phone.unique' => 'Nomor HP ini sudah terdaftar pada akun lain.',
            'password.required' => 'Kata sandi wajib diisi.',
            'password.min' => 'Kata sandi minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
        ];

        if ($requireOtp) {
            $rules['otp'] = 'required|string|size:6';
            $messages['otp.required'] = 'Kode OTP verifikasi email wajib diisi.';
            $messages['otp.size'] = 'Kode OTP harus berupa 6 digit angka.';
        }

        return $this->validateProtected($request, $rules, $messages);
    }

    protected function validateLogin(Request $request): array
    {
        return $this->validateProtected($request, [
            'email' => 'required|email',
            'password' => 'required|string',
        ], [
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'password.required' => 'Kata sandi wajib diisi.',
        ]);
    }

    protected function isValidNikStructure(string $nik): bool
    {
        if (! preg_match('/^\d{16}$/', $nik)) {
            return false;
        }

        $validProvinceCodes = [
            11, 12, 13, 14, 15, 16, 17, 18, 19, 21,
            31, 32, 33, 34, 35, 36,
            51, 52, 53,
            61, 62, 63, 64, 65,
            71, 72, 73, 74, 75, 76,
            81, 82, 91, 92, 93, 94, 95, 96, 97,
        ];

        if (! in_array((int) substr($nik, 0, 2), $validProvinceCodes, true)) {
            return false;
        }

        if (substr($nik, 2, 2) === '00' || substr($nik, 4, 2) === '00') {
            return false;
        }

        $birthDay = (int) substr($nik, 6, 2);
        if ($birthDay > 40) {
            $birthDay -= 40;
        }
        $birthMonth = (int) substr($nik, 8, 2);

        // Tahun kabisat 2000 dipakai agar tanggal 29 Februari tetap dianggap valid.
        if (! checkdate($birthMonth, $birthDay, 2000)) {
            return false;
        }

        return substr($nik, 12, 4) !== '0000';
    }

    protected function normalizeRegisteredPhone(string $phone): string
    {
        $digits = preg_replace('/\D/', '', $phone);

        return str_starts_with($digits, '0') ? '62'.substr($digits, 1) : $digits;
    }

    protected function registerUser(array $validated): array
    {
        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'nik' => $validated['nik'],
            'phone' => $validated['phone'],
            'role' => 'citizen',
            'email_verified_at' => now(),
            'password' => Hash::make($validated['password']),
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        return [
            'user' => $user,
            'token' => $token,
            'token_type' => 'Bearer',
        ];
    }

    protected function authenticateUser(array $validated): array
    {
        $user = User::with('department')->where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Kombinasi email atau kata sandi tidak cocok.'],
            ]);
        }

        if (($user->status ?? 'active') !== 'active') {
            throw ValidationException::withMessages([
                'email' => ['Akun Anda sedang dinonaktifkan oleh administrator.'],
            ]);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return [
            'user' => $user,
            'token' => $token,
            'token_type' => 'Bearer',
        ];
    }
}

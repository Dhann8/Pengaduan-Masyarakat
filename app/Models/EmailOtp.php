<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmailOtp extends Model
{
    protected $fillable = [
        'email',
        'otp',
        'expires_at',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
    ];

    /**
     * Cek apakah OTP masih berlaku.
     */
    public function isValid(string $inputOtp): bool
    {
        return $this->otp === $inputOtp && $this->expires_at->isFuture();
    }
}

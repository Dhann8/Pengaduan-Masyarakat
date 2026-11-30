<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SlaSetting extends Model
{
    protected $fillable = [
        'key',
        'value',
        'unit',
        'label',
        'description',
    ];

    public static function getFloat(string $key, float $default): float
    {
        $value = static::where('key', $key)->value('value');

        return is_numeric($value) ? (float) $value : $default;
    }
}

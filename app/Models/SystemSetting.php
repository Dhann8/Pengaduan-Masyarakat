<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    protected $primaryKey = 'key';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'key',
        'value',
        'label',
        'description',
    ];

    public static function getValue(string $key, ?string $default = null): ?string
    {
        $value = static::where('key', $key)->value('value');

        return $value !== null ? (string) $value : $default;
    }

    public static function getFloat(string $key, float $default): float
    {
        $value = static::where('key', $key)->value('value');

        return is_numeric($value) ? (float) $value : $default;
    }
}

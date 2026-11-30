<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Region extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'code',
        'name',
        'cluster_key',
        'cluster_name',
        'color',
        'coordinator_name',
        'coordinator_phone',
        'postal_code',
        'villages_count',
        'is_disaster_prone',
        'status',
        'notes',
    ];

    protected $casts = [
        'villages_count' => 'integer',
        'is_disaster_prone' => 'boolean',
    ];
}

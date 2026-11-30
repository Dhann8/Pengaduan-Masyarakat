<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UrgencyLevel extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'sla_hours',
        'max_response_hours',
        'max_resolution_hours',
        'badge_color',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'sla_hours' => 'integer',
        'max_response_hours' => 'integer',
        'max_resolution_hours' => 'integer',
        'sort_order' => 'integer',
        'is_active' => 'boolean',
    ];

    public function categories()
    {
        return $this->hasMany(Category::class, 'default_urgency_id');
    }

    public function complaints()
    {
        return $this->hasMany(Complaint::class, 'urgency_id');
    }
}

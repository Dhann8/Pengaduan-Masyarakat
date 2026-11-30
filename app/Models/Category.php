<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Category extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'default_department_id',
        'classification_id',
        'default_urgency_id',
        'name',
        'slug',
        'icon',
        'description',
        'is_disaster',
        'sla_hours',
        'priority_level',
        'is_active',
        'color',
    ];

    protected $casts = [
        'is_disaster' => 'boolean',
        'is_active' => 'boolean',
        'sla_hours' => 'integer',
    ];

    public function defaultDepartment()
    {
        return $this->belongsTo(Department::class, 'default_department_id')->withTrashed();
    }

    public function classification()
    {
        return $this->belongsTo(ComplaintClassification::class, 'classification_id');
    }

    public function defaultUrgency()
    {
        return $this->belongsTo(UrgencyLevel::class, 'default_urgency_id');
    }

    public function complaints()
    {
        return $this->hasMany(Complaint::class);
    }
}

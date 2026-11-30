<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Department extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'code',
        'unit_type',
        'description',
        'contact_phone',
        'contact_email',
        'head_officer',
        'office_address',
        'service_area',
        'status',
        'sla_target_hours',
    ];

    protected $casts = [
        'sla_target_hours' => 'integer',
    ];

    public function complaints()
    {
        return $this->hasMany(Complaint::class);
    }

    public function categories()
    {
        return $this->hasMany(Category::class, 'default_department_id');
    }

    public function officers()
    {
        return $this->hasMany(User::class)->where('role', 'officer');
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ComplaintClassification extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'is_emergency',
        'is_active',
    ];

    protected $casts = [
        'is_emergency' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function categories()
    {
        return $this->hasMany(Category::class, 'classification_id');
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Complaint extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'ticket_code',
        'user_id',
        'category_id',
        'department_id',
        'urgency_id',
        'title',
        'description',
        'incident_date',
        'location_name',
        'province',
        'region',
        'district_id',
        'village_id',
        'latitude',
        'longitude',
        'privacy',
        'author_display',
        'reporter_phone',
        'status',
        'status_label',
        'is_emergency',
        'support_count',
        'rejection_reason',
        'rejection_reason_id',
        'thumbnail',
        'before_image',
        'after_image',
        'verified_at',
        'dispatched_at',
        'in_progress_at',
        'resolved_at',
        'sla_deadline_at',
    ];

    // Nomor WhatsApp pelapor bersifat privat; hanya admin/petugas yang menampilkannya via makeVisible().
    protected $hidden = ['reporter_phone'];

    protected $casts = [
        'incident_date' => 'date',
        'latitude' => 'float',
        'longitude' => 'float',
        'is_emergency' => 'boolean',
        'support_count' => 'integer',
        'verified_at' => 'datetime',
        'dispatched_at' => 'datetime',
        'in_progress_at' => 'datetime',
        'resolved_at' => 'datetime',
        'sla_deadline_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function category()
    {
        return $this->belongsTo(Category::class)->withTrashed();
    }

    public function department()
    {
        return $this->belongsTo(Department::class)->withTrashed();
    }

    public function urgency()
    {
        return $this->belongsTo(UrgencyLevel::class, 'urgency_id');
    }

    public function rejectionReasonRef()
    {
        return $this->belongsTo(RejectionReason::class, 'rejection_reason_id');
    }

    public function district()
    {
        return $this->belongsTo(District::class)->withTrashed();
    }

    public function village()
    {
        return $this->belongsTo(Village::class)->withTrashed();
    }

    public function attachments()
    {
        return $this->hasMany(ComplaintAttachment::class);
    }

    public function responses()
    {
        return $this->hasMany(ComplaintResponse::class)->oldest();
    }

    public function supports()
    {
        return $this->hasMany(ComplaintSupport::class);
    }

    public function rating()
    {
        return $this->hasOne(ComplaintRating::class);
    }

    /**
     * Scope for public complaints on landing page
     */
    public function scopePublicFeed($query)
    {
        return $query->whereIn('privacy', ['public', 'anonymous'])
            ->whereIn('status', ['pending', 'verified', 'in_progress', 'resolved', 'closed'])
            ->latest();
    }

    /**
     * Scope for emergency disaster alerts
     */
    public function scopeEmergencies($query)
    {
        return $query->where('is_emergency', true)
            ->whereIn('status', ['pending', 'verified', 'in_progress'])
            ->latest();
    }
}

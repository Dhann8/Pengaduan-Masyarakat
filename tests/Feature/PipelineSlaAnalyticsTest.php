<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Complaint;
use App\Models\Department;
use App\Models\UrgencyLevel;
use Database\Seeders\UrgencyLevelSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PipelineSlaAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    public function test_trends_endpoint_returns_dynamic_kpis_funnel_durations_urgency_matrix_and_watchlist(): void
    {
        $this->seed(UrgencyLevelSeeder::class);

        $emergency = UrgencyLevel::where('code', 'emergency')->firstOrFail();
        $high = UrgencyLevel::where('code', 'high')->firstOrFail();
        $medium = UrgencyLevel::where('code', 'medium')->firstOrFail();

        $dept = Department::create([
            'name' => 'BPBD Sumedang',
            'code' => 'BPBD',
            'status' => 'active',
        ]);

        $category = Category::create([
            'name' => 'Bencana Alam',
            'slug' => 'bencana-alam',
            'default_department_id' => $dept->id,
            'default_urgency_id' => $emergency->id,
            'is_disaster' => true,
            'sla_hours' => 2,
            'priority_level' => 'critical',
            'is_active' => true,
        ]);

        // 1. Tiket Overdue (active, sla_deadline_at sudah terlewati)
        $overdueCreated = now()->subHours(15);
        $overdue = Complaint::create([
            'ticket_code' => 'ADU-SLA-OVERDUE',
            'category_id' => $category->id,
            'department_id' => $dept->id,
            'urgency_id' => $emergency->id,
            'title' => 'Longsor Menutup Jalan Utama',
            'description' => 'Butuh alat berat segera.',
            'incident_date' => now()->toDateString(),
            'location_name' => 'Cadas Pangeran',
            'privacy' => 'public',
            'status' => 'in_progress',
            'status_label' => 'Sedang Ditangani Petugas',
            'is_emergency' => true,
            'verified_at' => $overdueCreated->copy()->addMinutes(30),
            'dispatched_at' => $overdueCreated->copy()->addMinutes(50),
            'in_progress_at' => $overdueCreated->copy()->addMinutes(110),
            'sla_deadline_at' => $overdueCreated->copy()->addHours(12),
        ]);
        $overdue->forceFill(['created_at' => $overdueCreated])->save();

        // 2. Tiket Kritis (active, sisa waktu < 20% dari total 10 jam => sisa 1 jam)
        $criticalCreated = now()->subHours(9);
        $critical = Complaint::create([
            'ticket_code' => 'ADU-SLA-CRITICAL',
            'category_id' => $category->id,
            'department_id' => $dept->id,
            'urgency_id' => $high->id,
            'title' => 'Jembatan Retak Parah',
            'description' => 'Perlu penanganan sebelum ambles.',
            'incident_date' => now()->toDateString(),
            'location_name' => 'Jatinangor',
            'privacy' => 'public',
            'status' => 'verified',
            'status_label' => 'Terverifikasi & Didisposisi',
            'is_emergency' => false,
            'verified_at' => $criticalCreated->copy()->addMinutes(60),
            'dispatched_at' => $criticalCreated->copy()->addMinutes(80),
            'sla_deadline_at' => now()->addHour(),
        ]);
        $critical->forceFill(['created_at' => $criticalCreated])->save();

        // 3. Tiket Tuntas Tepat Waktu (resolved sebelum sla_deadline_at)
        $resolvedCreated = now()->subDays(2);
        $resolved = Complaint::create([
            'ticket_code' => 'ADU-SLA-ONTIME',
            'category_id' => $category->id,
            'department_id' => $dept->id,
            'urgency_id' => $medium->id,
            'title' => 'Lampu PJU Padam',
            'description' => 'Sudah diperbaiki tim Dishub.',
            'incident_date' => now()->subDays(2)->toDateString(),
            'location_name' => 'Alun-alun Sumedang',
            'privacy' => 'public',
            'status' => 'resolved',
            'status_label' => 'Tuntas Ditangani',
            'is_emergency' => false,
            'verified_at' => $resolvedCreated->copy()->addMinutes(30),
            'dispatched_at' => $resolvedCreated->copy()->addMinutes(45),
            'in_progress_at' => $resolvedCreated->copy()->addMinutes(120),
            'resolved_at' => $resolvedCreated->copy()->addHours(5),
            'sla_deadline_at' => $resolvedCreated->copy()->addHours(24),
        ]);
        $resolved->forceFill(['created_at' => $resolvedCreated])->save();

        // 4. Tiket lama (> 30 hari) agar teruji filter periode bulanan vs tahunan
        $oldCreated = now()->subDays(60);
        $old = Complaint::create([
            'ticket_code' => 'ADU-SLA-OLD',
            'category_id' => $category->id,
            'department_id' => $dept->id,
            'urgency_id' => $medium->id,
            'title' => 'Laporan 2 Bulan Lalu',
            'description' => 'Data historis.',
            'incident_date' => $oldCreated->toDateString(),
            'location_name' => 'Tanjungsari',
            'privacy' => 'public',
            'status' => 'resolved',
            'status_label' => 'Tuntas Ditangani',
            'verified_at' => $oldCreated->copy()->addMinutes(20),
            'dispatched_at' => $oldCreated->copy()->addMinutes(35),
            'in_progress_at' => $oldCreated->copy()->addMinutes(90),
            'resolved_at' => $oldCreated->copy()->addHours(4),
            'sla_deadline_at' => $oldCreated->copy()->addHours(24),
        ]);
        $old->forceFill(['created_at' => $oldCreated])->save();

        // Uji periode Bulanan (hanya 3 tiket terakhir)
        $monthly = $this->getJson('/api/v1/admin/analytics/trends?period=monthly')->assertOk();

        $monthly->assertJsonPath('data.period', 'monthly')
            ->assertJsonPath('data.total_complaints', 3)
            ->assertJsonPath('data.target_initial_response_hours', '4.0')
            ->assertJsonPath('data.completion_rate', 33.3)
            ->assertJsonCount(5, 'data.pipeline_funnel')
            ->assertJsonCount(4, 'data.sla_tiers')
            ->assertJsonCount(2, 'data.sla_watchlist')
            ->assertJsonPath('data.sla_watchlist.0.ticket_code', 'ADU-SLA-OVERDUE')
            ->assertJsonPath('data.sla_watchlist.0.breach_status', 'overdue')
            ->assertJsonPath('data.sla_watchlist.1.ticket_code', 'ADU-SLA-CRITICAL')
            ->assertJsonPath('data.sla_watchlist.1.breach_status', 'critical');

        // Tahap 2-5 funnel memiliki avg_duration_label dinamis
        $funnel = $monthly->json('data.pipeline_funnel');
        $this->assertNull($funnel[0]['avg_duration_label']);
        $this->assertNotNull($funnel[1]['avg_duration_label']);
        $this->assertNotNull($funnel[2]['avg_duration_label']);
        $this->assertNotNull($funnel[3]['avg_duration_label']);
        $this->assertNotNull($funnel[4]['avg_duration_label']);

        // Uji periode Tahunan (mencakup tiket 60 hari lalu => total 4)
        $yearly = $this->getJson('/api/v1/admin/analytics/trends?period=yearly')->assertOk();
        $yearly->assertJsonPath('data.total_complaints', 4)
            ->assertJsonPath('data.completion_rate', 50);

        // Uji aksi Kirim Peringatan SLA
        $warnResponse = $this->postJson('/api/v1/admin/complaints/ADU-SLA-OVERDUE/sla-warning')->assertOk();
        $warnResponse->assertJsonPath('success', true)
            ->assertJsonPath('data.ticket_code', 'ADU-SLA-OVERDUE');

        $this->assertDatabaseHas('notifications', [
            'ticket_code' => 'ADU-SLA-OVERDUE',
            'category' => 'Eskalasi SLA',
        ]);
        $this->assertDatabaseHas('complaint_responses', [
            'complaint_id' => $overdue->id,
            'is_internal' => true,
        ]);
    }

    public function test_trends_watchlist_returns_empty_when_all_tickets_meet_sla(): void
    {
        $this->seed(UrgencyLevelSeeder::class);
        $medium = UrgencyLevel::where('code', 'medium')->firstOrFail();

        $dept = Department::create(['name' => 'Dinas PUPR', 'code' => 'PUPR', 'status' => 'active']);
        $category = Category::create([
            'name' => 'Infrastruktur',
            'slug' => 'infrastruktur',
            'default_department_id' => $dept->id,
            'default_urgency_id' => $medium->id,
            'is_active' => true,
        ]);

        Complaint::create([
            'ticket_code' => 'ADU-SLA-SAFE',
            'category_id' => $category->id,
            'department_id' => $dept->id,
            'urgency_id' => $medium->id,
            'title' => 'Perbaikan Trotoar',
            'description' => 'Masih jauh dari tenggat SLA.',
            'incident_date' => now()->toDateString(),
            'location_name' => 'Sumedang Utara',
            'privacy' => 'public',
            'status' => 'in_progress',
            'status_label' => 'Sedang Ditangani Petugas',
            'sla_deadline_at' => now()->addHours(48),
        ]);

        $response = $this->getJson('/api/v1/admin/analytics/trends?period=weekly')->assertOk();
        $response->assertJsonCount(0, 'data.sla_watchlist')
            ->assertJsonPath('data.sla_compliance', '100%');
    }
}

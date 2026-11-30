<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Complaint;
use App\Models\ComplaintRating;
use App\Models\ComplaintResponse;
use App\Models\Department;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminDashboardOverviewTest extends TestCase
{
    use RefreshDatabase;

    private function makeComplaint(string $code, string $status, array $overrides = []): Complaint
    {
        $category = Category::firstOrCreate(
            ['slug' => 'drainase'],
            ['name' => 'Drainase', 'is_disaster' => false, 'sla_hours' => 2]
        );
        $dept = Department::firstOrCreate(['code' => 'PUPR'], ['name' => 'Dinas PUPR', 'status' => 'active']);

        return Complaint::create(array_merge([
            'ticket_code' => $code,
            'category_id' => $category->id,
            'department_id' => $dept->id,
            'title' => "Aduan {$code}",
            'description' => 'Uji dashboard.',
            'incident_date' => now()->toDateString(),
            'location_name' => 'Jatinangor',
            'privacy' => 'public',
            'status' => $status,
            'status_label' => $status,
        ], $overrides));
    }

    public function test_overview_returns_period_metrics_sla_watchlist_and_activity_feed(): void
    {
        $overdue = $this->makeComplaint('ADU-TEST-0001', 'in_progress');
        $overdue->forceFill(['created_at' => now()->subHours(5)])->save();

        $onTrack = $this->makeComplaint('ADU-TEST-0002', 'in_progress');
        $resolved = $this->makeComplaint('ADU-TEST-0003', 'resolved');
        $this->makeComplaint('ADU-TEST-0004', 'pending');

        ComplaintResponse::create([
            'complaint_id' => $overdue->id,
            'actor_name' => 'Admin Pusat',
            'message' => 'Diverifikasi dan didisposisi.',
            'status_after' => 'verified',
        ]);

        $citizen = User::factory()->create(['role' => 'citizen']);
        ComplaintRating::create([
            'complaint_id' => $resolved->id,
            'user_id' => $citizen->id,
            'stars' => 5,
            'review' => 'Cepat sekali.',
        ]);

        $response = $this->getJson('/api/v1/admin/analytics/overview?period=monthly')->assertOk();

        $response->assertJsonPath('data.summary.total', 4)
            ->assertJsonPath('data.summary.pending', 1)
            ->assertJsonPath('data.summary.in_progress', 2)
            ->assertJsonPath('data.periods.monthly.metrics.total', 4)
            ->assertJsonPath('data.periods.monthly.metrics.resolved', 1)
            ->assertJsonPath('data.periods.monthly.metrics.satisfaction', '100%')
            ->assertJsonCount(12, 'data.periods.monthly.chartData')
            ->assertJsonMissingPath('data.periods.weekly');

        // Hanya tiket overdue yang masuk watchlist; tiket on-track tidak
        $response->assertJsonPath('data.sla_watchlist.overdue_count', 1)
            ->assertJsonCount(1, 'data.sla_watchlist.items')
            ->assertJsonPath('data.sla_watchlist.items.0.ticket_code', 'ADU-TEST-0001')
            ->assertJsonPath('data.sla_watchlist.items.0.level', 'overdue')
            ->assertJsonPath('data.sla_watchlist.monitored_count', 2);

        $types = collect($response->json('data.activity_feed'))->pluck('type')->all();
        $this->assertContains('verified', $types);
        $this->assertContains('rating', $types);

        // Tanpa parameter period -> ketiga periode dikembalikan
        $this->getJson('/api/v1/admin/analytics/overview')
            ->assertOk()
            ->assertJsonCount(7, 'data.periods.weekly.chartData')
            ->assertJsonCount(10, 'data.periods.yearly.chartData');
    }

    public function test_sla_watchlist_is_empty_when_all_tickets_are_on_track(): void
    {
        $this->makeComplaint('ADU-TEST-0010', 'in_progress');

        $this->getJson('/api/v1/admin/analytics/overview?period=weekly')
            ->assertOk()
            ->assertJsonCount(0, 'data.sla_watchlist.items')
            ->assertJsonPath('data.sla_watchlist.overdue_count', 0);
    }
}

<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Complaint;
use App\Models\ComplaintRating;
use App\Models\Department;
use App\Models\District;
use App\Models\RegionCluster;
use App\Models\User;
use App\Models\Village;
use Database\Seeders\RegionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminMasterDataIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_department_master_data_returns_detailed_metrics_and_syncs_with_opd_analytics(): void

    {
        $createRes = $this->postJson('/api/v1/admin/departments', [
            'name' => 'Badan Penanggulangan Bencana Daerah',
            'code' => 'BPBD',
            'head_officer' => 'Ir. Rahmat Hidayat',
            'office_address' => 'Jl. Prabu Gajah Agung No. 15',
            'service_area' => '26 Kecamatan Kab. Sumedang',
            'contact_phone' => '0811-2345-678',
            'contact_email' => 'pusdalops@bpbd.go.id',
            'sla_target_hours' => 2,
            'status' => 'active',
        ])->assertCreated();

        $deptId = $createRes->json('data.id');

        $category = Category::create([
            'name' => 'Bencana Alam',
            'slug' => 'bencana-alam',
            'default_department_id' => $deptId,
            'is_disaster' => true,
            'sla_hours' => 2,
            'priority_level' => 'critical',
        ]);

        User::factory()->create([
            'role' => 'officer',
            'department_id' => $deptId,
            'status' => 'active',
            'position' => 'Komandan TRC',
        ]);

        Complaint::create([
            'ticket_code' => 'ADU-202611-8001',
            'category_id' => $category->id,
            'department_id' => $deptId,
            'title' => 'Longsor jalur barat',
            'description' => 'Material tanah menutup jalan.',
            'incident_date' => now()->toDateString(),
            'location_name' => 'Jatinangor, Sumedang',
            'privacy' => 'public',
            'status' => 'resolved',
            'status_label' => 'Tuntas Ditangani',
        ]);

        $this->getJson('/api/v1/admin/departments')
            ->assertOk()
            ->assertJsonPath('data.0.sla_target_hours', 2)
            ->assertJsonPath('data.0.officers_count', 1)
            ->assertJsonPath('data.0.categories_count', 1)
            ->assertJsonPath('data.0.resolved_cases', 1)
            ->assertJsonPath('data.0.completion_rate', 100);

        $this->getJson('/api/v1/admin/analytics/opd')
            ->assertOk()
            ->assertJsonPath('data.departments.0.head', 'Ir. Rahmat Hidayat')
            ->assertJsonPath('data.departments.0.phone', '0811-2345-678')
            ->assertJsonPath('data.departments.0.target_sla', '2 Jam')
            ->assertJsonPath('data.departments.0.officers_count', 1);
    }

    public function test_category_master_data_persists_sla_priority_and_returns_csat_summary(): void
    {
        $dept = Department::create([
            'name' => 'Dinas PUPR',
            'code' => 'PUPR',
            'status' => 'active',
        ]);

        $res = $this->postJson('/api/v1/admin/categories', [
            'name' => 'Jalan & Jembatan',
            'slug' => 'jalan-jembatan',
            'default_department' => 'PUPR',
            'is_disaster' => false,
            'sla_hours' => 12,
            'priority_level' => 'high',
            'description' => 'Perbaikan jalan rusak dan jembatan desa.',
        ])->assertCreated();

        $catId = $res->json('data.id');
        $citizen = User::factory()->create(['role' => 'citizen']);

        $complaint = Complaint::create([
            'ticket_code' => 'ADU-202611-8002',
            'user_id' => $citizen->id,
            'category_id' => $catId,
            'department_id' => $dept->id,
            'title' => 'Jembatan retak',
            'description' => 'Pondasi jembatan mulai tergerus.',
            'incident_date' => now()->toDateString(),
            'location_name' => 'Tanjungsari',
            'privacy' => 'public',
            'status' => 'resolved',
            'status_label' => 'Tuntas Ditangani',
        ]);

        ComplaintRating::create([
            'complaint_id' => $complaint->id,
            'user_id' => $citizen->id,
            'stars' => 5,
            'review' => 'Bagus dan cepat.',
        ]);

        $this->getJson('/api/v1/admin/categories')
            ->assertOk()
            ->assertJsonPath('data.0.sla_hours', 12)
            ->assertJsonPath('data.0.priority_level', 'high')
            ->assertJsonPath('data.0.default_department_name', 'Dinas PUPR')
            ->assertJsonPath('data.0.resolved_reports', 1)
            ->assertJsonPath('data.0.avg_rating', 5);

        $this->getJson('/api/v1/admin/analytics/csat')
            ->assertOk()
            ->assertJsonPath('data.category_stats.0.time', '12 Jam');
    }

    public function test_user_status_and_position_persist_and_inactive_user_cannot_login(): void
    {
        $user = User::factory()->create([
            'email' => 'petugas.uji@sipemas.go.id',
            'password' => Hash::make('rahasia123'),
            'role' => 'officer',
            'status' => 'active',
        ]);
        $user->createToken('active-session');

        $this->putJson("/api/v1/admin/users/{$user->id}", [
            'status' => 'inactive',
            'position' => 'Pengawas Lapangan',
        ])->assertOk()
            ->assertJsonPath('data.status', 'inactive')
            ->assertJsonPath('data.position', 'Pengawas Lapangan');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'status' => 'inactive',
            'position' => 'Pengawas Lapangan',
        ]);
        $this->assertDatabaseCount('personal_access_tokens', 0);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'petugas.uji@sipemas.go.id',
            'password' => 'rahasia123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_region_hierarchy_crud_bulk_assign_safeguards_and_analytics_sync(): void
    {
        // 1. Create two clusters
        $clusterA = $this->postJson('/api/v1/admin/region-clusters', [
            'name' => 'Wilayah Barat',
            'subtitle' => 'Pendidikan & Jalur Cadas Pangeran',
            'color' => '#3b82f6',
            'is_active' => true,
        ])->assertCreated()->json('data');

        $clusterB = $this->postJson('/api/v1/admin/region-clusters', [
            'name' => 'Sumedang Kota',
            'subtitle' => 'Pusat Pemerintahan',
            'color' => '#0ea5e9',
            'is_active' => true,
        ])->assertCreated()->json('data');

        // 2. Create district under Cluster A with centroid
        $district = $this->postJson('/api/v1/admin/districts', [
            'region_cluster_id' => $clusterA['id'],
            'kemendagri_code' => '32.11.15',
            'name' => 'Jatinangor',
            'latitude' => -6.9311,
            'longitude' => 107.7725,
            'is_active' => true,
        ])->assertCreated()->json('data');

        // 3. Create village under District
        $village = $this->postJson('/api/v1/admin/villages', [
            'district_id' => $district['id'],
            'kemendagri_code' => '32.11.15.2001',
            'name' => 'Cikeruh',
            'type' => 'Desa',
            'postal_code' => '45363',
            'is_active' => true,
        ])->assertCreated()->json('data');

        // 4. Safeguard: Cluster A cannot be deleted while it still has Jatinangor
        $this->deleteJson("/api/v1/admin/region-clusters/{$clusterA['id']}")
            ->assertUnprocessable()
            ->assertJsonPath('safeguard', true);

        // 5. Bulk Assign Jatinangor from Cluster A -> Cluster B
        $this->putJson("/api/v1/admin/region-clusters/{$clusterB['id']}", [
            'district_ids' => [$district['id']],
        ])->assertOk()
            ->assertJsonPath('data.districts_count', 1);

        $this->assertDatabaseHas('districts', [
            'id' => $district['id'],
            'region_cluster_id' => $clusterB['id'],
        ]);

        // Now Cluster A has 0 districts -> can be soft-deleted
        $this->deleteJson("/api/v1/admin/region-clusters/{$clusterA['id']}")
            ->assertOk()
            ->assertJsonPath('success', true);
        $this->assertSoftDeleted('region_clusters', ['id' => $clusterA['id']]);

        // 6. Citizen submits complaint with district_id & village_id WITHOUT GPS (uses district centroid fallback)
        $category = Category::create([
            'name' => 'Drainase',
            'slug' => 'drainase',
            'is_disaster' => false,
        ]);
        $citizen = User::factory()->create(['role' => 'citizen', 'status' => 'active']);
        Sanctum::actingAs($citizen);

        $this->postJson('/api/v1/complaints', [
            'title' => 'Saluran air tersumbat di Cikeruh',
            'category_id' => $category->id,
            'description' => 'Air meluap ke jalan raya.',
            'incident_date' => now()->toDateString(),
            'district_id' => $district['id'],
            'village_id' => $village['id'],
            'location_name' => 'Jl. Raya Cikeruh RT 02',
            'reporter_phone' => '081234567890',
            'privacy' => 'public',
        ])->assertCreated();

        $complaint = Complaint::firstOrFail();
        $this->assertSame($district['id'], $complaint->district_id);
        $this->assertSame($village['id'], $complaint->village_id);
        $this->assertEqualsWithDelta(-6.9311, $complaint->latitude, 0.0001);
        $this->assertEqualsWithDelta(107.7725, $complaint->longitude, 0.0001);

        // 7. Safeguard: District & Village with complaints cannot be deleted
        $this->deleteJson("/api/v1/admin/districts/{$district['id']}")
            ->assertUnprocessable()
            ->assertJsonPath('safeguard', true);

        $this->deleteJson("/api/v1/admin/villages/{$village['id']}")
            ->assertUnprocessable()
            ->assertJsonPath('safeguard', true);

        // 8. Sebaran Wilayah Analytics reflects Cluster B & Jatinangor complaint
        $this->getJson('/api/v1/admin/analytics/regions')
            ->assertOk()
            ->assertJsonPath('data.clusters.0.name', 'Sumedang Kota')
            ->assertJsonPath('data.clusters.0.total', 1)
            ->assertJsonPath('data.clusters.0.topDistricts.0', 'Jatinangor');

        // 9. Public dropdown endpoints return active district & village
        $this->getJson('/api/v1/public/districts')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Jatinangor');

        $this->getJson("/api/v1/public/districts/{$district['id']}/villages")
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Cikeruh');
    }

    public function test_region_seeder_populates_exact_sumedang_hierarchy(): void
    {
        $this->seed(RegionSeeder::class);

        $this->assertSame(5, RegionCluster::count());
        $this->assertSame(26, District::count());
        $this->assertSame(277, Village::count());
        $this->assertSame(270, Village::where('type', 'Desa')->count());
        $this->assertSame(7, Village::where('type', 'Kelurahan')->count());

        $this->getJson('/api/v1/admin/regions/summary')
            ->assertOk()
            ->assertJsonPath('data.clusters_count', 5)
            ->assertJsonPath('data.districts_count', 26)
            ->assertJsonPath('data.villages_count', 277);
    }
}

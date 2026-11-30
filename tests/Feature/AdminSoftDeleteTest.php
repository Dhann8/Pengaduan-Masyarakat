<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Complaint;
use App\Models\ComplaintRating;
use App\Models\Department;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminSoftDeleteTest extends TestCase
{
    use RefreshDatabase;

    private function createComplaintWithRelations(): array
    {
        $department = Department::create([
            'name' => 'Dinas Pekerjaan Umum dan Tata Ruang',
            'code' => 'PUPR',
            'status' => 'active',
        ]);

        $category = Category::create([
            'name' => 'Infrastruktur Jalan',
            'slug' => 'infrastruktur-jalan',
            'default_department_id' => $department->id,
            'is_disaster' => false,
            'is_active' => true,
        ]);

        $citizen = User::factory()->create([
            'role' => 'citizen',
            'email' => 'warga.softdelete@example.com',
        ]);

        $complaint = Complaint::create([
            'ticket_code' => 'ADU-202611-9001',
            'user_id' => $citizen->id,
            'category_id' => $category->id,
            'department_id' => $department->id,
            'title' => 'Jalan rusak parah dekat pasar',
            'description' => 'Permukaan aspal rusak dan berlubang.',
            'incident_date' => now()->toDateString(),
            'location_name' => 'Jl. Mayor Abdurahman, Sumedang',
            'privacy' => 'public',
            'author_display' => $citizen->name,
            'status' => 'pending',
            'status_label' => 'Menunggu Verifikasi',
        ]);

        return [$complaint, $department, $category, $citizen];
    }

    public function test_deleting_complaint_performs_soft_delete_and_excludes_from_active_queries(): void
    {
        [$complaint, , , $citizen] = $this->createComplaintWithRelations();

        ComplaintRating::create([
            'complaint_id' => $complaint->id,
            'user_id' => $citizen->id,
            'stars' => 5,
            'review' => 'Sangat cepat.',
        ]);

        $this->deleteJson("/api/v1/admin/complaints/{$complaint->ticket_code}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertSoftDeleted('complaints', ['id' => $complaint->id]);
        $this->assertNull(Complaint::find($complaint->id));
        $this->assertNotNull(Complaint::withTrashed()->find($complaint->id));

        $this->getJson('/api/v1/admin/complaints?per_page=all')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson('/api/v1/admin/analytics/csat')
            ->assertOk()
            ->assertJsonPath('data.total_reviews', 0);
    }

    public function test_deleting_department_performs_soft_delete_and_preserves_complaint_history(): void
    {
        [$complaint, $department] = $this->createComplaintWithRelations();

        $this->deleteJson("/api/v1/admin/departments/{$department->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertSoftDeleted('departments', ['id' => $department->id]);
        $this->assertNull(Department::find($department->id));

        $this->getJson('/api/v1/admin/departments')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $freshComplaint = Complaint::with('department')->find($complaint->id);
        $this->assertNotNull($freshComplaint->department);
        $this->assertSame('PUPR', $freshComplaint->department->code);
    }

    public function test_deleting_category_performs_soft_delete_without_cascading_complaints(): void
    {
        [$complaint, , $category] = $this->createComplaintWithRelations();

        $this->deleteJson("/api/v1/admin/categories/{$category->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertSoftDeleted('categories', ['id' => $category->id]);
        $this->assertDatabaseHas('complaints', ['id' => $complaint->id, 'deleted_at' => null]);

        $freshComplaint = Complaint::with('category')->find($complaint->id);
        $this->assertNotNull($freshComplaint->category);
        $this->assertSame('infrastruktur-jalan', $freshComplaint->category->slug);
    }

    public function test_deleting_user_performs_soft_delete_and_revokes_tokens(): void
    {
        [$complaint, , , $citizen] = $this->createComplaintWithRelations();
        $citizen->createToken('citizen-token');

        $this->assertDatabaseCount('personal_access_tokens', 1);

        $this->deleteJson("/api/v1/admin/users/{$citizen->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertSoftDeleted('users', ['id' => $citizen->id]);
        $this->assertDatabaseCount('personal_access_tokens', 0);

        $freshComplaint = Complaint::with('user')->find($complaint->id);
        $this->assertNotNull($freshComplaint->user);
        $this->assertSame('warga.softdelete@example.com', $freshComplaint->user->email);
    }

    public function test_deleting_single_notification_and_clearing_all_perform_soft_deletes(): void
    {
        $first = Notification::create([
            'title' => 'Aduan Baru 1',
            'message' => 'Laporan pertama masuk.',
            'type' => 'verify',
            'category' => 'Verifikasi Admin',
            'is_read' => false,
        ]);

        $second = Notification::create([
            'title' => 'Aduan Baru 2',
            'message' => 'Laporan kedua masuk.',
            'type' => 'emergency',
            'category' => 'Siaga Darurat',
            'is_read' => false,
        ]);

        $this->deleteJson("/api/v1/admin/notifications/{$first->id}")
            ->assertOk()
            ->assertJsonPath('unread_count', 1);

        $this->assertSoftDeleted('notifications', ['id' => $first->id]);
        $this->assertDatabaseHas('notifications', ['id' => $second->id, 'deleted_at' => null]);

        $this->deleteJson('/api/v1/admin/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 0);

        $this->assertSoftDeleted('notifications', ['id' => $second->id]);
        $this->assertSame(0, Notification::count());
        $this->assertSame(2, Notification::withTrashed()->count());
    }

    public function test_master_data_endpoints_include_created_at_and_updated_at(): void
    {
        $this->createComplaintWithRelations();

        $this->getJson('/api/v1/admin/departments')
            ->assertOk()
            ->assertJsonStructure(['data' => [['id', 'code', 'name', 'created_at', 'updated_at']]]);

        $this->getJson('/api/v1/admin/categories')
            ->assertOk()
            ->assertJsonStructure(['data' => [['id', 'slug', 'name', 'created_at', 'updated_at']]]);

        $this->getJson('/api/v1/admin/users')
            ->assertOk()
            ->assertJsonStructure(['data' => [['id', 'email', 'name', 'created_at', 'updated_at']]]);
    }
}

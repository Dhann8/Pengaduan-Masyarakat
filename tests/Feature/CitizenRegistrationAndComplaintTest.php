<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class CitizenRegistrationAndComplaintTest extends TestCase
{
    use RefreshDatabase;

    private function validRegistrationPayload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Siti Aminah',
            'email' => 'siti@example.com',
            'phone' => '081234567890',
            'nik' => '3211014501900001',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ], $overrides);
    }

    private function validComplaintPayload(): array
    {
        return [
            'title' => 'Jalan berlubang di depan sekolah',
            'description' => 'Lubang besar membahayakan pengendara.',
            'incident_date' => now()->toDateString(),
            'location_name' => 'Jl. Prabu Geusan Ulun',
            'latitude' => -6.8571,
            'longitude' => 107.9206,
            'reporter_phone' => '081234567890',
            'privacy' => 'public',
        ];
    }

    public function test_citizen_can_register_with_complete_and_valid_identity(): void
    {
        $response = $this->postJson('/api/v1/auth/register', $this->validRegistrationPayload());

        $response->assertCreated()->assertJsonPath('data.user.role', 'citizen');
        $this->assertNotEmpty($response->json('data.token'));
        $this->assertDatabaseHas('users', [
            'email' => 'siti@example.com',
            'nik' => '3211014501900001',
            'phone' => '6281234567890',
        ]);
    }

    #[DataProvider('invalidRegistrationProvider')]
    public function test_registration_rejects_invalid_identity(array $overrides, string $invalidField): void
    {
        $this->postJson('/api/v1/auth/register', $this->validRegistrationPayload($overrides))
            ->assertUnprocessable()
            ->assertJsonValidationErrors($invalidField);

        $this->assertDatabaseCount('users', 0);
    }

    public static function invalidRegistrationProvider(): array
    {
        return [
            'missing name' => [['name' => ''], 'name'],
            'missing email' => [['email' => ''], 'email'],
            'missing phone' => [['phone' => ''], 'phone'],
            'non mobile phone' => [['phone' => '0221234567'], 'phone'],
            'missing nik' => [['nik' => ''], 'nik'],
            'nik too short' => [['nik' => '321101450190'], 'nik'],
            'nik unknown province' => [['nik' => '9911014501900001'], 'nik'],
            'nik invalid birth date' => [['nik' => '3211013213900001'], 'nik'],
            'nik zero serial number' => [['nik' => '3211014501900000'], 'nik'],
        ];
    }

    public function test_registration_rejects_duplicate_nik_and_phone(): void
    {
        User::factory()->create(['nik' => '3211014501900001', 'phone' => '6281234567890']);

        $this->postJson('/api/v1/auth/register', $this->validRegistrationPayload())
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nik', 'phone']);
    }

    public function test_guest_cannot_submit_complaint(): void
    {
        $this->postJson('/api/v1/complaints', $this->validComplaintPayload())
            ->assertUnauthorized();

        $this->assertDatabaseCount('complaints', 0);
    }

    public function test_logged_in_citizen_can_submit_complaint(): void
    {
        Category::create(['name' => 'Infrastruktur', 'slug' => 'infrastruktur']);
        $citizen = User::factory()->create(['role' => 'citizen']);
        Sanctum::actingAs($citizen);

        $this->postJson('/api/v1/complaints', $this->validComplaintPayload())
            ->assertCreated();

        $this->assertDatabaseHas('complaints', [
            'user_id' => $citizen->id,
            'title' => 'Jalan berlubang di depan sekolah',
        ]);
    }
}

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Departments / OPD
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('code', 50)->unique();
            $table->text('description')->nullable();
            $table->string('contact_phone', 50)->nullable();
            $table->string('contact_email', 100)->nullable();
            $table->string('head_officer')->nullable();
            $table->string('status', 20)->default('active');
            $table->timestamps();
        });

        // 2. Categories
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('default_department_id')->nullable()->constrained('departments')->nullOnDelete();
            $table->string('name', 100);
            $table->string('slug', 120)->unique();
            $table->string('icon', 100)->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_disaster')->default(false);
            $table->boolean('is_active')->default(true);
            $table->string('color', 30)->default('teal');
            $table->timestamps();
        });

        // 3. Add extra columns to users table
        Schema::table('users', function (Blueprint $table) {
            $table->string('nik', 16)->nullable()->unique()->after('id');
            $table->string('phone', 20)->nullable()->after('email');
            $table->enum('role', ['admin', 'officer', 'citizen'])->default('citizen')->after('password');
            $table->foreignId('department_id')->nullable()->after('role')->constrained('departments')->nullOnDelete();
            $table->string('avatar_url')->nullable()->after('department_id');
        });

        // 4. Complaints
        Schema::create('complaints', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_code', 30)->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('category_id')->constrained('categories')->cascadeOnDelete();
            $table->foreignId('department_id')->nullable()->constrained('departments')->nullOnDelete();
            $table->string('title');
            $table->text('description');
            $table->date('incident_date');
            $table->text('location_name');
            $table->string('province')->nullable();
            $table->string('region', 50)->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->enum('privacy', ['public', 'anonymous', 'secret'])->default('public');
            $table->string('author_display')->default('Warga Peduli');
            $table->enum('status', ['pending', 'verified', 'in_progress', 'resolved', 'rejected', 'closed'])->default('pending');
            $table->string('status_label')->default('Menunggu Verifikasi');
            $table->boolean('is_emergency')->default(false);
            $table->unsignedInteger('support_count')->default(0);
            $table->text('rejection_reason')->nullable();
            $table->string('thumbnail')->nullable();
            $table->string('before_image')->nullable();
            $table->string('after_image')->nullable();
            $table->timestamps();
        });

        // 5. Attachments
        Schema::create('complaint_attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('complaint_id')->constrained('complaints')->cascadeOnDelete();
            $table->string('file_path');
            $table->string('file_name');
            $table->string('file_type', 50)->default('image');
            $table->unsignedInteger('file_size')->default(0);
            $table->timestamps();
        });

        // 6. Responses / Progression Timeline
        Schema::create('complaint_responses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('complaint_id')->constrained('complaints')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name')->nullable();
            $table->text('message');
            $table->string('status_after', 50)->nullable();
            $table->string('proof_image_path')->nullable();
            $table->boolean('is_internal')->default(false);
            $table->timestamps();
        });

        // 7. Supports / Upvotes
        Schema::create('complaint_supports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('complaint_id')->constrained('complaints')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();

            $table->unique(['complaint_id', 'ip_address']);
        });

        // 8. Ratings
        Schema::create('complaint_ratings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('complaint_id')->unique()->constrained('complaints')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedTinyInteger('stars')->default(5);
            $table->text('review')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('complaint_ratings');
        Schema::dropIfExists('complaint_supports');
        Schema::dropIfExists('complaint_responses');
        Schema::dropIfExists('complaint_attachments');
        Schema::dropIfExists('complaints');

        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['department_id']);
            $table->dropColumn(['nik', 'phone', 'role', 'department_id', 'avatar_url']);
        });

        Schema::dropIfExists('categories');
        Schema::dropIfExists('departments');
    }
};

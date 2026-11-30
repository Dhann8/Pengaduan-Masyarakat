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
        // 1. Master Tabel Tingkat Kedaruratan & Target SLA
        if (! Schema::hasTable('urgency_levels')) {
            Schema::create('urgency_levels', function (Blueprint $table) {
                $table->id();
                $table->string('code', 30)->unique(); // emergency, high, medium, low
                $table->string('name', 120);
                $table->unsignedSmallInteger('max_response_hours');
                $table->unsignedSmallInteger('max_resolution_hours');
                $table->string('badge_color', 20)->default('blue'); // red, amber, blue, slate
                $table->unsignedTinyInteger('sort_order')->default(0);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        // 2. Pengaturan Global SLA (misal: target respon awal 4.0 Jam)
        if (! Schema::hasTable('sla_settings')) {
            Schema::create('sla_settings', function (Blueprint $table) {
                $table->id();
                $table->string('key', 80)->unique();
                $table->string('value', 100);
                $table->string('unit', 30)->nullable();
                $table->string('label', 150);
                $table->text('description')->nullable();
                $table->timestamps();
            });
        }

        // 3. Relasi default_urgency_id pada tabel categories
        // (default_department_id ke departments.id sudah tersedia pada migrasi awal)
        Schema::table('categories', function (Blueprint $table) {
            if (! Schema::hasColumn('categories', 'default_urgency_id')) {
                $table->foreignId('default_urgency_id')
                    ->nullable()
                    ->after('default_department_id')
                    ->constrained('urgency_levels')
                    ->nullOnDelete();
            }
        });

        // 4. Lengkapi urgency_id & timestamp tahapan SLA pada tabel complaints
        Schema::table('complaints', function (Blueprint $table) {
            if (! Schema::hasColumn('complaints', 'urgency_id')) {
                $table->foreignId('urgency_id')
                    ->nullable()
                    ->after('department_id')
                    ->constrained('urgency_levels')
                    ->nullOnDelete();
            }
            if (! Schema::hasColumn('complaints', 'verified_at')) {
                $table->timestamp('verified_at')->nullable()->after('after_image');
            }
            if (! Schema::hasColumn('complaints', 'dispatched_at')) {
                $table->timestamp('dispatched_at')->nullable()->after('verified_at');
            }
            if (! Schema::hasColumn('complaints', 'in_progress_at')) {
                $table->timestamp('in_progress_at')->nullable()->after('dispatched_at');
            }
            if (! Schema::hasColumn('complaints', 'resolved_at')) {
                $table->timestamp('resolved_at')->nullable()->after('in_progress_at');
            }
            if (! Schema::hasColumn('complaints', 'sla_deadline_at')) {
                $table->timestamp('sla_deadline_at')->nullable()->after('resolved_at');
            }

            $table->index(['status', 'sla_deadline_at'], 'complaints_status_sla_deadline_idx');
            $table->index(['urgency_id', 'created_at'], 'complaints_urgency_created_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('complaints', function (Blueprint $table) {
            $table->dropIndex('complaints_status_sla_deadline_idx');
            $table->dropIndex('complaints_urgency_created_idx');

            if (Schema::hasColumn('complaints', 'urgency_id')) {
                $table->dropForeign(['urgency_id']);
            }

            $columns = array_filter([
                'urgency_id',
                'verified_at',
                'dispatched_at',
                'in_progress_at',
                'resolved_at',
                'sla_deadline_at',
            ], fn ($col) => Schema::hasColumn('complaints', $col));

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });

        Schema::table('categories', function (Blueprint $table) {
            if (Schema::hasColumn('categories', 'default_urgency_id')) {
                $table->dropForeign(['default_urgency_id']);
                $table->dropColumn('default_urgency_id');
            }
        });

        Schema::dropIfExists('sla_settings');
        Schema::dropIfExists('urgency_levels');
    }
};

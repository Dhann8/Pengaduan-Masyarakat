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
        // 1. Enrich Departments (OPD) with SLA target, office address & service area
        Schema::table('departments', function (Blueprint $table) {
            if (! Schema::hasColumn('departments', 'sla_target_hours')) {
                $table->unsignedSmallInteger('sla_target_hours')->default(24)->after('status');
            }
            if (! Schema::hasColumn('departments', 'office_address')) {
                $table->string('office_address')->nullable()->after('head_officer');
            }
            if (! Schema::hasColumn('departments', 'service_area')) {
                $table->string('service_area', 120)->default('Kabupaten Sumedang')->after('office_address');
            }
        });

        // 2. Enrich Categories with SLA hours & default priority level
        Schema::table('categories', function (Blueprint $table) {
            if (! Schema::hasColumn('categories', 'sla_hours')) {
                $table->unsignedSmallInteger('sla_hours')->default(24)->after('is_disaster');
            }
            if (! Schema::hasColumn('categories', 'priority_level')) {
                $table->string('priority_level', 20)->default('medium')->after('sla_hours');
            }
        });

        // 3. Enrich Users with persisted account status & position/unit
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'status')) {
                $table->string('status', 20)->default('active')->after('role');
            }
            if (! Schema::hasColumn('users', 'position')) {
                $table->string('position', 100)->nullable()->after('status');
            }
        });

        // 4. Create Master Wilayah & Kecamatan (Regions)
        if (! Schema::hasTable('regions')) {
            Schema::create('regions', function (Blueprint $table) {
                $table->id();
                $table->string('code', 30)->unique();
                $table->string('name', 100);
                $table->string('cluster_key', 30)->default('kota');
                $table->string('cluster_name', 150)->default('Sumedang Kota (Pusat Pemerintahan & Perkotaan)');
                $table->string('color', 20)->default('#0ea5e9');
                $table->string('coordinator_name', 120)->nullable();
                $table->string('coordinator_phone', 30)->nullable();
                $table->string('postal_code', 10)->nullable();
                $table->unsignedSmallInteger('villages_count')->default(0);
                $table->boolean('is_disaster_prone')->default(false);
                $table->string('status', 20)->default('active');
                $table->text('notes')->nullable();
                $table->timestamps();
                $table->softDeletes();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('regions');

        Schema::table('users', function (Blueprint $table) {
            $columns = array_filter(['status', 'position'], fn ($col) => Schema::hasColumn('users', $col));
            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });

        Schema::table('categories', function (Blueprint $table) {
            $columns = array_filter(['sla_hours', 'priority_level'], fn ($col) => Schema::hasColumn('categories', $col));
            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });

        Schema::table('departments', function (Blueprint $table) {
            $columns = array_filter(['sla_target_hours', 'office_address', 'service_area'], fn ($col) => Schema::hasColumn('departments', $col));
            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }
};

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
        if (! Schema::hasTable('region_clusters')) {
            Schema::create('region_clusters', function (Blueprint $table) {
                $table->id();
                $table->string('slug', 60)->unique();
                $table->string('name', 120);
                $table->string('subtitle', 255)->nullable();
                $table->string('color', 20)->default('#0ea5e9');
                $table->boolean('is_active')->default(true);
                $table->timestamps();
                $table->softDeletes();
            });
        }

        if (! Schema::hasTable('districts')) {
            Schema::create('districts', function (Blueprint $table) {
                $table->id();
                $table->foreignId('region_cluster_id')->constrained('region_clusters')->restrictOnDelete();
                $table->string('kemendagri_code', 20)->unique();
                $table->string('name', 100);
                $table->decimal('latitude', 10, 7)->nullable();
                $table->decimal('longitude', 10, 7)->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
                $table->softDeletes();

                $table->index(['region_cluster_id', 'is_active']);
                $table->index('name');
            });
        }

        if (! Schema::hasTable('villages')) {
            Schema::create('villages', function (Blueprint $table) {
                $table->id();
                $table->foreignId('district_id')->constrained('districts')->restrictOnDelete();
                $table->string('kemendagri_code', 25)->unique();
                $table->string('name', 120);
                $table->string('type', 20)->default('Desa'); // Desa | Kelurahan
                $table->string('postal_code', 10)->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
                $table->softDeletes();

                $table->index(['district_id', 'is_active']);
                $table->index('name');
            });
        }

        Schema::table('complaints', function (Blueprint $table) {
            if (! Schema::hasColumn('complaints', 'district_id')) {
                $table->foreignId('district_id')->nullable()->after('region')->constrained('districts')->nullOnDelete();
            }
            if (! Schema::hasColumn('complaints', 'village_id')) {
                $table->foreignId('village_id')->nullable()->after('district_id')->constrained('villages')->nullOnDelete();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('complaints', function (Blueprint $table) {
            if (Schema::hasColumn('complaints', 'village_id')) {
                $table->dropConstrainedForeignId('village_id');
            }
            if (Schema::hasColumn('complaints', 'district_id')) {
                $table->dropConstrainedForeignId('district_id');
            }
        });

        Schema::dropIfExists('villages');
        Schema::dropIfExists('districts');
        Schema::dropIfExists('region_clusters');
    }
};

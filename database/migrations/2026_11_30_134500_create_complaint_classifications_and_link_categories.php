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
        // 1. Tabel Master Klasifikasi Laporan (Tab 2)
        if (! Schema::hasTable('complaint_classifications')) {
            Schema::create('complaint_classifications', function (Blueprint $table) {
                $table->id();
                $table->string('name', 120);
                $table->string('slug', 140)->unique();
                $table->boolean('is_emergency')->default(false);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        // 2. Pastikan urgency_levels memiliki kolom sla_hours (selaras dengan max_response_hours)
        Schema::table('urgency_levels', function (Blueprint $table) {
            if (! Schema::hasColumn('urgency_levels', 'sla_hours')) {
                $table->unsignedSmallInteger('sla_hours')->default(24)->after('name');
            }
        });

        // 3. Relasikan categories ke complaint_classifications (classification_id)
        Schema::table('categories', function (Blueprint $table) {
            if (! Schema::hasColumn('categories', 'classification_id')) {
                $table->foreignId('classification_id')
                    ->nullable()
                    ->after('default_department_id')
                    ->constrained('complaint_classifications')
                    ->nullOnDelete();
            }
        });

        // 4. Relasikan complaints ke rejection_reasons (opsional untuk pelacakan akurat Total Dipakai)
        Schema::table('complaints', function (Blueprint $table) {
            if (! Schema::hasColumn('complaints', 'rejection_reason_id')) {
                $table->foreignId('rejection_reason_id')
                    ->nullable()
                    ->after('rejection_reason')
                    ->constrained('rejection_reasons')
                    ->nullOnDelete();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('complaints', function (Blueprint $table) {
            if (Schema::hasColumn('complaints', 'rejection_reason_id')) {
                $table->dropForeign(['rejection_reason_id']);
                $table->dropColumn('rejection_reason_id');
            }
        });

        Schema::table('categories', function (Blueprint $table) {
            if (Schema::hasColumn('categories', 'classification_id')) {
                $table->dropForeign(['classification_id']);
                $table->dropColumn('classification_id');
            }
        });

        Schema::table('urgency_levels', function (Blueprint $table) {
            if (Schema::hasColumn('urgency_levels', 'sla_hours')) {
                $table->dropColumn('sla_hours');
            }
        });

        Schema::dropIfExists('complaint_classifications');
    }
};

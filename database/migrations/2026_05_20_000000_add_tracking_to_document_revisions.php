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
        Schema::table('document_revisions', function (Blueprint $table) {
            // Check if columns don't already exist
            if (!Schema::hasColumn('document_revisions', 'change_summary')) {
                $table->string('change_summary')->nullable()->after('content');
            }
            
            if (!Schema::hasColumn('document_revisions', 'character_count')) {
                $table->integer('character_count')->default(0)->after('change_summary');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('document_revisions', function (Blueprint $table) {
            $table->dropColumn(['change_summary', 'character_count']);
        });
    }
};

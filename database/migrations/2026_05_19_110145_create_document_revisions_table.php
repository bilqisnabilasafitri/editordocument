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
       Schema::create('document_revisions', function (Blueprint $table) {

    $table->id();

    $table->foreignId('document_id')
        ->constrained()
        ->onDelete('cascade');

    $table->string('editor_name');

    $table->longText('content');

    $table->string('change_summary')->nullable();

    $table->integer('character_count')->default(0);

    $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('document_revisions');
    }
};

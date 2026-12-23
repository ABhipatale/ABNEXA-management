<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('service_activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subscription_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->date('activity_date');
            $table->string('status', 20)->default('pending');   // pending | in_progress | completed
            $table->string('priority', 20)->default('medium');  // low | medium | high
            $table->decimal('amount', 12, 2)->nullable();
            $table->string('attachment_path')->nullable();
            $table->string('attachment_name')->nullable();
            $table->timestamps();

            $table->index(['client_id', 'activity_date']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_activities');
    }
};

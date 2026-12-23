<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_id')->constrained()->restrictOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->decimal('amount', 12, 2);
            $table->string('payment_type', 20)->default('recurring');     // recurring | one_time
            $table->string('billing_frequency', 20)->default('monthly');  // monthly|quarterly|yearly|one_time|custom
            $table->unsignedInteger('custom_interval_days')->nullable();
            $table->unsignedTinyInteger('anchor_day')->nullable();        // day-of-month used for monthly/quarterly billing
            $table->date('next_due_date')->nullable();
            $table->string('status', 20)->default('active');              // active|paused|expired|cancelled|completed
            $table->string('payment_method_pref', 20)->default('offline'); // online | offline
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'next_due_date']);
            $table->index('end_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subscriptions');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('payment_reminders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained()->cascadeOnDelete();
            $table->string('stage', 20);                         // before_8 | before_3 | due | overdue
            $table->date('remind_on');
            $table->string('status', 20)->default('pending');    // pending | sent | completed | disabled
            $table->timestamp('sent_at')->nullable();
            $table->unsignedInteger('send_count')->default(0);
            $table->timestamps();

            $table->index(['status', 'remind_on']);
            $table->index(['payment_id', 'stage']);
        });

        Schema::create('reminder_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_reminder_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('payment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('channel', 20);
            $table->string('recipient', 30);
            $table->text('message');
            $table->string('status', 20);                        // sent | failed | simulated
            $table->text('response')->nullable();
            $table->timestamp('sent_at')->useCurrent();
            $table->timestamps();

            $table->index('payment_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reminder_logs');
        Schema::dropIfExists('payment_reminders');
    }
};

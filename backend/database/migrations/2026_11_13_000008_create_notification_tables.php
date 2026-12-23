<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('notification_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('owner_mobile', 20)->nullable();
            $table->string('notify_time', 5)->default('09:00');
            $table->boolean('reminders_enabled')->default(true);
            $table->boolean('weekly_enabled')->default(true);
            $table->boolean('monthly_enabled')->default(true);
            $table->string('channel', 20)->default('sms');        // sms | whatsapp
            $table->json('short_offsets')->nullable();            // monthly/quarterly/custom/one-time, days before due
            $table->json('yearly_offsets')->nullable();
            $table->unsignedSmallInteger('overdue_repeat_days')->default(2);
            $table->json('templates')->nullable();
            $table->timestamps();

            $table->unique('user_id');
        });

        Schema::create('notification_logs', function (Blueprint $table) {
            $table->id();
            $table->string('type', 30);   // payment_reminder|overdue_reminder|weekly_summary|monthly_summary|payment_received|service_expiry
            $table->string('title');
            $table->text('message');
            $table->string('channel', 20)->default('system');
            $table->string('recipient', 30)->nullable();
            $table->string('status', 20)->default('sent');
            $table->string('period_key', 40)->nullable();   // dedupe key for summaries / expiry notices
            $table->json('meta')->nullable();
            $table->boolean('is_read')->default(false);
            $table->timestamp('sent_at')->useCurrent();
            $table->timestamps();

            $table->index(['type', 'sent_at']);
            $table->index(['type', 'period_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_logs');
        Schema::dropIfExists('notification_settings');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * - Project instalments: a one-time project can be split into milestones (advance, delivery, go-live…),
 *   each becoming its own pending payment.
 * - Hosting / domain details: domain name, provider and your own cost, so profit can be shown.
 * - Daily morning SMS to the owner with who to follow up today.
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->json('milestones')->nullable()->after('anchor_day');
            $table->string('domain', 190)->nullable()->after('description');
            $table->string('provider', 120)->nullable()->after('domain');
            $table->decimal('cost_price', 12, 2)->nullable()->after('amount');
        });

        Schema::table('notification_settings', function (Blueprint $table) {
            $table->boolean('daily_enabled')->default(true)->after('reminders_enabled');
        });
    }

    public function down(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->dropColumn(['milestones', 'domain', 'provider', 'cost_price']);
        });
        Schema::table('notification_settings', function (Blueprint $table) {
            $table->dropColumn('daily_enabled');
        });
    }
};

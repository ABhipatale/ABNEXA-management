<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Partial payments: a part-payment is confirmed as its own paid row (with receipt) and the
 * remainder lives on as a pending "balance" row for the same due date. So one due date can
 * now hold several rows, and the (subscription_id, due_date) unique key has to go.
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // Plain index first: MySQL needs one on subscription_id for the foreign key.
            $table->index('subscription_id');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropUnique(['subscription_id', 'due_date']);
            $table->index(['subscription_id', 'due_date']);
            $table->boolean('is_partial')->default(false)->after('status');
            $table->foreignId('balance_of_id')->nullable()->after('is_partial')
                ->constrained('payments')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('balance_of_id');
            $table->dropColumn('is_partial');
            $table->dropIndex(['subscription_id', 'due_date']);
            $table->unique(['subscription_id', 'due_date']);
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex(['subscription_id']);
        });
    }
};

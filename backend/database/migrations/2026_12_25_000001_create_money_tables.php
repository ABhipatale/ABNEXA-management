<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Money beyond client billing: expenses / other income, the udhari (gave / got) ledger and the
 * cash + bank balance the owner counted. Plus two billing columns: the amount written off on a
 * payment, and the date a paused service was resumed (cycles missed while paused are not billed).
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->string('type', 10);                          // out (expense) | in (other income)
            $table->decimal('amount', 12, 2);
            $table->string('title', 200);
            $table->string('category', 60)->default('Other');
            $table->string('party', 150)->nullable();            // paid to / received from
            $table->foreignId('client_id')->nullable()->constrained()->nullOnDelete();
            $table->date('due_on')->nullable();
            $table->date('paid_on')->nullable();                 // null = a bill that is still to be paid
            $table->timestamp('recorded_at')->nullable();        // when it was marked paid
            $table->string('payment_mode', 30)->nullable();      // cash | upi | bank_transfer | other
            $table->string('repeats', 10)->default('none');      // none | monthly | yearly
            $table->unsignedTinyInteger('anchor_day')->nullable();
            $table->boolean('rolled')->default(false);           // the next repeat was already created
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['type', 'paid_on']);
            $table->index(['paid_on', 'due_on']);
            $table->index(['repeats', 'rolled']);
        });

        Schema::create('udhari_people', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('mobile', 20)->nullable();
            $table->date('settle_on')->nullable();               // promised date
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('name');
        });

        Schema::create('udhari_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('person_id')->constrained('udhari_people')->cascadeOnDelete();
            $table->string('type', 10);                          // gave | got
            $table->decimal('amount', 12, 2);
            $table->date('entry_date');
            $table->string('payment_mode', 30)->default('cash');
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->index(['person_id', 'entry_date']);
            $table->index('entry_date');
        });

        Schema::create('cash_balances', function (Blueprint $table) {
            $table->id();
            $table->decimal('cash', 14, 2)->default(0);
            $table->decimal('bank', 14, 2)->default(0);
            $table->date('counted_on');
            $table->timestamps();
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->decimal('waived_amount', 12, 2)->default(0)->after('amount');
        });

        Schema::table('subscriptions', function (Blueprint $table) {
            $table->date('resumed_on')->nullable()->after('next_due_date');
        });
    }

    public function down(): void
    {
        Schema::table('subscriptions', fn (Blueprint $table) => $table->dropColumn('resumed_on'));
        Schema::table('payments', fn (Blueprint $table) => $table->dropColumn('waived_amount'));
        Schema::dropIfExists('cash_balances');
        Schema::dropIfExists('udhari_entries');
        Schema::dropIfExists('udhari_people');
        Schema::dropIfExists('transactions');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('subscription_id')->constrained()->cascadeOnDelete();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount', 12, 2);
            $table->date('due_date');
            $table->string('period_label')->nullable();
            $table->string('status', 20)->default('pending');   // pending | paid | cancelled
            $table->date('paid_at')->nullable();
            $table->string('payment_method', 20)->nullable();   // online | offline
            $table->string('payment_mode', 30)->nullable();     // cash | upi | bank_transfer | other
            $table->string('reference')->nullable();
            $table->string('receipt_no', 30)->nullable()->unique();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['subscription_id', 'due_date']);
            $table->index(['status', 'due_date']);
            $table->index('paid_at');
            $table->index('client_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};

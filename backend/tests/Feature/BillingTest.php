<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Payment;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BillingTest extends TestCase
{
    use RefreshDatabase;

    private Client $client;

    private Service $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-04-20 10:00:00');
        Sanctum::actingAs(User::create(['name' => 'Owner', 'email' => 'o@example.com', 'mobile' => '9800000000', 'password' => 'secret123']));
        $this->client = Client::create(['name' => 'A', 'mobile' => '9800000001', 'registered_on' => '2026-01-01']);
        $this->service = Service::create(['name' => 'Hosting', 'default_amount' => 500]);
    }

    private function subscribe(array $extra = []): int
    {
        return $this->postJson('/api/subscriptions', $extra + [
            'client_id' => $this->client->id, 'service_id' => $this->service->id, 'title' => 'Hosting', 'amount' => 500,
            'billing_frequency' => 'monthly', 'start_date' => '2026-04-15', 'status' => 'active', 'payment_method_pref' => 'offline',
        ])->assertCreated()->json('id');
    }

    private function dues(): array
    {
        return collect($this->getJson('/api/dues')->assertOk()->json())->map(fn ($p) => [$p['due_date'], (float) $p['amount']])->all();
    }

    private function pay(int $id, array $extra = [])
    {
        return $this->postJson("/api/payments/$id/pay", $extra + ['paid_at' => today()->toDateString(), 'payment_method' => 'offline', 'payment_mode' => 'cash']);
    }

    public function test_every_missed_month_is_owed(): void
    {
        $this->subscribe();
        $this->travelTo('2026-07-01 10:00:00');
        $this->artisan('abnexa:run');

        $this->assertSame([['2026-04-15', 500.0], ['2026-05-15', 500.0], ['2026-06-15', 500.0]], $this->dues());
    }

    public function test_running_the_cycle_again_never_bills_twice(): void
    {
        $this->subscribe();
        $this->travelTo('2026-07-01 10:00:00');
        $this->artisan('abnexa:run');
        $this->artisan('abnexa:run');

        $this->assertCount(3, $this->dues());
    }

    public function test_a_deleted_bill_does_not_come_back(): void
    {
        $this->subscribe();
        $id = Payment::firstOrFail()->id;
        $this->deleteJson("/api/payments/$id")->assertNoContent();
        $this->artisan('abnexa:run');

        $this->assertNotContains('2026-04-15', array_column($this->dues(), 0));
    }

    public function test_settling_for_less_records_what_was_waived(): void
    {
        $this->subscribe();
        $this->pay(Payment::firstOrFail()->id, ['amount' => 400])->assertOk();

        $this->assertEquals(100, Payment::firstOrFail()->waived_amount);
    }

    public function test_paying_an_old_bill_keeps_the_later_ones(): void
    {
        $this->subscribe();
        $this->travelTo('2026-07-01 10:00:00');
        $this->artisan('abnexa:run');
        $this->pay(Payment::orderBy('due_date')->firstOrFail()->id)->assertOk();

        $this->assertSame(['2026-05-15', '2026-06-15'], array_column($this->dues(), 0));
        $this->assertSame('2026-06-15', $this->getJson('/api/subscriptions')->json('0.next_due_date'));
    }

    public function test_part_payment_keeps_the_balance_and_the_next_month_still_arrives(): void
    {
        $this->subscribe();
        $this->pay(Payment::firstOrFail()->id, ['amount' => 200, 'partial' => true])->assertOk();
        $this->assertSame([['2026-04-15', 300.0]], $this->dues());

        $this->travelTo('2026-05-16 10:00:00');
        $this->artisan('abnexa:run');
        $this->assertSame([['2026-04-15', 300.0], ['2026-05-15', 500.0]], $this->dues());
    }

    public function test_waiving_a_balance_is_kept_on_record(): void
    {
        $this->subscribe();
        $this->pay(Payment::firstOrFail()->id, ['amount' => 200, 'partial' => true]);
        $balance = Payment::pending()->firstOrFail();
        $this->deleteJson("/api/payments/{$balance->id}")->assertNoContent();

        $this->assertEquals(300, Payment::findOrFail($balance->id)->waived_amount);
        $this->assertSame([['2026-05-15', 500.0]], $this->dues());
    }

    public function test_months_missed_while_paused_are_not_billed(): void
    {
        $id = $this->subscribe();
        $base = ['client_id' => $this->client->id, 'service_id' => $this->service->id, 'title' => 'Hosting', 'amount' => 500,
            'billing_frequency' => 'monthly', 'start_date' => '2026-04-15', 'payment_method_pref' => 'offline', 'next_due_date' => '2026-04-15'];
        $this->putJson("/api/subscriptions/$id", $base + ['status' => 'paused'])->assertOk();
        $this->travelTo('2026-07-20 10:00:00');
        $this->artisan('abnexa:run');
        $this->putJson("/api/subscriptions/$id", $base + ['status' => 'active'])->assertOk();
        $this->assertSame(['2026-04-15'], array_column($this->dues(), 0));

        $this->travelTo('2026-08-15 10:00:00');
        $this->artisan('abnexa:run');
        $this->assertSame(['2026-04-15', '2026-08-15'], array_column($this->dues(), 0));
    }

    public function test_billing_stops_at_the_end_date_and_keeps_the_31st(): void
    {
        $this->subscribe(['start_date' => '2026-01-31', 'end_date' => '2026-04-01']);

        $this->assertSame(['2026-01-31', '2026-02-28', '2026-03-31'], array_column($this->dues(), 0));
    }

    public function test_editing_in_february_does_not_lose_the_31st(): void
    {
        $this->travelTo('2026-02-20 10:00:00');
        $id = $this->subscribe(['start_date' => '2026-01-31']);
        $this->putJson("/api/subscriptions/$id", ['client_id' => $this->client->id, 'service_id' => $this->service->id, 'title' => 'Renamed', 'amount' => 500,
            'billing_frequency' => 'monthly', 'start_date' => '2026-01-31', 'payment_method_pref' => 'offline', 'status' => 'active', 'next_due_date' => '2026-02-28'])->assertOk();
        $this->travelTo('2026-04-01 10:00:00');
        $this->artisan('abnexa:run');

        $this->assertSame(['2026-01-31', '2026-02-28', '2026-03-31'], array_column($this->dues(), 0));
    }

    public function test_a_price_change_leaves_older_bills_alone(): void
    {
        $id = $this->subscribe();
        $this->travelTo('2026-06-01 10:00:00');
        $this->artisan('abnexa:run');
        $this->putJson("/api/subscriptions/$id", ['client_id' => $this->client->id, 'service_id' => $this->service->id, 'title' => 'Hosting', 'amount' => 800,
            'billing_frequency' => 'monthly', 'start_date' => '2026-04-15', 'payment_method_pref' => 'offline', 'status' => 'active', 'next_due_date' => '2026-05-15'])->assertOk();

        $this->assertSame([['2026-04-15', 500.0], ['2026-05-15', 800.0]], $this->dues());
    }

    public function test_a_one_time_job_is_completed_when_paid_and_never_billed_again(): void
    {
        $id = $this->subscribe(['billing_frequency' => 'one_time']);
        $this->pay(Payment::firstOrFail()->id)->assertOk();
        $this->artisan('abnexa:run');

        $this->assertSame([], $this->dues());
        $this->assertSame('completed', $this->getJson("/api/subscriptions/$id")->json('status'));
    }

    public function test_dues_are_brought_up_to_date_without_the_scheduler(): void
    {
        $this->subscribe();
        $this->travelTo('2026-07-01 10:00:00');

        $this->assertCount(3, $this->dues());
    }
}

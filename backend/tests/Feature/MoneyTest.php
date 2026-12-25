<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Payment;
use App\Models\Service;
use App\Models\Subscription;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MoneyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-04-20 10:00:00');
        Sanctum::actingAs(User::create(['name' => 'Owner', 'email' => 'o@example.com', 'mobile' => '9800000000', 'password' => 'secret123']));
    }

    private function transaction(array $extra = [])
    {
        return $this->postJson('/api/transactions', $extra + ['type' => 'out', 'amount' => 1000, 'category' => 'Rent', 'date' => today()->toDateString(), 'payment_mode' => 'upi']);
    }

    private function udhari(array $extra)
    {
        return $this->postJson('/api/udhari/entries', $extra + ['entry_date' => today()->toDateString(), 'payment_mode' => 'cash']);
    }

    private function clientPays(float $amount): void
    {
        $c = Client::create(['name' => 'Ravi', 'mobile' => '9811111111', 'registered_on' => '2026-01-01']);
        $s = Service::create(['name' => 'Site', 'default_amount' => $amount]);
        $sub = Subscription::create(['client_id' => $c->id, 'service_id' => $s->id, 'title' => 'Site', 'amount' => $amount, 'billing_frequency' => 'one_time', 'start_date' => today()]);
        $p = Payment::create(['subscription_id' => $sub->id, 'client_id' => $c->id, 'amount' => $amount, 'due_date' => today(), 'status' => 'pending']);
        $this->postJson("/api/payments/{$p->id}/pay", ['paid_at' => today()->toDateString(), 'payment_method' => 'online', 'payment_mode' => 'upi'])->assertOk();
    }

    public function test_cashbook_totals_and_profit(): void
    {
        $this->clientPays(5000);
        $this->transaction()->assertCreated();
        $this->transaction(['type' => 'in', 'amount' => 300, 'category' => 'Refund'])->assertCreated();
        $this->udhari(['name' => 'Amit', 'type' => 'gave', 'amount' => 700])->assertCreated();

        $res = $this->getJson('/api/money')->assertOk();
        $this->assertEquals(['in' => 5300, 'out' => 1700, 'profit' => 4300], collect($res->json('totals'))->only('in', 'out', 'profit')->all());
        $this->assertCount(4, $res->json('rows'));
        $this->assertCount(2, $this->getJson('/api/money?kind=out')->json('rows'));
        $this->assertCount(1, $this->getJson('/api/money?search=amit')->json('rows'));
    }

    public function test_balance_starts_from_the_count(): void
    {
        $this->transaction(['payment_mode' => 'cash']);
        $this->assertNull($this->getJson('/api/money')->json('balance'));

        $this->travel(1)->minutes();
        $this->postJson('/api/money/balance', ['cash' => 2000, 'bank' => 10000])->assertOk();
        $this->travel(1)->minutes();
        $this->transaction(['payment_mode' => 'cash', 'amount' => 500]);
        $this->transaction(['amount' => 900, 'date' => '2026-04-10']); // forgotten, but already gone when counted
        $this->udhari(['name' => 'Amit', 'type' => 'got', 'amount' => 4000, 'payment_mode' => 'upi']);

        $this->assertEquals(['cash' => 1500, 'bank' => 14000, 'total' => 15500, 'counted_on' => '2026-04-20'], $this->getJson('/api/money')->json('balance'));
    }

    public function test_a_bill_counts_as_an_expense_only_once_paid(): void
    {
        $id = $this->transaction(['paid' => false, 'date' => '2026-04-25'])->assertCreated()->json('id');
        $this->assertEquals(0, $this->getJson('/api/money')->json('totals.expense'));
        $this->assertCount(1, $this->getJson('/api/bills')->json());

        $this->postJson("/api/transactions/$id/pay", ['paid_on' => '2026-04-20', 'payment_mode' => 'upi', 'amount' => 1100])->assertOk();
        $this->assertEquals(1100, $this->getJson('/api/money')->json('totals.expense'));
        $this->assertCount(0, $this->getJson('/api/bills')->json());
        $this->postJson("/api/transactions/$id/pay", ['paid_on' => '2026-04-20', 'payment_mode' => 'upi', 'amount' => 1100])->assertStatus(422);
    }

    public function test_a_repeating_expense_always_has_one_bill_ahead(): void
    {
        $this->transaction(['repeats' => 'monthly', 'date' => '2026-01-31'])->assertCreated();
        $this->assertSame(['2026-04-30'], array_column($this->getJson('/api/bills')->json(), 'due_on'));

        $this->travelTo('2026-06-01 09:00:00');
        $this->assertSame(['2026-04-30', '2026-05-31', '2026-06-30'], array_column($this->getJson('/api/bills')->json(), 'due_on'));
    }

    public function test_paying_a_repeating_bill_early_brings_up_the_next_one(): void
    {
        $id = $this->transaction(['paid' => false, 'date' => '2026-04-28', 'repeats' => 'monthly'])->json('id');
        $this->postJson("/api/transactions/$id/pay", ['paid_on' => today()->toDateString(), 'payment_mode' => 'upi', 'amount' => 1100])->assertOk();

        $this->assertEquals(['2026-05-28'], collect($this->getJson('/api/bills')->json())->pluck('due_on')->all());
        $this->assertEquals([1100], collect($this->getJson('/api/bills')->json())->pluck('amount')->map(fn ($a) => (int) $a)->all());
        $this->travelTo('2026-04-29 10:00:00');
        $this->assertCount(1, $this->getJson('/api/bills')->json()); // the original due date does not add it twice
    }

    public function test_deleting_the_next_bill_stops_the_repeat(): void
    {
        $this->transaction(['repeats' => 'monthly'])->assertCreated();
        $next = Transaction::unpaid()->firstOrFail();
        $this->deleteJson("/api/transactions/{$next->id}")->assertNoContent();
        $this->travelTo('2026-08-01 09:00:00');

        $this->assertCount(0, $this->getJson('/api/bills')->json());
    }

    public function test_a_future_expense_must_be_entered_as_a_bill(): void
    {
        $this->transaction(['date' => '2026-05-01'])->assertJsonValidationErrorFor('date');
        $this->transaction(['type' => 'in', 'paid' => false])->assertJsonValidationErrorFor('paid');
    }

    public function test_udhari_balance_and_settling(): void
    {
        $this->udhari(['name' => 'Amit', 'mobile' => '9822222222', 'type' => 'gave', 'amount' => 5000, 'entry_date' => '2026-04-01'])->assertCreated();
        $person = $this->getJson('/api/udhari')->json('people.0');
        $this->udhari(['person_id' => $person['id'], 'type' => 'got', 'amount' => 2000])->assertCreated();
        $this->udhari(['name' => 'Sana', 'type' => 'got', 'amount' => 900])->assertCreated();

        $totals = $this->getJson('/api/udhari')->json('totals');
        $this->assertEquals([3000, 900], [$totals['to_get'], $totals['to_give']]);
        $entries = $this->getJson("/api/udhari/people/{$person['id']}")->assertOk()->json('entries');
        $this->assertEquals([3000, 5000], array_column($entries, 'balance'));
        $this->udhari(['type' => 'gave', 'amount' => 10])->assertJsonValidationErrorFor('name');
    }

    public function test_dashboard_reports_and_search_load(): void
    {
        $this->clientPays(5000);
        $this->transaction(['repeats' => 'monthly']);
        $this->udhari(['name' => 'Ravi friend', 'type' => 'gave', 'amount' => 100, 'settle_on' => '2026-04-20']);

        $d = $this->getJson('/api/dashboard')->assertOk()->json();
        $this->assertEquals(4000, $d['month']['profit']);
        $this->assertCount(6, $d['trend']);
        $this->assertEquals(4000, $d['trend'][5]['profit']);
        $this->assertCount(12, $d['revenue']);
        $this->assertEquals([0, 5000], [$d['revenue'][0]['revenue'], $d['revenue'][11]['revenue']]);
        $this->assertEquals(5000, $d['methods']['online'] + $d['methods']['offline']);
        $this->assertCount(1, $d['late']['udhari']);
        $this->assertEquals(4000, $this->getJson('/api/reports/profit')->assertOk()->json('total'));
        $this->assertSame('Rent', $this->getJson('/api/reports/expenses')->json('rows.0.label'));
        $found = $this->getJson('/api/search?q=ravi')->assertOk()->json();
        $this->assertCount(1, $found['clients']);
        $this->assertCount(1, $found['people']);
        $this->postJson('/api/settings/send-summary', ['type' => 'monthly'])->assertOk();
    }

    public function test_money_needs_a_login(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/money')->assertUnauthorized();
        $this->getJson('/api/udhari')->assertUnauthorized();
    }
}

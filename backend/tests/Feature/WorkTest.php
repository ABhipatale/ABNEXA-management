<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\NotificationSetting;
use App\Models\Payment;
use App\Models\Service;
use App\Models\Subscription;
use App\Models\User;
use App\Services\StatsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** New work in one form, project instalments, hosting details and the daily call list. */
class WorkTest extends TestCase
{
    use RefreshDatabase;

    private const PLAN = [
        ['label' => 'Advance', 'amount' => 8000, 'due_date' => '2026-04-20'],
        ['label' => 'Delivery', 'amount' => 8000, 'due_date' => '2026-05-20'],
        ['label' => 'Go-live', 'amount' => 4000, 'due_date' => '2026-06-04'],
    ];

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-04-20 10:00:00');
        Sanctum::actingAs(User::create(['name' => 'Owner', 'email' => 'o@example.com', 'mobile' => '9800000000', 'password' => 'secret123']));
    }

    private function work(array $extra = []): array
    {
        return $extra + [
            'new_client' => ['name' => 'Ramesh', 'mobile' => '9800000001'], 'new_service' => ['name' => 'Website', 'category' => 'Website'],
            'title' => 'Shop website', 'amount' => 20000, 'billing_frequency' => 'one_time', 'start_date' => '2026-04-20',
            'status' => 'active', 'payment_method_pref' => 'offline', 'milestones' => self::PLAN,
        ];
    }

    private function project(): Subscription
    {
        return Subscription::findOrFail($this->postJson('/api/work', $this->work())->assertCreated()->json('id'));
    }

    private function open(): array
    {
        return Payment::pending()->orderBy('due_date')->get()->map(fn ($p) => [$p->period_label, (float) $p->amount])->all();
    }

    private function pay(Payment $p, array $extra = [])
    {
        return $this->postJson("/api/payments/{$p->id}/pay", $extra + ['paid_at' => today()->toDateString(), 'payment_method' => 'offline', 'payment_mode' => 'cash'])->assertOk();
    }

    public function test_one_save_creates_client_service_and_bills(): void
    {
        $s = $this->project();
        $this->assertSame(['Ramesh', 'Website'], [$s->client->name, $s->service->name]);
        $this->assertSame([['Advance', 8000.0], ['Delivery', 8000.0], ['Go-live', 4000.0]], $this->open());
    }

    public function test_nothing_is_saved_when_any_part_is_wrong(): void
    {
        $this->postJson('/api/work', $this->work(['amount' => 'abc']))->assertUnprocessable();
        $this->postJson('/api/work', $this->work(['amount' => '']))->assertJsonValidationErrors('amount');
        $this->postJson('/api/work', $this->work(['title' => '']))->assertUnprocessable();
        $this->assertSame([0, 0, 0], [Client::count(), Service::count(), Subscription::count()]);
    }

    public function test_daily_run_never_adds_instalments_and_project_ends_when_all_are_paid(): void
    {
        $s = $this->project();
        $this->pay(Payment::pending()->orderBy('due_date')->first());
        $this->assertSame('2026-05-20', $s->fresh()->next_due_date->toDateString());

        $this->travelTo('2026-08-01 10:00:00');
        $this->artisan('abnexa:run');
        $this->artisan('abnexa:run');
        $this->assertSame([['Delivery', 8000.0], ['Go-live', 4000.0]], $this->open());
        $this->assertSame('active', $s->fresh()->status);

        $this->pay(Payment::pending()->orderBy('due_date')->first());
        $this->pay(Payment::pending()->first());
        $this->assertSame('completed', $s->fresh()->status);
        $this->assertSame(20000.0, (float) Payment::paid()->sum('amount'));
    }

    public function test_part_payment_of_an_instalment_keeps_the_balance(): void
    {
        $s = $this->project();
        $this->pay(Payment::pending()->orderBy('due_date')->first(), ['amount' => 5000, 'partial' => true]);
        $this->assertSame([['Advance', 3000.0], ['Delivery', 8000.0], ['Go-live', 4000.0]], $this->open());
        $this->artisan('abnexa:run');
        $this->assertCount(3, $this->open());
        $this->assertSame('active', $s->fresh()->status);
    }

    public function test_skipping_every_instalment_closes_the_project(): void
    {
        $s = $this->project();
        Payment::pending()->get()->each(fn ($p) => $this->deleteJson("/api/payments/{$p->id}")->assertNoContent());
        $this->artisan('abnexa:run');
        $this->assertSame([[], 'cancelled'], [$this->open(), $s->fresh()->status]);
    }

    public function test_editing_the_plan(): void
    {
        $s = $this->project();
        $body = $this->work(['client_id' => $s->client_id, 'service_id' => $s->service_id]);

        // Same plan, new title: the bills are not touched.
        $ids = Payment::pluck('id')->all();
        $this->putJson("/api/subscriptions/{$s->id}", ['title' => 'Renamed'] + $body)->assertOk();
        $this->assertSame($ids, Payment::pluck('id')->all());

        // Not sending the plan keeps it.
        $this->putJson("/api/subscriptions/{$s->id}", collect($body)->except('milestones')->all())->assertOk();
        $this->assertCount(3, $s->fresh()->milestones);

        // A new plan replaces the unpaid bills.
        $two = [['label' => 'Half', 'amount' => 6000, 'due_date' => '2026-05-01'], ['label' => 'Rest', 'amount' => 6000, 'due_date' => '2026-06-01']];
        $this->putJson("/api/subscriptions/{$s->id}", ['milestones' => $two] + $body)->assertOk()->assertJsonPath('amount', '12000.00');
        $this->assertSame([['Half', 6000.0], ['Rest', 6000.0]], $this->open());

        // Once money came in, the plan is locked but other details can change.
        $this->pay(Payment::pending()->orderBy('due_date')->first());
        $this->putJson("/api/subscriptions/{$s->id}", $body)->assertUnprocessable();
        $this->putJson("/api/subscriptions/{$s->id}", ['milestones' => $two, 'title' => 'Shop'] + $body)->assertOk();
        $this->assertSame([['Rest', 6000.0]], $this->open());
        $this->assertSame('2026-06-01', $s->fresh()->next_due_date->toDateString());
    }

    public function test_hosting_list_and_details_survive_an_edit_that_does_not_send_them(): void
    {
        $body = $this->work(['new_service' => ['name' => 'Care plan'], 'billing_frequency' => 'yearly', 'milestones' => null, 'amount' => 3000, 'domain' => 'shop.in', 'provider' => 'Hostinger', 'cost_price' => 1200]);
        $id = $this->postJson('/api/work', $body)->assertCreated()->json('id');
        $this->postJson('/api/work', $this->work(['new_client' => ['name' => 'B', 'mobile' => '9800000002']]))->assertCreated();
        $this->getJson('/api/subscriptions?hosting=1')->assertOk()->assertJsonCount(1)->assertJsonPath('0.domain', 'shop.in');

        $s = Subscription::find($id);
        $this->putJson("/api/subscriptions/$id", ['client_id' => $s->client_id, 'service_id' => $s->service_id] + collect($body)->except('domain', 'provider', 'cost_price')->all())->assertOk();
        $this->assertSame(['shop.in', '1200.00'], [$s->fresh()->domain, $s->fresh()->cost_price]);
    }

    public function test_daily_call_list(): void
    {
        $this->assertNull(app(StatsService::class)->dailySummary());
        $this->project();
        $this->assertStringContainsString('Ramesh ₹8,000 (due today)', app(StatsService::class)->dailySummary()['message']);

        NotificationSetting::current()->update(['owner_mobile' => '9800000000', 'notify_time' => '09:00', 'daily_enabled' => true]);
        $this->artisan('abnexa:run');
        $this->artisan('abnexa:run');
        $this->assertSame(1, \App\Models\NotificationLog::where('type', 'daily_summary')->count());
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Services\BillingService;
use App\Services\ReminderService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SubscriptionController extends Controller
{
    public function __construct(private BillingService $billing, private ReminderService $reminders) {}

    public function index(Request $request)
    {
        $q = Subscription::with('client:id,name,business_name', 'service:id,name', 'payments:id,subscription_id,status,due_date');

        foreach (['client_id', 'service_id', 'status', 'billing_frequency'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        if ($s = $request->query('search')) {
            $q->where(fn ($w) => $w->where('title', 'like', "%$s%")
                ->orWhereHas('client', fn ($c) => $c->where('name', 'like', "%$s%")->orWhere('business_name', 'like', "%$s%")));
        }
        if ($request->boolean('hosting')) {
            // Hosting / domain renewals: anything with a domain, or a service typed as hosting/domain.
            $q->with('service:id,name,category')->where('status', '!=', 'cancelled')
                ->where(fn ($w) => $w->whereNotNull('domain')->where('domain', '!=', '')
                    ->orWhereHas('service', fn ($sv) => $sv->where('category', 'like', '%host%')->orWhere('category', 'like', '%domain%')
                        ->orWhere('name', 'like', '%host%')->orWhere('name', 'like', '%domain%')));
        }
        if ($request->boolean('expiring')) {
            $q->where('status', 'active')->whereNotNull('end_date')
                ->whereBetween('end_date', [today()->toDateString(), today()->addDays(90)->toDateString()]);
        }

        return $q->orderBy('next_due_date')->orderBy('title')->get()
            ->map(fn ($s) => tap($s)->makeHidden('payments'));
    }

    public function store(Request $request)
    {
        $data = $this->prepare($this->validated($request));
        $sub = Subscription::create($data);
        $this->billing->ensureNextPayment($sub);

        return response($sub->load('client:id,name,business_name', 'service:id,name'), 201);
    }

    public function show(Subscription $subscription)
    {
        return $subscription->load('client', 'service', 'payments', 'activities');
    }

    public function update(Request $request, Subscription $subscription)
    {
        $input = $this->validated($request);
        if (! array_key_exists('milestones', $input)) {
            $input['milestones'] = $subscription->milestones; // not sent: keep the existing instalment plan
        }
        $data = $this->prepare($input, $subscription);
        $milestonesChanged = json_encode($data['milestones'] ?? null) !== json_encode($subscription->milestones);
        if ($milestonesChanged) {
            abort_if($subscription->payments()->where('status', 'paid')->exists(), 422,
                'Instalments cannot be changed after a payment was received. Edit the pending payments instead.');
            $subscription->payments()->where('status', 'pending')->delete(); // regenerated from the new plan below
        }
        $subscription->update($data);
        $this->applyStatusSideEffects($subscription->fresh());

        return $subscription->fresh(['client:id,name,business_name', 'service:id,name']);
    }

    public function destroy(Subscription $subscription)
    {
        if ($subscription->payments()->where('status', 'paid')->exists()) {
            return response()->json(['message' => 'This subscription has confirmed payments. Set its status to Cancelled instead of deleting.'], 422);
        }
        $subscription->delete();

        return response()->noContent();
    }

    private function applyStatusSideEffects(Subscription $s): void
    {
        $pending = $s->payments()->where('status', 'pending');

        if ($s->status === 'cancelled') {
            foreach ($pending->get() as $p) {
                $this->reminders->completeFor($p);
                $p->update(['status' => 'cancelled']);
            }
            $s->update(['next_due_date' => null]);
        } elseif ($s->status === 'active') {
            $this->billing->syncPendingPayment($s);
            foreach ($pending->get() as $p) {
                $this->reminders->schedule($p);
            }
            $this->billing->ensureNextPayment($s);
        } else { // paused / expired / completed -> no reminders until active again
            foreach ($pending->get() as $p) {
                $p->reminders()->where('status', 'pending')->update(['status' => 'disabled']);
            }
        }
    }

    private function prepare(array $d, ?Subscription $existing = null): array
    {
        $d['payment_type'] = $d['billing_frequency'] === 'one_time' ? 'one_time' : 'recurring';
        if ($d['billing_frequency'] !== 'custom') {
            $d['custom_interval_days'] = null;
        }
        if ($d['billing_frequency'] !== 'one_time' || empty($d['milestones'])) {
            $d['milestones'] = null;
        } else {
            $d['milestones'] = collect($d['milestones'])->map(fn ($m) => [
                'label' => trim($m['label']), 'amount' => round((float) $m['amount'], 2), 'due_date' => date('Y-m-d', strtotime($m['due_date'])),
            ])->sortBy('due_date')->values()->all();
            $d['amount'] = round(collect($d['milestones'])->sum('amount'), 2); // the project total
            $d['next_due_date'] = $d['milestones'][0]['due_date'];
        }
        $due = $d['next_due_date'] ?? $d['start_date'];
        $d['next_due_date'] = $due;
        $d['anchor_day'] = (int) date('j', strtotime($due));

        return $d;
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'client_id' => 'required|exists:clients,id',
            'service_id' => 'required|exists:services,id',
            'title' => 'required|string|max:200',
            'description' => 'nullable|string|max:3000',
            'start_date' => 'required|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'amount' => 'required|numeric|min:0|max:99999999',
            'billing_frequency' => ['required', Rule::in(Subscription::FREQUENCIES)],
            'custom_interval_days' => 'required_if:billing_frequency,custom|nullable|integer|min:1|max:3650',
            'next_due_date' => 'nullable|date|after_or_equal:start_date',
            'status' => 'required|in:active,paused,expired,cancelled,completed',
            'payment_method_pref' => 'required|in:online,offline',
            'notes' => 'nullable|string|max:3000',
            'milestones' => 'nullable|array|max:12',
            'milestones.*.label' => 'required|string|max:80',
            'milestones.*.amount' => 'required|numeric|min:0.01|max:99999999',
            'milestones.*.due_date' => 'required|date',
            'domain' => 'nullable|string|max:190',
            'provider' => 'nullable|string|max:120',
            'cost_price' => 'nullable|numeric|min:0|max:99999999',
        ]);
    }
}

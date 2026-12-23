<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Services\StatsService;
use Illuminate\Http\Request;

class ClientController extends Controller
{
    public function index(Request $request)
    {
        $q = Client::query()
            ->withCount(['subscriptions as active_services_count' => fn ($s) => $s->where('status', 'active')])
            ->withSum(['payments as revenue' => fn ($p) => $p->where('status', 'paid')], 'amount')
            ->withMin(['payments as first_payment_date' => fn ($p) => $p->where('status', 'paid')], 'paid_at')
            ->withSum(['payments as pending_amount' => fn ($p) => $p->where('status', 'pending')], 'amount')
            ->withSum(['payments as overdue_amount' => fn ($p) => $p->where('status', 'pending')->whereDate('due_date', '<', today())], 'amount');

        if ($s = $request->query('search')) {
            $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('business_name', 'like', "%$s%")
                ->orWhere('mobile', 'like', "%$s%")->orWhere('email', 'like', "%$s%"));
        }
        if (($a = $request->query('active')) !== null && $a !== '') {
            $q->where('is_active', filter_var($a, FILTER_VALIDATE_BOOLEAN));
        }
        if ($c = $request->query('category')) {
            $q->where('category', $c);
        }
        match ($request->query('dues')) {
            'pending' => $q->whereHas('payments', fn ($p) => $p->where('status', 'pending')),
            'overdue' => $q->whereHas('payments', fn ($p) => $p->where('status', 'pending')->whereDate('due_date', '<', today())),
            default => null,
        };

        return $q->orderBy('name')->get();
    }

    public function store(Request $request)
    {
        return response(Client::create($this->validated($request)), 201);
    }

    public function show(Client $client)
    {
        $client->load([
            'subscriptions' => fn ($q) => $q->with('service:id,name', 'payments')->orderBy('status')->orderBy('title'),
            'activities' => fn ($q) => $q->with('subscription:id,title')->orderByDesc('activity_date')->orderByDesc('id'),
        ]);
        $payments = $client->payments()->with('subscription:id,title,billing_frequency')->orderByDesc('due_date')->get();

        return [
            'client' => $client,
            'payments' => $payments,
            'issuer' => ['name' => config('app.business_name'), 'whatsapp' => config('app.business_whatsapp')],
            'totals' => [
                'first_payment_date' => $payments->where('status', 'paid')->min(fn ($p) => $p->paid_at->toDateString()),
                'first_due_date' => $payments->min(fn ($p) => $p->due_date->toDateString()),
                'revenue' => (float) $payments->where('status', 'paid')->sum('amount'),
                'pending' => (float) $payments->where('status', 'pending')->sum('amount'),
                'overdue' => (float) $payments->filter(fn ($p) => $p->display_status === 'overdue')->sum('amount'),
            ],
        ];
    }

    public function update(Request $request, Client $client)
    {
        $client->update($this->validated($request));

        return $client;
    }

    public function destroy(Client $client)
    {
        if ($client->payments()->where('status', 'paid')->exists()) {
            return response()->json([
                'message' => 'This client has confirmed payments, so deleting would erase revenue history. Mark the client inactive instead.',
            ], 422);
        }
        $client->delete();

        return response()->noContent();
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => 'required|string|max:150',
            'business_name' => 'nullable|string|max:150',
            'mobile' => ['required', 'string', 'max:20', 'regex:/^[0-9+\-\s]{7,20}$/'],
            'whatsapp' => ['nullable', 'string', 'max:20', 'regex:/^[0-9+\-\s]{7,20}$/'],
            'email' => 'nullable|email|max:150',
            'address' => 'nullable|string|max:500',
            'category' => 'nullable|string|max:60',
            'registered_on' => 'required|date',
            'notes' => 'nullable|string|max:3000',
            'is_active' => 'boolean',
        ]);
    }
}

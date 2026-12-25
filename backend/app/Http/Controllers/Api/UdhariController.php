<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\UdhariEntry;
use App\Models\UdhariPerson;
use App\Services\MoneyService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Personal lending ledger: who you gave money to, who gave you money, and what is left to settle. */
class UdhariController extends Controller
{
    public function index(MoneyService $money)
    {
        return [
            'people' => UdhariPerson::withBalance()->orderBy('name')->get()->map(fn ($p) => $this->present($p)),
            'totals' => $money->udhari(),
        ];
    }

    public function show(int $person)
    {
        $p = UdhariPerson::withBalance()->findOrFail($person);
        $running = 0.0;
        $entries = $p->entries()->orderBy('entry_date')->orderBy('id')->get()->map(function ($e) use (&$running) {
            $running = round($running + ($e->type === 'gave' ? 1 : -1) * (float) $e->amount, 2);

            return $e->toArray() + ['balance' => $running];
        });

        return ['person' => $this->present($p), 'entries' => $entries->reverse()->values(), 'issuer' => config('app.business_name')];
    }

    public function updatePerson(Request $request, UdhariPerson $person)
    {
        $person->update($request->validate($this->personRules()));

        return $person;
    }

    public function destroyPerson(UdhariPerson $person)
    {
        $person->delete();

        return response()->noContent();
    }

    /** Add an entry, creating the person on the way when they are new. */
    public function storeEntry(Request $request)
    {
        $d = $request->validate($this->entryRules() + ['person_id' => 'nullable|exists:udhari_people,id']);
        $person = empty($d['person_id']) ? $request->validate($this->personRules()) : null;

        $entry = DB::transaction(function () use ($d, $person) {
            $d['person_id'] ??= UdhariPerson::create($person)->id;

            return UdhariEntry::create($d);
        });

        return response($entry, 201);
    }

    public function updateEntry(Request $request, UdhariEntry $entry)
    {
        $entry->update($request->validate($this->entryRules()));

        return $entry;
    }

    public function destroyEntry(UdhariEntry $entry)
    {
        $entry->delete();

        return response()->noContent();
    }

    private function present(UdhariPerson $p): array
    {
        return [
            ...$p->only(['id', 'name', 'mobile', 'notes', 'last_entry_on']),
            'settle_on' => $p->settle_on?->toDateString(),
            'gave' => (float) $p->gave, 'got' => (float) $p->got, 'balance' => $p->balance(),
        ];
    }

    private function personRules(): array
    {
        return [
            'name' => 'required|string|max:150',
            'mobile' => ['nullable', 'string', 'max:20', 'regex:/^[0-9+\-\s]{7,20}$/'],
            'settle_on' => 'nullable|date',
            'notes' => 'nullable|string|max:2000',
        ];
    }

    private function entryRules(): array
    {
        return [
            'type' => 'required|in:gave,got',
            'amount' => 'required|numeric|min:0.01|max:99999999',
            'entry_date' => 'required|date|before_or_equal:today',
            'payment_mode' => 'required|in:cash,upi,bank_transfer,other',
            'notes' => 'nullable|string|max:500',
        ];
    }
}

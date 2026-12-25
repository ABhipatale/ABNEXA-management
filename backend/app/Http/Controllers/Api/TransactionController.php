<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use App\Services\BooksService;
use Illuminate\Http\Request;

/** Expenses, bills to pay and other income. */
class TransactionController extends Controller
{
    private const MODES = 'in:cash,upi,bank_transfer,other';

    public function __construct(private BooksService $books) {}

    /** Bills still to pay, oldest first. (Paid ones are part of the cashbook, see MoneyController.) */
    public function bills()
    {
        return Transaction::unpaid()->with('client:id,name,business_name')->orderBy('due_on')->orderBy('id')->get();
    }

    public function store(Request $request)
    {
        $t = Transaction::create($this->validated($request))->refresh();
        $this->books->rollForward($t, skipPast: true);

        return response($t->refresh()->load('client:id,name,business_name'), 201);
    }

    public function update(Request $request, Transaction $transaction)
    {
        $transaction->update($this->validated($request, $transaction));
        $this->books->rollForward($transaction->refresh(), skipPast: true);

        return $transaction->refresh()->load('client:id,name,business_name');
    }

    /** Mark a bill as paid (the amount can differ, e.g. an electricity bill). */
    public function pay(Request $request, Transaction $transaction)
    {
        abort_if($transaction->paid_on, 422, 'This bill is already paid.');
        $d = $request->validate([
            'paid_on' => 'required|date|before_or_equal:today',
            'payment_mode' => 'required|'.self::MODES,
            'amount' => 'required|numeric|min:0.01|max:99999999',
        ]);
        $transaction->update($d);
        $this->books->rollForward($transaction);

        return $transaction->load('client:id,name,business_name');
    }

    public function destroy(Transaction $transaction)
    {
        $transaction->delete(); // the previous one stays "rolled", so a repeating expense stops here

        return response()->noContent();
    }

    private function validated(Request $request, ?Transaction $existing = null): array
    {
        $paid = $request->boolean('paid', true);
        $d = $request->validate([
            'type' => 'required|in:in,out',
            'paid' => 'sometimes|boolean'.($request->input('type') === 'in' ? '|accepted' : ''),
            'amount' => 'required|numeric|min:0.01|max:99999999',
            'date' => 'required|date'.($paid ? '|before_or_equal:today' : ''),
            'title' => 'nullable|string|max:200',
            'category' => 'nullable|string|max:60',
            'party' => 'nullable|string|max:150',
            'client_id' => 'nullable|exists:clients,id',
            'payment_mode' => ($paid ? 'required|' : 'nullable|').self::MODES,
            'repeats' => 'nullable|in:none,monthly,yearly',
            'notes' => 'nullable|string|max:2000',
        ], ['date.before_or_equal' => 'The date can\'t be in the future. Choose "Not paid yet" for an upcoming bill.']);

        $category = $d['category'] ?? 'Other';
        $row = [
            'type' => $d['type'], 'amount' => $d['amount'], 'category' => $category, 'title' => $d['title'] ?? $category,
            'party' => $d['party'] ?? null, 'client_id' => $d['client_id'] ?? null, 'notes' => $d['notes'] ?? null,
            'paid_on' => $paid ? $d['date'] : null, 'payment_mode' => $paid ? $d['payment_mode'] : null,
            // Once the next bill exists, the schedule is changed on that one.
            'repeats' => $existing?->rolled ? $existing->repeats : ($d['type'] === 'out' ? $d['repeats'] ?? 'none' : 'none'),
        ];

        // A paid bill keeps the date it was due; otherwise the date entered is the due date.
        $row['due_on'] = $paid && $existing?->due_on ? $existing->due_on->toDateString() : ($paid && $row['repeats'] === 'none' ? null : $d['date']);
        if ($row['due_on'] !== $existing?->due_on?->toDateString()) {
            $row['anchor_day'] = $row['due_on'] ? (int) date('j', strtotime($row['due_on'])) : null;
        }

        return $row;
    }
}

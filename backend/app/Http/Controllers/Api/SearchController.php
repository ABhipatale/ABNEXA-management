<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Payment;
use App\Models\Transaction;
use App\Models\UdhariPerson;
use Illuminate\Http\Request;

/** One search box for everything the owner looks up by name, number or receipt. */
class SearchController extends Controller
{
    public function __invoke(Request $request)
    {
        $q = trim((string) $request->validate(['q' => 'nullable|string|max:100'])['q'] ?? '');
        if ($q === '') {
            return ['clients' => [], 'dues' => [], 'people' => [], 'transactions' => []];
        }
        $like = "%$q%";
        $client = fn ($w) => $w->where('name', 'like', $like)->orWhere('business_name', 'like', $like)->orWhere('mobile', 'like', $like);

        return [
            'clients' => Client::where($client)->withSum(['payments as pending_amount' => fn ($p) => $p->where('status', 'pending')], 'amount')
                ->orderBy('name')->limit(6)->get(['id', 'name', 'business_name', 'mobile']),
            'dues' => Payment::whereIn('status', ['pending', 'paid'])->with('client:id,name,business_name,mobile', 'subscription:id,title,billing_frequency')
                ->where(fn ($w) => $w->where('receipt_no', 'like', $like)
                    ->orWhere(fn ($o) => $o->where('status', 'pending')->where(fn ($x) => $x->whereHas('client', $client)
                        ->orWhereHas('subscription', fn ($s) => $s->where('title', 'like', $like)))))
                ->orderBy('due_date')->limit(6)->get(),
            'people' => UdhariPerson::withBalance()->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('mobile', 'like', $like))
                ->orderBy('name')->limit(5)->get()->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'mobile' => $p->mobile, 'balance' => $p->balance()]),
            'transactions' => Transaction::where(fn ($w) => $w->where('title', 'like', $like)->orWhere('party', 'like', $like)->orWhere('category', 'like', $like))
                ->orderByRaw('coalesce(paid_on, due_on) desc')->limit(5)->get(),
        ];
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Service;
use App\Models\Subscription;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * "New work" in one step: pick or add the client, pick or add the service type, set the price and
 * billing (monthly / yearly / one-time project with instalments…). Creates the client, the service
 * and the subscription together, then the first payment(s).
 */
class WorkController extends Controller
{
    public function store(Request $request, SubscriptionController $subscriptions)
    {
        $request->validate([
            'client_id' => 'required_without:new_client|nullable|exists:clients,id',
            'new_client' => 'required_without:client_id|nullable|array',
            'new_client.name' => 'required_with:new_client|string|max:150',
            'new_client.business_name' => 'nullable|string|max:150',
            'new_client.mobile' => ['required_with:new_client', 'string', 'max:20', 'regex:/^[0-9+\-\s]{7,20}$/'],
            'new_client.whatsapp' => ['nullable', 'string', 'max:20', 'regex:/^[0-9+\-\s]{7,20}$/'],
            'service_id' => 'required_without:new_service|nullable|exists:services,id',
            'new_service' => 'required_without:service_id|nullable|array',
            'new_service.name' => 'required_with:new_service|string|max:150|unique:services,name',
            'new_service.category' => 'nullable|string|max:60',
            // Also used for the new service, so check them before anything is saved.
            'amount' => 'required|numeric|min:0|max:99999999',
            'billing_frequency' => ['required', Rule::in(Subscription::FREQUENCIES)],
        ], [
            'client_id.required_without' => 'Pick a client or add a new one.',
            'service_id.required_without' => 'Pick a service or add a new one.',
            'new_service.name.unique' => 'A service with this name already exists: pick it from the list.',
        ]);

        return DB::transaction(function () use ($request, $subscriptions) {
            if (! $request->filled('client_id')) {
                $c = $request->input('new_client');
                $client = Client::create([
                    'name' => $c['name'], 'business_name' => $c['business_name'] ?? null,
                    'mobile' => $c['mobile'], 'whatsapp' => ($c['whatsapp'] ?? null) ?: $c['mobile'],
                    'registered_on' => today()->toDateString(), 'is_active' => true,
                ]);
                $request->merge(['client_id' => $client->id]);
            }
            if (! $request->filled('service_id')) {
                $s = $request->input('new_service');
                $service = Service::create([
                    'name' => $s['name'], 'category' => $s['category'] ?? null,
                    'default_amount' => $request->input('amount', 0),
                    'default_frequency' => $request->input('billing_frequency', 'monthly'), 'is_active' => true,
                ]);
                $request->merge(['service_id' => $service->id]);
            }

            return $subscriptions->store($request);
        });
    }
}

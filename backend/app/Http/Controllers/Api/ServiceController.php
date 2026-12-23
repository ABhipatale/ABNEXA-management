<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Service;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    public function index()
    {
        return Service::withCount(['subscriptions', 'subscriptions as active_count' => fn ($q) => $q->where('status', 'active')])
            ->orderBy('name')->get();
    }

    public function store(Request $request)
    {
        return response(Service::create($this->validated($request)), 201);
    }

    public function show(Service $service)
    {
        return $service->load('subscriptions.client:id,name,business_name');
    }

    public function update(Request $request, Service $service)
    {
        $service->update($this->validated($request, $service));

        return $service;
    }

    public function destroy(Service $service)
    {
        if ($service->subscriptions()->exists()) {
            return response()->json(['message' => 'This service is used by client subscriptions. Mark it inactive instead of deleting.'], 422);
        }
        $service->delete();

        return response()->noContent();
    }

    private function validated(Request $request, ?Service $service = null): array
    {
        return $request->validate([
            'name' => 'required|string|max:150|unique:services,name'.($service ? ",{$service->id}" : ''),
            'category' => 'nullable|string|max:60',
            'description' => 'nullable|string|max:3000',
            'default_amount' => 'required|numeric|min:0|max:99999999',
            'default_frequency' => 'required|in:monthly,quarterly,yearly,one_time,custom',
            'is_active' => 'boolean',
        ]);
    }
}

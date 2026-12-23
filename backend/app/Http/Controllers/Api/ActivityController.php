<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ActivityController extends Controller
{
    public function index(Request $request)
    {
        $q = ServiceActivity::with('client:id,name,business_name', 'subscription:id,title');
        foreach (['client_id', 'subscription_id', 'status', 'priority'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        if ($s = $request->query('search')) {
            $q->where(fn ($w) => $w->where('title', 'like', "%$s%")->orWhere('description', 'like', "%$s%"));
        }

        return $q->orderByDesc('activity_date')->orderByDesc('id')->paginate(min((int) $request->query('per_page', 50), 200));
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $this->storeFile($request, $data);

        return response(ServiceActivity::create($data)->load('client:id,name,business_name', 'subscription:id,title'), 201);
    }

    public function update(Request $request, ServiceActivity $activity)
    {
        $data = $this->validated($request);
        if ($request->hasFile('attachment') || $request->boolean('remove_attachment')) {
            $this->deleteFile($activity);
            $data['attachment_path'] = $data['attachment_name'] = null;
        }
        $this->storeFile($request, $data);
        $activity->update($data);

        return $activity->load('client:id,name,business_name', 'subscription:id,title');
    }

    public function destroy(ServiceActivity $activity)
    {
        $this->deleteFile($activity);
        $activity->delete();

        return response()->noContent();
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'client_id' => 'required|exists:clients,id',
            'subscription_id' => 'nullable|exists:subscriptions,id',
            'title' => 'required|string|max:200',
            'description' => 'nullable|string|max:5000',
            'activity_date' => 'required|date',
            'status' => 'required|in:pending,in_progress,completed',
            'priority' => 'required|in:low,medium,high',
            'amount' => 'nullable|numeric|min:0|max:99999999',
            'attachment' => 'nullable|file|max:10240|mimes:pdf,png,jpg,jpeg,webp,doc,docx,xls,xlsx,zip,txt',
        ]);
    }

    private function storeFile(Request $request, array &$data): void
    {
        unset($data['attachment']);
        if ($file = $request->file('attachment')) {
            $data['attachment_path'] = $file->store('activities', 'public');
            $data['attachment_name'] = $file->getClientOriginalName();
        }
    }

    private function deleteFile(ServiceActivity $a): void
    {
        if ($a->attachment_path) {
            Storage::disk('public')->delete($a->attachment_path);
        }
    }
}

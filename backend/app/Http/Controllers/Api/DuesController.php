<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;

/**
 * Everything still owed: every pending payment with its client and service (and the service's
 * category, e.g. Website / Hosting). The Dues page groups and filters these client by client.
 */
class DuesController extends Controller
{
    public function __invoke()
    {
        return Payment::pending()
            ->with([
                'client:id,name,business_name,mobile,whatsapp,is_active',
                'subscription:id,title,billing_frequency,service_id,status',
                'subscription.service:id,name,category',
            ])
            ->orderBy('due_date')->orderBy('id')
            ->get();
    }
}

<?php

namespace Database\Seeders;

use App\Models\CashBalance;
use App\Models\Client;
use App\Models\NotificationSetting;
use App\Models\Payment;
use App\Models\Service;
use App\Models\ServiceActivity;
use App\Models\Subscription;
use App\Models\Transaction;
use App\Models\UdhariPerson;
use App\Models\User;
use App\Services\BillingService;
use App\Services\BooksService;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(BillingService $billing): void
    {
        $owner = User::updateOrCreate(['email' => 'admin@abnexa.test'], [
            'name' => 'Abhijeet Patale', 'mobile' => '9876543210', 'password' => 'password',
        ]);
        NotificationSetting::current();

        $catalog = collect([
            ['Website Development', 'Web', 25000, 'one_time'],
            ['Website Hosting', 'Web', 3000, 'yearly'],
            ['Domain Renewal', 'Web', 900, 'yearly'],
            ['Hotel Billing Software', 'Software', 1500, 'monthly'],
            ['Kirana Billing Application', 'Software', 300, 'monthly'],
            ['Jar Management Application', 'Software', 500, 'monthly'],
            ['Dairy Management Application', 'Software', 600, 'monthly'],
            ['Custom Software Development', 'Software', 50000, 'one_time'],
            ['Maintenance and Support', 'Support', 2000, 'yearly'],
        ])->mapWithKeys(fn ($r) => [$r[0] => Service::create([
            'name' => $r[0], 'category' => $r[1], 'default_amount' => $r[2], 'default_frequency' => $r[3],
            'description' => "Standard {$r[0]} offering.",
        ])]);

        $clients = collect([
            'kirana' => ['Ramesh Shinde', 'Shree Kirana Store', '9822000001', 'Retail'],
            'hotel' => ['Anil Deshmukh', 'Hotel Atithi', '9822000002', 'Hospitality'],
            'jar' => ['Sachin More', 'Aqua Pure Jar Supply', '9822000003', 'Distribution'],
            'dairy' => ['Vilas Jadhav', 'Gokul Dairy', '9822000004', 'Dairy'],
            'clinic' => ['Dr. Meera Kulkarni', 'Kulkarni Clinic', '9822000005', 'Healthcare'],
            'old' => ['Prakash Joshi', 'Joshi Traders', '9822000006', 'Retail'],
        ])->map(fn ($c, $k) => Client::create([
            'name' => $c[0], 'business_name' => $c[1], 'mobile' => $c[2], 'whatsapp' => $c[2],
            'email' => str($c[1])->slug('.').'@example.com', 'category' => $c[3],
            'registered_on' => today()->subMonths(8)->toDateString(), 'address' => 'Pune, Maharashtra',
            'is_active' => $k !== 'old', 'notes' => 'Demo client',
        ]));

        $mk = function ($client, $service, $title, $amount, $freq, $start, $next, $extra = []) use ($billing, $clients, $catalog) {
            $sub = Subscription::create($extra + [
                'client_id' => $clients[$client]->id, 'service_id' => $catalog[$service]->id, 'title' => $title,
                'amount' => $amount, 'billing_frequency' => $freq, 'payment_type' => $freq === 'one_time' ? 'one_time' : 'recurring',
                'start_date' => $start, 'next_due_date' => $next, 'anchor_day' => (int) date('j', strtotime((string) $next)),
                'status' => 'active', 'payment_method_pref' => 'offline',
            ]);
            $billing->ensureNextPayment($sub);

            return $sub;
        };

        $kirana = $mk('kirana', 'Kirana Billing Application', 'Kirana Billing Software', 300, 'monthly', today()->subMonths(6)->day(15), today()->subMonths(6)->day(15));
        $hotelMaint = $mk('hotel', 'Maintenance and Support', 'Website Maintenance', 2000, 'yearly', today()->subMonths(11)->toDateString(), today()->addDays(8)->toDateString());
        $hotelBill = $mk('hotel', 'Hotel Billing Software', 'Hotel Billing Software', 1500, 'monthly', today()->subMonths(4)->day(5), today()->subMonths(4)->day(5));
        $jar = $mk('jar', 'Jar Management Application', 'Jar Management App', 500, 'monthly', today()->subDays(10)->toDateString(), today()->subDays(10)->toDateString());
        $dairy = $mk('dairy', 'Dairy Management Application', 'Dairy Management App', 600, 'monthly', today()->subMonths(2)->toDateString(), today()->subMonths(2)->toDateString());
        $host = $mk('clinic', 'Website Hosting', 'Clinic Website Hosting', 3000, 'yearly', today()->subMonths(10)->toDateString(), today()->addDays(3)->toDateString(), ['end_date' => today()->addDays(20)->toDateString()]);
        $domain = $mk('clinic', 'Domain Renewal', 'kulkarniclinic.in Domain', 900, 'yearly', today()->subMonths(9)->toDateString(), today()->addDays(40)->toDateString());
        $custom = $mk('jar', 'Custom Software Development', 'Delivery Route Module', 12000, 'one_time', today()->subDays(20)->toDateString(), today()->addDays(5)->toDateString());
        $mk('old', 'Kirana Billing Application', 'Billing Software (Joshi)', 300, 'monthly', today()->subMonths(5)->toDateString(), today()->subMonths(5)->toDateString(), ['status' => 'paused']);

        // Catch the history up: confirm every past-due payment except the most recent one or two (left overdue on purpose).
        $leaveOverdue = [$jar->id => 1, $dairy->id => 0];
        foreach (Subscription::where('status', 'active')->get() as $s) {
            $skip = $leaveOverdue[$s->id] ?? 0;
            while (true) {
                $p = $s->payments()->where('status', 'pending')->whereDate('due_date', '<', today())->orderBy('due_date')->first();
                if (! $p) {
                    break;
                }
                $isLastPastDue = ! $s->payments()->where('status', 'pending')->whereDate('due_date', '<', today())->where('id', '!=', $p->id)->exists();
                if ($isLastPastDue && $skip === 1) {
                    break;
                }
                $mode = collect(['cash', 'upi', 'bank_transfer'])->random();
                $billing->markPaid($p, [
                    'paid_at' => min($p->due_date->copy()->addDays(rand(0, 4)), today())->toDateString(),
                    'payment_method' => $mode === 'cash' ? 'offline' : 'online', 'payment_mode' => $mode,
                ]);
                $s->refresh();
            }
        }

        // Make sure at least one payment is due today so the demo shows "today" reminders.
        Payment::pending()->where('subscription_id', $dairy->id)->update(['due_date' => today()->toDateString()]);

        $logs = [
            [$hotelMaint, 'Website created', 'Initial website launched', 'completed', 'high', 40],
            [$hotelMaint, 'Added Google Maps integration', null, 'completed', 'medium', 34],
            [$hotelMaint, 'Updated home page design', 'Refreshed hero and gallery', 'completed', 'medium', 30],
            [$hotelMaint, 'SSL certificate renewed', null, 'completed', 'high', 28],
            [$hotelMaint, 'Client requested menu changes', 'New dinner menu section', 'completed', 'medium', 12],
            [$hotelMaint, 'Menu changes completed', 'Published live', 'completed', 'medium', 11],
            [$kirana, 'Added GST invoice format', 'Client needs GST-ready bills', 'in_progress', 'high', 2],
            [$jar, 'Customer ledger export', 'Excel export of due balances', 'pending', 'low', 1],
            [$custom, 'Delivery route module - phase 1', 'Route planning screen', 'in_progress', 'high', 6],
        ];
        foreach ($logs as $l) {
            ServiceActivity::create([
                'client_id' => $l[0]->client_id, 'subscription_id' => $l[0]->id, 'title' => $l[1], 'description' => $l[2],
                'status' => $l[3], 'priority' => $l[4], 'activity_date' => today()->subDays($l[5])->toDateString(),
                'amount' => $l[1] === 'Delivery route module - phase 1' ? 6000 : null,
            ]);
        }

        // Expenses, bills to pay, other income and udhari.
        $spend = [
            ['Office rent', 'Rent', 800, 'bank_transfer', 'monthly', 'Landlord'], ['Design freelancer', 'Freelancer', 450, 'upi', 'monthly', 'Priya'],
            ['Server hosting', 'Hosting & domains', 250, 'upi', 'none', 'Hostinger'], ['Broadband', 'Internet & phone', 299, 'upi', 'none', 'Jio'],
            ['Client visit travel', 'Travel', 140, 'cash', 'none', null],
        ];
        foreach (range(4, 0) as $ago) {
            foreach ($spend as $i => [$title, $category, $amount, $mode, $repeats, $party]) {
                $on = today()->startOfMonth()->subMonths($ago)->addDays(1 + $i * 4);
                if ($on->gt(today())) {
                    continue;
                }
                Transaction::create([
                    'type' => 'out', 'title' => $title, 'category' => $category, 'amount' => $amount, 'payment_mode' => $mode, 'party' => $party,
                    'paid_on' => $on, 'due_on' => $on, 'anchor_day' => $on->day, 'repeats' => $repeats, 'rolled' => $repeats !== 'none' && $ago > 0,
                ]);
            }
        }
        Transaction::create(['type' => 'out', 'title' => 'Electricity bill', 'category' => 'Office', 'amount' => 420, 'due_on' => today()->subDays(2), 'repeats' => 'none']);
        Transaction::create(['type' => 'in', 'title' => 'Old laptop sold', 'category' => 'Other income', 'amount' => 1500, 'paid_on' => today()->subDays(6), 'payment_mode' => 'cash']);
        foreach ([
            ['Nilesh Pawar', '9822000011', today()->subDay(), [['gave', 5000, 25], ['got', 2000, 9]]],
            ['Sagar (cousin)', '9822000012', null, [['got', 10000, 40], ['gave', 4000, 12]]],
            ['Tea stall', null, null, [['gave', 500, 3]]],
        ] as [$name, $mobile, $settle, $entries]) {
            $person = UdhariPerson::create(['name' => $name, 'mobile' => $mobile, 'settle_on' => $settle]);
            foreach ($entries as [$type, $amount, $days]) {
                $person->entries()->create(['type' => $type, 'amount' => $amount, 'entry_date' => today()->subDays($days), 'payment_mode' => 'cash']);
            }
        }
        CashBalance::create(['cash' => 6500, 'bank' => 84200, 'counted_on' => today()]);
        app(BooksService::class)->bringUpToDate();
    }
}

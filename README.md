# Abnexa ServiceHub

Runs the money side of a small business: clients and their bills, expenses, udhari, cash and bank balance, reminders and work history.
**Laravel 12 (API, Sanctum) · MySQL · React 19 + Vite · Tailwind 4 · Recharts · Lucide · PWA**

```
backend/    Laravel API, scheduler, migrations, demo seeder
frontend/   React app (proxies /api to Laravel in dev)
```

## 1. Backend
Requires PHP 8.2+, Composer, MySQL/MariaDB.

```bash
cd backend
composer install
cp .env.example .env && php artisan key:generate
# create an empty database:  CREATE DATABASE abnexa_servicehub CHARACTER SET utf8mb4;
# then edit DB_* in .env (XAMPP default: user root, empty password)
php artisan migrate --seed        # tables + demo data
php artisan storage:link          # for work-history attachments
php artisan serve                 # http://localhost:8000
```
Demo login: **admin@abnexa.test / password** (change it in Settings → Account).
For a clean start with no demo data, run `php artisan migrate:fresh` and create your user with
`php artisan tinker` → `User::create(['name'=>'You','email'=>'you@x.com','mobile'=>'98…','password'=>'secret123'])`.

## 2. Frontend
```bash
cd frontend
npm install
npm run dev          # http://localhost:5173 (Vite prints the actual port if taken)
npm run build        # production bundle in frontend/dist
```
Dev proxy targets `http://localhost:8000` (override with `VITE_BACKEND`). For production, serve `dist/` from the same domain as `/api`, or set `VITE_API_URL=https://api.example.com/api` at build time.
Open the site on your phone and "Add to Home Screen" to install it as a PWA.

## 3. Reminders & scheduler (the important part)
One command does everything: `php artisan abnexa:run`
(generates due recurring payments → sends reminders → weekly/monthly summaries → expiry notices).
Add this single cron entry on the server:
```
* * * * * cd /path/to/backend && php artisan schedule:run >> /dev/null 2>&1
```
It runs every minute but only acts after your **preferred notification time**, and every send is de-duplicated, so repeats are harmless. Locally you can run `php artisan schedule:work`, or press **Settings → Run reminder check now**.

**Reminder rules**: monthly/quarterly/custom/one-time → 3 days before, on the due date, then overdue (repeats every N days, default 2). Yearly → 8 days, 3 days, on the date, then overdue. Offsets and message templates are editable in Settings. Reminders stop the moment a payment is confirmed (or the service is paused/cancelled).

**Real SMS**: by default `SMS_DRIVER=log` (messages are generated and logged, not delivered). To deliver owner reminders by SMS, set in `backend/.env`:
```
SMS_DRIVER=twilio
TWILIO_SID=…  TWILIO_TOKEN=…
TWILIO_SMS_FROM=+1…            # SMS sender
```
Then **Settings → Send test message**. Note: SMS to Indian numbers generally needs DLT registration. To use MSG91/Fast2SMS instead, add a method in `app/Services/SmsGateway.php`.

**WhatsApp to customers**: no API or setup needed, it uses your own WhatsApp (`BUSINESS_WHATSAPP=9689030201` in `.env` is printed on statements). On a client page press **Statement**, or the WhatsApp icon on any bill. You get an editable message (total, paid, remaining, overdue, pending list) and a PDF statement:
- **Share PDF + message** (phone): shares both at once; pick WhatsApp, then the customer.
- **Open chat**: opens the customer's chat with the message filled in and downloads the PDF to attach.

## How the money works
- **Everything opens on top of the page you are on.** Use **Add** (top right, or the middle button on a phone) or press Ctrl/Cmd + K to search and add from anywhere. Click any row to open it.
- **New work** (Home or the Add menu) is one form for everything: pick or add the client, pick or add the service, price and billing. A one-time project can be split into instalments (it suggests 40% advance, 40% on delivery, 20% at go-live); each one is its own bill. Instalments can be changed until the first one is paid; after that change the unpaid bills.
- **Client bills.** The **Price list** is what you sell. **Client services** is what each client pays for: amount, how often, first due date, end date, status. Bills are made from that, one for **every** period that comes due, even if older ones are unpaid. Months while a service is paused are not billed.
- **Receiving.** Nothing is marked paid automatically. You confirm the amount, date and mode, which creates a receipt (`ABX-YYYY-00001`). If you receive less, keep the rest as a balance or waive it. A bill you don't want to charge can be skipped.
- **Ledger** (a tab on each client) lists every bill and payment in date order with the running balance. The WhatsApp PDF includes it too.
- **Hosting and domains** shows each renewal, what you charge, what it costs you and the profit per year.
- **Money** is the cashbook: all money in and out by month, plus **Bills to pay** for your own rent, salaries and subscriptions. A bill can repeat monthly or yearly.
- **Udhari** is money given to or taken from people. It changes your balance but not your profit.
- **Balance** starts from the cash and bank amounts you enter once. Everything recorded after that updates it.
- **Profit** = client payments + other income - paid expenses.
- **Daily follow-up SMS** lists who to call today, sent after your notification time. Turn it off in Settings.
- **Language**: English or मराठी, from the bottom of the menu or Settings. A WhatsApp message can be sent in either; the PDF and exports are always in English.
- Clients and services with received payments can't be deleted. Mark them inactive or cancelled.

## Updating a live site
1. Back up the database (phpMyAdmin -> Export) and download a copy of the server's `.env` and `uploads` folder. Run `deploy/check_data.sql` and keep the result.
2. Run `deploy/upgrade_all.sql` in phpMyAdmin (or `php artisan migrate --force` after step 3). It is the only upgrade file needed, whichever version is live. It is safe to run twice, and the old app keeps working on the upgraded database.
3. Extract `abnexa-backend-update.zip` (made by `deploy/build-backend-update.sh`) over the `managemant_laravel` folder. It holds no `.env`, `storage` or data. Don't use `build-backend-zip.sh` here: it is for a first install and writes a **new** `.env`.
4. Extract `abnexa-frontend-hostinger.zip` over the web folder, keeping the live `config.js` if you changed it. Don't delete the old folder first: `uploads` is inside it.
5. Run `deploy/check_data.sql` again and compare.

**Never** import `abnexa_database_clean.sql` or `abnexa_database_demo.sql` on a live site, and never run `migrate:fresh`, `migrate:rollback` or `db:seed` there. They delete or overwrite data.

The first visit after the update creates bills for any months that were missed before. Check **Dues** and skip the ones that don't apply.

## Tables
`users, clients, services, subscriptions (incl. milestones, domain, provider, cost_price), payments (incl. is_partial, balance_of_id, waived_amount), payment_reminders, reminder_logs, service_activities, notification_settings, notification_logs, transactions, udhari_people, udhari_entries, cash_balances` (+ Sanctum tokens). Migrations in `backend/database/migrations`.

## API (all under /api, Bearer token)
`POST auth/login` · `GET dashboard` · `GET dues` · `POST work` · `clients` · `services` · `subscriptions` (CRUD, `?hosting=1`) · `payments` (list/edit/delete, `POST payments/{id}/pay`, `/remind`, `GET /receipt`) · `activities` · `notifications`, `notifications/history`, `PATCH reminders/{id}`, `POST reminders/{id}/resend` · `money`, `POST money/balance` · `transactions`, `POST transactions/{id}/pay` · `bills` · `udhari`, `udhari/people/{id}`, `udhari/entries` · `search?q=` · `reports/{profit|expenses|daily|weekly|monthly|yearly|client|service|method|pending}` · `settings`.

# Abnexa ServiceHub

Client, subscription, payment, reminder and work-history manager.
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

**WhatsApp to customers**: no API or setup needed, it uses your own WhatsApp (`BUSINESS_WHATSAPP=9689030201` in `.env` is printed on statements). On a client page press **WhatsApp statement**, or the WhatsApp icon on any payment row. You get an editable message (total, paid, remaining, overdue, pending list) and a PDF statement:
- **Share PDF + message** (phone): shares both at once; pick WhatsApp, then the customer.
- **Open chat**: opens the customer's chat with the message filled in and downloads the PDF to attach.

## How billing works
- **Products & Services** = your catalogue. **Subscriptions** = a service assigned to a client with amount, frequency (monthly/quarterly/yearly/one-time/custom), next due date, end date, status.
- Creating a subscription generates its first pending payment. Payments are **never auto-marked paid**: you confirm with method (online/offline), mode (cash/UPI/bank/other), date and amount. That creates a receipt (`ABX-YYYY-00001`), stops reminders, and generates the next payment from the *previous due date* (so the 15th stays the 15th; 31st clamps to month end).
- All revenue/report figures come from confirmed (paid) payments only.
- Clients/subscriptions with confirmed payments can't be deleted (to protect revenue history) — mark inactive/cancelled.

## Tables
`users, clients, services, subscriptions, payments, payment_reminders, reminder_logs, service_activities, notification_settings, notification_logs` (+ Sanctum tokens). Migrations in `backend/database/migrations`.

## API (all under /api, Bearer token)
`POST auth/login` · `GET dashboard` · `clients` · `services` · `subscriptions` (CRUD) · `payments` (list/edit/delete, `POST payments/{id}/pay`, `/remind`, `GET /receipt`) · `activities` · `notifications`, `notifications/history`, `PATCH reminders/{id}`, `POST reminders/{id}/resend` · `reports/{daily|weekly|monthly|yearly|client|service|method|pending}` · `settings`.

<?php

use App\Http\Controllers\Api\ActivityController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DuesController;
use App\Http\Controllers\Api\MoneyController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\TransactionController;
use App\Http\Controllers\Api\UdhariController;
use App\Http\Middleware\KeepBooksCurrent;
use App\Http\Controllers\Api\WorkController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware(['auth:sanctum', KeepBooksCurrent::class])->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::put('/auth/profile', [AuthController::class, 'update']);

    Route::get('/dashboard', DashboardController::class);
    Route::get('/dues', DuesController::class);
    Route::get('/search', SearchController::class);

    Route::get('/money', [MoneyController::class, 'index']);
    Route::post('/money/balance', [MoneyController::class, 'setBalance']);
    Route::get('/bills', [TransactionController::class, 'bills']);
    Route::apiResource('transactions', TransactionController::class)->only('store', 'update', 'destroy');
    Route::post('/transactions/{transaction}/pay', [TransactionController::class, 'pay']);

    Route::get('/udhari', [UdhariController::class, 'index']);
    Route::get('/udhari/people/{person}', [UdhariController::class, 'show']);
    Route::put('/udhari/people/{person}', [UdhariController::class, 'updatePerson']);
    Route::delete('/udhari/people/{person}', [UdhariController::class, 'destroyPerson']);
    Route::post('/udhari/entries', [UdhariController::class, 'storeEntry']);
    Route::put('/udhari/entries/{entry}', [UdhariController::class, 'updateEntry']);
    Route::delete('/udhari/entries/{entry}', [UdhariController::class, 'destroyEntry']);

    Route::apiResource('clients', ClientController::class);
    Route::apiResource('services', ServiceController::class);
    Route::apiResource('subscriptions', SubscriptionController::class);
    Route::post('/work', [WorkController::class, 'store']);

    Route::apiResource('payments', PaymentController::class)->except('store');
    Route::post('/payments/{payment}/pay', [PaymentController::class, 'pay']);
    Route::post('/payments/{payment}/remind', [PaymentController::class, 'remind']);
    Route::get('/payments/{payment}/receipt', [PaymentController::class, 'receipt']);

    Route::get('/activities', [ActivityController::class, 'index']);
    Route::post('/activities', [ActivityController::class, 'store']);
    Route::post('/activities/{activity}', [ActivityController::class, 'update']); // multipart-friendly update
    Route::delete('/activities/{activity}', [ActivityController::class, 'destroy']);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/history', [NotificationController::class, 'history']);
    Route::post('/notifications/read-all', [NotificationController::class, 'readAll']);
    Route::patch('/reminders/{reminder}', [NotificationController::class, 'updateReminder']);
    Route::post('/reminders/{reminder}/resend', [NotificationController::class, 'resend']);

    Route::get('/reports/{type}', [ReportController::class, 'show']);

    Route::get('/settings', [SettingsController::class, 'show']);
    Route::put('/settings', [SettingsController::class, 'update']);
    Route::post('/settings/test-message', [SettingsController::class, 'test']);
    Route::post('/settings/send-summary', [SettingsController::class, 'sendSummary']);
    Route::post('/settings/run-now', [SettingsController::class, 'runNow']);
});

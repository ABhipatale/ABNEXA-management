<?php

namespace App\Http\Middleware;

use App\Services\BooksService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Throwable;

/** First request of the day brings the bills up to date, so amounts are right even if cron is not set up. */
class KeepBooksCurrent
{
    public function __construct(private BooksService $books) {}

    public function handle(Request $request, Closure $next)
    {
        $key = 'abnexa-books-'.today()->toDateString();
        if (Cache::add($key, true, now()->addDay())) {
            try {
                $this->books->bringUpToDate();
            } catch (Throwable $e) {
                Cache::forget($key); // try again on the next request
                report($e);
            }
        }

        return $next($request);
    }
}

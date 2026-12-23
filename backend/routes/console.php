<?php

use Illuminate\Support\Facades\Schedule;

// One entry point, checked every minute so the owner's preferred notification time is honoured.
// All sends are de-duplicated, so running it often is safe.
// Cron:  * * * * * cd /path/to/backend && php artisan schedule:run >> /dev/null 2>&1
Schedule::command('abnexa:run')->everyMinute()->withoutOverlapping();

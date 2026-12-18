<?php

use App\Services\ServerChecks;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Heartbeat: lets the Connections page tell whether the scheduler runs, and whether every minute
Schedule::call(fn () => ServerChecks::beat())->everyMinute()->name('scheduler-heartbeat');

// Employees: sync from HRIS every Monday, 2:00 AM, as HRIS is updated weekly (needs `php artisan schedule:run` every minute)
Schedule::command('employees:sync-hris')
    ->weeklyOn(1, '02:00')
    ->withoutOverlapping();

// Backups: the database and uploaded files every Monday, 1:00 AM (weekly, to save server space); old ones pruned (config/backup.php, docs/backups.md)
Schedule::command('backup:run')
    ->weeklyOn(1, '01:00')
    ->withoutOverlapping();

// Notifications: remind the holders of documents near or past their time limit, every weekday at 8:00 AM
Schedule::command('documents:deadline-reminders')
    ->weekdays()
    ->at('08:00')
    ->withoutOverlapping();

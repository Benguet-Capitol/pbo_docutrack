<?php

namespace App\Console\Commands;

use App\Services\Notifier;
use Illuminate\Console\Command;

/**
 * Every weekday morning: tells whoever holds a document that it is within a working day of its processing time
 * limit, or past it (the notifications bell). One reminder per document per day.
 */
class DocumentDeadlineReminders extends Command
{
    protected $signature = 'documents:deadline-reminders';

    protected $description = 'Notify the holders of documents near or past their processing time limit';

    public function handle(): int
    {
        $sent = Notifier::deadlineReminders();
        $this->info("{$sent} reminder(s) sent.");

        return self::SUCCESS;
    }
}

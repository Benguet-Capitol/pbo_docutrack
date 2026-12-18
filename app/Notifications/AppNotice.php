<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

/**
 * One item of the notifications bell (stored in the database only): what happened, a link to it, and an icon.
 * Built by App\Services\Notifier.
 */
class AppNotice extends Notification
{
    public function __construct(
        public string $kind,
        public string $title,
        public string $body,
        public ?string $url = null,
        public string $icon = 'fa-bell',
        public ?string $key = null,
    ) {
    }

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'kind' => $this->kind,
            'title' => $this->title,
            'body' => $this->body,
            'url' => $this->url,
            'icon' => $this->icon,
            // Groups repeats (e.g. one deadline reminder per document per day)
            'key' => $this->key,
        ];
    }
}

<?php

// Holiday Season look (Christmas + New Year, App\Support\Season): on by itself between these month-day dates each year, off after.
return [
    'enabled' => env('SEASON_THEME', true),
    'start' => env('SEASON_START', '12-01'),
    'end' => env('SEASON_END', '01-06'),
];

<?php

namespace App\Http\Controllers;

use App\Services\XlsxWriter;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * "Export to Excel" on the list pages: the rows the page shows with its current filters (all pages, not just the one
 * on screen), as an .xlsx file. The page sends the rows it already holds, so the export never shows more than the user
 * could already see; it is logged in the Activity Log.
 */
class ExportController extends Controller
{
    public function xlsx(Request $request): BinaryFileResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:100',
            'filters' => 'nullable|string|max:300',
            'headers' => 'required|array|min:1|max:40',
            'headers.*' => 'nullable|string|max:100',
            'rows' => 'present|array|max:' . XlsxWriter::MAX_ROWS,
            'rows.*' => 'array|max:40',
        ]);

        return self::download($validated['title'], $validated['headers'], $validated['rows'], $validated['filters'] ?? null);
    }

    /** The .xlsx as a download named after the title and today, e.g. "Pass Slips 2026-12-18.xlsx" */
    public static function download(string $title, array $headers, array $rows, ?string $filters = null): BinaryFileResponse
    {
        $rows = array_map(fn ($row) => array_map(fn ($value) => is_array($value) ? implode(', ', $value) : $value, array_values($row)), $rows);
        $subtitle = trim(($filters ? "{$filters} · " : '') . count($rows) . ' record' . (count($rows) === 1 ? '' : 's') . ' · Generated ' . now()->format('F j, Y g:i A'));
        $path = XlsxWriter::build($title, array_values($headers), $rows, $subtitle);

        \App\Services\ActivityLogService::log('exported', $title, "Exported {$title} to Excel (" . count($rows) . ' rows)');

        $name = Str::of($title)->replaceMatches('/[^A-Za-z0-9 &()_-]/', '')->trim() . ' ' . now()->format('Y-m-d') . '.xlsx';

        return response()->download($path, $name, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend();
    }
}

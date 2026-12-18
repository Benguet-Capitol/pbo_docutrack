/**
 * "Export to Excel" for the list pages: the rows the page shows with its current filters (every page of the list,
 * not just the one on screen) are sent to /export/xlsx, which returns the .xlsx; the browser then saves it.
 */
export interface ExportColumn<T> {
    label: string;
    value: (row: T) => string | number | null | undefined;
}

import { csrfHeaders } from './csrf';

/** Saves a downloaded file under the name the server gave it */
export const saveResponse = async (response: Response, fallback: string) => {
    if (!response.ok) throw new Error(response.status === 422 ? 'Too many rows to export at once: narrow the filters.' : 'The export failed. Please try again.');
    const blob = await response.blob();
    const name = /filename="?([^";]+)"?/i.exec(response.headers.get('Content-Disposition') ?? '')?.[1] ?? fallback;
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement('a'), { href: url, download: decodeURIComponent(name) });
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export async function exportToExcel<T>(title: string, columns: ExportColumn<T>[], rows: T[], filters?: string): Promise<void> {
    const response = await fetch('/export/xlsx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/octet-stream', ...csrfHeaders() },
        credentials: 'same-origin',
        body: JSON.stringify({
            title,
            filters: filters || null,
            headers: columns.map((c) => c.label),
            rows: rows.map((row) => columns.map((c) => {
                const value = c.value(row);
                return value === undefined ? null : value;
            })),
        }),
    });
    await saveResponse(response, `${title}.xlsx`);
}

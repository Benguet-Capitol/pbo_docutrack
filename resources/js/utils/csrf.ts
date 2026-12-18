/**
 * Headers for a POST with fetch to a web route (CSRF-protected): Laravel's XSRF-TOKEN cookie sent back as
 * X-XSRF-TOKEN (the page has no csrf-token meta tag; /api/* routes are exempt).
 */
export const csrfHeaders = (): Record<string, string> => {
    const cookie = document.cookie.split('; ').find((part) => part.startsWith('XSRF-TOKEN='));
    return {
        'X-Requested-With': 'XMLHttpRequest',
        ...(cookie ? { 'X-XSRF-TOKEN': decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) } : {}),
    };
};

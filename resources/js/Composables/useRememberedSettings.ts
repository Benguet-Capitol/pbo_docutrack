import { watch, type Ref } from 'vue';
import { usePage } from '@inertiajs/vue3';

/**
 * useRememberedSettings: a list page's settings (per page, year, sort, filters) kept between visits, per user and per
 * browser. Restored once when the page opens, then saved whenever one changes. A setting the page's link already sets
 * (e.g. ?year= from the navbar search) is not overwritten: pass it in `skip`.
 * @param list - the list's name, e.g. 'leaves'
 * @param settings - the refs to keep, by name
 * @param skip - names not to restore this time
 */
export function useRememberedSettings(list: string, settings: Record<string, Ref<any>>, skip: string[] = []) {
    let userId: number | string = 'guest';
    try {
        userId = (usePage().props.auth as any)?.user?.id ?? 'guest';
    } catch {
        // Outside a page (tests): kept for the browser only
    }
    const key = `docutrack_list_${userId}_${list}`;

    try {
        const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
        if (saved && typeof saved === 'object') {
            Object.entries(settings).forEach(([name, setting]) => {
                if (name in saved && !skip.includes(name) && saved[name] !== undefined) setting.value = saved[name];
            });
        }
    } catch {
        // Unreadable or blocked storage: the page's defaults stay
    }

    watch(
        () => Object.fromEntries(Object.entries(settings).map(([name, setting]) => [name, setting.value])),
        (values) => {
            try {
                localStorage.setItem(key, JSON.stringify(values));
            } catch {
                // Not critical: the settings just won't be remembered
            }
        },
        { deep: true },
    );
}

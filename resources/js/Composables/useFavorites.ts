import { computed, ref, watch } from 'vue';
import { usePage } from '@inertiajs/vue3';
import { csrfHeaders } from '@/utils/csrf';

/**
 * Favorites (App\Services\Favorites, as on pbo-registryV2): the user's starred pages and records, whether this page
 * or a search result is starred, and starring / renaming / removing. One list shared by the star and the search box.
 */
export interface Favorite {
    kind: 'page' | 'record';
    title: string;
    subtitle: string;
    icon: string;
    url: string;
    fingerprint: string;
}

const list = ref<Favorite[]>([]);
const message = ref<{ text: string; error: boolean } | null>(null);
let messageTimer: ReturnType<typeof setTimeout> | undefined;

/** A page's address within this system: its path and query, never another site */
export const localUrl = (url: string): string => {
    try {
        const parsed = new URL(url, window.location.origin);
        return parsed.origin === window.location.origin ? parsed.pathname + parsed.search : '';
    } catch {
        return '';
    }
};

export function useFavorites() {
    const page = usePage();
    // Each page visit brings the list afresh (re-checked against permissions)
    watch(() => (page.props as any).favorites as Favorite[] | undefined, (value) => (list.value = value ?? []), { immediate: true });

    const pageFavorite = computed(() => list.value.find((f) => f.kind === 'page' && f.url === localUrl(page.url)) ?? null);
    const favoriteFor = (url: string) => list.value.find((f) => f.url === localUrl(url)) ?? null;

    const say = (text: string, error = false) => {
        message.value = { text, error };
        clearTimeout(messageTimer);
        messageTimer = setTimeout(() => (message.value = null), 3000);
    };

    async function send(method: string, url: string, body?: object) {
        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...csrfHeaders() },
                credentials: 'same-origin',
                body: body ? JSON.stringify(body) : undefined,
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                say(data.message ?? 'Favorites could not be saved. Please try again.', true);
                return;
            }
            list.value = data.favorites ?? list.value;
            (page.props as any).favorites = list.value;
            if (data.message) say(data.message);
        } catch {
            say('Favorites could not be saved. Check your connection.', true);
        }
    }

    /** The page's own title (the header's h2 text, without the (i) / (?) buttons), else the browser tab's */
    function pageTitle(): string {
        const heading = document.querySelector('header h2');
        const text = heading
            ? Array.from(heading.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim()
            : '';
        return text || document.title.split(' - ')[0] || 'Page';
    }

    const starPage = () => send('POST', '/favorites', { kind: 'page', url: localUrl(page.url), label: pageTitle() });
    const starRecord = (item: { url: string; title: string }, icon?: string) =>
        send('POST', '/favorites', { kind: 'record', url: localUrl(item.url), label: item.title, icon });
    const remove = (favorite: Favorite) => send('DELETE', `/favorites/${favorite.fingerprint}`);
    const rename = (favorite: Favorite, label: string) => send('PATCH', `/favorites/${favorite.fingerprint}`, { label });

    return { list, message, pageFavorite, favoriteFor, starPage, starRecord, remove, rename };
}

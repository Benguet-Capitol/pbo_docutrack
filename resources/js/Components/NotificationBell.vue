<template>
    <div ref="root" class="relative">
        <button
            type="button"
            class="relative inline-flex items-center justify-center rounded-md p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition duration-150"
            :aria-label="badge ? `Notifications: ${unread} new, ${pending.length} waiting on you` : 'Notifications'"
            :aria-expanded="open"
            title="Notifications"
            @click="toggle"
        >
            <i class="fas fa-bell text-lg" :class="{ wiggle }"></i>
            <!-- New notices plus documents waiting on you: red when something is new or overdue, else amber -->
            <span
                v-if="badge"
                class="absolute -top-0.5 -right-0.5 min-w-[1.15rem] h-[1.15rem] px-1 rounded-full text-white text-[10px] font-bold leading-[1.15rem] text-center tabular-nums ring-2 ring-white dark:ring-gray-800"
                :class="urgent ? 'bg-red-600' : 'bg-amber-500'"
                :title="`${unread} new, ${pending.length} waiting on you`"
            >{{ badge > 99 ? '99+' : badge }}</span>
        </button>

        <div
            v-if="open"
            class="absolute right-0 mt-2 z-50 w-[min(26rem,calc(100vw-2rem))] rounded-lg border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800 overflow-hidden"
            role="dialog"
            aria-label="Notifications"
        >
            <!-- One list: the documents waiting on you (most urgent first), then the recent notices -->
            <div class="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 dark:border-gray-700">
                <h3 class="text-sm font-semibold text-gray-900 dark:text-gray-100"><i class="fas fa-bell mr-1.5 text-emerald-600 dark:text-emerald-400"></i>Notifications</h3>
                <button v-if="unread" type="button" class="text-xs text-emerald-700 hover:underline dark:text-emerald-400" @click="readAll">Mark all as read</button>
            </div>

            <div class="max-h-[65vh] overflow-y-auto">
                <p v-if="loading && !loaded" class="px-4 py-6 text-center text-xs text-gray-500"><i class="fas fa-spinner fa-spin mr-1"></i>Loading…</p>

                <template v-else>
                    <!-- Waiting on you (with Documents access) -->
                    <section v-if="canPending && pending.length">
                        <h4 class="sticky top-0 z-10 flex items-center gap-2 px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border-y border-amber-100 dark:bg-amber-900/30 dark:text-amber-200 dark:border-amber-900/40">
                            <i class="fas fa-inbox"></i>Waiting on you
                            <span class="ml-auto px-1.5 rounded-full text-[10px] text-white tabular-nums" :class="lapsed ? 'bg-red-600' : 'bg-amber-500'">{{ pending.length }}</span>
                        </h4>
                        <ul class="divide-y divide-gray-100 dark:divide-gray-700">
                            <li v-for="doc in shownPending" :key="doc.id">
                                <button type="button" class="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700/60" @click="go(doc.url)">
                                    <span class="flex items-center gap-2">
                                        <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full" :class="STATE_TONE[doc.state]">{{ doc.state }}</span>
                                        <span class="text-xs font-semibold text-gray-900 dark:text-gray-100">{{ doc.tracking_no }}</span>
                                        <span class="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap" :class="doc.lapsed ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' : doc.used >= 75 ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'">{{ doc.left }}</span>
                                    </span>
                                    <span class="block text-[11px] text-gray-600 dark:text-gray-300 mt-1 truncate">{{ doc.document_type }} · {{ doc.particulars || '—' }}</span>
                                    <span class="block text-[10px] text-gray-400 mt-0.5"><i class="fas fa-clock mr-1"></i>Waiting {{ waited(doc.since) }}</span>
                                </button>
                            </li>
                        </ul>
                        <div class="px-4 py-1.5 text-right">
                            <button type="button" class="text-xs text-emerald-700 hover:underline dark:text-emerald-400" @click="go(route('documents.index'))">
                                {{ pending.length > shownPending.length ? `All ${pending.length} in Documents` : 'Open Documents' }} <i class="fas fa-arrow-right text-[10px]"></i>
                            </button>
                        </div>
                    </section>

                    <!-- Recent notices -->
                    <section v-if="items.length">
                        <h4 class="sticky top-0 z-10 flex items-center gap-2 px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-wider bg-gray-50 text-gray-600 border-y border-gray-100 dark:bg-gray-900/40 dark:text-gray-300 dark:border-gray-700">
                            <i class="fas fa-clock-rotate-left"></i>Recent
                            <span v-if="unread" class="ml-auto px-1.5 rounded-full text-[10px] text-white bg-red-600 tabular-nums">{{ unread }} new</span>
                        </h4>
                        <ul class="divide-y divide-gray-100 dark:divide-gray-700">
                            <li v-for="item in items" :key="item.id">
                                <button
                                    type="button"
                                    class="w-full text-left flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/60"
                                    :class="{ 'bg-emerald-50/60 dark:bg-emerald-900/10': !item.read }"
                                    @click="openItem(item)"
                                >
                                    <span class="mt-0.5 w-8 h-8 shrink-0 rounded-full grid place-items-center" :class="tone(item.kind)">
                                        <i class="fas text-xs" :class="item.icon || 'fa-bell'"></i>
                                    </span>
                                    <span class="min-w-0 flex-1">
                                        <span class="flex items-start gap-2">
                                            <span class="text-xs font-semibold text-gray-900 dark:text-gray-100 flex-1">{{ item.title }}</span>
                                            <span v-if="!item.read" class="mt-1 w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-label="Unread"></span>
                                        </span>
                                        <span class="block text-[11px] text-gray-600 dark:text-gray-300 leading-snug mt-0.5">{{ item.body }}</span>
                                        <span class="block text-[10px] text-gray-400 mt-1">{{ ago(item.at) }}</span>
                                    </span>
                                </button>
                            </li>
                        </ul>
                    </section>

                    <div v-if="!items.length && !pending.length" class="px-4 py-8 text-center text-xs text-gray-500 dark:text-gray-400">
                        <i class="fas fa-circle-check text-2xl text-emerald-400 mb-2 block"></i>
                        You're all caught up.
                        <span class="block mt-1">{{ canPending ? 'Documents waiting on you, forms filed for you and documents you created that were ended are shown here.' : 'Forms filed for you are shown here.' }}</span>
                    </div>
                </template>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { router, usePage } from '@inertiajs/vue3';
import { csrfHeaders } from '@/utils/csrf';

/**
 * The notifications bell in the top bar (NotificationController), refreshed every minute. One list:
 * - Waiting on you (with Documents access): the documents waiting on the user, most urgent first
 * - Recent: the latest notices (forms filed for you, documents ended, forwarded to an office); opening one marks it read
 */
interface Item { id: string; kind: string; title: string; body: string; url: string | null; icon: string; read: boolean; at: string }
interface PendingDocument { id: number; tracking_no: string; document_type: string; particulars: string | null; state: 'To receive' | 'Pending' | 'To forward'; since: string; lapsed: boolean; used: number; left: string; url: string }

const STATE_TONE: Record<string, string> = {
    'To receive': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    Pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    'To forward': 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
};

const page = usePage();
const unread = ref<number>(Number((page.props as any).notifications_unread ?? 0));
const items = ref<Item[]>([]);
const pending = ref<PendingDocument[]>([]);
const canPending = ref(false);
const loaded = ref(false);
const lapsed = computed(() => pending.value.some((d) => d.lapsed));
// The badge: new notices plus documents waiting on you; red when something is new or overdue
const badge = computed(() => unread.value + pending.value.length);
const urgent = computed(() => unread.value > 0 || lapsed.value);
// The most urgent few; the rest are a click away in Documents
const shownPending = computed(() => pending.value.slice(0, 8));
const open = ref(false);
const loading = ref(false);
const wiggle = ref(false);
const root = ref<HTMLElement | null>(null);

watch(() => (page.props as any).notifications_unread, (count) => {
    if (typeof count === 'number') setUnread(count);
});

const post = (url: string) => fetch(url, { method: 'POST', headers: { Accept: 'application/json', ...csrfHeaders() }, credentials: 'same-origin' });

function setUnread(count: number) {
    if (count > unread.value) {
        wiggle.value = true;
        setTimeout(() => (wiggle.value = false), 700);
    }
    unread.value = count;
}

function apply(data: { unread: number; items: Item[]; pending: PendingDocument[] | null }) {
    items.value = data.items;
    setUnread(data.unread);
    canPending.value = Array.isArray(data.pending);
    pending.value = data.pending ?? [];
    loaded.value = true;
}

async function load() {
    loading.value = true;
    try {
        const response = await fetch('/notifications', { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
        if (!response.ok) return;
        apply(await response.json());
    } catch {
        // Offline: try again on the next refresh
    } finally {
        loading.value = false;
    }
}

const toggle = () => {
    open.value = !open.value;
    if (open.value) load();
};

async function openItem(item: Item) {
    if (!item.read) {
        item.read = true;
        unread.value = Math.max(0, unread.value - 1);
        post(`/notifications/${item.id}/read`).catch(() => {});
    }
    go(item.url);
}

function go(url: string | null) {
    open.value = false;
    if (url) router.visit(url);
}

async function readAll() {
    items.value.forEach((item) => (item.read = true));
    unread.value = 0;
    await post('/notifications/read-all').catch(() => {});
}

const waited = (since: string) => {
    const minutes = Math.max(0, (Date.now() - new Date(since).getTime()) / 60000);
    if (minutes < 60) return `${Math.floor(minutes)} min`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} hr`;
    const days = Math.floor(minutes / 1440);
    return `${days} day${days === 1 ? '' : 's'}`;
};

const tone = (kind: string) => ({
    document_forwarded: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    document_ended: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    form_filed: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
}[kind] ?? 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300');

const ago = (iso: string) => {
    const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
    if (seconds < 7 * 86400) return `${Math.floor(seconds / 86400)} day${seconds < 2 * 86400 ? '' : 's'} ago`;
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

// Close when clicking elsewhere or pressing Esc
const onClick = (event: MouseEvent) => {
    if (open.value && root.value && !root.value.contains(event.target as Node)) open.value = false;
};
const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') open.value = false;
};

// The count, every minute: only while the tab is visible and the user is active (within 10 minutes), so an idle
// screen doesn't keep the session alive forever (SessionTimeout signs it out as usual)
const IDLE_MS = 10 * 60 * 1000;
const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
let lastActive = Date.now();
const onActivity = () => {
    const wasIdle = Date.now() - lastActive > IDLE_MS;
    lastActive = Date.now();
    if (wasIdle) refresh();
};
let timer: ReturnType<typeof setInterval> | undefined;
const refresh = async () => {
    if (document.visibilityState !== 'visible' || Date.now() - lastActive > IDLE_MS) return;
    try {
        const response = await fetch('/notifications', { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
        if (response.ok) {
            apply(await response.json());
        }
    } catch {
        // Offline: the next minute tries again
    }
};

onMounted(() => {
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    ACTIVITY.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
    refresh();
    timer = setInterval(refresh, 60_000);
});
onBeforeUnmount(() => {
    document.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
    ACTIVITY.forEach((name) => window.removeEventListener(name, onActivity));
    clearInterval(timer);
});
</script>

<style scoped>
.wiggle {
    animation: wiggle 0.6s ease-in-out;
}
@keyframes wiggle {
    0%, 100% { transform: rotate(0); }
    20% { transform: rotate(-15deg); }
    40% { transform: rotate(12deg); }
    60% { transform: rotate(-8deg); }
    80% { transform: rotate(5deg); }
}
</style>

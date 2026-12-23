<template>
    <Teleport to="body">
        <div v-if="warning || ended" class="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
            <div class="w-full max-w-sm overflow-hidden rounded-lg bg-white shadow-xl dark:bg-gray-800 animate-scaleInUp" role="alertdialog" aria-modal="true" aria-labelledby="session-timeout-title" aria-describedby="session-timeout-text">
                <div class="border-t-[3px] border-t-emerald-600 px-6 pt-5 text-center dark:border-t-emerald-400">
                    <span class="mx-auto grid h-12 w-12 place-items-center rounded-full" :class="ended ? 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300' : 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300'">
                        <i class="fas text-xl" :class="ended ? 'fa-lock' : 'fa-hourglass-half'"></i>
                    </span>
                    <h3 id="session-timeout-title" class="mt-3 text-base font-semibold text-gray-900 dark:text-gray-100">{{ ended ? 'Your session has ended' : 'You are about to be signed out' }}</h3>
                    <template v-if="!ended">
                        <p id="session-timeout-text" class="mt-1 text-xs text-gray-600 dark:text-gray-300">No activity for a while. You will be signed out in</p>
                        <p class="mt-2 font-mono text-3xl font-bold tabular-nums text-amber-600 dark:text-amber-300" aria-live="polite">{{ countdown }}</p>
                    </template>
                    <p v-else id="session-timeout-text" class="mt-1 text-xs text-gray-600 dark:text-gray-300">
                        You were signed out after a period of no activity. Sign in again to continue; a new entry you hadn't saved is offered back (Restore) when you reopen its form.
                    </p>
                </div>
                <div class="mt-5 flex justify-center gap-2 border-t border-gray-200 bg-gray-50 px-6 py-3 dark:border-gray-700 dark:bg-gray-900/30">
                    <template v-if="!ended">
                        <button ref="stayButton" type="button" class="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60" :disabled="busy" @click="stay">
                            <i class="fas mr-1.5" :class="busy ? 'fa-spinner fa-spin' : 'fa-check'"></i>Stay signed in
                        </button>
                        <button type="button" class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700" @click="signOut">Sign out</button>
                    </template>
                    <button v-else type="button" class="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700" @click="signInAgain">
                        <i class="fas fa-right-to-bracket mr-1.5"></i>Sign in again
                    </button>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { markSignedOut } from '@/seasonal';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { router, usePage } from '@inertiajs/vue3';
import axios from 'axios';

/**
 * "Stay signed in" (as on pbo-registryV2): two minutes before the session ends for lack of requests, a warning with a
 * countdown; "Stay signed in" keeps it. The last contact with the server is shared by every open tab (localStorage),
 * so working in one tab doesn't sign out another.
 */
const page = usePage();
const KEY = 'docutrack_last_server_contact';
const WARN_MS = 2 * 60 * 1000;
const lifetimeMs = computed(() => Number((page.props.auth as any)?.session_lifetime ?? 120) * 60 * 1000);

const now = ref(Date.now());
const lastContact = ref(Date.now());
const busy = ref(false);
const ended = ref(false);
const stayButton = ref<HTMLButtonElement | null>(null);

const read = () => {
    try {
        return Number(localStorage.getItem(KEY)) || 0;
    } catch {
        return 0;
    }
};
function touch() {
    lastContact.value = Date.now();
    ended.value = false;
    try {
        localStorage.setItem(KEY, String(lastContact.value));
    } catch {
        // This tab still keeps count
    }
}

const remaining = computed(() => lastContact.value + lifetimeMs.value - now.value);
const warning = computed(() => !ended.value && remaining.value > 0 && remaining.value <= WARN_MS);
const countdown = computed(() => {
    const s = Math.max(0, Math.ceil(remaining.value / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
});
watch(warning, async (shown) => {
    if (shown) {
        await nextTick();
        stayButton.value?.focus();
    }
});

function tick() {
    now.value = Date.now();
    lastContact.value = Math.max(lastContact.value, read());
    if (remaining.value <= 0) ended.value = true;
}

async function stay() {
    busy.value = true;
    try {
        const response = await fetch('/session/keep-alive', { headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' });
        if (response.status === 401 || response.status === 419) ended.value = true;
        else touch();
    } catch {
        // Offline: the warning stays, so they can try again
    } finally {
        busy.value = false;
    }
}

// Unsaved create forms stay in the browser (useDraft), so signing in again offers them back
const signInAgain = () => window.location.reload();
const signOut = () => {
    markSignedOut();
    router.post(route('logout'));
};

// Every answer from the server counts as contact: page visits, axios and fetch
let timer: ReturnType<typeof setInterval> | undefined;
let interceptor: number | undefined;
let originalFetch: typeof window.fetch | undefined;
let patchedFetch: typeof window.fetch | undefined;
const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) tick();
};
const stopFinish = router.on('finish', touch);

onMounted(() => {
    touch();
    interceptor = axios.interceptors.response.use(
        (response) => {
            touch();
            return response;
        },
        (error) => {
            if (error?.response) touch();
            return Promise.reject(error);
        },
    );
    originalFetch = window.fetch;
    const base = originalFetch;
    patchedFetch = async (...args: Parameters<typeof window.fetch>) => {
        const response = await base(...args);
        if (response.url.startsWith(window.location.origin) && response.status !== 401 && response.status !== 419) touch();
        return response;
    };
    window.fetch = patchedFetch;
    timer = setInterval(tick, 1000);
    window.addEventListener('storage', onStorage);
});
onBeforeUnmount(() => {
    clearInterval(timer);
    stopFinish();
    if (interceptor !== undefined) axios.interceptors.response.eject(interceptor);
    if (originalFetch && window.fetch === patchedFetch) window.fetch = originalFetch;
    window.removeEventListener('storage', onStorage);
});
</script>

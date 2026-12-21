<template>
    <div v-if="hint" class="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded bg-gray-900 px-4 py-2 text-xs font-medium text-white shadow-lg dark:bg-gray-950" role="status">{{ hint }}</div>

    <!-- The "?" sheet: the shortcuts this user can use (also from the user menu) -->
    <Teleport to="body">
        <div v-if="showSheet" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" @click.self="showSheet = false">
            <div class="w-full max-w-lg rounded-lg bg-white shadow-xl dark:bg-gray-800 overflow-hidden animate-scaleInUp" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title">
                <div class="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-emerald-50 to-emerald-100 dark:from-gray-700 dark:to-gray-600 dark:border-gray-600">
                    <h3 id="shortcuts-title" class="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2"><i class="fas fa-keyboard text-emerald-600 dark:text-emerald-400"></i>Keyboard shortcuts</h3>
                    <button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200" aria-label="Close" @click="showSheet = false"><i class="fas fa-times"></i></button>
                </div>
                <div class="px-6 py-4 space-y-4 max-h-[65vh] overflow-y-auto">
                    <section v-for="s in sections" v-show="s.items.length" :key="s.title">
                        <h4 class="mb-2 text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">{{ s.title }}</h4>
                        <ul class="divide-y divide-gray-100 dark:divide-gray-700">
                            <li v-for="item in s.items" :key="item.label" class="flex items-center justify-between gap-3 py-1.5 text-xs text-gray-700 dark:text-gray-300">
                                <span>{{ item.label }}</span>
                                <span class="flex shrink-0 items-center gap-1">
                                    <kbd v-for="k in item.keys" :key="k" :class="KBD">{{ k }}</kbd>
                                    <template v-if="item.alt">
                                        <span class="px-0.5 text-gray-400">or</span>
                                        <kbd v-for="k in item.alt" :key="`alt-${k}`" :class="KBD">{{ k }}</kbd>
                                    </template>
                                </span>
                            </li>
                        </ul>
                    </section>
                    <p class="text-[11px] text-gray-500 dark:text-gray-400">Shortcuts don't fire while you type in a field or while a window is open (except Esc).</p>
                </div>
                <div class="flex justify-end px-6 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30">
                    <button type="button" class="px-4 py-2 text-xs font-semibold text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-700" @click="showSheet = false">Close</button>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { router } from '@inertiajs/vue3';
import { usePermissions } from '@/Composables/usePermissions';

/**
 * Page-wide keyboard shortcuts (as on pbo-registryV2), and the "?" sheet listing the ones this user can use
 * ("/" and Ctrl K live in GlobalSearch). Not while typing in a field, nor while a window (modal) is open.
 * - N: the page's Create button (marked data-shortcut="create")
 * - Ctrl+S / Ctrl+Enter: the open form's Save (marked data-shortcut="save"; never Delete or End)
 * - G then a letter: go to a module the user can open
 * - ?: this list (also "Keyboard shortcuts" in the user menu, through the shortcuts:open event)
 */
const { can } = usePermissions();

const KBD = 'rounded border border-gray-300 bg-gray-50 px-1.5 py-0.5 font-mono text-[11px] text-gray-800 shadow-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100';

const GO = [
    { key: 'd', label: 'Dashboard', route: 'dashboard', permission: null },
    { key: 't', label: 'Documents (tracking)', route: 'documents.index', permission: 'documents.view' },
    { key: 'r', label: 'Records', route: 'records.index', permission: 'records.view' },
    { key: 'l', label: 'Leaves', route: 'leaves.index', permission: 'leaves.view' },
    { key: 'o', label: 'Travel Orders', route: 'travel-orders.index', permission: 'travel_orders.view' },
    { key: 'p', label: 'Pass Slips', route: 'pass-slips.index', permission: 'pass_slips.view' },
    { key: 's', label: 'Time Slips', route: 'time-slips.index', permission: 'time_slips.view' },
    { key: 'u', label: 'Tardiness / Undertime', route: 'tardiness.index', permission: 'tardiness.view' },
    { key: 'c', label: 'Certificates of Appearance', route: 'certificates-of-appearance.index', permission: 'certificate_of_appearances.view' },
    { key: 'm', label: 'Locator Chart', route: 'locator-chart.index', permission: 'locator_chart.view' },
    { key: 'f', label: 'Feature Map', route: 'feature-map.index', permission: 'feature_map.view' },
    { key: 'e', label: 'Profile', route: 'profile.edit', permission: null },
];
const goTargets = computed(() => GO.filter((g) => route().has(g.route) && (!g.permission || can(g.permission))));

const sections = computed(() => [
    {
        title: 'Anywhere',
        items: [
            ...(can('global_search.use') ? [{ keys: ['/'], alt: ['Ctrl', 'K'], label: 'Search records' }] : []),
            { keys: ['N'], label: "Create a new record (the page's Create button)" },
            { keys: ['Ctrl', 'S'], alt: ['Ctrl', 'Enter'], label: 'Save the open form (once nothing is left to fill in)' },
            { keys: ['?'], label: 'Show this list' },
            { keys: ['Esc'], label: 'Close a menu, the notifications or this list' },
        ],
    },
    { title: 'Go to (press G, then the letter)', items: goTargets.value.map((g) => ({ keys: ['G', g.key.toUpperCase()], label: g.label })) },
]);

const showSheet = ref(false);
const hint = ref('');
let hintTimer: ReturnType<typeof setTimeout> | undefined;
const flash = (text: string) => {
    hint.value = text;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => (hint.value = ''), 1800);
};

const typing = (element: Element | null) =>
    !!element && (['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName) || (element as HTMLElement).isContentEditable);

// Modals are teleported to the end of <body> as a full-screen overlay
const modalOpen = () => !!document.querySelector('body > .fixed.inset-0, body > div > .fixed.inset-0, dialog[open]');

const visible = (element: HTMLElement) => element.offsetParent !== null && !(element as HTMLButtonElement).disabled;

let goPending = false;
let goTimer: ReturnType<typeof setTimeout> | undefined;

const onKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;

    // This list: Esc or ? closes it
    if (showSheet.value) {
        if (event.key === 'Escape' || event.key === '?') {
            event.preventDefault();
            showSheet.value = false;
        }
        return;
    }

    // Ctrl+S / Ctrl+Enter: the open form's Save (even while typing in it), never the browser's "Save page"
    if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.key === 's' || event.key === 'S' || event.key === 'Enter')) {
        const shown = Array.from(document.querySelectorAll<HTMLElement>('[data-shortcut="save"]')).filter((el) => el.offsetParent !== null);
        if (event.key === 'Enter' && !shown.length) return; // Ctrl+Enter elsewhere keeps its usual meaning
        event.preventDefault();
        if (event.repeat) return;
        const save = shown[shown.length - 1]; // the window in front is rendered last
        if (save && !(save as HTMLButtonElement).disabled) save.click();
        else flash(save ? 'Fill in what the form still needs before saving.' : 'Nothing to save here. Ctrl+S saves an open form.');
        return;
    }

    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
    if (typing(document.activeElement) || modalOpen()) return;

    if (goPending) {
        goPending = false;
        clearTimeout(goTimer);
        const target = goTargets.value.find((g) => g.key === event.key.toLowerCase());
        if (target) {
            event.preventDefault();
            router.visit(route(target.route));
        } else if (event.key !== 'Shift') {
            flash('No page on that letter. Press ? for the list.');
        }
        return;
    }

    if (event.key === '?') {
        event.preventDefault();
        showSheet.value = true;
    } else if (event.key === 'n' || event.key === 'N') {
        const button = Array.from(document.querySelectorAll<HTMLElement>('[data-shortcut="create"]')).find(visible);
        if (button) {
            event.preventDefault();
            button.click();
        }
    } else if (event.key === 'g' || event.key === 'G') {
        goPending = true;
        flash('Go to… (press a letter)');
        goTimer = setTimeout(() => (goPending = false), 1500);
    }
};

const openSheet = () => (showSheet.value = true);
onMounted(() => {
    window.addEventListener('keydown', onKey);
    window.addEventListener('shortcuts:open', openSheet);
});
onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('shortcuts:open', openSheet);
    clearTimeout(goTimer);
    clearTimeout(hintTimer);
});
</script>

<template>
    <Teleport to="body">
        <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" @click.self="close">
            <div class="w-full max-w-lg rounded-lg bg-white shadow-xl dark:bg-gray-800 overflow-hidden animate-scaleInUp" role="dialog" aria-modal="true" aria-labelledby="whats-new-title">
                <div class="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
                    <p class="text-[10.5px] font-bold uppercase tracking-widest text-emerald-100">What's new in DocuTrack</p>
                    <h3 id="whats-new-title" class="text-lg font-semibold leading-tight">{{ isPast ? 'Past updates' : `Updates in ${monthName(thisMonth)}` }}</h3>
                    <p class="text-[11px] text-emerald-100 mt-0.5">
                        <template v-if="isPast">{{ monthName(viewing) }} · {{ countText }}</template>
                        <template v-else>{{ releases.length ? `${countText} this month, the latest first` : 'Nothing yet this month' }}</template>
                    </p>
                </div>

                <!-- Past updates: pick a month (the latest first) -->
                <div v-if="isPast" class="flex items-center gap-2 px-6 py-2.5 border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
                    <button type="button" class="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-emerald-700 disabled:opacity-30 disabled:hover:bg-transparent dark:hover:bg-gray-700" :disabled="!newerMonth" title="Newer month" aria-label="Newer month" @click="newerMonth && (viewing = newerMonth)">
                        <i class="fas fa-chevron-left text-xs"></i>
                    </button>
                    <label class="sr-only" for="whats-new-month">Month</label>
                    <select id="whats-new-month" v-model="viewing" class="flex-1 rounded-md border-gray-300 py-1.5 text-xs focus:border-emerald-500 focus:ring-emerald-500 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100">
                        <option v-for="m in pastMonths" :key="m" :value="m">{{ monthName(m) }}</option>
                    </select>
                    <button type="button" class="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-emerald-700 disabled:opacity-30 disabled:hover:bg-transparent dark:hover:bg-gray-700" :disabled="!olderMonth" title="Older month" aria-label="Older month" @click="olderMonth && (viewing = olderMonth)">
                        <i class="fas fa-chevron-right text-xs"></i>
                    </button>
                </div>

                <div ref="body" class="max-h-[60vh] overflow-y-auto">
                    <div v-if="!releases.length" class="px-6 py-10 text-center text-xs text-gray-500 dark:text-gray-400">
                        <i class="fas fa-wand-magic-sparkles text-2xl text-emerald-300 dark:text-emerald-700 mb-2 block"></i>
                        No updates yet this month. New ones are listed here as they come.
                    </div>

                    <!-- One per update (date), the latest on top; within each, grouped by the sidebar's sections -->
                    <article v-for="r in releases" :key="r.id" class="border-b border-gray-100 last:border-b-0 dark:border-gray-700">
                        <div class="sticky top-0 z-10 flex items-center gap-2 px-6 py-2 bg-gray-50/95 border-b border-gray-100 backdrop-blur dark:bg-gray-900/90 dark:border-gray-700">
                            <i class="fas fa-calendar-day text-emerald-600 dark:text-emerald-400 text-xs"></i>
                            <span class="text-xs font-bold text-gray-800 dark:text-gray-100">{{ dateOf(r.id) }}</span>
                            <span class="min-w-0 truncate text-[11px] text-gray-500 dark:text-gray-400">· {{ r.title }}</span>
                            <span v-if="r.isNew" class="ml-auto shrink-0 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">New</span>
                        </div>
                        <div class="px-6 py-4 space-y-4">
                            <section v-for="g in r.groups" :key="g.key">
                                <h4 class="mb-2.5 flex items-center gap-2 rounded-r border-l-4 px-3 py-1.5 text-xs font-bold uppercase tracking-wider" :class="g.look">
                                    <i class="fas" :class="g.icon"></i>{{ g.label }}
                                    <span class="ml-auto rounded-full bg-white/70 px-1.5 text-[10px] font-semibold normal-case tracking-normal dark:bg-black/20">{{ g.notes.length }}</span>
                                </h4>
                                <ul class="space-y-3">
                                    <li v-for="(note, i) in g.notes" :key="i" class="flex gap-3">
                                        <span class="mt-0.5 w-7 h-7 shrink-0 rounded-full grid place-items-center bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                            <i class="fas text-xs" :class="note.icon"></i>
                                        </span>
                                        <span class="text-xs leading-relaxed text-gray-700 dark:text-gray-300">
                                            <template v-for="(p, pi) in parts(note.text)" :key="pi"><b v-if="p.bold" class="text-gray-900 dark:text-gray-100">{{ p.text }}</b><template v-else>{{ p.text }}</template></template>
                                            <Link
                                                v-if="note.guide && canGuide(note.guide)"
                                                :href="route('feature-map.show', note.guide)"
                                                class="ml-1 whitespace-nowrap text-emerald-700 hover:underline dark:text-emerald-400"
                                                @click="close"
                                            >Learn more <i class="fas fa-arrow-right text-[9px]"></i></Link>
                                        </span>
                                    </li>
                                </ul>
                            </section>
                        </div>
                    </article>
                </div>

                <div class="flex items-center justify-between gap-2 px-6 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30">
                    <button v-if="isPast" type="button" class="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400" @click="viewing = thisMonth">
                        <i class="fas fa-arrow-left text-[10px] mr-1"></i>Back to {{ monthName(thisMonth) }}
                    </button>
                    <button v-else-if="pastMonths.length" type="button" class="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400" @click="viewing = pastMonths[0]">
                        <i class="fas fa-clock-rotate-left text-[10px] mr-1"></i>View past updates
                    </button>
                    <span v-else></span>
                    <button type="button" class="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg" @click="close">Got it</button>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { Link, usePage } from '@inertiajs/vue3';
import { usePermissions } from '@/Composables/usePermissions';
import { LATEST, RELEASES, groupedNotes } from '@/whatsNew';
import { moduleByKey } from '@/Pages/FeatureMap/featureMapSpecs';
import { csrfHeaders } from '@/utils/csrf';

/**
 * "What's new": this month's updates, one per date with the latest on top (a new month starts empty). Shown once after
 * each update (the user's whats_new_seen), and again from the user menu.
 */
const { can } = usePermissions();
const page = usePage();
const open = ref(false);
const seenAtOpen = ref<string>((page.props.auth as any)?.user?.whats_new_seen ?? '');

// This month (YYYY-MM, the computer's own date)
const today = new Date();
const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
const monthName = (month: string) => {
    const [y, m] = month.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

// Every update this user has notes in, the latest first, each grouped by area
const visible = computed(() =>
    [...RELEASES]
        .sort((a, b) => b.id.localeCompare(a.id))
        .map((r) => ({ ...r, groups: groupedNotes(r, can), isNew: r.id > seenAtOpen.value }))
        .filter((r) => r.groups.length),
);
const inMonth = (month: string) => visible.value.filter((r) => r.id.startsWith(month));

// The month shown: this month, or a past one ("View past updates")
const viewing = ref(thisMonth);
const isPast = computed(() => viewing.value !== thisMonth);
const releases = computed(() => inMonth(viewing.value));
const pastMonths = computed(() => [...new Set(visible.value.map((r) => r.id.slice(0, 7)).filter((m) => m < thisMonth))]);
const newerMonth = computed(() => pastMonths.value[pastMonths.value.indexOf(viewing.value) - 1] ?? null);
const olderMonth = computed(() => pastMonths.value[pastMonths.value.indexOf(viewing.value) + 1] ?? null);
const countText = computed(() => `${releases.value.length} update${releases.value.length === 1 ? '' : 's'}`);
const body = ref<HTMLElement | null>(null);
watch(viewing, async () => {
    await nextTick();
    body.value?.scrollTo({ top: 0 });
});

// What pops up after an update: only this month's
const current = computed(() => inMonth(thisMonth));
const release = computed(() => current.value[0]);
const notes = computed(() => current.value.flatMap((r) => r.groups.flatMap((g) => g.notes)));

// A "Learn more" link only to Feature Map pages the user can open
const canGuide = (key: string) => {
    const spec = moduleByKey(key);
    return can('feature_map.view') && !!spec && (!spec.opens || can(spec.opens));
};

// Seen in this browser tab already (so a failed save, or the user leaving it open, never repeats it on every page)
const SESSION_KEY = `docutrack_whats_new_${LATEST}`;
const sessionSeen = () => {
    try {
        return sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
        return false;
    }
};
const markSessionSeen = () => {
    try {
        sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
        // Not critical
    }
};

const close = () => {
    open.value = false;
    const seen = (page.props.auth as any)?.user?.whats_new_seen ?? '';
    // Seen up to the latest update (no "New" badges next time)
    if (release.value && seen < LATEST) {
        (page.props.auth as any).user.whats_new_seen = LATEST;
        seenAtOpen.value = LATEST;
        fetch('/whats-new/seen', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...csrfHeaders() },
            credentials: 'same-origin',
            body: JSON.stringify({ release: LATEST }),
        }).catch(() => {});
    }
};

/** Opens this month's updates (from the user menu; says so when there are none yet) */
const show = () => {
    seenAtOpen.value = (page.props.auth as any)?.user?.whats_new_seen ?? '';
    viewing.value = thisMonth;
    open.value = true;
};
defineExpose({ show });

// Only on the first page opened after signing in, or on the Dashboard; not again on every page after that
onMounted(() => {
    const seen = (page.props.auth as any)?.user?.whats_new_seen ?? '';
    const firstPage = !sessionSeen();
    markSessionSeen();
    // Only for an update this month the user hasn't seen (a new month starts empty, so nothing pops up)
    if (release.value && notes.value.length && seen < release.value.id && (firstPage || page.component === 'Dashboard/Index')) {
        setTimeout(() => (open.value = true), 600);
    }
});

const dateOf = (id: string) => {
    const [y, m, d] = id.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
};
const parts = (text: string) => text.split('**').map((t, i) => ({ text: t, bold: i % 2 === 1 })).filter((p) => p.text);
</script>

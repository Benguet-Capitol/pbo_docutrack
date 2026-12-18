<template>
    <Teleport to="body">
        <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" @click.self="close">
            <div class="w-full max-w-lg rounded-lg bg-white shadow-xl dark:bg-gray-800 overflow-hidden animate-scaleInUp" role="dialog" aria-modal="true" aria-labelledby="whats-new-title">
                <div class="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
                    <p class="text-[10.5px] font-bold uppercase tracking-widest text-emerald-100">What's new in DocuTrack</p>
                    <h3 id="whats-new-title" class="text-lg font-semibold leading-tight">{{ release.title }}</h3>
                    <p class="text-[11px] text-emerald-100 mt-0.5">{{ dateOf(release.id) }}</p>
                </div>

                <!-- Grouped by the sidebar's sections (General, DocuTrack, Admin, Auxiliary, System), each heading highlighted -->
                <div class="px-6 py-4 space-y-4 max-h-[60vh] overflow-y-auto">
                    <section v-for="g in groups" :key="g.key">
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

                <div class="flex justify-end px-6 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30">
                    <button type="button" class="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg" @click="close">Got it</button>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Link, usePage } from '@inertiajs/vue3';
import { usePermissions } from '@/Composables/usePermissions';
import { LATEST, RELEASES, groupedNotes } from '@/whatsNew';
import { moduleByKey } from '@/Pages/FeatureMap/featureMapSpecs';
import { csrfHeaders } from '@/utils/csrf';

/**
 * "What's new" after an update: shown once per release (the user's whats_new_seen), and again from the user menu.
 */
const { can } = usePermissions();
const page = usePage();
const open = ref(false);
const release = RELEASES[0];

// Grouped by area, only the notes this user can use
const groups = computed(() => groupedNotes(release, can));
const notes = computed(() => groups.value.flatMap((g) => g.notes));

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
    const seen = (page.props.auth as any)?.user?.whats_new_seen;
    if (release && seen !== LATEST) {
        (page.props.auth as any).user.whats_new_seen = LATEST;
        fetch('/whats-new/seen', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...csrfHeaders() },
            credentials: 'same-origin',
            body: JSON.stringify({ release: LATEST }),
        }).catch(() => {});
    }
};

/** Opens the notes (from the user menu) */
const show = () => {
    if (release) open.value = true;
};
defineExpose({ show });

// Only on the first page opened after signing in, or on the Dashboard; not again on every page after that
onMounted(() => {
    const seen = (page.props.auth as any)?.user?.whats_new_seen ?? '';
    const firstPage = !sessionSeen();
    markSessionSeen();
    if (release && notes.value.length && seen < LATEST && (firstPage || page.component === 'Dashboard/Index')) {
        setTimeout(() => (open.value = true), 600);
    }
});

const dateOf = (id: string) => {
    const [y, m, d] = id.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
};
const parts = (text: string) => text.split('**').map((t, i) => ({ text: t, bold: i % 2 === 1 })).filter((p) => p.text);
</script>

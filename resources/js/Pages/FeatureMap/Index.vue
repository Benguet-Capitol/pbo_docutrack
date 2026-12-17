<template>
    <PageHead />
    <AuthenticatedLayout>
        <template #header>
            <div>
                <p class="text-[10.5px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400 mb-0.5">Feature Map</p>
                <div class="flex items-center gap-2">
                    <h2 class="text-xl font-semibold leading-tight text-gray-900 dark:text-gray-200">Overview</h2>
                    <GuideButton page="feature-map" />
                </div>
            </div>
        </template>

        <div class="py-6 px-4 sm:px-6 lg:px-8 space-y-6">
            <ModuleNav :visible="visible" />

            <!-- Intro -->
            <section class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 border-t-[3px] border-t-emerald-600 dark:border-t-emerald-500 p-4 sm:p-6">
                <div class="flex items-center gap-3.5 mb-4">
                    <div class="shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-sm">
                        <i class="fas fa-hexagon-nodes text-white text-lg"></i>
                    </div>
                    <div>
                        <div class="text-[10px] font-mono font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">Business Logic Reference</div>
                        <h3 class="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight text-gray-900 dark:text-gray-100">
                            PBO|DocuTrack <span class="text-emerald-600 dark:text-emerald-400">&middot;</span> Feature Map
                        </h3>
                    </div>
                </div>
                <p class="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    What each module of DocuTrack does, how its process runs, its rules and what it prints, drawn the same way for every module.
                    <strong class="text-gray-800 dark:text-gray-200">Fig. 1</strong> is the general process, from a document received to the reports;
                    <strong class="text-gray-800 dark:text-gray-200">Fig. 2</strong> maps the modules by group, with their live record counts;
                    <strong class="text-gray-800 dark:text-gray-200">Fig. 3</strong> shows how the modules feed one another<template v-if="access">;
                    <strong class="text-gray-800 dark:text-gray-200">Fig. 4</strong> which role can open which module, from the Roles &amp; Permissions ticks</template>.
                    Open any module for its own Feature Map.
                </p>
                <div class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div v-for="stat in stats" :key="stat.label" class="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2">
                        <p class="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">{{ stat.label }}</p>
                        <p class="text-lg font-bold text-gray-900 dark:text-gray-100 tabular-nums">{{ stat.value }}</p>
                    </div>
                </div>
            </section>

            <!-- 01 General process -->
            <FigureCard :number="1" title="General Process Flow" page="Overview">
                <FlowFigure :steps="GENERAL_FLOW" />
                <div class="legend mt-3 flex flex-wrap gap-2 text-[11px]">
                    <span v-for="step in GENERAL_FLOW" :key="step.title" class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full" :class="TONES[step.tone].chip">
                        <i class="w-2 h-2 rounded-full" :class="TONES[step.tone].dot"></i>{{ step.actor }}
                    </span>
                </div>
                <template #caption>
                    Documents (steps 1–3) and personnel forms (steps 4–6) run side by side and meet in the Locator Chart, the Dashboard and the
                    Activity Log. Each box's colour is who does the step.
                </template>
            </FigureCard>

            <!-- 02 Module map -->
            <FigureCard :number="2" title="Modules by Group" page="Overview">
                <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    <div v-for="(group, key) in shownGroups" :key="key" class="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                        <div class="px-4 py-2.5 flex items-center gap-2 text-white" :class="TONES[group.tone].dot">
                            <i class="fas" :class="group.icon"></i>
                            <h5 class="text-sm font-bold">{{ group.title }}</h5>
                        </div>
                        <p class="px-4 pt-3 text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">{{ group.text }}</p>
                        <ul class="p-3 space-y-1.5">
                            <li v-for="m in shown.filter((x) => x.group === key)" :key="m.key">
                                <Link :href="route('feature-map.show', m.key)" class="group flex items-start gap-3 rounded-md px-2 py-1.5 hover:bg-emerald-50 dark:hover:bg-gray-700/60">
                                    <span class="mt-0.5 w-7 h-7 shrink-0 rounded-md grid place-items-center" :class="TONES[group.tone].chip"><i class="fas text-xs" :class="m.icon"></i></span>
                                    <span class="min-w-0 flex-1">
                                        <span class="flex items-center gap-2">
                                            <span class="text-xs font-semibold text-gray-900 dark:text-gray-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">{{ m.title }}</span>
                                            <span v-if="counts[m.key] !== null && counts[m.key] !== undefined" class="text-[10px] px-1.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 tabular-nums">{{ counts[m.key]!.toLocaleString() }}</span>
                                        </span>
                                        <span class="block text-[11px] text-gray-500 dark:text-gray-400 leading-snug">{{ m.summary }}</span>
                                    </span>
                                    <i class="fas fa-chevron-right text-[10px] text-gray-300 group-hover:text-emerald-500 mt-2"></i>
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>
                <template #caption>The number by a module is how many records it holds now (trashed ones not counted). Every module opens its own Feature Map.</template>
            </FigureCard>

            <!-- 03 Connections between modules -->
            <FigureCard :number="3" title="How the Modules Feed One Another" page="Overview">
                <div class="overflow-x-auto">
                    <table class="min-w-full text-xs">
                        <thead>
                            <tr class="text-left text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
                                <th class="py-2 pr-4 font-semibold">From</th>
                                <th class="py-2 pr-4 font-semibold"></th>
                                <th class="py-2 pr-4 font-semibold">To</th>
                                <th class="py-2 font-semibold">How</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
                            <tr v-for="c in CONNECTIONS" :key="c.from + c.to">
                                <td class="py-2 pr-4 font-medium text-gray-900 dark:text-gray-100">{{ c.from }}</td>
                                <td class="py-2 pr-4 text-emerald-600 dark:text-emerald-400"><i class="fas fa-arrow-right"></i></td>
                                <td class="py-2 pr-4 font-medium text-gray-900 dark:text-gray-100">{{ c.to }}</td>
                                <td class="py-2 text-gray-600 dark:text-gray-300">{{ c.how }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <template #caption>Written from the code (FeatureMap/featureMapSpecs.ts). Every module page lists the modules it is connected to.</template>
            </FigureCard>

            <!-- 04 Roles × modules (live) -->
            <FigureCard v-if="access" :number="4" title="Which Role Opens Which Module" page="Overview">
                <div class="overflow-x-auto">
                    <table class="min-w-full text-xs">
                        <thead>
                            <tr class="border-b border-gray-200 dark:border-gray-700">
                                <th class="py-2 pr-4 text-left text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">Module</th>
                                <th v-for="role in access.roles" :key="role" class="py-2 px-2 text-center text-[11px] font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">{{ role }}</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
                            <tr v-for="m in MODULES" :key="m.key">
                                <td class="py-1.5 pr-4 text-gray-900 dark:text-gray-100 whitespace-nowrap"><i class="fas w-4 text-gray-400 mr-1.5" :class="m.icon"></i>{{ m.title }}</td>
                                <td v-for="role in access.roles" :key="role" class="py-1.5 px-2 text-center">
                                    <i v-if="access.modules[m.key]?.[role]" class="fas fa-check text-emerald-600 dark:text-emerald-400" aria-label="Can open"></i>
                                    <span v-else class="text-gray-300 dark:text-gray-600" aria-label="Cannot open">–</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <template #caption>
                    Read live from Roles &amp; Permissions: a tick is the module's view permission (Dashboard and Profile are open to every user).
                    Shown only to those who manage roles. What each role can do inside a module is on that module's page.
                </template>
            </FigureCard>
        </div>
    </AuthenticatedLayout>
</template>

<script setup lang="ts">
import GuideButton from '@/Components/GuideButton.vue';
import { computed } from 'vue';
import { Link } from '@inertiajs/vue3';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout.vue';
import PageHead from '@/Components/PageHead.vue';
import FigureCard from './Partials/FigureCard.vue';
import FlowFigure from './Partials/FlowFigure.vue';
import ModuleNav from './Partials/ModuleNav.vue';
import { TONES } from './Partials/tones';
import { CONNECTIONS, GENERAL_FLOW, GROUPS, MODULES } from './featureMapSpecs';

// System → Feature Map → Overview (as on pbo-registryV2): the general process, the modules by group, how they connect,
// and for those who manage roles which role opens which module
const props = defineProps<{
    /** The modules this user can open: the only ones listed */
    visible: string[];
    counts: Record<string, number | null>;
    access: { roles: string[]; modules: Record<string, Record<string, boolean>> } | null;
}>();

const shown = computed(() => MODULES.filter((m) => props.visible.includes(m.key)));
const shownGroups = computed(() => Object.fromEntries(Object.entries(GROUPS).filter(([key]) => shown.value.some((m) => m.group === key))));

const stats = computed(() => [
    { label: "Modules you can open", value: shown.value.length },
    { label: "Groups", value: Object.keys(shownGroups.value).length },
    { label: 'Documents', value: (props.counts.documents ?? 0).toLocaleString() },
    { label: 'Personnel forms', value: ['leaves', 'travel-orders', 'pass-slips', 'time-slips', 'tardiness', 'certificates-of-appearance'].reduce((n, k) => n + (props.counts[k] ?? 0), 0).toLocaleString() },
]);
</script>

<template>
    <PageHead />
    <AuthenticatedLayout>
        <template #header>
            <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p class="text-[10.5px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400 mb-0.5">Feature Map · {{ group.title }}</p>
                    <div class="flex items-center gap-2">
                        <h2 class="text-xl font-semibold leading-tight text-gray-900 dark:text-gray-200">{{ spec.title }}</h2>
                        <GuideButton page="feature-map" />
                    </div>
                </div>
                <p class="flex flex-wrap items-center text-xs text-gray-500 dark:text-gray-400">
                    <!-- Holiday Season look: the countdown, left of the breadcrumb -->
                    <span class="empty:hidden mr-3"><HolidayCountdown /></span>
                    <Link :href="route('feature-map.index')" class="hover:text-emerald-600">Feature Map</Link>
                    <span class="mx-1.5">/</span>{{ spec.title }}
                </p>
            </div>
        </template>

        <div class="py-6 px-4 sm:px-6 lg:px-8 space-y-6">
            <ModuleNav :current="spec.key" :visible="visible" />

            <!-- Intro -->
            <section class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 border-t-[3px] border-t-emerald-600 dark:border-t-emerald-500 p-4 sm:p-6">
                <div class="flex flex-wrap items-center gap-3.5 mb-4">
                    <div class="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center shadow-sm text-white" :class="TONES[group.tone].dot">
                        <i class="fas text-lg" :class="spec.icon"></i>
                    </div>
                    <div class="min-w-0 flex-1">
                        <div class="text-[10px] font-mono font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">Business Logic Reference</div>
                        <h3 class="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight text-gray-900 dark:text-gray-100">
                            {{ spec.title }} <span class="text-emerald-600 dark:text-emerald-400">&middot;</span> <span class="font-semibold text-gray-600 dark:text-gray-300">{{ group.title }}</span>
                        </h3>
                    </div>
                    <Link
                        v-if="canOpen"
                        :href="route(spec.route!)"
                        class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                    >
                        <i class="fas fa-arrow-up-right-from-square"></i> Open {{ spec.title }}
                    </Link>
                </div>
                <p class="text-sm text-gray-800 dark:text-gray-200 font-medium">{{ spec.summary }}</p>
                <p class="mt-2 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">{{ spec.intro }}</p>

                <dl class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div v-if="count !== null" class="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2">
                        <dt class="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">Records now</dt>
                        <dd class="text-lg font-bold text-gray-900 dark:text-gray-100 tabular-nums">{{ count.toLocaleString() }}</dd>
                    </div>
                    <div v-for="fact in spec.facts" :key="fact.label" class="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2">
                        <dt class="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">{{ fact.label }}</dt>
                        <dd class="text-xs font-medium text-gray-900 dark:text-gray-100 leading-snug mt-0.5">{{ fact.value }}</dd>
                    </div>
                </dl>

                <p class="mt-4 text-[11px] text-gray-500 dark:text-gray-400">
                    On this page:
                    <template v-for="(f, i) in figures" :key="f"><span v-if="i">, </span><strong class="text-gray-700 dark:text-gray-300">Fig. {{ i + 1 }}</strong> {{ f }}</template>.
                </p>
            </section>

            <!-- How to create, edit and print -->
            <FigureCard v-if="spec.guide" :number="figNo('guide')" title="How To Create, Edit and Print" :page="spec.title">
                <GuideSteps :guide="spec.guide" />
                <template #caption>Step by step, with each button as it reads on the {{ spec.title }} page. The buttons you see follow your role's permissions.</template>
            </FigureCard>

            <!-- Process flow -->
            <FigureCard :number="figNo('flow')" :title="spec.flow.title" :page="spec.title">
                <FlowFigure :steps="spec.flow.steps" :per-row="spec.flow.perRow" />
                <div class="legend mt-3 flex flex-wrap gap-2 text-[11px]">
                    <span v-for="actor in actors" :key="actor.actor" class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full" :class="TONES[actor.tone].chip">
                        <i class="w-2 h-2 rounded-full" :class="TONES[actor.tone].dot"></i>{{ actor.actor }}
                    </span>
                </div>
                <template #caption>{{ spec.flow.caption }}</template>
            </FigureCard>

            <!-- Status lifecycle -->
            <FigureCard v-if="spec.lifecycle" :number="figNo('lifecycle')" :title="spec.lifecycle.title" :page="spec.title">
                <LifecycleFigure :states="spec.lifecycle.states" :loops="spec.lifecycle.loops" />
                <template #caption>{{ spec.lifecycle.caption }}</template>
            </FigureCard>

            <!-- Rules -->
            <FigureCard :number="figNo('rules')" title="Rules & Validations" :page="spec.title">
                <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <div v-for="box in spec.rules.boxes" :key="box.title" class="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                        <div class="px-3 py-2 flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                            <i class="fas text-emerald-600 dark:text-emerald-400 text-xs" :class="box.icon"></i>
                            <h5 class="text-xs font-bold text-gray-900 dark:text-gray-100">{{ box.title }}</h5>
                        </div>
                        <ul class="px-3 py-2 space-y-1.5">
                            <li v-for="point in box.points" :key="point" class="flex gap-2 text-[11px] leading-snug text-gray-600 dark:text-gray-300">
                                <i class="fas fa-circle text-[4px] mt-1.5 text-gray-400"></i><span>{{ point }}</span>
                            </li>
                        </ul>
                    </div>
                </div>
                <template #caption>{{ spec.rules.caption }} The server checks each rule; the page only helps by checking first.</template>
            </FigureCard>

            <!-- Roles & permissions (live) -->
            <FigureCard v-if="permissions && permissions.rows.length" :number="figNo('roles')" title="Roles & Permissions" :page="spec.title">
                <div class="overflow-x-auto">
                    <table class="min-w-full text-xs">
                        <thead>
                            <tr class="border-b border-gray-200 dark:border-gray-700">
                                <th class="py-2 pr-4 text-left text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">Permission</th>
                                <th v-for="role in permissions.roles" :key="role" class="py-2 px-2 text-center text-[11px] font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">{{ role }}</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
                            <tr v-for="row in permissions.rows" :key="row.key">
                                <td class="py-1.5 pr-4">
                                    <span class="text-gray-900 dark:text-gray-100">{{ row.label }}</span>
                                    <code class="ml-2 text-[10px] text-gray-400">{{ row.key }}</code>
                                </td>
                                <td v-for="role in permissions.roles" :key="role" class="py-1.5 px-2 text-center">
                                    <i v-if="row.roles[role]" class="fas fa-check text-emerald-600 dark:text-emerald-400" aria-label="Has it"></i>
                                    <span v-else class="text-gray-300 dark:text-gray-600" aria-label="Does not have it">–</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <template #caption>Read live from Roles &amp; Permissions, so it is always the current ticks. Shown only to those who manage roles.</template>
            </FigureCard>

            <!-- What you can do (everyone else) -->
            <FigureCard v-else-if="mine.length" :number="figNo('roles')" title="What You Can Do Here" :page="spec.title">
                <ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    <li v-for="p in mine" :key="p.key" class="flex items-center gap-2 text-xs">
                        <i class="fas" :class="p.has ? 'fa-circle-check text-emerald-600 dark:text-emerald-400' : 'fa-circle-xmark text-gray-300 dark:text-gray-600'"></i>
                        <span :class="p.has ? 'text-gray-900 dark:text-gray-100' : 'text-gray-400 dark:text-gray-500'">{{ p.label }}</span>
                    </li>
                </ul>
                <template #caption>Your own role's permissions in this module. For more, ask the System Administrator.</template>
            </FigureCard>

            <!-- Outputs and connected modules -->
            <FigureCard :number="figNo('related')" :title="spec.outputs?.length ? 'Prints & Connected Modules' : 'Connected Modules'" :page="spec.title">
                <div class="grid gap-6" :class="spec.outputs?.length ? 'lg:grid-cols-2' : ''">
                    <div v-if="spec.outputs?.length">
                        <h5 class="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Prints &amp; outputs</h5>
                        <ul class="space-y-2">
                            <li v-for="o in spec.outputs" :key="o.title" class="flex gap-3 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2">
                                <i class="fas mt-0.5 text-emerald-600 dark:text-emerald-400" :class="o.icon"></i>
                                <div>
                                    <p class="text-xs font-semibold text-gray-900 dark:text-gray-100">{{ o.title }}</p>
                                    <p class="text-[11px] text-gray-500 dark:text-gray-400">{{ o.text }}</p>
                                </div>
                            </li>
                        </ul>
                    </div>
                    <div>
                        <h5 class="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Connected modules</h5>
                        <ul class="space-y-2">
                            <li v-for="r in related" :key="r.spec.key">
                                <Link :href="route('feature-map.show', r.spec.key)" class="group flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 hover:border-emerald-400 hover:bg-emerald-50/60 dark:hover:bg-gray-700/50">
                                    <span class="w-7 h-7 shrink-0 rounded-md grid place-items-center" :class="TONES[GROUPS[r.spec.group].tone].chip"><i class="fas text-xs" :class="r.spec.icon"></i></span>
                                    <span class="min-w-0 flex-1">
                                        <span class="block text-xs font-semibold text-gray-900 dark:text-gray-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">{{ r.spec.title }}</span>
                                        <span class="block text-[11px] text-gray-500 dark:text-gray-400">{{ r.why }}</span>
                                    </span>
                                    <i class="fas fa-chevron-right text-[10px] text-gray-300 group-hover:text-emerald-500"></i>
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>
                <template #caption>Source: {{ spec.source.join(', ') }}.</template>
            </FigureCard>
        </div>
    </AuthenticatedLayout>
</template>

<script setup lang="ts">
import GuideButton from '@/Components/GuideButton.vue';
import HolidayCountdown from '@/Components/Seasonal/HolidayCountdown.vue';
import { computed } from 'vue';
import { Link } from '@inertiajs/vue3';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout.vue';
import PageHead from '@/Components/PageHead.vue';
import { usePermissions } from '@/Composables/usePermissions';
import FigureCard from './Partials/FigureCard.vue';
import FlowFigure from './Partials/FlowFigure.vue';
import LifecycleFigure from './Partials/LifecycleFigure.vue';
import ModuleNav from './Partials/ModuleNav.vue';
import GuideSteps from './Partials/GuideSteps.vue';
import { TONES } from './Partials/tones';
import { GROUPS, moduleByKey, type ModuleSpec } from './featureMapSpecs';

// System → Feature Map → one module: its process, statuses, rules, who can do what and what it connects to
const props = defineProps<{
    /** The modules this user can open (this one among them) */
    visible: string[];
    module: string;
    count: number | null;
    permissions: { roles: string[]; rows: Array<{ key: string; label: string; roles: Record<string, boolean> }> } | null;
}>();

const { can } = usePermissions();

const spec = computed(() => moduleByKey(props.module) as ModuleSpec);
const group = computed(() => GROUPS[spec.value.group]);
const canOpen = computed(() => !!spec.value.route && (!spec.value.opens || can(spec.value.opens)));

// The figures in order, numbered as they appear
const figureKeys = computed(() => [
    ...(spec.value.guide ? ['guide'] : []),
    'flow',
    ...(spec.value.lifecycle ? ['lifecycle'] : []),
    'rules',
    ...((props.permissions && props.permissions.rows.length) || mine.value.length ? ['roles'] : []),
    'related',
]);
const FIGURE_NAMES: Record<string, (s: ModuleSpec) => string> = {
    guide: () => 'how to create, edit and print',
    flow: (s) => `the process (${s.flow.title.toLowerCase()})`,
    lifecycle: () => 'the statuses',
    rules: () => 'the rules and validations',
    roles: () => (props.permissions ? 'which role holds each permission' : 'what you can do here'),
    related: (s) => (s.outputs?.length ? 'its prints and connected modules' : 'its connected modules'),
};
const figNo = (key: string) => figureKeys.value.indexOf(key) + 1;
const figures = computed(() => figureKeys.value.map((k) => FIGURE_NAMES[k](spec.value)));

// Each actor once, in the order they first act, for the flow's legend
const actors = computed(() => spec.value.flow.steps.filter((s, i, all) => all.findIndex((x) => x.actor === s.actor) === i));

// Without the roles figure: the user's own permissions for this module, from the same list the server would send
const MODULE_PERMISSIONS: Record<string, Array<{ key: string; label: string }>> = {
    documents: [
        { key: 'documents.view', label: 'View documents' }, { key: 'documents.create', label: 'Create documents' }, { key: 'documents.edit', label: 'Edit documents' },
        { key: 'documents.forward', label: 'Forward documents' }, { key: 'documents.receive', label: 'Receive documents' }, { key: 'documents.receive_office', label: 'Receive for an office or municipality' },
        { key: 'documents.finalize', label: 'End document transactions' }, { key: 'documents.finalize_budget_proposals', label: 'End Budget Proposal transactions' }, { key: 'documents.delete', label: 'Delete documents' },
    ],
    records: [{ key: 'records.view', label: 'View records' }, { key: 'records.view.administrative', label: 'View Administrative records' }, { key: 'records.create', label: 'Create records' }, { key: 'records.edit', label: 'Edit records' }, { key: 'records.delete', label: 'Delete records' }],
    'locator-chart': [{ key: 'locator_chart.view', label: 'View the Locator Chart' }, { key: 'notice_of_meetings.manage', label: 'Manage notices of meeting' }],
    leaves: [{ key: 'leaves.view', label: 'View leaves' }, { key: 'leaves.view_all', label: 'View all employees\' leaves' }, { key: 'leaves.create', label: 'File leaves' }, { key: 'leaves.edit', label: 'Edit leaves' }, { key: 'leaves.delete', label: 'Delete leaves' }],
    'travel-orders': crud('travel_orders', 'travel orders'),
    'pass-slips': crud('pass_slips', 'pass slips'),
    'time-slips': crud('time_slips', 'time slips'),
    tardiness: crud('tardiness', 'tardiness and undertime'),
    'certificates-of-appearance': crud('certificate_of_appearances', 'certificates of appearance'),
    dashboard: [{ key: 'hr_summary.view', label: 'View the HR summary' }],
    employees: crud('employees', 'employees'),
    offices: crud('offices', 'offices'),
    municipalities: crud('municipalities', 'municipalities'),
    users: [{ key: 'users.manage', label: 'Manage users and reset passwords' }],
    'roles-permissions': [{ key: 'roles.manage', label: 'Manage roles and permissions' }],
    'activity-logs': [{ key: 'activity_logs.view', label: 'View the activity log' }],
    connections: [{ key: 'connections.view', label: 'See connections and server checks' }],
    trash: [{ key: 'trash.manage', label: 'Restore and permanently delete' }],
    search: [{ key: 'global_search.use', label: 'Use the search in the top bar' }],
};
function crud(prefix: string, noun: string) {
    return [
        { key: `${prefix}.view`, label: `View ${noun}` },
        { key: `${prefix}.create`, label: `Create ${noun}` },
        { key: `${prefix}.edit`, label: `Edit ${noun}` },
        { key: `${prefix}.delete`, label: `Delete ${noun}` },
    ];
}
const mine = computed(() => (MODULE_PERMISSIONS[spec.value.key] ?? []).map((p) => ({ ...p, has: can(p.key) })));

const related = computed(() =>
    spec.value.related.filter((r) => props.visible.includes(r.key)).map((r) => ({ why: r.why, spec: moduleByKey(r.key) })).filter((r): r is { why: string; spec: ModuleSpec } => !!r.spec),
);
</script>

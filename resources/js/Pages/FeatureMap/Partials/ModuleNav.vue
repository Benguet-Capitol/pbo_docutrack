<template>
    <nav class="figure-no-print bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4" aria-label="Feature Map pages">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <p class="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"><i class="fas fa-diagram-project mr-1.5"></i>Feature Map pages</p>
            <Link :href="route('feature-map.index')" :class="[tab, !current ? active : idle]" :aria-current="!current ? 'page' : undefined">
                <i class="fas fa-house text-[11px]"></i>Overview
            </Link>
        </div>
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <section
                v-for="g in groups"
                :key="g.key"
                class="rounded border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/30 p-3"
                :style="{ borderTop: `3px solid ${g.color}` }"
                :aria-label="g.title"
            >
                <h5 class="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" :style="{ color: g.color }">
                    <i :class="['fas', g.icon]"></i>{{ g.title }}
                    <span class="ml-auto rounded-full bg-white dark:bg-gray-800 px-1.5 text-[10px] font-semibold text-gray-400">{{ g.modules.length }}</span>
                </h5>
                <div class="flex flex-wrap gap-1.5">
                    <Link
                        v-for="m in g.modules"
                        :key="m.key"
                        :href="route('feature-map.show', m.key)"
                        :class="[tab, current === m.key ? active : idle]"
                        :aria-current="current === m.key ? 'page' : undefined"
                        :title="m.summary"
                    >
                        <i :class="['fas', m.icon, 'text-[11px]', current === m.key ? '' : 'opacity-70']" :style="current === m.key ? undefined : { color: g.color }"></i>{{ m.title }}
                    </Link>
                </div>
            </section>
        </div>
    </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Link } from '@inertiajs/vue3';
import { GROUPS, MODULES, type GroupKey } from '../featureMapSpecs';
import type { Tone } from './tones';

/**
 * The Feature Map's pages as on pbo-registryV2: Overview at the top right, then a card per group with all of its modules
 * as buttons. Only the modules the user can open (`visible`, from the server); a group with none of them is left out.
 */
const props = defineProps<{ current?: string; visible: string[] }>();

// Each group's colour (its tone at -600), for the card's top border, heading and icons
const HEX: Record<Tone, string> = {
    emerald: '#059669', sky: '#0284c7', amber: '#d97706', violet: '#7c3aed', rose: '#e11d48', indigo: '#4f46e5', teal: '#0d9488', gray: '#6b7280',
};

const groups = computed(() =>
    (Object.keys(GROUPS) as GroupKey[])
        .map((key) => ({ key, ...GROUPS[key], color: HEX[GROUPS[key].tone], modules: MODULES.filter((m) => m.group === key && props.visible.includes(m.key)) }))
        .filter((g) => g.modules.length),
);

const tab = 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap';
const idle = 'border-gray-200 bg-white text-gray-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-emerald-500 dark:hover:bg-gray-700 dark:hover:text-emerald-300';
const active = 'border-emerald-700 bg-emerald-700 text-white shadow-sm dark:border-emerald-500 dark:bg-emerald-600';
</script>

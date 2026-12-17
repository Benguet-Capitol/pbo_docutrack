<template>
    <Link
        v-if="spec && shown"
        :href="route('feature-map.show', spec.key)"
        class="group relative inline-flex items-center justify-center w-6 h-6 ml-2 align-middle -translate-y-px rounded-full border border-emerald-300 bg-white text-emerald-600 shadow-sm ring-2 ring-emerald-100/70 transition-all duration-200 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white hover:shadow-md hover:scale-110 dark:bg-gray-800 dark:border-emerald-700 dark:text-emerald-400 dark:ring-emerald-900/40 dark:hover:bg-emerald-600 dark:hover:text-white focus:outline-none focus-visible:ring-emerald-500"
        :aria-label="tooltip"
    >
        <i class="fas fa-info text-[10px] leading-none"></i>
        <span
            role="tooltip"
            class="absolute top-full left-0 mt-2 px-3 py-1.5 text-xs font-medium normal-case tracking-normal text-white bg-gray-900 dark:bg-gray-950 rounded shadow-lg whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 pointer-events-none z-30"
        >{{ tooltip }}</span>
    </Link>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Link } from '@inertiajs/vue3';
import { usePermissions } from '@/Composables/usePermissions';
import { moduleByKey } from '@/Pages/FeatureMap/featureMapSpecs';

/**
 * The small (i) after a module's page header: opens that module's Feature Map. Shown only when the user can open the
 * Feature Map and that module's page there (the same rule as FeatureMapController::visible()).
 */
const props = defineProps<{ module: string }>();

const { can } = usePermissions();
const spec = computed(() => moduleByKey(props.module));
const shown = computed(() => can('feature_map.view') && (!spec.value?.opens || can(spec.value.opens)));
const tooltip = computed(() => `About ${spec.value?.title}`);
</script>

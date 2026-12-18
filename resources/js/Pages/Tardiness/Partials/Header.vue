<template>
    <div class="px-6 py-5 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <!-- Create Button -->
            <div class="flex items-center gap-2">
                <button data-shortcut="create" aria-keyshortcuts="n" title="Shortcut: N" 
                    v-if="canCreateTardiness" 
                    @click="$emit('create-click')" 
                    class="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-800 rounded-lg transition-colors duration-200"
                >
                    <i class="fas fa-plus"></i>
                    Create Tardiness/Undertime
                </button>
                <GuideButton page="tardiness" />
            </div>
            <div :class="['flex items-center gap-3', !canCreateTardiness && 'sm:ml-auto']">
                <i class="fas fa-search text-gray-400"></i>
                <input
                    :value="searchQuery"
                    @input="$emit('update:searchQuery', ($event.target as HTMLInputElement).value)"
                    type="text"
                    placeholder="Search records..."
                    class="border border-gray-300 rounded-lg px-4 py-2 text-xs flex-1 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white w-80"
                />
                <YearFilter :model-value="selectedYear" :years="availableYears" @update:model-value="$emit('update:selectedYear', $event)" />
                <ExportButton v-if="exportList" :export="exportList" />
                <ViewToggle :model-value="viewMode" @update:model-value="$emit('update:viewMode', $event)" />
                <select
                    :value="itemsPerPage"
                    @change="$emit('update:itemsPerPage', Number(($event.target as HTMLSelectElement).value))"
                    class="border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-500 transition-colors cursor-pointer"
                >
                    <option value="10">10</option>
                    <option value="25">25</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                    <option value="999999">All</option>
                </select>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import ExportButton from '@/Components/ExportButton.vue';
import GuideButton from '@/Components/GuideButton.vue';
import YearFilter from '@/Components/YearFilter.vue';
import ViewToggle from '@/Components/ViewToggle.vue';
import type { ViewMode } from '@/Composables/useResponsiveView';
defineProps<{
    /** Export to Excel of the list with its current filters (the page builds it) */
    exportList?: () => Promise<void>;
    selectedYear: number | null;
    availableYears: number[];
    viewMode: ViewMode;
    searchQuery: string;
    itemsPerPage: number;
    canCreateTardiness: boolean;
}>();

defineEmits<{
    'update:selectedYear': [value: number | null];
    'update:viewMode': [value: ViewMode];
    'create-click': [];
    'update:searchQuery': [value: string];
    'update:itemsPerPage': [value: number];
}>();

const hasPermission = (permission: string): boolean => {
    return true; // Placeholder - actual permission checking in layout
};
</script>

<template>
    <!-- Header Section: Contains Create button, search bar, and items-per-page selector -->
    <div class="px-6 py-5 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div class="flex flex-wrap items-center gap-2">
                <!-- Create Employee Button -->
                <button data-shortcut="create" aria-keyshortcuts="n" title="Shortcut: N"
                    v-if="canCreateEditEmployees"
                    @click="onCreateClick"
                    class="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-800 rounded-lg transition-colors duration-200"
                >
                    <i class="fas fa-plus"></i>
                    Create Employee
                </button>
                <!-- Sync from HRIS: adds new HRIS employees and updates existing ones -->
                <button
                    v-if="canCreateEditEmployees"
                    @click="emit('sync-click')"
                    class="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-teal-700 border border-teal-700 rounded-lg hover:bg-teal-50 dark:text-teal-300 dark:border-teal-400 dark:hover:bg-gray-700 transition-colors duration-200"
                >
                    <i class="fas fa-rotate"></i>
                    Sync from HRIS
                </button>
                <GuideButton page="employees" />
            </div>

            <div :class="['flex items-center gap-3', !canCreateEditEmployees && 'sm:ml-auto']">
                <!-- Search Input -->
                <div class="relative flex items-center flex-1 sm:flex-none">
                    <i class="fas fa-search text-gray-400 absolute left-3"></i>
                    <input
                        :value="searchQuery"
                        @input="$emit('update:searchQuery', ($event.target as HTMLInputElement).value)"
                        type="text"
                        placeholder="Search employees..."
                        class="border border-gray-300 rounded-lg pl-10 pr-4 py-2 text-xs dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white w-80 focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-500"
                    />
                </div>
                <ViewToggle :model-value="viewMode" @update:model-value="$emit('update:viewMode', $event)" />

                <!-- Items Per Page Selector -->
                <select
                    :value="itemsPerPage"
                    @change="$emit('update:itemsPerPage', ($event.target as HTMLSelectElement).value)"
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
import GuideButton from '@/Components/GuideButton.vue';
import ViewToggle from '@/Components/ViewToggle.vue';
import type { ViewMode } from '@/Composables/useResponsiveView';
defineProps({
    viewMode: {
        type: String as () => ViewMode,
        required: true,
    },
    searchQuery: {
        type: String,
        required: true,
    },
    itemsPerPage: {
        type: [String, Number],
        required: true,
    },
    canCreateEditEmployees: {
        type: Boolean,
        required: true,
    },
});

const emit = defineEmits<{
    'update:viewMode': [value: ViewMode];
    'update:searchQuery': [value: string];
    'update:itemsPerPage': [value: string];
    'create-click': [];
    'sync-click': [];
}>();

const onCreateClick = () => {
    emit('create-click');
};
</script>

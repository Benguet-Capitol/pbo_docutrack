<template>
    <div class="px-6 py-5 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <!-- Create Record Button -->
            <div class="flex items-center gap-2">
                <button data-shortcut="create" aria-keyshortcuts="n" title="Shortcut: N" 
                    v-if="hasPermission('records.create')" 
                    @click="$emit('create-click')" 
                    class="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-800 rounded-lg transition-colors duration-200"
                >
                    <i class="fas fa-plus"></i>
                    Create Record
                </button>
                <GuideButton page="records" />
            </div>
            
            <div :class="['flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto', !hasPermission('records.create') && 'sm:ml-auto']">
                <div class="relative flex-1 sm:flex-none">
                    <i class="fas fa-search text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 text-xs"></i>
                    <input
                        :value="searchQuery"
                        @input="$emit('update:search-query', ($event.target as HTMLInputElement).value)"
                        type="text"
                        placeholder="Search records..."
                        class="border border-gray-300 rounded-lg pl-8 pr-4 py-2 text-xs w-full sm:w-80 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    />
                </div>
                <ViewToggle :model-value="viewMode" @update:model-value="$emit('update:viewMode', $event)" />
                <select
                    :value="itemsPerPage"
                    @change="$emit('update:items-per-page', Number(($event.target as HTMLSelectElement).value))"
                    class="border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-500 transition-colors cursor-pointer w-full sm:w-auto"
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
import { computed } from 'vue';
import { usePage } from '@inertiajs/vue3';

defineProps<{
    viewMode: ViewMode;
    searchQuery: string;
    itemsPerPage: number;
}>();

defineEmits<{
    'update:viewMode': [value: ViewMode];
    'create-click': [];
    'update:search-query': [value: string];
    'update:items-per-page': [value: number];
}>();

const page = usePage();

const hasPermission = (permission: string): boolean => {
    const permissions = (page.props.auth as any)?.permissions || [];
    return permissions.includes(permission);
};
</script>

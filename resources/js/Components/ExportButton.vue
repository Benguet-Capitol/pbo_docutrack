<template>
    <button
        type="button"
        class="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-wait"
        :class="failed
            ? 'border-red-300 text-red-700 bg-red-50 dark:border-red-700 dark:text-red-300 dark:bg-red-900/30'
            : 'border-emerald-600 text-emerald-700 bg-white hover:bg-emerald-50 dark:border-emerald-500 dark:text-emerald-300 dark:bg-gray-800 dark:hover:bg-gray-700'"
        :disabled="busy"
        :title="failed ?? 'Export the list, with its current filters, to Excel'"
        @click="run"
    >
        <i class="fas" :class="busy ? 'fa-spinner fa-spin' : failed ? 'fa-triangle-exclamation' : 'fa-file-excel'"></i>
        <span class="hidden sm:inline">{{ busy ? 'Exporting…' : failed ? 'Export failed' : 'Export' }}</span>
    </button>
</template>

<script setup lang="ts">
import { ref } from 'vue';

/** "Export" to Excel on a list page; `run` builds and saves the file (utils/exportExcel) */
const props = defineProps<{ export: () => Promise<void> }>();

const busy = ref(false);
const failed = ref<string | null>(null);

const run = async () => {
    busy.value = true;
    failed.value = null;
    try {
        await props.export();
    } catch (error) {
        failed.value = error instanceof Error ? error.message : 'The export failed. Please try again.';
        setTimeout(() => (failed.value = null), 6000);
    } finally {
        busy.value = false;
    }
};
</script>

<script setup lang="ts">
import { computed } from 'vue';

const currentYear = computed(() => new Date().getFullYear());
</script>

<template>
    <!-- Laid out as on pbo-registryV2: a slim strip with a thick top border, one centred line -->
    <footer class="mt-auto flex-shrink-0 bg-slate-100 border-t-4 border-emerald-600 dark:bg-gray-900/60 dark:border-emerald-500">
        <p class="flex flex-wrap items-center justify-center gap-x-1 px-4 lg:px-6 py-1.5 text-center text-[11px] tracking-wide text-slate-500 dark:text-slate-400">
            <span>© {{ currentYear }} HEY! Sam.. | PBO Document Tracking System |</span>
            <a
                href="https://benguet.gov.ph/provincial-budget-office/"
                target="_blank"
                rel="noopener noreferrer"
                class="text-emerald-700 hover:underline dark:text-emerald-400"
            >
                PBO - Province of Benguet
            </a>
        </p>
    </footer>
</template>

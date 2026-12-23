<script setup lang="ts">
import { computed } from 'vue';
import { router, usePage } from '@inertiajs/vue3';
import SectionHeader from './SectionHeader.vue';

// Holiday Season look (App\Support\Season, as on pbo-registryV2): on for everyone during its dates; each user may turn it off for themselves.
const page = usePage();
const on = computed(() => !!(page.props as any).season?.active);
const toggle = () => router.patch(route('profile.holiday_look'), { on: !on.value }, { preserveScroll: true });
</script>

<template>
    <section>
        <SectionHeader icon="fa-star" title="Holiday Season look" description="Christmas and New Year lights, greetings and light messages, until January 6. It never changes records, warnings or printouts." />
        <button type="button" class="flex w-full items-center justify-between gap-3 rounded-md border border-gray-200 px-3 py-2.5 text-left text-xs hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700/50" :aria-pressed="on" @click="toggle">
            <span class="text-gray-800 dark:text-gray-200">Show the holiday season look</span>
            <span class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors" :class="on ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-600'">
                <span class="inline-block h-4 w-4 rounded-full bg-white shadow transition-transform" :class="on ? 'translate-x-4' : 'translate-x-0.5'"></span>
            </span>
        </button>
    </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { usePage } from '@inertiajs/vue3';

// Holiday Season look (App\Support\Season, as on pbo-registryV2): a small gold chip beside the breadcrumb counting down to Christmas, then to the New Year.
const page = usePage();
const season = computed(() => (page.props as any).season);

const label = computed(() => {
    if (!season.value?.active) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const year = season.value.new_year;
    const daysTo = (y: number, m: number, d: number) => Math.round((new Date(y, m, d).getTime() - today.getTime()) / 86400000);
    if (now.getMonth() === 11) {
        const christmas = daysTo(now.getFullYear(), 11, 25);
        if (christmas > 1) return { icon: 'fa-tree', text: `${christmas} days to Christmas` };
        if (christmas === 1) return { icon: 'fa-star', text: 'Christmas Eve' };
        if (christmas === 0) return { icon: 'fa-star', text: 'Maligayang Pasko!' };
        const newYear = daysTo(year, 0, 1);
        return newYear > 1
            ? { icon: 'fa-champagne-glasses', text: `${newYear} days to ${year}` }
            : { icon: 'fa-champagne-glasses', text: 'Bisperas ng Bagong Taon' };
    }
    return { icon: 'fa-champagne-glasses', text: `Manigong Bagong Taon ${year}!` };
});
</script>

<template>
    <span v-if="label" class="inline-flex items-center gap-1.5 rounded-full border border-[#c9a24d]/50 bg-[#fbf6ea] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#7a4f12] dark:border-[#cba15a]/40 dark:bg-[#cba15a]/10 dark:text-[#ecd08a] print:hidden">
        <i class="fas text-[10px] text-[#b91c1c] dark:text-red-300" :class="label.icon" aria-hidden="true"></i>{{ label.text }}
    </span>
</template>

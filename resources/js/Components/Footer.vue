<script setup lang="ts">
import { computed } from 'vue';
import { usePage } from '@inertiajs/vue3';

const currentYear = computed(() => new Date().getFullYear());
// Holiday Season look (App\Support\Season): a red, gold and green ribbon in place of the border, and the season's greeting
const page = usePage();
const season = computed(() => (page.props as any).season as { active: boolean; new_year: number } | null);
</script>

<template>
    <!-- Laid out as on pbo-registryV2: a slim strip with a thick top border, one centred line -->
    <footer class="mt-auto flex-shrink-0 bg-slate-100 dark:bg-gray-900/60" :class="season?.active ? '' : 'border-t-4 border-emerald-600 dark:border-emerald-500'">
        <div v-if="season?.active" class="h-1 bg-gradient-to-r from-[#7f1d1d] via-[#c9a24d] to-[#14532d] print:hidden"></div>
        <p v-if="season?.active" class="px-4 lg:px-6 pt-1.5 text-center text-[11.5px] tracking-wide text-[#7a4f12] dark:text-[#ecd08a] print:hidden">
            <i class="fas fa-star text-[9px] text-[#b91c1c] dark:text-red-300 mr-1.5" aria-hidden="true"></i>Maligayang Pasko at Manigong Bagong Taon {{ season.new_year }} mula sa Provincial Budget Office<i class="fas fa-star text-[9px] text-[#16a34a] ml-1.5" aria-hidden="true"></i>
        </p>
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

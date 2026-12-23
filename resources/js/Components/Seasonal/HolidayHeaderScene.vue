<script setup lang="ts">
import { computed } from 'vue';
import { usePage } from '@inertiajs/vue3';

// Holiday Season look (App\Support\Season, as on pbo-registryV2): a faint Cordillera ridge with Benguet pines and a parol, along the right of the page header; night sky in dark mode.
const page = usePage();
const on = computed(() => !!(page.props as any).season?.active);

// A pine: three stacked tiers on a short trunk, x = centre, b = ground, h = height.
const pine = (x: number, b: number, h: number) => {
    const w = h * 0.42;
    const tier = (top: number, bottom: number, half: number) => `M${x} ${top} L${x + half} ${bottom} L${x - half} ${bottom} Z`;
    return [
        tier(b - h, b - h * 0.5, w * 0.55),
        tier(b - h * 0.72, b - h * 0.25, w * 0.78),
        tier(b - h * 0.48, b - h * 0.06, w),
        `M${x - h * 0.03} ${b - h * 0.06} h${h * 0.06} v${h * 0.06} h-${h * 0.06} Z`,
    ].join(' ');
};
const pines = [[300, 84, 22], [318, 82, 30], [338, 85, 18], [392, 80, 26], [410, 79, 34], [430, 82, 22], [486, 83, 28], [505, 84, 20], [540, 82, 26]]
    .map(([x, b, h]) => pine(x, b, h)).join(' ');
const nightStars = [[250, 18], [290, 34], [340, 12], [372, 28], [450, 16], [470, 38], [520, 22], [548, 10]];
</script>

<template>
    <div v-if="on" class="holiday-scene absolute inset-y-0 right-0 w-[600px] max-w-full overflow-hidden pointer-events-none select-none print:hidden" aria-hidden="true">
        <svg class="absolute inset-0 w-full h-full" viewBox="0 0 600 90" preserveAspectRatio="xMaxYMax slice">
            <!-- Night sky stars (dark mode only) -->
            <g class="hidden dark:inline">
                <circle v-for="(s, i) in nightStars" :key="i" :cx="s[0]" :cy="s[1]" r="0.9" class="holiday-night-star fill-white" :style="{ animationDelay: `${i * 0.6}s` }" />
            </g>

            <!-- Parol over the ridge -->
            <g transform="translate(372 6)">
                <circle cx="9" cy="9" r="13" class="fill-[#eab308]/10 dark:fill-[#eab308]/15" />
                <path d="M9 0l2 5.2 5.6.4-4.3 3.6 1.4 5.4L9 11.7 4.3 14.6l1.4-5.4L1.4 5.6 7 5.2z" class="fill-[#b8892f] dark:fill-[#ecd08a]" opacity="0.75" />
                <path d="M6 15.5 L5 22 M9 16 L9 24 M12 15.5 L13 22" class="stroke-[#b8892f] dark:stroke-[#ecd08a]" stroke-width="0.6" opacity="0.5" />
            </g>

            <!-- Far ridge, near ridge, pines -->
            <path d="M0 90 L0 74 C60 70 90 58 140 60 C180 62 200 44 250 46 C300 48 320 30 370 34 C420 38 450 52 500 48 C540 45 570 38 600 40 L600 90 Z" class="fill-[#1e3a5f]/[0.05] dark:fill-white/[0.04]" />
            <path d="M0 90 L0 84 C80 82 120 72 180 74 C240 76 270 64 330 68 C380 71 400 62 450 64 C500 66 530 72 600 70 L600 90 Z" class="fill-[#14532d]/[0.08] dark:fill-[#16a34a]/[0.08]" />
            <path :d="pines" class="fill-[#14532d]/[0.13] dark:fill-[#16a34a]/[0.14]" />
        </svg>
    </div>
</template>

<style scoped>
.holiday-scene {
    -webkit-mask-image: linear-gradient(to right, transparent, #000 35%);
    mask-image: linear-gradient(to right, transparent, #000 35%);
}
.holiday-night-star {
    animation: holiday-night 4.5s ease-in-out infinite;
}
@keyframes holiday-night {
    0%, 100% { opacity: 0.7; }
    50% { opacity: 0.2; }
}
@media (prefers-reduced-motion: reduce) {
    .holiday-night-star { animation: none; }
}
</style>

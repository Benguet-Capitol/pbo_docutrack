<script setup lang="ts">
import { computed } from 'vue';
import { usePage } from '@inertiajs/vue3';

// Holiday Season look (App\Support\Season, as on pbo-registryV2): a quiet backdrop for a top bar (Navbar, sign-in header); the parent must be positioned and keep its content above (z-10).
defineProps({
    // Show the greeting under the wire on wide screens.
    greeting: { type: Boolean, default: true },
});
const page = usePage();
const season = computed(() => (page.props as any).season);
const on = computed(() => !!season.value?.active);

// A fine gold wire in shallow scallops, one small light under every other dip; none behind the greeting.
const DIPS = 24;
const W = 100 / DIPS;
let d = 'M0 0';
for (let i = 0; i < DIPS; i++) d += ` Q ${(i + 0.5) * W} 10 ${(i + 1) * W} 0`;
const wire = d;
const TONES = ['#b91c1c', '#c9a24d', '#15803d'];
const lights = Array.from({ length: DIPS }, (_, i) => i)
    .filter((i) => i % 2 === 0)
    // Each light glows up on its own random beat, so the string never pulses in step.
    .map((i, n) => ({ left: (i + 0.5) * W, color: TONES[n % 3], delay: -Math.random() * 8, duration: 3.5 + Math.random() * 5, middle: i >= 8 && i < 16 }));
</script>

<template>
    <div v-if="on" class="absolute inset-0 overflow-hidden pointer-events-none select-none print:hidden" aria-hidden="true">
        <!-- Warm ivory wash -->
        <div class="absolute inset-0 bg-gradient-to-r from-[#fdfbf6] via-white to-[#fbfcf9] dark:from-[#1a1517] dark:via-gray-800 dark:to-[#141a16]"></div>

        <!-- Top rule: red, gold, green -->
        <div class="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#7f1d1d] via-[#c9a24d] to-[#14532d]"></div>

        <!-- The wire and its lights -->
        <svg class="absolute inset-x-0 top-[3px] w-full h-3 text-[#a5762f]/45 dark:text-[#cba15a]/35" viewBox="0 0 100 10" preserveAspectRatio="none">
            <path :d="wire" fill="none" stroke="currentColor" stroke-width="0.75" vector-effect="non-scaling-stroke" />
        </svg>
        <span v-for="(l, i) in lights" :key="i" class="absolute top-[8px] -translate-x-1/2 flex-col items-center" :class="greeting && l.middle ? 'flex 2xl:hidden' : 'flex'" :style="{ left: `${l.left}%` }">
            <span class="w-[3px] h-[2px] rounded-[1px] bg-[#a5762f]/80 dark:bg-[#cba15a]/70"></span>
            <span class="holiday-light w-[6px] h-[8px]" :style="{ backgroundColor: l.color, color: l.color, animationDelay: `${l.delay}s`, animationDuration: `${l.duration}s` }"></span>
        </span>

        <!-- Greeting, only where the bar has room -->
        <p v-if="greeting" class="hidden 2xl:flex absolute inset-x-0 top-[22px] items-center justify-center gap-3 text-[11.5px] font-semibold uppercase tracking-[0.24em] text-[#7a4f12]/85 dark:text-[#ecd08a]/80">
            <span class="h-px w-16 bg-gradient-to-r from-transparent to-[#c9a24d]/70"></span>
            Maligayang Pasko <span class="text-[#b91c1c]/80 dark:text-red-300/80">✦</span> Manigong Bagong Taon {{ season.new_year }}
            <span class="h-px w-16 bg-gradient-to-l from-transparent to-[#c9a24d]/70"></span>
        </p>
    </div>
</template>

<style scoped>
.holiday-light {
    border-radius: 50% 50% 50% 50% / 40% 40% 60% 60%;
    background-image: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.7), transparent 50%);
    box-shadow: 0 0 2px 0 currentColor, 0 0 4px 0 currentColor;
    opacity: 0.8;
    animation: holiday-glow 6s ease-in-out infinite;
}
/* Resting softly most of the time, then a brief warm glow. */
@keyframes holiday-glow {
    0%, 55%, 100% { opacity: 0.8; box-shadow: 0 0 2px 0 currentColor, 0 0 4px 0 currentColor; }
    70% { opacity: 1; box-shadow: 0 0 4px 1px currentColor, 0 0 12px 4px currentColor; }
    82% { opacity: 0.9; box-shadow: 0 0 3px 0 currentColor, 0 0 7px 2px currentColor; }
}
@media (prefers-reduced-motion: reduce) {
    .holiday-light { animation: none; }
}
</style>

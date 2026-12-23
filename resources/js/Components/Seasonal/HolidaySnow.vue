<script setup lang="ts">
import { computed } from 'vue';
import { usePage } from '@inertiajs/vue3';

// Holiday Season look (App\Support\Season, as on pbo-registryV2): light snow starting under the top bar, through the (see-through) page header and down behind the content; cards stay solid.
// contained: fill the positioned parent instead of the window; a short strip (a header) sets count, distance (px) and its own fall times.
const props = defineProps({
    contained: { type: Boolean, default: false },
    count: { type: Number, default: 46 },
    distance: { type: Number, default: null },
    fallFrom: { type: Number, default: 12 },
    fallTo: { type: Number, default: 26 },
});
const page = usePage();
const on = computed(() => !!(page.props as any).season?.active);

// Each flake: where it falls, its size, speed, sway and how see-through it is; negative delays so the snow is already falling on load.
const flakes = Array.from({ length: props.count }, () => ({
    left: Math.random() * 100,
    size: 2.5 + Math.random() * 3.5,
    fall: props.fallFrom + Math.random() * (props.fallTo - props.fallFrom),
    sway: 3 + Math.random() * 3,
    delay: -Math.random() * props.fallTo,
    opacity: 0.6 + Math.random() * 0.4,
}));
</script>

<template>
    <div v-if="on" class="holiday-snow overflow-hidden pointer-events-none select-none print:hidden" :class="contained ? 'absolute inset-0' : 'fixed inset-x-0 bottom-0 top-16 z-0'" :style="distance ? { '--snow-fall': `${distance}px` } : null" aria-hidden="true">
        <span v-for="(f, i) in flakes" :key="i" class="holiday-flake-fall absolute -top-3" :style="{ left: `${f.left}%`, animationDuration: `${f.fall}s`, animationDelay: `${f.delay}s` }">
            <span class="holiday-flake block rounded-full" :style="{ width: `${f.size}px`, height: `${f.size}px`, opacity: f.opacity, animationDuration: `${f.sway}s`, animationDelay: `${f.delay}s` }"></span>
        </span>
    </div>
</template>

<style scoped>
.holiday-flake-fall {
    animation-name: holiday-snow-fall;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
}
.holiday-flake {
    /* Light mode: a white centre in a slate-blue rim with a soft shadow, so it reads on the pale page and header. */
    background: radial-gradient(circle, #fff 25%, #cbd5e1 55%, #94a3b8 100%);
    box-shadow: 0 0 0 0.5px rgba(100, 116, 139, 0.55), 0 1px 4px rgba(71, 85, 105, 0.35);
    animation-name: holiday-snow-sway;
    animation-timing-function: ease-in-out;
    animation-iteration-count: infinite;
    animation-direction: alternate;
}
:global(.dark) .holiday-flake {
    background: radial-gradient(circle, #fff 45%, rgba(255, 255, 255, 0.35) 100%);
    box-shadow: 0 0 4px rgba(255, 255, 255, 0.35);
}
@keyframes holiday-snow-fall {
    to { transform: translateY(var(--snow-fall, 105vh)); }
}
@keyframes holiday-snow-sway {
    from { transform: translateX(-12px); }
    to { transform: translateX(12px); }
}
@media (prefers-reduced-motion: reduce) {
    .holiday-snow { display: none; }
}
</style>

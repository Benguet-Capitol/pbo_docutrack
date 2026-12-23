<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { usePage } from '@inertiajs/vue3';
import { pick, prefersReducedMotion } from '@/seasonal';
import Toast from '@/Components/Toast.vue';

// Holiday Season look (App\Support\Season, as on pbo-registryV2): the after-hours line under the top bar and New Year confetti once; the lights are HolidayBackdrop in the Navbar.
const page = usePage();
const season = computed(() => (page.props as any).season);
const on = computed(() => !!season.value?.active);

// After 5:00 PM on weekdays and all day on weekends; once a day until dismissed.
const afterHours = ref('');
const today = new Date().toISOString().slice(0, 10);
function checkAfterHours() {
    const now = new Date();
    const late = now.getDay() === 0 || now.getDay() === 6 || now.getHours() >= 17;
    try {
        if (late && localStorage.getItem('season:afterHours:day') !== today) afterHours.value = pick('afterHours');
    } catch {
        if (late) afterHours.value = pick('afterHours');
    }
}
function dismissAfterHours() {
    afterHours.value = '';
    try { localStorage.setItem('season:afterHours:day', today); } catch { /* storage blocked */ }
}

// From Dec 31: a short burst of confetti, once per user per New Year in this browser.
const confetti = ref<{ id: number; left: number; delay: number; duration: number; color: string; rotate: number }[]>([]);
function maybeConfetti() {
    const now = new Date();
    const newYearDays = (now.getMonth() === 11 && now.getDate() === 31) || now.getMonth() === 0;
    const key = `season:confetti:${season.value?.new_year}:${(page.props as any).auth?.user?.id ?? 'guest'}`;
    try {
        if (!newYearDays || prefersReducedMotion() || localStorage.getItem(key)) return;
        localStorage.setItem(key, '1');
    } catch {
        return;
    }
    const tones = ['#dc2626', '#16a34a', '#f59e0b', '#2563eb', '#cba15a', '#ffffff'];
    confetti.value = Array.from({ length: 90 }, (_, i) => ({
        id: i, left: Math.random() * 100, delay: Math.random() * 0.8, duration: 2.4 + Math.random() * 1.6, color: tones[i % tones.length], rotate: Math.random() * 360,
    }));
    setTimeout(() => (confetti.value = []), 4800);
}

// Right after signing in: a welcome toast with a holiday line (the flag is set by the sign-in page)
const toast = ref<InstanceType<typeof Toast> | null>(null);
function welcomeToast() {
    try {
        if (!sessionStorage.getItem('season:signedIn')) return;
        sessionStorage.removeItem('season:signedIn');
    } catch {
        return;
    }
    const first = String((page.props as any).auth?.user?.name ?? '').trim().split(/\s+/)[0];
    setTimeout(() => toast.value?.add('success', first ? `Welcome back, ${first}!` : 'Welcome back!', pick('signedIn'), 9000, true), 400);
}

onMounted(() => {
    if (!on.value) {
        try { sessionStorage.removeItem('season:signedIn'); } catch { /* storage blocked */ }
        return;
    }
    welcomeToast();
    checkAfterHours();
    maybeConfetti();
});
</script>

<template>
    <div v-if="on" class="print:hidden select-none" aria-hidden="false">
        <Toast ref="toast" />
        <div v-if="afterHours" class="flex items-center gap-2 px-4 lg:px-6 py-1.5 text-xs bg-amber-50 border-b border-amber-200 text-amber-900 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-200">
            <i class="fas fa-moon" aria-hidden="true"></i>
            <span class="flex-1 italic">{{ afterHours }}</span>
            <button type="button" class="hover:opacity-70" title="Hide for today" @click="dismissAfterHours"><i class="fas fa-times"></i></button>
        </div>

        <div v-if="confetti.length" class="fixed inset-0 z-[10060] pointer-events-none overflow-hidden" aria-hidden="true">
            <span v-for="c in confetti" :key="c.id" class="holiday-confetti absolute -top-4 w-2 h-3 rounded-sm"
                :style="{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, animationDuration: `${c.duration}s`, transform: `rotate(${c.rotate}deg)` }"></span>
        </div>
    </div>
</template>

<style scoped>
.holiday-confetti {
    animation-name: holiday-fall;
    animation-timing-function: linear;
    animation-fill-mode: forwards;
}
@keyframes holiday-fall {
    to { transform: translateY(105vh) rotate(540deg); }
}
</style>

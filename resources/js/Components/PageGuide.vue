<template>
    <div v-if="sections.length" ref="root" class="relative inline-flex shrink-0 align-middle" @mouseenter="show" @mouseleave="hide">
        <button
            type="button"
            class="inline-flex h-6 w-6 items-center justify-center rounded-full border border-amber-500/60 bg-white text-amber-600 shadow-sm transition-all duration-200 hover:bg-amber-500 hover:border-amber-500 hover:text-white hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-amber-500/60 dark:bg-gray-800 dark:text-amber-400 dark:hover:bg-amber-500 dark:hover:text-gray-900 print:hidden"
            :class="{ 'bg-amber-500 text-white dark:bg-amber-500 dark:text-gray-900': pinned }"
            :aria-label="label"
            :aria-expanded="isOpen"
            :title="isOpen ? undefined : label"
            @click="toggle"
            @focus="show"
            @blur="hide"
            @keydown.esc="close"
        >
            <i class="fas fa-question text-[10px]"></i>
        </button>

        <div
            v-show="isOpen"
            role="tooltip"
            :style="{ left: `${shift}px` }"
            class="absolute top-full z-40 mt-2 max-h-[70vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-gray-200 border-t-2 border-t-amber-500 bg-white p-4 text-left text-xs font-normal normal-case tracking-normal text-gray-700 shadow-lg dark:border-gray-700 dark:border-t-amber-400 dark:bg-gray-800 dark:text-gray-300"
        >
            <div class="mb-3 flex items-center justify-between gap-2">
                <p class="font-semibold text-gray-900 dark:text-gray-100"><i class="fas fa-circle-info mr-1.5 text-amber-500 dark:text-amber-400"></i>{{ title }}</p>
                <button v-if="pinned" type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200" aria-label="Close" @click="close"><i class="fas fa-xmark"></i></button>
            </div>

            <div v-for="(s, si) in sections" :key="si" class="mb-3 last:mb-0">
                <p class="mb-1.5 font-semibold" :class="TONES[s.tone].heading"><i :class="[s.icon, 'mr-1']"></i>{{ s.title }}</p>
                <ol class="space-y-1.5">
                    <li v-for="(step, i) in s.steps" :key="i" class="flex gap-2">
                        <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white" :class="TONES[s.tone].dot">{{ i + 1 }}</span>
                        <span><template v-for="(p, pi) in parts(step)" :key="pi"><b v-if="p.bold" class="text-gray-900 dark:text-gray-100">{{ p.text }}</b><template v-else>{{ p.text }}</template></template></span>
                    </li>
                </ol>
                <p v-if="s.note" class="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">{{ s.note }}</p>
            </div>

            <p v-if="note" class="mt-3 rounded bg-gray-50 px-2.5 py-2 text-[11px] text-gray-600 dark:bg-gray-900/40 dark:text-gray-400"><i class="fas fa-lightbulb mr-1 text-amber-500"></i>{{ note }}</p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { GuideSection, GuideTone } from '@/Guides';

/**
 * A (?) button with a how-to guide (as on pbo-registryV2): opens on hover or focus, and on click it stays open (for
 * phones) until clicked again, closed, or Esc.
 */
withDefaults(defineProps<{ title: string; sections: GuideSection[]; note?: string; label?: string }>(), {
    note: undefined,
    label: 'How to use this page',
});

const isOpen = ref(false);
const pinned = ref(false);
const root = ref<HTMLElement | null>(null);
// Pixels the panel moves left so it never runs past the screen's right edge
const shift = ref(0);

const GUTTER = 16;
const MAX_WIDTH = 448;

function place() {
    const rect = root.value?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(MAX_WIDTH, window.innerWidth - GUTTER * 2);
    shift.value = Math.min(0, window.innerWidth - GUTTER - (rect.left + width));
}
function show() {
    place();
    isOpen.value = true;
}
function hide() {
    if (!pinned.value) isOpen.value = false;
}
function toggle() {
    pinned.value = !pinned.value;
    if (pinned.value) show();
    else isOpen.value = false;
}
function close() {
    pinned.value = false;
    isOpen.value = false;
}

const TONES: Record<GuideTone, { heading: string; dot: string }> = {
    emerald: { heading: 'text-emerald-700 dark:text-emerald-400', dot: 'bg-emerald-600' },
    blue: { heading: 'text-blue-700 dark:text-blue-300', dot: 'bg-blue-600' },
    violet: { heading: 'text-violet-700 dark:text-violet-300', dot: 'bg-violet-600' },
    amber: { heading: 'text-amber-700 dark:text-amber-400', dot: 'bg-amber-600' },
    cyan: { heading: 'text-cyan-700 dark:text-cyan-400', dot: 'bg-cyan-700' },
    rose: { heading: 'text-rose-700 dark:text-rose-400', dot: 'bg-rose-600' },
};

// "Click **Save**" → plain and bold parts, rendered as text (never as HTML)
const parts = (text: string) => String(text).split('**').map((t, i) => ({ text: t, bold: i % 2 === 1 })).filter((p) => p.text);
</script>

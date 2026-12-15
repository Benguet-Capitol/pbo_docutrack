<template>
    <section ref="card" class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 border-t-[3px] border-t-emerald-600 dark:border-t-emerald-500 p-4 sm:p-6">
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <span class="shrink-0 w-7 h-7 rounded bg-emerald-600 dark:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center shadow-sm">{{ String(number).padStart(2, '0') }}</span>
            <h4 class="text-base font-bold text-gray-900 dark:text-gray-100">{{ title }}</h4>
            <div class="ml-auto flex items-center">
                <span class="figure-print-only text-xs text-gray-500">{{ page }} · PBO|DocuTrack Feature Map</span>
                <button
                    type="button"
                    class="figure-no-print inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:text-white hover:bg-emerald-600 hover:border-emerald-600 transition-colors"
                    @click="printFigure"
                >
                    <i class="fas fa-print"></i> Print figure
                </button>
            </div>
        </div>

        <slot />

        <p v-if="$slots.caption" class="figure-caption text-xs text-gray-500 dark:text-gray-400 mt-3 leading-relaxed">
            <strong class="text-gray-700 dark:text-gray-300">Fig. {{ number }}</strong> — <slot name="caption" />
        </p>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';

/**
 * One numbered figure of the Feature Map, as on pbo-registryV2: a card with its number and title, the figure, a caption,
 * and "Print figure", which prints this card alone (light colours, landscape or portrait by the diagram's shape).
 */
defineProps<{ number: number; title: string; page: string }>();

const card = ref<HTMLElement | null>(null);

const printFigure = () => {
    const el = card.value;
    if (!el) return;
    const html = document.documentElement;
    const box = el.querySelector<SVGSVGElement>('.diagram-frame svg')?.viewBox?.baseVal;
    const orientation = !box || (box.width && box.width / box.height >= 1.2) ? 'figure-print-landscape' : 'figure-print-portrait';
    const wasDark = html.classList.contains('dark');
    const restore = () => {
        el.classList.remove('figure-print-target', orientation);
        html.classList.remove('figure-printing');
        html.classList.toggle('dark', wasDark);
        window.removeEventListener('afterprint', restore);
    };
    el.classList.add('figure-print-target', orientation);
    html.classList.remove('dark');
    html.classList.add('figure-printing');
    window.addEventListener('afterprint', restore);
    window.print();
};
</script>

<style>
.figure-print-only {
    display: none;
}
@page figure-landscape {
    size: landscape;
    margin: 8mm;
}
@page figure-portrait {
    size: portrait;
    margin: 10mm;
}
@media print {
    html.figure-printing body {
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
    }
    html.figure-printing body *:not(:has(.figure-print-target)):not(.figure-print-target):not(.figure-print-target *) {
        display: none !important;
    }
    html.figure-printing *:has(.figure-print-target) {
        margin: 0 !important;
        padding: 0 !important;
        min-height: 0 !important;
        height: auto !important;
        overflow: visible !important;
        position: static !important;
        transform: none !important;
        animation: none !important;
        background: none !important;
        box-shadow: none !important;
        border: 0 !important;
    }
    html.figure-printing .figure-print-target {
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        box-shadow: none !important;
    }
    html.figure-printing .figure-print-landscape {
        page: figure-landscape;
    }
    html.figure-printing .figure-print-portrait {
        page: figure-portrait;
    }
    html.figure-printing .figure-print-target .figure-no-print {
        display: none !important;
    }
    html.figure-printing .figure-print-target .figure-print-only {
        display: inline !important;
    }
    /* A table figure keeps every row, just tighter */
    html.figure-printing .figure-print-target :is(td, th) {
        padding-top: 3px !important;
        padding-bottom: 3px !important;
    }
    html.figure-printing .figure-print-target .diagram-frame {
        overflow: visible !important;
        break-inside: avoid;
    }
    html.figure-printing .figure-print-target .diagram-frame svg {
        width: 100% !important;
        max-width: 100% !important;
        height: auto !important;
    }
    html.figure-printing .figure-print-landscape .diagram-frame svg {
        max-height: 155mm !important;
    }
    html.figure-printing .figure-print-portrait .diagram-frame svg {
        max-height: 205mm !important;
    }
}
</style>

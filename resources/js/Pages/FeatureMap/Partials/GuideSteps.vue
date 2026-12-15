<template>
    <div>
        <!-- Phones: one column at a time, chosen by tab; wider: the three side by side -->
        <div class="figure-no-print flex md:hidden rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden mb-3" role="tablist">
            <button
                v-for="col in COLUMNS"
                :key="col.key"
                type="button"
                role="tab"
                :aria-selected="open === col.key"
                class="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold"
                :class="open === col.key ? 'bg-emerald-600 text-white' : 'text-gray-600 dark:text-gray-300'"
                @click="open = col.key"
            >
                <i class="fas" :class="col.icon"></i>{{ col.title }}
            </button>
        </div>

        <div class="grid gap-4 md:grid-cols-3">
            <div
                v-for="col in COLUMNS"
                :key="col.key"
                class="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden"
                :class="open === col.key ? 'block' : 'hidden md:block'"
            >
                <div class="px-3 py-2 flex items-center gap-2 border-b border-gray-200 dark:border-gray-700" :class="col.head">
                    <i class="fas" :class="col.icon"></i>
                    <h5 class="text-xs font-bold uppercase tracking-wider">{{ col.title }}</h5>
                </div>
                <ol class="p-3 space-y-2.5">
                    <li v-for="(step, i) in guide[col.key]" :key="i" class="flex gap-2.5">
                        <span class="shrink-0 w-5 h-5 rounded-full text-[10px] font-bold grid place-items-center" :class="col.num">{{ i + 1 }}</span>
                        <span class="text-[12px] leading-snug text-gray-700 dark:text-gray-300">
                            <template v-for="(part, p) in parts(step)" :key="p">
                                <strong v-if="part.bold" class="font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">{{ part.text }}</strong>
                                <template v-else>{{ part.text }}</template>
                            </template>
                        </span>
                    </li>
                </ol>
            </div>
        </div>

        <ul v-if="guide.tips?.length" class="mt-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-4 py-3 space-y-1.5">
            <li v-for="(tip, i) in guide.tips" :key="i" class="flex gap-2 text-[12px] text-amber-900 dark:text-amber-200">
                <i class="fas fa-lightbulb mt-0.5 text-amber-500"></i>
                <span>
                    <template v-for="(part, p) in parts(tip)" :key="p">
                        <strong v-if="part.bold">{{ part.text }}</strong>
                        <template v-else>{{ part.text }}</template>
                    </template>
                </span>
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { Guide } from '../featureMapSpecs';

/** A module's how-to: Create, Edit and Print, numbered steps with the buttons in bold (written as **Button**) */
defineProps<{ guide: Guide }>();

const COLUMNS = [
    { key: 'create', title: 'Create', icon: 'fa-plus', head: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200', num: 'bg-emerald-600 text-white' },
    { key: 'edit', title: 'Edit', icon: 'fa-pencil-alt', head: 'bg-blue-50 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200', num: 'bg-blue-600 text-white' },
    { key: 'print', title: 'Print', icon: 'fa-print', head: 'bg-violet-50 text-violet-800 dark:bg-violet-900/30 dark:text-violet-200', num: 'bg-violet-600 text-white' },
] as const;

const open = ref<'create' | 'edit' | 'print'>('create');

// "Click **Create Leave** above" → plain and bold parts, rendered as text (never as HTML)
const parts = (text: string) => text.split('**').map((t, i) => ({ text: t, bold: i % 2 === 1 })).filter((p) => p.text);
</script>

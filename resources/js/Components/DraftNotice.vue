<template>
    <Teleport to="body">
        <!-- A draft from before: restore it or start over -->
        <Transition enter-from-class="opacity-0 translate-y-2" enter-active-class="transition duration-200" leave-to-class="opacity-0" leave-active-class="transition duration-150">
            <div
                v-if="draft.available.value"
                role="status"
                class="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] w-[min(34rem,calc(100vw-2rem))] flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 shadow-lg dark:border-amber-700 dark:bg-amber-900/80 dark:text-amber-100"
            >
                <i class="fas fa-clock-rotate-left text-amber-600 dark:text-amber-300"></i>
                <span class="flex-1 min-w-[12rem]">You have an unsaved draft from <strong>{{ when(draft.available.value) }}</strong>.</span>
                <button type="button" class="px-3 py-1.5 rounded-md font-semibold text-white bg-amber-600 hover:bg-amber-700" @click="draft.restore()">Restore</button>
                <button type="button" class="px-3 py-1.5 rounded-md font-semibold text-amber-800 hover:bg-amber-100 dark:text-amber-100 dark:hover:bg-amber-800" @click="draft.discard()">Discard</button>
            </div>
        </Transition>

        <!-- Quiet note that the open form is being kept -->
        <div
            v-if="!draft.available.value && draft.savedAt.value"
            class="fixed bottom-4 right-4 z-[60] inline-flex items-center gap-1.5 rounded-full bg-gray-900/80 px-3 py-1.5 text-[11px] text-white shadow pointer-events-none"
        >
            <i class="fas fa-cloud-arrow-up"></i> Draft saved {{ time(draft.savedAt.value) }}
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import type { Draft } from '@/Composables/useDraft';

/** The Create form's draft bar (useDraft): Restore / Discard, then "Draft saved" while the form is open */
defineProps<{ draft: Draft }>();

const time = (date: Date) => date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const when = (date: Date) => {
    const today = new Date().toDateString() === date.toDateString();
    return today ? `today, ${time(date)}` : date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
};
</script>

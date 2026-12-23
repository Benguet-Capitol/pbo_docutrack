<script setup lang="ts">
import { computed } from 'vue';
import { usePage } from '@inertiajs/vue3';
import { pick, type LineKind } from '@/seasonal';

// Holiday Season look (App\Support\Season): one light line under an empty list ("No records found"), fixed for this view.
const props = withDefaults(defineProps<{ kind?: LineKind }>(), { kind: 'empty' });
const page = usePage();
const line = computed(() => ((page.props as any).season?.active ? pick(props.kind) : ''));
</script>

<template>
    <p v-if="line" class="mt-2 text-xs italic text-emerald-700 dark:text-emerald-400 print:hidden"><i class="fas fa-star text-amber-500 mr-1"></i>{{ line }}</p>
</template>

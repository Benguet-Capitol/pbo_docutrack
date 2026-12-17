<template>
    <PageGuide v-if="guide" :title="guide.title" :sections="guide.sections" :note="guide.note" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import PageGuide from '@/Components/PageGuide.vue';
import { usePermissions } from '@/Composables/usePermissions';
import { guideFor } from '@/Guides';

/** A page's (?) guide by its key in resources/js/Guides (the Feature Map's module keys), with only the sections this user may act on */
const props = defineProps<{ page: string }>();

const { can } = usePermissions();
const guide = computed(() => guideFor(props.page, can));
</script>

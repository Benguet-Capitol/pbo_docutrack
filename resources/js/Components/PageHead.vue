<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { useHolidayFavicon } from '@/seasonal';

const appName = 'PBO | DocuTrack';
// Holiday Season look: the logo with a red and gold bow (as on pbo-registryV2); the usual logo otherwise
const favicon = useHolidayFavicon();
</script>

<template>
    <Head>
        <link rel="icon" :type="favicon.type" :href="favicon.href" />
    </Head>
</template>

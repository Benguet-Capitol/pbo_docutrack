<template>
    <div ref="root" class="relative">
        <button
            type="button"
            class="inline-flex items-center justify-center rounded-md p-2 transition duration-150"
            :class="pageFavorite ? 'text-amber-500 hover:text-amber-600 dark:text-amber-400' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'"
            :title="pageFavorite ? 'Favorites (this page is starred)' : 'Favorites'"
            :aria-expanded="open"
            aria-label="Favorites"
            @click="open = !open"
        >
            <i class="text-lg" :class="pageFavorite ? 'fas fa-star' : 'far fa-star'"></i>
        </button>

        <div
            v-if="open"
            class="absolute right-0 mt-2 z-50 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-gray-200 border-t-2 border-t-amber-500 bg-white shadow-xl dark:border-gray-700 dark:border-t-amber-400 dark:bg-gray-800 overflow-hidden"
            role="dialog"
            aria-label="Favorites"
        >
            <div class="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-gray-200 dark:border-gray-700">
                <h3 class="text-sm font-semibold text-gray-900 dark:text-gray-100"><i class="fas fa-star mr-1.5 text-amber-500 dark:text-amber-400"></i>Favorites</h3>
                <span class="text-[11px] text-gray-400 tabular-nums">{{ list.length }} / 25</span>
            </div>

            <button
                type="button"
                class="flex w-full items-center gap-2 px-4 py-2.5 text-left text-xs font-semibold border-b border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700/60"
                :class="pageFavorite ? 'text-red-700 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'"
                @click="togglePage"
            >
                <i class="fas w-4 text-center" :class="pageFavorite ? 'fa-star-half-stroke' : 'fa-plus'"></i>
                {{ pageFavorite ? 'Remove this page from Favorites' : 'Add this page to Favorites' }}
                <span v-if="!pageFavorite && hasQuery" class="ml-auto font-normal text-gray-400">with its search</span>
            </button>

            <p v-if="message" class="px-4 py-1.5 text-[11px] border-b border-gray-100 dark:border-gray-700" :class="message.error ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'" role="status">{{ message.text }}</p>

            <div class="max-h-96 overflow-y-auto py-1">
                <p v-if="!list.length" class="px-4 py-5 text-center text-xs text-gray-500 dark:text-gray-400">
                    Nothing starred yet. Add this page, or click the <i class="far fa-star"></i> beside a search result.
                </p>
                <div v-for="item in list" :key="item.fingerprint" class="group flex items-center gap-2 px-4 py-1.5 text-xs hover:bg-gray-50 dark:hover:bg-gray-700/60">
                    <i class="fas w-4 text-center text-[11px] text-gray-400" :class="item.icon"></i>
                    <input
                        v-if="editing === item.fingerprint"
                        ref="input"
                        v-model="label"
                        maxlength="255"
                        class="min-w-0 flex-1 rounded border border-emerald-400 px-1.5 py-0.5 text-xs dark:bg-gray-700 dark:text-white focus:ring-emerald-500 focus:border-emerald-500"
                        @keydown.enter.prevent="saveRename(item)"
                        @keydown.esc.stop.prevent="editing = null"
                        @blur="saveRename(item)"
                    />
                    <button v-else type="button" class="min-w-0 flex-1 text-left" @click="go(item)">
                        <span class="block truncate font-semibold text-gray-800 dark:text-gray-100">{{ item.title }}</span>
                        <span class="block truncate text-[11px] text-gray-500 dark:text-gray-400">{{ item.subtitle }}</span>
                    </button>
                    <span v-if="editing !== item.fingerprint" class="flex shrink-0 gap-0.5 opacity-60 group-hover:opacity-100">
                        <button type="button" class="rounded px-1.5 py-1 text-gray-500 hover:bg-gray-200 hover:text-emerald-700 dark:hover:bg-gray-700" title="Rename" @click="startRename(item)"><i class="fas fa-pencil-alt text-[10px]"></i></button>
                        <button type="button" class="rounded px-1.5 py-1 text-gray-500 hover:bg-gray-200 hover:text-red-700 dark:hover:bg-gray-700" title="Remove from Favorites" @click="remove(item)"><i class="fas fa-times text-[11px]"></i></button>
                    </span>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { router, usePage } from '@inertiajs/vue3';
import { useFavorites, type Favorite } from '@/Composables/useFavorites';

/**
 * The star in the top bar (as on pbo-registryV2): star this page (with its search), open a starred page or record,
 * rename or remove one.
 */
const page = usePage();
const { list, message, pageFavorite, starPage, remove, rename } = useFavorites();
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const editing = ref<string | null>(null);
const label = ref('');
const input = ref<HTMLInputElement[] | null>(null);
const hasQuery = computed(() => page.url.includes('?'));

function go(item: Favorite) {
    open.value = false;
    router.visit(item.url);
}

async function startRename(item: Favorite) {
    editing.value = item.fingerprint;
    label.value = item.title;
    await nextTick();
    input.value?.[0]?.focus();
    input.value?.[0]?.select();
}

function saveRename(item: Favorite) {
    if (editing.value !== item.fingerprint) return;
    const text = label.value.trim();
    editing.value = null;
    if (text && text !== item.title) rename(item, text);
}

const togglePage = () => (pageFavorite.value ? remove(pageFavorite.value) : starPage());

const onClick = (event: MouseEvent) => {
    if (open.value && root.value && !root.value.contains(event.target as Node)) open.value = false;
};
const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && open.value && !editing.value) open.value = false;
};
onMounted(() => {
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => {
    document.removeEventListener('mousedown', onClick);
    document.removeEventListener('keydown', onKey);
});
</script>

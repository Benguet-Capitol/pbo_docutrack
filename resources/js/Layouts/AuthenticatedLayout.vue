<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import SideNavigation from '@/Components/SideNavigation.vue';
import Dropdown from '@/Components/Dropdown.vue';
import DropdownLink from '@/Components/DropdownLink.vue';
import Footer from '@/Components/Footer.vue';
import GlobalSearch from '@/Components/GlobalSearch.vue';
import NotificationBell from '@/Components/NotificationBell.vue';
import FavoritesButton from '@/Components/FavoritesButton.vue';
import SessionTimeout from '@/Components/SessionTimeout.vue';
import KeyboardShortcuts from '@/Components/KeyboardShortcuts.vue';
import WhatsNew from '@/Components/WhatsNew.vue';
import HolidayBackdrop from '@/Components/Seasonal/HolidayBackdrop.vue';
import HolidayCountdown from '@/Components/Seasonal/HolidayCountdown.vue';
import HolidayGarland from '@/Components/Seasonal/HolidayGarland.vue';
import HolidayHeaderScene from '@/Components/Seasonal/HolidayHeaderScene.vue';
import HolidaySnow from '@/Components/Seasonal/HolidaySnow.vue';
import { markSignedOut } from '@/seasonal';
import { usePermissions } from '@/Composables/usePermissions';
import { Link, usePage } from '@inertiajs/vue3';

const showingSideNavigation = ref(true);
const isSidebarOpen = ref(false);

// Touch devices can't hover the collapsed rail to expand it, so they keep the menu button at every width
const canHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const isDarkMode = ref(false);
const { can } = usePermissions();
// Holiday Season look (App\Support\Season, as on pbo-registryV2): lights, header scene, snow; see-through backgrounds so the snow shows
const page = usePage();
// Pages whose header has a breadcrumb: the countdown sits left of it there, not in the corner
const OWN_BREADCRUMB = ['Profile/Edit', 'FeatureMap/Module'];
const seasonOn = computed(() => !!(page.props as any).season?.active);
const whatsNew = ref<InstanceType<typeof WhatsNew> | null>(null);
// The keyboard shortcuts list (KeyboardShortcuts listens for this)
const openShortcuts = () => window.dispatchEvent(new Event('shortcuts:open'));

onMounted(() => {
    // Check if dark mode was previously saved
    const savedMode = localStorage.getItem('darkMode');
    if (savedMode === 'true') {
        isDarkMode.value = true;
        document.documentElement.classList.add('dark');
    }
});

const toggleDarkMode = () => {
    isDarkMode.value = !isDarkMode.value;
    if (isDarkMode.value) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('darkMode', 'true');
    } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('darkMode', 'false');
    }
};
</script>

<template>
    <div class="flex min-h-screen bg-gradient-to-br from-gray-100 via-emerald-50 to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <!-- Side Navigation Component -->
        <HolidaySnow />
        <SideNavigation :show="showingSideNavigation" v-model:isOpen="isSidebarOpen" />

        <!-- Main Content Area with Left Margin for Sidebar -->
        <div :class="['relative flex-1 flex flex-col min-w-0', isSidebarOpen ? 'md:ml-64' : 'md:ml-16']">
            <!-- Top Navigation (User Profile & Logout) -->
            <nav class="relative border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
                <HolidayBackdrop />
                <div class="relative z-10 mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
                    <div class="flex items-center gap-3">
                        <!-- Hamburger Menu for Small Screens (below md the sidebar is fully hidden until opened) -->
                        <button
                            type="button"
                            @click="isSidebarOpen = !isSidebarOpen"
                            aria-label="Toggle navigation"
                            :class="['inline-flex items-center justify-center rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-500 dark:hover:bg-gray-700', canHover ? 'md:hidden' : '']"
                        >
                            <i class="fas fa-bars h-6 w-6"></i>
                        </button>

                        <!-- Search across the DocuTrack and Admin modules (as in pbo-registryV2) -->
                        <GlobalSearch v-if="can('global_search.use')" />
                    </div>

                    <!-- Dark Mode Toggle & Settings Dropdown -->
                    <div class="flex items-center gap-2 sm:gap-4">
                        <!-- Dark Mode Toggle Button -->
                        <button
                            @click="toggleDarkMode"
                            type="button"
                            class="inline-flex items-center justify-center rounded-md p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition duration-150"
                            :title="isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
                        >
                            <!-- Sun Icon (Light Mode) -->
                            <i v-if="isDarkMode" class="fas fa-sun text-lg"></i>
                            <!-- Moon Icon (Dark Mode) -->
                            <i v-else class="fas fa-moon text-lg"></i>
                        </button>

                        <!-- Favorites (the star) and Notifications -->
                        <FavoritesButton />
                        <NotificationBell />


                        <!-- Settings Dropdown -->
                        <div class="relative">
                            <Dropdown align="right" width="56">
                                <template #trigger>
                                    <span class="inline-flex rounded-md">
                                        <button
                                            type="button"
                                            class="inline-flex items-center rounded-md border border-transparent bg-white px-3 py-2 text-sm font-medium leading-4 text-gray-500 transition duration-150 ease-in-out hover:text-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:text-gray-200 focus:outline-none"
                                        >
                                            {{ $page.props.auth.user.name }}

                                            <i class="fas fa-chevron-down ms-2 h-4 w-4"></i>
                                        </button>
                                    </span>
                                </template>

                                <template #content>
                                    <DropdownLink
                                        :href="route('profile.edit')"
                                        class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                                    >
                                        <i class="fas fa-user w-4 mr-2 text-center text-emerald-600 dark:text-emerald-400"></i>Profile
                                    </DropdownLink>
                                    <button
                                        type="button"
                                        class="flex w-full items-center px-4 py-2 text-start text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 border-t border-gray-100 dark:border-gray-700"
                                        @click="whatsNew?.show()"
                                    >
                                        <i class="fas fa-wand-magic-sparkles w-4 mr-2 text-center text-emerald-600 dark:text-emerald-400"></i>What's new
                                    </button>
                                    <!-- Keyboard shortcuts (as on pbo-registryV2): the "?" list; not on phones, which have no keyboard -->
                                    <button
                                        type="button"
                                        class="hidden sm:flex w-full items-center px-4 py-2 text-start text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 border-t border-gray-100 dark:border-gray-700"
                                        @click="openShortcuts"
                                    >
                                        <i class="fas fa-keyboard w-4 mr-2 text-center text-emerald-600 dark:text-emerald-400"></i>Keyboard shortcuts
                                        <kbd class="ml-auto rounded border border-gray-300 px-1 font-mono text-[10px] text-gray-500 dark:border-gray-600">?</kbd>
                                    </button>
                                    <DropdownLink
                                        :href="route('logout')"
                                        method="post"
                                        @click="markSignedOut"
                                        as="button"
                                        class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 border-t border-gray-100 dark:border-gray-700"
                                    >
                                        <i class="fas fa-sign-out-alt w-4 mr-2 text-center text-gray-500 dark:text-gray-400"></i>Log Out
                                    </DropdownLink>
                                </template>
                            </Dropdown>
                        </div>
                    </div>
                </div>
            </nav>
            <!-- Holiday Season look: the after-hours line and New Year confetti -->
            <HolidayGarland />

            <!-- Page Heading -->
            <header
                class="relative border-b border-emerald-200 dark:border-emerald-900"
                :class="seasonOn ? 'bg-gradient-to-r from-gray-50/60 to-emerald-50/60 dark:from-gray-800/60 dark:to-gray-700/60' : 'bg-gradient-to-r from-gray-50 to-emerald-50 dark:from-gray-800 dark:to-gray-700'"
                v-if="$slots.header"
            >
                <HolidayHeaderScene />
                <div class="relative mx-auto px-4 py-6 sm:px-6 lg:px-8">
                    <!-- Holiday Season look: the countdown to Christmas, then the New Year, in the header's top right (above the title on phones); pages with a breadcrumb show it left of theirs -->
                    <div v-if="seasonOn && !OWN_BREADCRUMB.includes(page.component)" class="mb-2 flex justify-end empty:hidden sm:mb-0 sm:absolute sm:top-1.5 sm:right-6 lg:right-8"><HolidayCountdown /></div>
                    <slot name="header" />
                </div>
            </header>

            <!-- Page Content -->
            <main class="relative flex-1" :class="seasonOn ? '' : 'bg-gradient-to-br from-gray-100 via-emerald-50 to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900'">
                <slot />
            </main>

            <!-- Footer Component -->
            <Footer />

            <!-- Shortcuts (N: Create) and the notes after an update -->
            <KeyboardShortcuts />
            <WhatsNew ref="whatsNew" />
            <!-- "You are about to be signed out" with Stay signed in -->
            <SessionTimeout />
        </div>
    </div>
</template>

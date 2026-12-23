<script setup lang="ts">
import { Link, usePage } from '@inertiajs/vue3';
import { ref, computed, watch } from 'vue';
import { usePermissions } from '@/Composables/usePermissions';

interface Props {
    show: boolean;
    isOpen?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    isOpen: false,
});

const emit = defineEmits<{
    'update:isOpen': [value: boolean];
}>();

const isSidebarOpen = ref(props.isOpen);
const isSidebarHovered = ref(false);

// Opened/closed from outside too (the layout's mobile menu button)
watch(() => props.isOpen, (value) => {
    isSidebarOpen.value = value;
});

const toggleSidebar = () => {
    isSidebarOpen.value = !isSidebarOpen.value;
    isSidebarHovered.value = false;
    emit('update:isOpen', isSidebarOpen.value);
};

const closeSidebar = () => {
    if (isSidebarOpen.value) toggleSidebar();
};

// Hover-to-expand only on devices with a real mouse: touchscreens fire mouseenter on tap but never
// mouseleave, which left the menu stuck open after tapping close.
const canHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const page = usePage();
// Holiday Season look (App\Support\Season, as on pbo-registryV2): the gold star on the page you are on
const seasonOn = computed(() => !!(page.props as any).season?.active);

const auth = computed(() => page.props.auth.user);
const userInitial = computed(() => auth.value?.name?.charAt(0).toUpperCase() || 'U');
const usertype = computed(() => auth.value?.usertype || '');
const { can } = usePermissions();

/** Permission needed to open each navigation item (the same permission guards its page route) */
const ITEM_PERMISSIONS: Record<string, string> = {
    'documents': 'documents.view',
    'records': 'records.view',
    'locator-chart': 'locator_chart.view',
    'leaves': 'leaves.view',
    'travel-orders': 'travel_orders.view',
    'pass-slips': 'pass_slips.view',
    'time-slips': 'time_slips.view',
    'tardiness': 'tardiness.view',
    'certificates-of-appearance': 'certificate_of_appearances.view',
    'users': 'users.manage',
    'roles-permissions': 'roles.manage',
    'employees': 'employees.view',
    'offices': 'offices.view',
    'municipalities': 'municipalities.view',
    'activity-logs': 'activity_logs.view',
    'trash': 'trash.manage',
    'connections': 'connections.view',
    'feature-map': 'feature_map.view',
};

/**
 * Check if current user can view a specific navigation item
 */
const canViewItem = (item: string): boolean => {
    const permission = ITEM_PERMISSIONS[item];
    return !!permission && can(permission);
};

const canViewAny = (...items: string[]): boolean => items.some(canViewItem);

const handleSidebarHover = (hovered: boolean) => {
    if (!canHover) return;
    isSidebarHovered.value = hovered;
};
</script>

<template>
    <!-- Mobile backdrop: tap outside the open menu to close it -->
    <div
        v-if="show && isSidebarOpen"
        class="fixed inset-0 z-10 bg-black/40 md:hidden"
        aria-hidden="true"
        @click="closeSidebar"
    ></div>

    <!-- Side Navigation -->
    <aside
        v-show="show"
        class="fixed inset-y-0 z-20 flex flex-col py-4 space-y-6 bg-gradient-to-b from-white via-gray-50 to-white shadow-xl dark:from-gray-900 dark:via-gray-800 dark:to-gray-900"
        :class="[
            isSidebarOpen || isSidebarHovered ? 'translate-x-0 w-64' : '-translate-x-full w-64 md:w-16 md:translate-x-0',
        ]"
        style="transition-property: width, transform; transition-duration: 200ms; box-shadow: rgba(0, 0, 0, 0.1) 8px 0 16px;"
        @mouseenter="handleSidebarHover(true)"
        @mouseleave="handleSidebarHover(false)"
    >
        <!-- Header Section -->
        <div class="flex items-center justify-between flex-shrink-0 px-3">
            <!-- Logo -->
            <Link
                :href="route('dashboard')"
                class="inline-flex items-center gap-2"
            >
                <!-- Logo Icon -->
                <i class="ml-1 mr-1 fas fa-hexagon-nodes text-3xl text-emerald-600 dark:text-emerald-400"></i>

                <span v-show="isSidebarOpen || isSidebarHovered" class="text-xl font-semibold text-gray-900 dark:text-white">PBO|DocuTrack</span>

                <span class="sr-only">Dashboard</span>
            </Link>

            <!-- Toggle button -->
            <button
                v-show="isSidebarOpen || isSidebarHovered"
                type="button"
                @click="toggleSidebar"
                class="hidden lg:block p-2 text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
                <i v-if="!isSidebarOpen" class="fas fa-chevron-right text-lg"></i>
                <i v-else class="fas fa-chevron-left text-lg"></i>
            </button>

            <button
                v-show="isSidebarOpen || isSidebarHovered"
                type="button"
                @click="toggleSidebar"
                class="lg:hidden p-2 text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
                <i class="fas fa-times text-lg"></i>
            </button>
        </div>

        <!-- Holiday Season look (as on pbo-registryV2): the footer's red, gold and green ribbon under the title, while the sidebar is open -->
        <div v-if="seasonOn" v-show="isSidebarOpen || isSidebarHovered" class="mt-3 mx-3 h-[3px] flex-shrink-0 rounded-full bg-gradient-to-r from-[#7f1d1d] via-[#c9a24d] to-[#14532d] dark:from-[#b91c1c] dark:via-[#cba15a] dark:to-[#15803d] print:hidden" aria-hidden="true"></div>

        <!-- Navigation Content -->
        <nav
            class="flex flex-col flex-1 gap-0.5 px-2 sidebar-scroll"
            :class="isSidebarOpen || isSidebarHovered ? 'overflow-y-auto' : 'overflow-y-hidden'"
        >
            <!-- Dashboard Link -->
            <Link
                :href="route('dashboard')"
                :class="[
                    route().current('dashboard')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-tachometer-alt text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Dashboard</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('dashboard')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Section Divider -->
            <div
                v-show="isSidebarOpen || isSidebarHovered"
                class="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 px-3 pt-4 pb-2 mt-2 border-b-2 border-emerald-200 dark:border-emerald-900 transition-opacity"
            >
                DocuTrack
            </div>

            <!-- Documents Link -->
            <Link
                v-if="canViewItem('documents')"
                :href="route('documents.index')"
                :class="[
                    route().current('documents.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-file-alt text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Documents</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('documents.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Records Link -->
            <Link
                v-if="canViewItem('records')"
                :href="route('records.index')"
                :class="[
                    route().current('records.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-archive text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Records</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('records.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Section Divider -->
            <div
                v-show="(isSidebarOpen || isSidebarHovered) && canViewAny('locator-chart', 'leaves', 'travel-orders', 'pass-slips', 'time-slips', 'tardiness', 'certificates-of-appearance')"
                class="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 px-3 pt-4 pb-2 mt-2 border-b-2 border-emerald-200 dark:border-emerald-900 transition-opacity"
            >
                Admin
            </div>

            <!-- Locator Chart Link -->
            <Link
                v-if="canViewItem('locator-chart')"
                :href="route('locator-chart.index')"
                :class="[
                    route().current('locator-chart.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-map-location-dot text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Locator Chart</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('locator-chart.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Leaves Link -->
            <Link
                v-if="canViewItem('leaves')"
                :href="route('leaves.index')"
                :class="[
                    route().current('leaves.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-calendar-alt text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Leaves</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('leaves.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Travel Orders Link -->
            <Link
                v-if="canViewItem('travel-orders')"
                :href="route('travel-orders.index')"
                :class="[
                    route().current('travel-orders.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-bus text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Travel Orders</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('travel-orders.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Pass Slips Link -->
            <Link
                v-if="canViewItem('pass-slips')"
                :href="route('pass-slips.index')"
                :class="[
                    route().current('pass-slips.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-file-contract text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Pass Slips</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('pass-slips.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Time Slips Link -->
            <Link
                v-if="canViewItem('time-slips')"
                :href="route('time-slips.index')"
                :class="[
                    route().current('time-slips.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-hourglass-half text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Time Slips</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('time-slips.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Tardiness/Undertime Link -->
            <Link
                v-if="canViewItem('tardiness')"
                :href="route('tardiness.index')"
                :class="[
                    route().current('tardiness.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-clock text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Tardiness/Undertime</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('tardiness.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Certificates of Appearance Link -->
            <Link
                v-if="canViewItem('certificates-of-appearance')"
                :href="route('certificates-of-appearance.index')"
                :class="[
                    route().current('certificates-of-appearance.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-location-dot text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Certificates of Appearance</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('certificates-of-appearance.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Auxiliary Section Divider -->
            <div
                v-show="(isSidebarOpen || isSidebarHovered) && canViewAny('users', 'roles-permissions', 'employees', 'offices', 'municipalities')"
                class="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 px-3 pt-4 pb-2 mt-2 border-b-2 border-emerald-200 dark:border-emerald-900 transition-opacity"
            >
                Auxiliary
            </div>

            <!-- Users Link -->
            <Link
                v-if="canViewItem('users')"
                :href="route('users.index')"
                :class="[
                    route().current('users.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-users text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Users</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('users.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Roles & Permissions Link -->
            <Link
                v-if="canViewItem('roles-permissions')"
                :href="route('roles-permissions.index')"
                :class="[
                    route().current('roles-permissions.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-user-shield text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Roles &amp; Permissions</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('roles-permissions.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Employees Link -->
            <Link
                v-if="canViewItem('employees')"
                :href="route('employees.index')"
                :class="[
                    route().current('employees.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-briefcase text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Employees</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('employees.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Offices Link -->
            <Link
                v-if="canViewItem('offices')"
                :href="route('offices.index')"
                :class="[
                    route().current('offices.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-building text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Offices</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('offices.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Municipalities Link -->
            <Link
                v-if="canViewItem('municipalities')"
                :href="route('municipalities.index')"
                :class="[
                    route().current('municipalities.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-city text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Municipalities</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('municipalities.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- System Section Divider -->
            <div
                v-show="(isSidebarOpen || isSidebarHovered) && canViewAny('activity-logs', 'trash', 'connections', 'feature-map')"
                class="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 px-3 pt-4 pb-2 mt-2 border-b-2 border-emerald-200 dark:border-emerald-900 transition-opacity"
            >
                System
            </div>

            <!-- Activity Logs Link -->
            <Link
                v-if="canViewItem('activity-logs')"
                :href="route('activity-logs.index')"
                :class="[
                    route().current('activity-logs.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-history text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Activity Logs</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('activity-logs.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Connections Link -->
            <Link
                v-if="canViewItem('connections')"
                :href="route('connections.index')"
                :class="[
                    route().current('connections.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-plug text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Connections</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('connections.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Feature Map Link: what each module does, its process and rules -->
            <Link
                v-if="canViewItem('feature-map')"
                :href="route('feature-map.index')"
                :class="[
                    route().current('feature-map.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-diagram-project text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Feature Map</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('feature-map.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>

            <!-- Trash Link -->
            <Link
                v-if="canViewItem('trash')"
                :href="route('trash.index')"
                :class="[
                    route().current('trash.*')
                        ? 'text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md hover:from-emerald-600 hover:to-emerald-700'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 hover:shadow-sm',
                    'relative flex-shrink-0 flex items-center gap-3 px-3 py-1.5 transition-all rounded-lg overflow-hidden',
                ]"
            >
                <i class="fas fa-trash-alt text-xl flex-shrink-0 dark:text-gray-100" aria-hidden="true"></i>
                <span class="text-sm font-medium whitespace-nowrap" v-show="isSidebarOpen || isSidebarHovered">Trash</span>
                <!-- Holiday Season look: a small gold star (parol) marks the page you are on -->
                <i v-if="seasonOn && route().current('trash.*')" class="holiday-star fas fa-star text-[9px] text-[#f5d27a] drop-shadow-[0_0_3px_rgba(245,210,122,0.9)] flex-shrink-0" :class="isSidebarOpen || isSidebarHovered ? 'ml-auto' : 'absolute top-1 right-1.5'" aria-hidden="true"></i>
            </Link>
        </nav>

        <!-- Footer Section -->
        <div class="px-3 py-4 mt-auto border-t border-gray-200 dark:border-gray-700 bg-gradient-to-b from-transparent to-gray-50 dark:to-gray-900">
            <div class="flex items-center gap-3">
                <!-- Avatar -->
                <div class="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 flex items-center justify-center shadow-lg hover:shadow-xl transition-shadow duration-200">
                    <span class="text-sm font-bold text-white">{{ userInitial }}</span>
                </div>

                <!-- User Info -->
                <div v-show="isSidebarOpen || isSidebarHovered" class="flex-1 min-w-0 transition-opacity">
                    <div class="flex flex-col gap-1">
                        <p class="text-sm font-semibold text-gray-900 dark:text-white truncate leading-tight">
                            {{ auth.name }}
                        </p>
                        <p class="text-xs text-gray-600 dark:text-gray-400 truncate leading-tight">
                            {{ auth.username }}
                        </p>
                        <span v-if="usertype" class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-emerald-600 dark:from-emerald-600 dark:to-emerald-700 shadow-sm w-fit whitespace-nowrap">
                            {{ usertype }}
                        </span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Sidebar Toggle Button (Mobile) -->
        <div v-show="!isSidebarOpen" class="px-3 flex-shrink-0 lg:hidden">
            <button
                type="button"
                @click="toggleSidebar"
                class="w-full p-2 text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
                <i class="fas fa-bars text-lg"></i>
            </button>
        </div>
    </aside>
</template>
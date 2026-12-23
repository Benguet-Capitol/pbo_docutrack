<script setup lang="ts">
import InputError from '@/Components/InputError.vue';
import PageHead from '@/Components/PageHead.vue';
import { useForm, usePage } from '@inertiajs/vue3';
import HolidayBackdrop from '@/Components/Seasonal/HolidayBackdrop.vue';
import HolidaySnow from '@/Components/Seasonal/HolidaySnow.vue';
import { pick } from '@/seasonal';
import { computed, nextTick, onMounted, ref } from 'vue';

defineProps<{
    canResetPassword?: boolean;
    status?: string;
}>();

// Only the username is kept in the browser (never the password); the browser's own password manager handles that
const REMEMBERED_USERNAME_KEY = 'docutrack_remembered_username';
const readRememberedUsername = (): string => {
    try {
        return localStorage.getItem(REMEMBERED_USERNAME_KEY) || '';
    } catch {
        return '';
    }
};
const storeRememberedUsername = (username: string) => {
    try {
        if (username) localStorage.setItem(REMEMBERED_USERNAME_KEY, username);
        else localStorage.removeItem(REMEMBERED_USERNAME_KEY);
    } catch {
        // Storage blocked (private window etc.): remembering the username is just skipped
    }
};

const rememberedUsername = readRememberedUsername();
const form = useForm({
    username: rememberedUsername,
    password: '',
    remember: rememberedUsername !== '',
});

const showPassword = ref(false);
const capsLock = ref(false);
const passwordInput = ref<HTMLInputElement | null>(null);
const card = ref<HTMLElement | null>(null);
const year = new Date().getFullYear();

// Greeting and date from the viewer's clock
const now = new Date();
const hour = now.getHours();
const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
const greetingIcon = hour < 18 ? 'fa-sun' : 'fa-moon';
const today = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

// What DocuTrack keeps, as named in the side navigation
const MODULES = [
    { icon: 'fa-file-alt', label: 'Documents' },
    { icon: 'fa-archive', label: 'Records' },
    { icon: 'fa-calendar-alt', label: 'Leaves' },
    { icon: 'fa-bus', label: 'Travel Orders' },
    { icon: 'fa-file-contract', label: 'Pass Slips' },
    { icon: 'fa-clock', label: 'Time Slips' },
    { icon: 'fa-hourglass-half', label: 'Tardiness/Undertime' },
    { icon: 'fa-location-dot', label: 'Certificates of Appearance' },
    { icon: 'fa-map-location-dot', label: 'Locator Chart' },
];

// Holiday Season look (App\Support\Season, as on pbo-registryV2): a card with one line per visit, and a sign-off line right after signing out
const page = usePage();
const holiday = computed(() => (page.props as any).season?.active ? (page.props as any).season : null);
const holidayLine = pick('greeting');
const signedOutLine = ref('');
onMounted(() => {
    try {
        if (sessionStorage.getItem('season:signedOut')) {
            sessionStorage.removeItem('season:signedOut');
            signedOutLine.value = pick('signedOut');
        }
    } catch {
        // Storage blocked: no sign-off line
    }
});

// Wrong credentials or too many attempts come back on the username: shown in the box above the form
const authError = computed(() => (form.errors.username && form.username ? form.errors.username : null));
const usernameError = computed(() => (authError.value ? null : form.errors.username));

// Restarts a one-time CSS animation on an element
const replay = (el: HTMLElement | null, cls: string) => {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
};

// Holiday Season look: the first page after signing in shows a welcome toast (HolidayGarland); set before the visit, as onSuccess runs after that page mounts
const markSignIn = (on: boolean) => {
    try {
        if (on && holiday.value) sessionStorage.setItem('season:signedIn', '1');
        else sessionStorage.removeItem('season:signedIn');
    } catch {
        // Storage blocked: no welcome toast
    }
};

const submit = () => {
    markSignIn(true);
    form.post(route('login.store'), {
        onSuccess: () => storeRememberedUsername(form.remember ? form.username : ''),
        onError: () => {
            markSignIn(false);
            nextTick(() => {
                card.value?.classList.remove('login-rise');
                replay(card.value, 'login-shake');
            });
            passwordInput.value?.focus();
        },
        onFinish: () => form.reset('password'),
    });
};

const checkCaps = (e: KeyboardEvent) => {
    capsLock.value = typeof e.getModifierState === 'function' && e.getModifierState('CapsLock');
};

// Same setting as the signed-in pages (AuthenticatedLayout)
const isDarkMode = ref(false);
const themeIcon = ref<HTMLElement | null>(null);
onMounted(() => {
    try {
        isDarkMode.value = localStorage.getItem('darkMode') === 'true';
    } catch {
        isDarkMode.value = false;
    }
    document.documentElement.classList.toggle('dark', isDarkMode.value);
});
const switchTheme = () => {
    const root = document.documentElement;
    root.classList.add('login-theming');
    isDarkMode.value = !isDarkMode.value;
    root.classList.toggle('dark', isDarkMode.value);
    try {
        localStorage.setItem('darkMode', String(isDarkMode.value));
    } catch {
        // Not remembered; the theme still switches
    }
    replay(themeIcon.value, 'login-turn');
    setTimeout(() => root.classList.remove('login-theming'), 400);
};
</script>

<template>
    <PageHead />

    <div class="font-sans antialiased bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 min-h-screen md:h-[100dvh] md:overflow-hidden flex flex-col">
        <!-- Header -->
        <header class="bg-white dark:bg-gray-800 border-b-4 border-emerald-600 shadow-sm relative z-10 login-fade">
            <HolidayBackdrop :greeting="false" />
            <HolidaySnow contained :count="14" :distance="90" :fall-from="3.5" :fall-to="7" />
            <div class="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-3">
                <img src="/benguetlogo.png" alt="Province of Benguet seal" class="w-11 h-11 object-contain" />
                <img src="/bagongpilipinaslogo.png" alt="Bagong Pilipinas logo" class="w-11 h-11 object-contain" />
                <div class="ml-1 leading-snug">
                    <p class="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Republic of the Philippines</p>
                    <p class="text-base font-bold text-gray-900 dark:text-white">Province of Benguet</p>
                    <p class="text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Provincial Budget Office</p>
                </div>
                <button
                    type="button"
                    class="ml-auto w-9 h-9 rounded-full grid place-items-center text-gray-500 hover:text-emerald-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-emerald-400 dark:hover:bg-gray-700 transition-colors"
                    :title="isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
                    @click="switchTheme"
                >
                    <span ref="themeIcon" class="inline-block"><i class="fas" :class="isDarkMode ? 'fa-sun' : 'fa-moon'"></i></span>
                </button>
            </div>
        </header>

        <main class="flex-1 min-h-0 relative login-dots flex flex-col">
            <!-- Band with a soft emerald glow -->
            <div class="absolute inset-x-0 top-0 h-[46%] overflow-hidden bg-gradient-to-b from-emerald-50 to-gray-50 dark:from-gray-800 dark:to-gray-800">
                <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(16,185,129,0.18),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_50%_0%,rgba(52,211,153,0.12),transparent_60%)]"></div>
            </div>
            <HolidaySnow contained />

            <div class="relative w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-5 [@media(max-height:760px)]:pt-3 [@media(max-height:760px)]:pb-3 flex-1 min-h-0 flex flex-col">
                <div class="hidden md:block flex-[1] max-h-16" aria-hidden="true"></div>

                <!-- Title: the side navigation's mark and name -->
                <div class="text-center mb-5 [@media(max-height:760px)]:mb-3 login-rise" style="animation-delay: 0.1s">
                    <h1 class="inline-flex items-center gap-3 text-4xl sm:text-[2.75rem] [@media(max-height:760px)]:text-[2.25rem] leading-none font-bold tracking-tight text-gray-900 dark:text-white">
                        <i class="fas fa-hexagon-nodes text-emerald-600 dark:text-emerald-400"></i>
                        <span>PBO<span class="mx-3 font-light text-gray-900/30 dark:text-white/40" aria-hidden="true">|</span>DocuTrack</span>
                    </h1>
                    <p class="mt-2 text-xs sm:text-sm uppercase tracking-[0.25em] text-gray-500 dark:text-gray-400">Document Tracking System</p>
                    <div class="mt-3 [@media(max-height:760px)]:mt-2 mx-auto w-72 sm:w-80 h-[2px] login-draw bg-gradient-to-r from-transparent via-emerald-600 to-transparent dark:via-emerald-400"></div>
                </div>

                <!-- Two-part card -->
                <div ref="card" class="grid md:grid-cols-[5fr_6fr] bg-white dark:bg-gray-800 rounded-lg shadow-2xl shadow-gray-900/20 ring-1 ring-gray-200/70 dark:ring-gray-700 overflow-hidden login-rise" style="animation-delay: 0.25s">
                    <!-- Left: welcome and what DocuTrack keeps -->
                    <aside class="relative overflow-hidden bg-gradient-to-br from-white via-emerald-50/60 to-emerald-100/70 dark:from-gray-700 dark:via-gray-800 dark:to-gray-900 border-r border-gray-200 dark:border-transparent p-10 [@media(max-height:760px)]:p-8 flex flex-col">
                        <i class="fas fa-hexagon-nodes absolute -right-12 -bottom-14 text-[16rem] text-emerald-600 opacity-[0.05] pointer-events-none select-none" aria-hidden="true"></i>
                        <div class="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-emerald-400 via-emerald-600 to-emerald-400"></div>

                        <div class="relative">
                            <p class="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-emerald-700 dark:text-emerald-400 font-medium">
                                <i class="fas text-[11px]" :class="greetingIcon"></i><span>{{ greeting }}</span>
                            </p>
                            <h2 class="mt-2 text-4xl [@media(max-height:760px)]:text-3xl font-bold text-gray-900 dark:text-white">Welcome<span class="text-emerald-600 dark:text-emerald-400">.</span></h2>
                            <div class="mt-3 flex items-center gap-3">
                                <span class="h-0.5 w-14 bg-emerald-600 dark:bg-emerald-400"></span>
                                <span class="text-xs text-gray-500 dark:text-gray-400">{{ today }}</span>
                            </div>

                            <div class="mt-6 [@media(max-height:760px)]:mt-5 relative rounded-lg border border-gray-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-sm p-5 [@media(max-height:760px)]:p-4 shadow-sm">
                                <span class="absolute left-0 top-4 bottom-4 w-[3px] bg-emerald-600 dark:bg-emerald-400"></span>
                                <p class="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] font-medium text-gray-900 dark:text-white">
                                    <i class="fas fa-route text-emerald-600 dark:text-emerald-400"></i> About the system
                                </p>
                                <p class="mt-2 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">Tracks the documents that pass through the Provincial Budget Office, from receipt to release, and keeps the office's personnel forms and records in one place.</p>
                            </div>
                        </div>

                        <!-- Holiday Season look: the season's greeting and one light line -->
                        <div v-if="holiday" class="relative mt-4 rounded-lg border border-red-200 dark:border-red-900/60 bg-gradient-to-r from-red-50 via-white to-emerald-50 dark:from-red-950/40 dark:via-gray-800 dark:to-emerald-950/40 p-4 shadow-sm [@media(max-height:820px)]:hidden">
                            <p class="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] font-semibold text-red-700 dark:text-red-300">
                                <i class="fas fa-star text-amber-500"></i> Maligayang Pasko at Manigong Bagong Taon {{ holiday.new_year }}
                            </p>
                            <p class="mt-1.5 text-sm italic text-gray-700 dark:text-gray-200 leading-relaxed">{{ holidayLine }}</p>
                        </div>

                        <ul class="relative mt-6 [@media(max-height:760px)]:mt-4 flex flex-wrap gap-2" aria-label="Modules">
                            <li v-for="m in MODULES" :key="m.label" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                                <i class="fas text-[10px]" :class="m.icon"></i>{{ m.label }}
                            </li>
                        </ul>

                        <dl class="relative mt-6 [@media(max-height:760px)]:mt-4 space-y-4 text-sm">
                            <div class="flex items-center gap-4">
                                <dt class="w-10 h-10 shrink-0 rounded-lg border border-emerald-600/30 bg-emerald-600/10 dark:border-emerald-400/30 dark:bg-emerald-400/10 grid place-items-center"><i class="fas fa-location-dot text-emerald-600 dark:text-emerald-400"></i></dt>
                                <dd><span class="block font-medium text-gray-900 dark:text-white">Provincial Budget Office</span><span class="text-gray-500 dark:text-gray-400 text-xs">Provincial Capitol, La Trinidad, Benguet</span></dd>
                            </div>
                            <div class="flex items-center gap-4">
                                <dt class="w-10 h-10 shrink-0 rounded-lg border border-emerald-600/30 bg-emerald-600/10 dark:border-emerald-400/30 dark:bg-emerald-400/10 grid place-items-center"><i class="fas fa-clock text-emerald-600 dark:text-emerald-400"></i></dt>
                                <dd><span class="block font-medium text-gray-900 dark:text-white">Office hours</span><span class="text-gray-500 dark:text-gray-400 text-xs">Monday to Friday, 8:00 AM – 5:00 PM</span></dd>
                            </div>
                        </dl>
                    </aside>

                    <!-- Right: sign-in form -->
                    <section class="p-10 sm:px-12 [@media(max-height:760px)]:p-8 flex flex-col justify-center">
                        <h2 class="text-3xl [@media(max-height:760px)]:text-[1.75rem] font-bold text-gray-900 dark:text-white">Sign in</h2>
                        <p class="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-gray-600 dark:text-gray-300">
                            <i class="fas fa-lock text-xs text-emerald-600 dark:text-emerald-400"></i>Authorized personnel only.
                        </p>

                        <div v-if="signedOutLine" class="mt-5 p-3 rounded-lg border-l-4 border-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-200 text-[13px] login-drop">
                            <i class="fas fa-star text-amber-500 mr-1.5"></i>{{ signedOutLine }}
                        </div>
                        <div v-if="status" class="mt-5 p-3 rounded-lg border-l-4 border-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300 text-[13px] login-drop">
                            {{ status }}
                        </div>
                        <div v-if="authError" class="mt-5 p-3 rounded-lg border-l-4 border-red-600 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-[13px] login-drop" role="alert">
                            <i class="fas fa-circle-exclamation mr-1.5"></i>{{ authError }}
                        </div>

                        <form class="mt-7 [@media(max-height:760px)]:mt-5 space-y-5 [@media(max-height:760px)]:space-y-4" @submit.prevent="submit">
                            <div>
                                <label for="username" class="block text-[13px] font-medium text-gray-700 dark:text-gray-300 mb-1.5">Username</label>
                                <div class="relative">
                                    <i class="fas fa-user absolute left-4 top-1/2 -translate-y-1/2 text-sm text-emerald-500 dark:text-emerald-400"></i>
                                    <input
                                        id="username"
                                        v-model="form.username"
                                        type="text"
                                        autofocus
                                        autocomplete="username"
                                        placeholder="Enter your username"
                                        class="peer w-full pl-11 pr-4 py-3 [@media(max-height:760px)]:py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:bg-white dark:focus:bg-gray-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                                    />
                                </div>
                                <InputError class="mt-1.5" :message="usernameError ?? undefined" />
                            </div>
                            <div>
                                <label for="password" class="block text-[13px] font-medium text-gray-700 dark:text-gray-300 mb-1.5">Password</label>
                                <div class="relative">
                                    <i class="fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-sm text-emerald-500 dark:text-emerald-400"></i>
                                    <input
                                        id="password"
                                        ref="passwordInput"
                                        v-model="form.password"
                                        :type="showPassword ? 'text' : 'password'"
                                        autocomplete="current-password"
                                        placeholder="Enter your password"
                                        class="peer w-full pl-11 pr-12 py-3 [@media(max-height:760px)]:py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:bg-white dark:focus:bg-gray-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                                        @keydown="checkCaps"
                                        @keyup="checkCaps"
                                        @blur="capsLock = false"
                                    />
                                    <button
                                        type="button"
                                        tabindex="-1"
                                        class="absolute right-0 inset-y-0 px-4 text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400"
                                        :title="showPassword ? 'Hide password' : 'Show password'"
                                        @click="showPassword = !showPassword"
                                    >
                                        <i class="fas text-sm" :class="showPassword ? 'fa-eye-slash' : 'fa-eye'"></i>
                                    </button>
                                </div>
                                <div class="login-reveal" :class="{ open: capsLock }" aria-live="polite">
                                    <p class="text-xs text-amber-700 dark:text-amber-400"><i class="fas fa-triangle-exclamation mr-1"></i>Caps Lock is on.</p>
                                </div>
                                <InputError class="mt-1.5" :message="form.errors.password" />
                            </div>
                            <label class="flex items-center gap-2.5 text-[13px] text-gray-600 dark:text-gray-300 select-none cursor-pointer">
                                <input v-model="form.remember" type="checkbox" name="remember" class="w-4 h-4 rounded border-gray-300 dark:border-gray-600 dark:bg-gray-700 text-emerald-600 focus:ring-emerald-500/40" />
                                Remember me
                            </label>
                            <button
                                type="submit"
                                :disabled="form.processing"
                                class="group w-full inline-flex items-center justify-center gap-2 py-3 [@media(max-height:760px)]:py-2.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 hover:shadow-xl hover:shadow-emerald-600/30 hover:-translate-y-0.5 active:translate-y-0 active:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/40 text-sm font-medium tracking-wide shadow-lg shadow-emerald-900/20 transition-all duration-200 disabled:cursor-wait disabled:opacity-80 disabled:hover:translate-y-0"
                            >
                                <i v-if="form.processing" class="fas fa-circle-notch fa-spin text-base"></i>
                                <i v-else class="fas fa-sign-in-alt text-base transition-transform duration-200 group-hover:translate-x-1"></i>
                                <span>{{ form.processing ? 'Signing in…' : 'Sign In' }}</span>
                            </button>
                        </form>

                        <div class="mt-7 [@media(max-height:760px)]:mt-5 flex items-center gap-3 text-[13px] text-gray-600 dark:text-gray-300">
                            <span class="w-8 h-8 shrink-0 rounded-lg bg-emerald-50 dark:bg-gray-700 grid place-items-center"><i class="fas fa-headset text-emerald-600 dark:text-emerald-400"></i></span>
                            <span>For an account or a password reset, contact the <span class="font-medium text-gray-900 dark:text-white">System Administrator</span> @ Provincial Budget Office.</span>
                        </div>
                    </section>
                </div>

                <div class="hidden md:block flex-[2]" aria-hidden="true"></div>
            </div>
        </main>

        <!-- Footer: data privacy notice and copyright, as on pbo-registryV2 -->
        <footer class="bg-white dark:bg-gray-800 border-t-4 border-emerald-600 login-fade" style="animation-delay: 0.45s">
            <div class="max-w-6xl mx-auto px-4 sm:px-6 py-3 [@media(max-height:760px)]:py-2 flex items-start justify-center gap-3 text-center sm:text-left">
                <i class="fas fa-shield-halved text-emerald-600 dark:text-emerald-400 mt-0.5"></i>
                <p class="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400"><span class="font-medium uppercase tracking-wider text-gray-900 dark:text-gray-200">Data Privacy Notice.</span> This system processes personal information under the Data Privacy Act of 2012 (Republic Act No. 10173). All access is logged; unauthorized use is prohibited.</p>
            </div>
            <div class="bg-gray-100 dark:bg-gray-900/60 border-t border-gray-200 dark:border-white/5">
                <p class="max-w-6xl mx-auto px-4 sm:px-6 py-1.5 text-center text-[11px] tracking-wide text-gray-500 dark:text-gray-400">© {{ year }} Provincial Government of Benguet · All rights reserved.</p>
            </div>
        </footer>
    </div>
</template>

<style>
/* Not scoped: the theme cross-fade is set on <html>. Every class is prefixed login- so nothing else is affected. */
.login-dots { background-image: radial-gradient(rgba(5, 150, 105, 0.09) 1px, transparent 1.2px); background-size: 18px 18px; }
.dark .login-dots { background-image: radial-gradient(rgba(52, 211, 153, 0.07) 1px, transparent 1.2px); }

@keyframes login-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.login-rise { animation: login-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
@keyframes login-fade { from { opacity: 0; } to { opacity: 1; } }
.login-fade { animation: login-fade 0.5s ease-out both; }
@keyframes login-draw { from { transform: scaleX(0); opacity: 0; } to { transform: scaleX(1); opacity: 1; } }
.login-draw { animation: login-draw 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) 0.35s both; }

@keyframes login-shake { 10%, 90% { transform: translateX(-1px); } 20%, 80% { transform: translateX(3px); } 30%, 50%, 70% { transform: translateX(-6px); } 40%, 60% { transform: translateX(6px); } }
.login-shake { animation: login-shake 0.45s cubic-bezier(0.36, 0.07, 0.19, 0.97) both !important; }
@keyframes login-drop { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
.login-drop { animation: login-drop 0.3s ease-out both; }

.login-reveal { display: grid; grid-template-rows: 0fr; opacity: 0; margin-top: 0; transition: grid-template-rows 0.25s ease, opacity 0.25s ease, margin 0.25s ease; }
.login-reveal > * { overflow: hidden; }
.login-reveal.open { grid-template-rows: 1fr; opacity: 1; margin-top: 0.375rem; }

.login-theming, .login-theming * { transition: background-color 0.35s ease, color 0.35s ease, border-color 0.35s ease, fill 0.35s ease !important; }
@keyframes login-turn { from { transform: rotate(-90deg) scale(0.6); opacity: 0; } to { transform: none; opacity: 1; } }
.login-turn { animation: login-turn 0.4s ease-out both; }

@media (prefers-reduced-motion: reduce) {
    .login-rise, .login-fade, .login-draw, .login-shake, .login-drop, .login-turn { animation: none !important; }
    .login-reveal, .login-theming, .login-theming * { transition: none !important; }
}
</style>

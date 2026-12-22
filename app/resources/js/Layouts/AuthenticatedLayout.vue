<script setup>
import { provide, ref } from 'vue';
import ApplicationLogo from '@/Components/ApplicationLogo.vue';
import Dropdown from '@/Components/Dropdown.vue';
import DropdownLink from '@/Components/DropdownLink.vue';
import NavLink from '@/Components/NavLink.vue';
import ResponsiveNavLink from '@/Components/ResponsiveNavLink.vue';
import { Link, router } from '@inertiajs/vue3';

const beforeLogout = ref(null);
provide('beforeLogout', beforeLogout);
const loggingOut = ref(false);
const logout = async () => {
    if (loggingOut.value) return;
    loggingOut.value = true;
    try {
        const saved = await beforeLogout.value?.();
        if (saved === false && !window.confirm('Could not save playback progress. Log out anyway?')) {
            loggingOut.value = false;
            return;
        }
        router.post(route('logout'), {}, { onFinish: () => { loggingOut.value = false; } });
    } catch (error) {
        loggingOut.value = false;
        throw error;
    }
};

const showingNavigationDropdown = ref(false);
</script>

<template>
    <div class="min-h-screen flex flex-col bg-gray-100 pb-12">
        <!-- Keep document scrolling while navigation and the heading stay visible. -->
        <div class="sticky top-0 flex-none shadow-sm z-10 bg-white">
            <nav class="border-b border-gray-100">
                <!-- Primary Navigation Menu -->
                <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div class="flex h-16 justify-between">
                        <div class="flex">
                            <!-- Logo -->
                            <div class="flex shrink-0 items-center">
                                <Link :href="route('dashboard')">
                                    <ApplicationLogo
                                        class="block h-12 w-auto fill-current text-gray-800"
                                    />
                                </Link>
                            </div>

                            <!-- Navigation Links -->
                            <div
                                class="hidden space-x-8 sm:-my-px sm:ms-10 xl:flex"
                            >
                                <NavLink
                                    :href="route('videos.index')"
                                    :active="route().current('videos.index')"
                                >
                                    Library
                                </NavLink>
                                <NavLink
                                    :href="route('favorites.index')"
                                    :active="route().current('favorites.index')"
                                >
                                    Favorites
                                </NavLink>
                                <NavLink
                                    :href="route('videos.history')"
                                    :active="route().current('videos.history')"
                                >
                                    History
                                </NavLink>

                                <NavLink :href="route('playlists.index')" :active="route().current('playlists.*')">Playlists</NavLink>

                                <!-- Admin Only Tabs -->
                                <div v-if="$page.props.auth.user.role === 'admin'" class="flex space-x-8 border-l border-gray-200 ml-4 ps-8">
                                    <NavLink
                                        :href="route('admin.users.index')"
                                        :active="route().current('admin.users.*')"
                                    >
                                        Users
                                    </NavLink>
                                    <NavLink
                                        :href="route('admin.hls.index')"
                                        :active="route().current('admin.hls.index')"
                                    >
                                        HLS Cache
                                    </NavLink>
                                </div>
                            </div>
                        </div>

                        <div class="hidden sm:ms-6 xl:flex sm:items-center">
                            <!-- Settings Dropdown -->
                            <div class="relative ms-3">
                                <Dropdown align="right" width="48">
                                    <template #trigger>
                                        <span class="inline-flex rounded-md">
                                            <button
                                                type="button"
                                                class="inline-flex items-center rounded-md border border-transparent bg-white px-3 py-2 text-sm font-medium leading-4 text-gray-500 transition duration-150 ease-in-out hover:text-gray-700 focus:outline-none"
                                            >
                                                {{ $page.props.auth.user.name }}

                                                <svg
                                                    class="-me-0.5 ms-2 h-4 w-4"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    viewBox="0 0 20 20"
                                                    fill="currentColor"
                                                >
                                                    <path
                                                        fill-rule="evenodd"
                                                        d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                                                        clip-rule="evenodd"
                                                    />
                                                </svg>
                                            </button>
                                        </span>
                                    </template>

                                    <template #content>
                                        <DropdownLink
                                            :href="route('profile.edit')"
                                        >
                                            Profile
                                        </DropdownLink>
                                        <button type="button" :disabled="loggingOut" class="block w-full px-4 py-2 text-start text-gray-700 hover:bg-gray-100" @click="logout">Log Out</button>
                                    </template>
                                </Dropdown>
                            </div>
                        </div>

                        <!-- Hamburger -->
                        <div class="-me-2 flex items-center xl:hidden">
                            <button
                                @click="
                                    showingNavigationDropdown =
                                        !showingNavigationDropdown
                                "
                                class="inline-flex items-center justify-center rounded-md p-2 text-gray-400 transition duration-150 ease-in-out hover:bg-gray-100 hover:text-gray-500 focus:bg-gray-100 focus:text-gray-500 focus:outline-none"
                            >
                                <svg
                                    class="h-6 w-6"
                                    stroke="currentColor"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        :class="{
                                            hidden: showingNavigationDropdown,
                                            'inline-flex':
                                                !showingNavigationDropdown,
                                        }"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                        stroke-width="2"
                                        d="M4 6h16M4 12h16M4 18h16"
                                    />
                                    <path
                                        :class="{
                                            hidden: !showingNavigationDropdown,
                                            'inline-flex':
                                                showingNavigationDropdown,
                                        }"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                        stroke-width="2"
                                        d="M6 18L18 6M6 6l12 12"
                                    />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Responsive Navigation Menu -->
                <div
                    :class="{
                        block: showingNavigationDropdown,
                        hidden: !showingNavigationDropdown,
                    }"
                    class="xl:hidden"
                >
                    <div class="space-y-1 pb-3 pt-2">
                        <ResponsiveNavLink
                            :href="route('videos.index')"
                            :active="route().current('videos.index')"
                        >
                            Library
                        </ResponsiveNavLink>
                        <ResponsiveNavLink
                            :href="route('favorites.index')"
                            :active="route().current('favorites.index')"
                        >
                            Favorites
                        </ResponsiveNavLink>
                        <ResponsiveNavLink
                            :href="route('videos.history')"
                            :active="route().current('videos.history')"
                        >
                            History
                        </ResponsiveNavLink>
                    </div>

                    <ResponsiveNavLink :href="route('playlists.index')" :active="route().current('playlists.*')">Playlists</ResponsiveNavLink>

                    <!-- Responsive Admin Options -->
                    <div v-if="$page.props.auth.user.role === 'admin'" class="border-t border-gray-200 pb-1 pt-4">
                        <div class="px-4 mb-2">
                            <div class="text-xs font-semibold uppercase tracking-wider text-gray-400">
                                Administration
                            </div>
                        </div>
                        <div class="space-y-1">
                            <ResponsiveNavLink
                                :href="route('admin.users.index')"
                                :active="route().current('admin.users.*')"
                            >
                                User Management
                            </ResponsiveNavLink>
                            <ResponsiveNavLink
                                :href="route('admin.hls.index')"
                                :active="route().current('admin.hls.index')"
                            >
                                HLS Cache
                            </ResponsiveNavLink>
                        </div>
                    </div>

                    <!-- Responsive Settings Options -->
                    <div
                        class="border-t border-gray-200 pb-1 pt-4"
                    >
                        <div class="px-4">
                            <div
                                class="text-base font-medium text-gray-800"
                            >
                                {{ $page.props.auth.user.name }}
                            </div>
                            <div class="text-sm font-medium text-gray-500">
                                {{ $page.props.auth.user.email }}
                            </div>
                        </div>

                        <div class="mt-3 space-y-1">
                            <ResponsiveNavLink :href="route('profile.edit')">
                                Profile
                            </ResponsiveNavLink>
                            <button type="button" :disabled="loggingOut" class="block w-full px-4 py-2 text-start text-gray-700 hover:bg-gray-100" @click="logout">Log Out</button>
                        </div>
                    </div>
                </div>
            </nav>

            <!-- Page Heading -->
            <header
                class="bg-white border-b border-gray-100"
                v-if="$slots.header"
            >
                <div class="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
                    <slot name="header" />
                </div>
            </header>
        </div>

        <!-- Page Content -->
        <main class="min-w-0 flex-grow">
            <slot />
        </main>

        <!-- The root's bottom padding reserves space for this fixed footer. -->
        <footer class="fixed inset-x-0 bottom-0 flex h-12 items-center border-t border-gray-200 bg-white z-10">
            <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div class="text-center text-xs text-gray-500">
                    &copy; 2026 KawataniShinya. All rights reserved.
                </div>
            </div>
        </footer>
    </div>
</template>

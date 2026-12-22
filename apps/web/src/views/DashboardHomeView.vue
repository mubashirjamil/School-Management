<script setup lang="ts">
import { computed, defineAsyncComponent, h } from 'vue'
import PageSkeleton from '@/components/skeletons/PageSkeleton.vue'
import { useAuthStore } from '@/stores/auth'

defineProps<{ searchQuery?: string }>()
const auth = useAuthStore()
// Each audience only downloads its own dashboard.
const PlatformDashboard = defineAsyncComponent({ loader: () => import('./PlatformDashboardView.vue'), loadingComponent: () => h(PageSkeleton, { name: 'platform-dashboard' }), delay: 0 })
const SchoolDashboard = defineAsyncComponent({ loader: () => import('./DashboardView.vue'), loadingComponent: () => h(PageSkeleton, { name: 'dashboard' }), delay: 0 })
const isPlatformAdmin = computed(() => auth.user?.isPlatformAdmin)
</script>

<template>
  <PlatformDashboard v-if="isPlatformAdmin" />
  <SchoolDashboard
    v-else
    :search-query="searchQuery"
  />
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import DashboardView from './DashboardView.vue'
import PlatformDashboardView from './PlatformDashboardView.vue'
const auth = useAuthStore()
</script>

<template>
  <PlatformDashboardView v-if="auth.user?.isPlatformAdmin" />
  <DashboardView v-else />
</template>

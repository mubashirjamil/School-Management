<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import 'vue-sonner/style.css'
import PageSkeleton from '@/components/skeletons/PageSkeleton.vue'
import { Toaster } from '@/components/ui/sonner'
import AppLayout from '@/layouts/AppLayout.vue'
import { pendingRoute } from '@/router'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const auth = useAuthStore()
const target = computed(() => pendingRoute.value ?? (route.matched.length ? route : null))
const skeleton = computed(() => target.value?.name === 'dashboard' && auth.user?.isPlatformAdmin ? 'platform-dashboard' : target.value?.meta.skeleton)
</script>

<template>
  <template v-if="target?.meta.publicPage">
    <PageSkeleton
      v-if="pendingRoute && skeleton"
      :name="skeleton"
    />
    <router-view v-else />
  </template>
  <AppLayout
    v-else-if="target"
    v-slot="{ search }"
    :target="target"
  >
    <PageSkeleton
      v-if="pendingRoute && skeleton"
      :name="skeleton"
    />
    <router-view
      v-else
      v-slot="{ Component }"
    >
      <component
        :is="Component"
        :key="route.path"
        v-bind="route.name === 'dashboard' ? { searchQuery: search } : {}"
      />
    </router-view>
  </AppLayout>
  <Toaster
    position="bottom-right"
    close-button
  />
</template>

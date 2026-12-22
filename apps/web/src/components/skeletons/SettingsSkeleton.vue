<script setup lang="ts">
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import SkeletonHeader from './SkeletonHeader.vue'
</script>

<template>
  <SkeletonHeader />
  <Card class="max-w-3xl space-y-7 p-6">
    <div class="space-y-2">
      <Skeleton class="h-5 w-44" /><Skeleton class="h-4 w-64 max-w-full" />
    </div>
    <div
      v-for="row in 2"
      :key="row"
      class="flex items-center justify-between gap-6"
    >
      <div class="space-y-2">
        <Skeleton class="h-4 w-44" /><Skeleton class="h-3 w-72 max-w-full" />
      </div>
      <Skeleton class="h-6 w-12 shrink-0" />
    </div>
    <Skeleton class="h-9 w-32" />
  </Card>
</template>

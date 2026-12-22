<script setup lang="ts">
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import SkeletonHeader from './SkeletonHeader.vue'
import SkeletonStats from './SkeletonStats.vue'
</script>

<template>
  <SkeletonHeader action />
  <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
    <SkeletonStats />
  </div>
  <div class="mt-4 grid gap-4 lg:grid-cols-5">
    <Card class="space-y-6 p-6 lg:col-span-3">
      <Skeleton class="h-5 w-44" />
      <div class="flex h-44 items-end justify-between gap-3">
        <Skeleton
          v-for="(height, index) in [45, 60, 54, 72, 62, 80, 66, 74, 88, 68, 52, 40]"
          :key="index"
          class="flex-1 rounded-b-none"
          :style="{ height: `${height}%` }"
        />
      </div>
    </Card>
    <Card class="space-y-6 p-6 lg:col-span-2">
      <Skeleton class="h-5 w-44" />
      <Skeleton class="mx-auto size-36 rounded-full" />
      <Skeleton class="h-4 w-full" />
    </Card>
  </div>
</template>

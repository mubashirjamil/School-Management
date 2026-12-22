<script setup lang="ts">
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import SkeletonHeader from './SkeletonHeader.vue'
import SkeletonStats from './SkeletonStats.vue'
</script>

<template>
  <SkeletonHeader action />
  <div class="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
    <SkeletonStats />
  </div>
  <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
    <Card
      v-for="card in 3"
      :key="card"
      class="space-y-5 p-6"
    >
      <div class="flex justify-between">
        <Skeleton class="h-6 w-28" /><Skeleton class="size-8" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <Skeleton class="h-8" /><Skeleton class="h-8" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <Skeleton
          v-for="line in 4"
          :key="line"
          class="h-4"
        />
      </div>
      <Skeleton class="h-9 w-full" />
    </Card>
  </div>
</template>

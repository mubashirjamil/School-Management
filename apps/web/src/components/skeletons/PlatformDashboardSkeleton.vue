<script setup lang="ts">
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import SkeletonHeader from './SkeletonHeader.vue'
import SkeletonStats from './SkeletonStats.vue'
</script>

<template>
  <SkeletonHeader action />
  <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
    <SkeletonStats :count="8" />
  </div>
  <div class="mt-5 grid gap-4 lg:grid-cols-2">
    <Card
      v-for="card in 2"
      :key="card"
      class="space-y-5 p-6"
    >
      <Skeleton class="h-5 w-44" />
      <div
        v-for="row in 5"
        :key="row"
        class="flex items-center gap-3"
      >
        <Skeleton class="size-9 shrink-0" />
        <div class="flex-1 space-y-2">
          <Skeleton class="h-4 w-40 max-w-full" /><Skeleton class="h-3 w-28" />
        </div>
        <Skeleton class="h-5 w-16" />
      </div>
    </Card>
  </div>
</template>

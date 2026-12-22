<script setup lang="ts">
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import SkeletonHeader from './SkeletonHeader.vue'
</script>

<template>
  <Skeleton class="mb-4 h-4 w-32" />
  <SkeletonHeader action />
  <div class="space-y-4">
    <Card class="space-y-6 p-6">
      <Skeleton class="h-5 w-40" />
      <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="item in 6"
          :key="item"
          class="space-y-2"
        >
          <Skeleton class="h-3 w-24" /><Skeleton class="h-4 w-40 max-w-full" />
        </div>
      </div>
    </Card>
    <div class="grid gap-4 lg:grid-cols-2">
      <Card
        v-for="card in 2"
        :key="card"
        class="space-y-4 p-6"
      >
        <Skeleton class="h-5 w-32" /><Skeleton class="h-6 w-28" /><Skeleton class="h-4 w-56 max-w-full" />
      </Card>
    </div>
    <Card class="space-y-5 p-6">
      <Skeleton class="h-5 w-32" />
      <div
        v-for="row in 2"
        :key="row"
        class="flex items-center gap-3"
      >
        <Skeleton class="size-9 rounded-full" /><Skeleton class="h-4 w-48" />
      </div>
    </Card>
  </div>
</template>

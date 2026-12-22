<script setup lang="ts">
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import SkeletonHeader from './SkeletonHeader.vue'
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 pb-14">
    <div class="flex h-20 items-center justify-between">
      <Skeleton class="h-9 w-36" /><Skeleton class="h-4 w-44" />
    </div>
    <div class="mt-6">
      <SkeletonHeader />
    </div>
    <div class="space-y-4">
      <Card
        v-for="(fields, index) in [6, 4]"
        :key="index"
        class="space-y-5 p-6"
      >
        <Skeleton class="h-5 w-36" />
        <div class="grid gap-5 sm:grid-cols-2">
          <div
            v-for="field in fields"
            :key="field"
            class="space-y-2"
          >
            <Skeleton class="h-4 w-24" /><Skeleton class="h-9 w-full" />
          </div>
        </div>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import SkeletonTable from './SkeletonTable.vue'

withDefaults(defineProps<{ rows?: number; columns?: number }>(), { rows: 6, columns: 6 })
</script>

<template>
  <Card class="overflow-hidden">
    <div class="flex flex-wrap items-center justify-between gap-4 p-5">
      <div class="space-y-2">
        <Skeleton class="h-5 w-40" />
        <Skeleton class="h-4 w-20" />
      </div>
      <div class="flex gap-2">
        <Skeleton class="h-9 w-56" />
        <Skeleton class="h-9 w-32" />
      </div>
    </div>
    <SkeletonTable
      :rows="rows"
      :columns="columns"
    />
  </Card>
</template>

<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

defineProps<{ action?: boolean }>()
</script>

<template>
  <div class="mb-6 flex items-end justify-between gap-4">
    <div class="space-y-2.5">
      <Skeleton class="h-3 w-28" />
      <Skeleton class="h-7 w-52" />
      <Skeleton class="h-4 w-64 max-w-full" />
    </div>
    <Skeleton
      v-if="action"
      class="h-9 w-32 shrink-0"
    />
  </div>
</template>

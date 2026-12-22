<script setup lang="ts">
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

withDefaults(defineProps<{ count?: number }>(), { count: 4 })
</script>

<template>
  <Card
    v-for="index in count"
    :key="index"
    class="space-y-3 p-5"
  >
    <Skeleton class="h-4 w-24" />
    <Skeleton class="h-7 w-14" />
    <Skeleton class="h-3 w-32 max-w-full" />
  </Card>
</template>

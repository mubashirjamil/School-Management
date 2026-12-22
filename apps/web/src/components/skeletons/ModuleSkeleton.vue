<script setup lang="ts">
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <Card class="flex max-w-3xl flex-col items-start gap-4 p-8 sm:p-11">
    <Skeleton class="size-12 rounded-xl" />
    <Skeleton class="h-3 w-32" />
    <Skeleton class="h-7 w-44" />
    <Skeleton class="h-4 w-80 max-w-full" />
    <Skeleton class="h-12 w-96 max-w-full" />
    <Skeleton class="h-9 w-44" />
  </Card>
</template>

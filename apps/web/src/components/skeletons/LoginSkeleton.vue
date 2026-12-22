<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <div class="grid min-h-screen bg-background md:grid-cols-[1.2fr_1fr]">
    <div class="m-auto w-full max-w-md space-y-5 px-6 py-10">
      <Skeleton class="mb-10 h-9 w-36" />
      <Skeleton class="h-8 w-52" />
      <Skeleton class="h-4 w-72 max-w-full" />
      <div
        v-for="field in 2"
        :key="field"
        class="space-y-2"
      >
        <Skeleton class="h-4 w-24" /><Skeleton class="h-9 w-full" />
      </div>
      <Skeleton class="h-10 w-full" />
    </div>
    <Skeleton class="m-4 hidden rounded-2xl md:block" />
  </div>
</template>

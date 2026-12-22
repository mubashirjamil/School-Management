<script setup lang="ts">
import SkeletonHeader from './SkeletonHeader.vue'
import SkeletonStats from './SkeletonStats.vue'
import SkeletonTableCard from './SkeletonTableCard.vue'
</script>

<template>
  <SkeletonHeader />
  <div class="mb-5 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
    <SkeletonStats :count="5" />
  </div>
  <SkeletonTableCard />
</template>

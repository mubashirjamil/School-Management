<script setup lang="ts">
import SkeletonHeader from './SkeletonHeader.vue'
import SkeletonTableCard from './SkeletonTableCard.vue'
</script>

<template>
  <SkeletonHeader />
  <SkeletonTableCard :rows="10" />
</template>

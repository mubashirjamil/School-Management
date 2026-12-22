<script setup lang="ts">
/** Dynamic skeleton: shows the placeholder that matches a page. */
import { skeletons, type SkeletonName } from '.'

defineProps<{ name: SkeletonName }>()
</script>

<template>
  <div
    role="status"
    aria-busy="true"
  >
    <span class="sr-only">Loading…</span>
    <component :is="skeletons[name]" />
  </div>
</template>

<script setup lang="ts">
defineProps<{ title: string; description?: string; eyebrow?: string }>()
</script>

<template>
  <header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0 space-y-1.5">
      <slot name="above" />
      <p
        v-if="eyebrow"
        class="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
      >
        {{ eyebrow }}
      </p>
      <h1 class="break-words text-2xl font-bold tracking-tight">
        {{ title }}
      </h1>
      <p
        v-if="description"
        class="text-sm text-muted-foreground"
      >
        {{ description }}
      </p>
    </div>
    <div
      v-if="$slots.actions"
      class="flex flex-wrap items-center gap-2"
    >
      <slot name="actions" />
    </div>
  </header>
</template>

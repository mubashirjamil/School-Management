<script setup lang="ts">
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

withDefaults(defineProps<{ label: string; value: string | number; hint?: string; tone?: 'default' | 'success' | 'warning' }>(), { hint: undefined, tone: 'default' })
const tones = { default: '', success: 'text-success', warning: 'text-warning' }
</script>

<template>
  <Card class="space-y-1.5 p-5">
    <p class="text-sm text-muted-foreground">
      {{ label }}
    </p>
    <p :class="cn('font-heading text-2xl font-bold tracking-tight', tones[tone])">
      {{ value }}
    </p>
    <p
      v-if="hint"
      class="text-xs text-muted-foreground"
    >
      {{ hint }}
    </p>
  </Card>
</template>

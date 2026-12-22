<script setup lang="ts">
import { computed } from 'vue'
import { Badge, type BadgeVariants } from '@/components/ui/badge'

const props = defineProps<{ status: string }>()
const variants: Record<string, BadgeVariants['variant']> = {
  ACTIVE: 'success',
  APPROVED: 'success',
  PENDING: 'warning',
  PAST_DUE: 'warning',
  TRIAL: 'info',
  SUSPENDED: 'danger',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
  EXPIRED: 'neutral',
  INACTIVE: 'neutral',
}
const variant = computed(() => variants[props.status.toUpperCase()] ?? 'neutral')
const label = computed(() => props.status.toLowerCase().replace(/_/g, ' ').replace(/^./, letter => letter.toUpperCase()))
</script>

<template>
  <Badge :variant="variant">
    <span
      class="size-1.5 rounded-full bg-current"
      aria-hidden="true"
    />{{ label }}
  </Badge>
</template>

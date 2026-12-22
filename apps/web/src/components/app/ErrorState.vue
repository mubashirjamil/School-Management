<script setup lang="ts">
import { CircleAlert } from 'lucide-vue-next'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

defineProps<{ message: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <Alert variant="destructive">
    <CircleAlert class="size-4" />
    <AlertTitle>Something went wrong</AlertTitle>
    <AlertDescription class="flex flex-wrap items-center justify-between gap-3">
      <span>{{ message }}</span>
      <Button
        size="sm"
        variant="outline"
        class="text-foreground"
        @click="$emit('retry')"
      >
        Try again
      </Button>
    </AlertDescription>
  </Alert>
</template>

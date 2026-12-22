<script setup lang="ts">
/**
 * Asks before doing something. It runs `action` itself: it shows a spinner, stays open with the
 * error if the action fails, and closes when it succeeds.
 */
import { computed, ref, watch } from 'vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { apiErrorMessage } from '@/lib/errors'

const props = withDefaults(defineProps<{
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  errorMessage?: string
  action: () => Promise<unknown>
}>(), {
  description: 'Please confirm that you want to continue.',
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel',
  destructive: false,
  errorMessage: 'That did not work. Please try again.',
})

const open = defineModel<boolean>('open', { required: true })
const busy = ref(false)
const error = ref('')
const guardedOpen = computed({
  get: () => open.value,
  set: (value) => { if (value || !busy.value) open.value = value },
})
watch(open, (value) => { if (value) error.value = '' })

async function confirm() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await props.action()
    open.value = false
  } catch (cause) {
    error.value = apiErrorMessage(cause, props.errorMessage)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AlertDialog v-model:open="guardedOpen">
    <AlertDialogContent class="w-[calc(100%-2rem)] max-w-md rounded-lg">
      <AlertDialogHeader>
        <AlertDialogTitle>{{ title }}</AlertDialogTitle>
        <AlertDialogDescription>{{ description }}</AlertDialogDescription>
      </AlertDialogHeader>
      <slot />
      <Alert
        v-if="error"
        variant="destructive"
      >
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>
      <AlertDialogFooter class="gap-2">
        <AlertDialogCancel :disabled="busy">
          {{ cancelLabel }}
        </AlertDialogCancel>
        <Button
          :variant="destructive ? 'destructive' : 'default'"
          :disabled="busy"
          @click="confirm"
        >
          <Spinner v-if="busy" />{{ confirmLabel }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>

<script setup lang="ts">
/**
 * The one modal for the whole app.
 *
 *   <AppModal v-model:open="open" title="Edit plan" :busy="saving">
 *     <form id="plan-form" @submit.prevent="save">…</form>
 *     <template #footer><Button type="submit" form="plan-form">Save</Button></template>
 *   </AppModal>
 *
 * For "are you sure?" use ConfirmDialog, and for deletes use DeleteDialog.
 */
import { computed } from 'vue'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const props = withDefaults(defineProps<{
  title: string
  description?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /** While true the modal cannot be closed, so a save in progress is not lost. */
  busy?: boolean
}>(), { description: undefined, size: 'md', busy: false })

const open = defineModel<boolean>('open', { required: true })
const guardedOpen = computed({
  get: () => open.value,
  set: (value) => { if (value || !props.busy) open.value = value },
})
const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
</script>

<template>
  <Dialog v-model:open="guardedOpen">
    <DialogContent
      :class="cn('flex max-h-[90dvh] w-[calc(100%-2rem)] flex-col gap-0 rounded-lg p-0', widths[size])"
    >
      <DialogHeader class="border-b px-6 py-4 pr-12 text-left">
        <DialogTitle>{{ title }}</DialogTitle>
        <!-- Screen readers need a description, so repeat the title when none is given. -->
        <DialogDescription :class="{ 'sr-only': !description }">
          {{ description ?? title }}
        </DialogDescription>
      </DialogHeader>
      <div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <slot />
      </div>
      <DialogFooter
        v-if="$slots.footer"
        class="gap-2 border-t px-6 py-4"
      >
        <slot name="footer" />
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

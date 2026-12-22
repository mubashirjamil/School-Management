<script setup lang="ts">
/**
 * Use this for every delete in the app.
 *
 *   <DeleteDialog
 *     v-model:open="deleteOpen"
 *     item-type="class"
 *     :item-name="target.name"
 *     :action="() => apiClient.delete(`/academics/classes/${target.id}`)"
 *     @deleted="load"
 *   />
 */
import ConfirmDialog from './ConfirmDialog.vue'

const props = defineProps<{
  /** Lower-case noun, e.g. "class" or "student". */
  itemType: string
  itemName: string
  /** Extra consequence to mention, e.g. "Its sections will be removed too." */
  warning?: string
  action: () => Promise<unknown>
}>()
const emit = defineEmits<{ deleted: [] }>()
const open = defineModel<boolean>('open', { required: true })

async function run() {
  await props.action()
  emit('deleted')
}
</script>

<template>
  <ConfirmDialog
    v-model:open="open"
    destructive
    :title="`Delete ${itemType}?`"
    :description="`“${itemName}” will be deleted.${warning ? ` ${warning}` : ''}`"
    :confirm-label="`Delete ${itemType}`"
    :error-message="`Could not delete this ${itemType}. Please try again.`"
    :action="run"
  />
</template>

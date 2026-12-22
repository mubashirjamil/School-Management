<script setup lang="ts">
/** shadcn Select driven by an options array. An option may use '' as its value (e.g. "All statuses"). */
import { computed } from 'vue'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

defineOptions({ inheritAttrs: false })
defineProps<{ options: Array<{ label: string; value: string }>; placeholder?: string; disabled?: boolean }>()
const model = defineModel<string>({ required: true })

// The Select reserves '' for "nothing chosen", so an empty option travels under this name.
const EMPTY = '__empty__'
const inner = computed({
  get: () => model.value,
  set: (value: string) => { model.value = value === EMPTY ? '' : value },
})
</script>

<template>
  <Select
    :model-value="inner === '' && options.some(option => option.value === '') ? EMPTY : inner"
    :disabled="disabled"
    @update:model-value="inner = String($event)"
  >
    <SelectTrigger v-bind="$attrs">
      <SelectValue :placeholder="placeholder" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem
        v-for="option in options"
        :key="option.value"
        :value="option.value === '' ? EMPTY : option.value"
      >
        {{ option.label }}
      </SelectItem>
    </SelectContent>
  </Select>
</template>

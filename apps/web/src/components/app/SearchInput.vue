<script setup lang="ts">
import { Search } from 'lucide-vue-next'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import type { HTMLAttributes } from 'vue'

defineOptions({ inheritAttrs: false })
defineProps<{ class?: HTMLAttributes['class'] }>()
defineEmits<{ search: [] }>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <InputGroup :class="$props.class">
    <InputGroupAddon><Search /></InputGroupAddon>
    <InputGroupInput
      v-model="model"
      v-bind="$attrs"
      @keyup.enter="$emit('search')"
    />
  </InputGroup>
</template>

<script setup lang="ts">
/** Label + control + hint. The slot receives the id to put on the control. */
import { useId } from 'vue'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'

defineProps<{ label: string; hint?: string; optional?: boolean }>()
const id = useId()
</script>

<template>
  <Field class="gap-2">
    <FieldLabel :for="id">
      {{ label }}
      <span
        v-if="optional"
        class="font-normal text-muted-foreground"
      >Optional</span>
    </FieldLabel>
    <slot :id="id" />
    <FieldDescription v-if="hint">
      {{ hint }}
    </FieldDescription>
  </Field>
</template>

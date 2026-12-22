<script setup lang="ts">
import { computed } from 'vue'
import { Pagination, PaginationContent, PaginationNext, PaginationPrevious } from '@/components/ui/pagination'

const props = defineProps<{ total: number; pageSize: number; disabled?: boolean }>()
const page = defineModel<number>('page', { required: true })
const pages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
</script>

<template>
  <div class="flex items-center justify-between gap-3 border-t px-5 py-3">
    <p class="whitespace-nowrap text-sm text-muted-foreground">
      Page {{ page }} of {{ pages }}
    </p>
    <Pagination
      v-model:page="page"
      class="mx-0 w-auto justify-end"
      :total="total"
      :items-per-page="pageSize"
      :disabled="disabled"
    >
      <PaginationContent>
        <PaginationPrevious size="sm" />
        <PaginationNext size="sm" />
      </PaginationContent>
    </Pagination>
  </div>
</template>

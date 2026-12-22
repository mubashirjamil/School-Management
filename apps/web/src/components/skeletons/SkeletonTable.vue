<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

withDefaults(defineProps<{ rows?: number; columns?: number }>(), { rows: 6, columns: 6 })
</script>

<template>
  <Table aria-hidden="true">
    <TableHeader>
      <TableRow>
        <TableHead
          v-for="column in columns"
          :key="column"
          class="px-5"
        >
          <Skeleton class="h-3 w-16" />
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow
        v-for="row in rows"
        :key="row"
      >
        <TableCell
          v-for="column in columns"
          :key="column"
          class="px-5 py-3.5"
        >
          <Skeleton :class="column === 1 ? 'h-4 w-36' : 'h-4 w-20'" />
          <Skeleton
            v-if="column === 1"
            class="mt-2 h-3 w-24"
          />
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
</template>

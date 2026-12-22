<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { ScrollText } from 'lucide-vue-next'
import EmptyState from '@/components/app/EmptyState.vue'
import ErrorState from '@/components/app/ErrorState.vue'
import PageHeader from '@/components/app/PageHeader.vue'
import SearchInput from '@/components/app/SearchInput.vue'
import TablePagination from '@/components/app/TablePagination.vue'
import PageSkeleton from '@/components/skeletons/PageSkeleton.vue'
import SkeletonTable from '@/components/skeletons/SkeletonTable.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apiClient } from '@/lib/api'
import { formatDateTime, readable } from '@/lib/format'

type AuditRow = { id: string; action: string; entityType: string; entityId: string | null; instituteId: string | null; createdAt: string; ipAddress: string | null; actor: { fullName: string; email: string } | null }
type AuditResponse = { items: AuditRow[]; page: number; pageSize: number; total: number }
const rows = ref<AuditRow[]>([])
const actionInput = ref('')
const entityTypeInput = ref('')
const action = ref('')
const entityType = ref('')
const page = ref(1)
const pageSize = 25
const total = ref(0)
const loading = ref(true)
const loaded = ref(false)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiClient.get<AuditResponse>('/platform/audit-logs', { params: { page: page.value, pageSize, action: action.value || undefined, entityType: entityType.value || undefined } })
    rows.value = data.items
    total.value = data.total
    loaded.value = true
  } catch {
    error.value = 'Could not load audit history.'
  } finally {
    loading.value = false
  }
}
function search() {
  action.value = actionInput.value.trim()
  entityType.value = entityTypeInput.value.trim()
  if (page.value === 1) void load()
  else page.value = 1
}
watch(page, () => { void load() })
onMounted(load)
</script>

<template>
  <PageSkeleton
    v-if="loading && !loaded"
    name="audit"
  />
  <div v-else>
    <PageHeader
      eyebrow="Universal admin"
      title="Audit history"
      description="Review recorded sign-ins and platform changes."
    />
    <ErrorState
      v-if="error"
      class="mb-5"
      :message="error"
      @retry="load"
    />
    <Card
      v-if="loaded"
      class="overflow-hidden"
    >
      <div class="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div class="space-y-1.5">
          <CardTitle>Audit events</CardTitle><CardDescription>{{ total }} {{ total === 1 ? 'record' : 'records' }}</CardDescription>
        </div>
        <div class="flex flex-wrap gap-2">
          <SearchInput
            v-model="actionInput"
            class="w-full sm:w-48"
            placeholder="Filter action"
            aria-label="Filter audit action"
            @search="search"
          />
          <SearchInput
            v-model="entityTypeInput"
            class="w-full sm:w-48"
            placeholder="Filter entity"
            aria-label="Filter audit entity"
            @search="search"
          />
          <Button
            variant="outline"
            @click="search"
          >
            Search
          </Button>
        </div>
      </div>
      <SkeletonTable
        v-if="loading"
        :rows="10"
      />
      <EmptyState
        v-else-if="!rows.length"
        :icon="ScrollText"
        title="No audit events found"
        description="Try another filter."
      />
      <Table v-else>
        <TableHeader>
          <TableRow>
            <TableHead class="px-5">
              Time
            </TableHead><TableHead>Action</TableHead><TableHead>Entity</TableHead><TableHead>Actor</TableHead><TableHead>Institute</TableHead><TableHead class="px-5">
              IP address
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            v-for="item in rows"
            :key="item.id"
          >
            <TableCell class="whitespace-nowrap px-5 py-3">
              {{ formatDateTime(item.createdAt) }}
            </TableCell>
            <TableCell>
              <Badge
                variant="secondary"
                class="whitespace-nowrap"
              >
                {{ readable(item.action) }}
              </Badge>
            </TableCell>
            <TableCell>
              <p>{{ item.entityType }}</p><p
                v-if="item.entityId"
                class="font-mono text-xs text-muted-foreground"
                :title="item.entityId"
              >
                {{ item.entityId.slice(0, 8) }}
              </p>
            </TableCell>
            <TableCell>
              <p>{{ item.actor?.fullName ?? 'System' }}</p><p
                v-if="item.actor"
                class="text-xs text-muted-foreground"
              >
                {{ item.actor.email }}
              </p>
            </TableCell>
            <TableCell>
              <span
                :class="{ 'font-mono text-xs': item.instituteId }"
                :title="item.instituteId ?? undefined"
              >{{ item.instituteId?.slice(0, 8) ?? 'Platform' }}</span>
            </TableCell>
            <TableCell class="px-5">
              {{ item.ipAddress ?? '—' }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <TablePagination
        v-model:page="page"
        :total="total"
        :page-size="pageSize"
        :disabled="loading"
      />
    </Card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Building2, Eye, Pause, Play, ShieldCheck, XCircle } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import AppSelect from '@/components/app/AppSelect.vue'
import ConfirmDialog from '@/components/app/ConfirmDialog.vue'
import EmptyState from '@/components/app/EmptyState.vue'
import ErrorState from '@/components/app/ErrorState.vue'
import PageHeader from '@/components/app/PageHeader.vue'
import SearchInput from '@/components/app/SearchInput.vue'
import StatCard from '@/components/app/StatCard.vue'
import StatusBadge from '@/components/app/StatusBadge.vue'
import TablePagination from '@/components/app/TablePagination.vue'
import PageSkeleton from '@/components/skeletons/PageSkeleton.vue'
import SkeletonTable from '@/components/skeletons/SkeletonTable.vue'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apiClient } from '@/lib/api'
import { formatDate } from '@/lib/format'

type InstituteStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED'
type InstituteRow = {
  id: string
  name: string
  slug: string
  instituteType: string
  email: string
  city: string | null
  country: string | null
  status: InstituteStatus
  createdAt: string
  administrator: { fullName: string; email: string } | null
  subscription: { status: string; trialEndsAt: string | null; plan: { name: string } } | null
}
type InstituteResponse = { items: InstituteRow[]; page: number; pageSize: number; total: number; statusCounts: Record<InstituteStatus, number> }

const statuses = [
  { label: 'All statuses', value: '' },
  { label: 'Pending review', value: 'PENDING' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Suspended', value: 'SUSPENDED' },
  { label: 'Rejected', value: 'REJECTED' },
]
const router = useRouter()
const rows = ref<InstituteRow[]>([])
const counts = ref<Record<InstituteStatus, number>>({ PENDING: 0, ACTIVE: 0, SUSPENDED: 0, REJECTED: 0 })
const total = ref(0)
const page = ref(1)
const pageSize = 10
const searchText = ref('')
const appliedSearch = ref('')
const status = ref('')
const loading = ref(true)
const loaded = ref(false)
const error = ref('')
const totalInstitutes = computed(() => Object.values(counts.value).reduce((sum, value) => sum + value, 0))

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiClient.get<InstituteResponse>('/platform/institutes', { params: { page: page.value, pageSize, search: appliedSearch.value || undefined, status: status.value || undefined } })
    rows.value = data.items
    counts.value = data.statusCounts
    total.value = data.total
    loaded.value = true
  } catch {
    error.value = 'We could not load institute records.'
  } finally {
    loading.value = false
  }
}
function reload() {
  if (page.value === 1) void load()
  else page.value = 1
}
function search() { appliedSearch.value = searchText.value.trim(); reload() }
watch(page, () => { void load() })
watch(status, reload)
function location(row: InstituteRow) { return [row.city, row.country].filter(Boolean).join(', ') || 'Location not provided' }

type Change = 'approve' | 'reject' | 'suspend' | 'reactivate'
const changes: Record<Change, { verb: string; past: string; description: string; destructive: boolean; send: (id: string) => Promise<unknown> }> = {
  approve: { verb: 'Approve', past: 'approved', description: 'The school gets access to its workspace straight away.', destructive: false, send: id => apiClient.patch(`/platform/institutes/${id}/approve`) },
  reject: { verb: 'Reject', past: 'rejected', description: 'The school will not be able to use its workspace.', destructive: true, send: id => apiClient.patch(`/platform/institutes/${id}/reject`) },
  suspend: { verb: 'Suspend', past: 'suspended', description: 'Everyone in this school is signed out and loses access until you reactivate it.', destructive: true, send: id => apiClient.patch(`/platform/institutes/${id}/status`, { status: 'SUSPENDED' }) },
  reactivate: { verb: 'Reactivate', past: 'reactivated', description: 'Everyone in this school can sign in again.', destructive: false, send: id => apiClient.patch(`/platform/institutes/${id}/status`, { status: 'ACTIVE' }) },
}
const confirmOpen = ref(false)
const pendingChange = ref<{ row: InstituteRow; change: Change } | null>(null)
function ask(row: InstituteRow, change: Change) { pendingChange.value = { row, change }; confirmOpen.value = true }
async function applyChange() {
  if (!pendingChange.value) return
  const { row, change } = pendingChange.value
  await changes[change].send(row.id)
  toast.success(`${row.name} was ${changes[change].past}.`)
  void load()
}
onMounted(load)
</script>

<template>
  <PageSkeleton
    v-if="loading && !loaded"
    name="institutes"
  />
  <div v-else>
    <PageHeader
      eyebrow="Universal admin"
      title="Institutes"
      description="Review registrations and monitor schools on the platform."
    />
    <ErrorState
      v-if="error"
      class="mb-5"
      :message="error"
      @retry="load"
    />
    <template v-if="loaded">
      <div class="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="All institutes"
          :value="totalInstitutes"
          hint="Registered workspaces"
        />
        <StatCard
          label="Pending review"
          :value="counts.PENDING"
          hint="Waiting for a decision"
          tone="warning"
        />
        <StatCard
          label="Active"
          :value="counts.ACTIVE"
          hint="Approved institutes"
          tone="success"
        />
        <StatCard
          label="Suspended / rejected"
          :value="counts.SUSPENDED + counts.REJECTED"
          hint="Inactive workspaces"
        />
      </div>

      <Card class="overflow-hidden">
        <div class="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div class="space-y-1.5">
            <CardTitle>Institute directory</CardTitle>
            <CardDescription>{{ total }} {{ total === 1 ? 'institute' : 'institutes' }}</CardDescription>
          </div>
          <div class="flex flex-wrap gap-2">
            <SearchInput
              v-model="searchText"
              class="w-full sm:w-64"
              placeholder="Search name, email, or slug"
              aria-label="Search institutes"
              @search="search"
            />
            <AppSelect
              v-model="status"
              class="w-40"
              aria-label="Filter by status"
              :options="statuses"
            />
            <Button
              variant="outline"
              @click="search"
            >
              Search
            </Button>
          </div>
        </div>

        <SkeletonTable v-if="loading" />
        <EmptyState
          v-else-if="!rows.length"
          :icon="Building2"
          title="No institutes found"
          description="Try another search or status filter."
        />
        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead class="px-5">
                Institute
              </TableHead><TableHead>Administrator</TableHead><TableHead>Plan</TableHead><TableHead>Status</TableHead><TableHead>Registered</TableHead><TableHead class="px-5 text-right">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="row in rows"
              :key="row.id"
            >
              <TableCell class="px-5 py-3">
                <p class="font-medium">
                  {{ row.name }}
                </p>
                <p class="whitespace-nowrap text-xs text-muted-foreground">
                  {{ row.instituteType }} · {{ location(row) }}
                </p>
              </TableCell>
              <TableCell>
                <p>{{ row.administrator?.fullName ?? '—' }}</p>
                <p class="text-xs text-muted-foreground">
                  {{ row.administrator?.email ?? row.email }}
                </p>
              </TableCell>
              <TableCell>
                <p>{{ row.subscription?.plan.name ?? 'No plan' }}</p>
                <StatusBadge
                  v-if="row.subscription"
                  class="mt-1"
                  :status="row.subscription.status"
                />
              </TableCell>
              <TableCell><StatusBadge :status="row.status" /></TableCell>
              <TableCell class="whitespace-nowrap">
                {{ formatDate(row.createdAt) }}
              </TableCell>
              <TableCell class="px-5">
                <div class="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    :aria-label="`View ${row.name} details`"
                    @click="router.push(`/platform/institutes/${row.id}`)"
                  >
                    <Eye />Details
                  </Button>
                  <template v-if="row.status === 'PENDING'">
                    <Button
                      size="sm"
                      :aria-label="`Approve ${row.name}`"
                      @click="ask(row, 'approve')"
                    >
                      <ShieldCheck />Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      class="text-destructive hover:text-destructive"
                      :aria-label="`Reject ${row.name}`"
                      @click="ask(row, 'reject')"
                    >
                      <XCircle />Reject
                    </Button>
                  </template>
                  <Button
                    v-else-if="row.status === 'ACTIVE'"
                    size="sm"
                    variant="outline"
                    class="text-destructive hover:text-destructive"
                    :aria-label="`Suspend ${row.name}`"
                    @click="ask(row, 'suspend')"
                  >
                    <Pause />Suspend
                  </Button>
                  <Button
                    v-else-if="row.status === 'SUSPENDED'"
                    size="sm"
                    :aria-label="`Reactivate ${row.name}`"
                    @click="ask(row, 'reactivate')"
                  >
                    <Play />Reactivate
                  </Button>
                </div>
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
    </template>

    <ConfirmDialog
      v-if="pendingChange"
      v-model:open="confirmOpen"
      :title="`${changes[pendingChange.change].verb} ${pendingChange.row.name}?`"
      :description="changes[pendingChange.change].description"
      :confirm-label="changes[pendingChange.change].verb"
      :destructive="changes[pendingChange.change].destructive"
      :error-message="`Could not ${pendingChange.change} this institute.`"
      :action="applyChange"
    />
  </div>
</template>

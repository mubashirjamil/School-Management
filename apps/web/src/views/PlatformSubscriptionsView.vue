<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { CreditCard, Pencil } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import AppModal from '@/components/app/AppModal.vue'
import AppSelect from '@/components/app/AppSelect.vue'
import EmptyState from '@/components/app/EmptyState.vue'
import ErrorState from '@/components/app/ErrorState.vue'
import FormField from '@/components/app/FormField.vue'
import PageHeader from '@/components/app/PageHeader.vue'
import SearchInput from '@/components/app/SearchInput.vue'
import StatCard from '@/components/app/StatCard.vue'
import StatusBadge from '@/components/app/StatusBadge.vue'
import TablePagination from '@/components/app/TablePagination.vue'
import PageSkeleton from '@/components/skeletons/PageSkeleton.vue'
import SkeletonTable from '@/components/skeletons/SkeletonTable.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apiClient } from '@/lib/api'
import { apiErrorMessage } from '@/lib/errors'
import { formatDate, formatPrice } from '@/lib/format'

type SubscriptionStatus = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'EXPIRED'
type Subscription = { id: string; status: SubscriptionStatus; startsAt: string; endsAt: string | null; trialEndsAt: string | null; createdAt: string; institute: { id: string; name: string; slug: string; status: string }; plan: { id: string; name: string; monthlyPrice: string; yearlyPrice: string } }
type Plan = { id: string; name: string; isActive: boolean }
type Response = { items: Subscription[]; page: number; pageSize: number; total: number; statusCounts: Record<SubscriptionStatus, number> }

const statuses: Array<{ label: string; value: SubscriptionStatus }> = [{ label: 'Trial', value: 'TRIAL' }, { label: 'Active', value: 'ACTIVE' }, { label: 'Past due', value: 'PAST_DUE' }, { label: 'Cancelled', value: 'CANCELLED' }, { label: 'Expired', value: 'EXPIRED' }]
const statusFilters = [{ label: 'All statuses', value: '' }, ...statuses]
const rows = ref<Subscription[]>([])
const plans = ref<Plan[]>([])
const counts = ref<Record<SubscriptionStatus, number>>({ TRIAL: 0, ACTIVE: 0, PAST_DUE: 0, CANCELLED: 0, EXPIRED: 0 })
const statusFilter = ref('')
const searchText = ref('')
const appliedSearch = ref('')
const page = ref(1)
const pageSize = 10
const total = ref(0)
const loading = ref(true)
const loaded = ref(false)
const error = ref('')
const editorOpen = ref(false)
const editing = ref<Subscription | null>(null)
const saving = ref(false)
const saveError = ref('')
const form = reactive({ status: 'TRIAL' as string, planId: '', endsAt: '', trialEndsAt: '' })
const planOptions = computed(() => plans.value.map(plan => ({ label: plan.name, value: plan.id })))
function date(value: string | null) { return value ? formatDate(value) : 'No end date' }
function dateInput(value: string | null) { return value ? new Date(value).toISOString().slice(0, 10) : '' }

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [subscriptionResponse, planResponse] = await Promise.all([
      apiClient.get<Response>('/platform/subscriptions', { params: { page: page.value, pageSize, search: appliedSearch.value || undefined, status: statusFilter.value || undefined } }),
      apiClient.get<Plan[]>('/platform/plans'),
    ])
    rows.value = subscriptionResponse.data.items
    total.value = subscriptionResponse.data.total
    counts.value = subscriptionResponse.data.statusCounts
    plans.value = planResponse.data.filter(plan => plan.isActive || rows.value.some(row => row.plan.id === plan.id))
    loaded.value = true
  } catch {
    error.value = 'Could not load subscriptions.'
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
watch(statusFilter, reload)
function edit(row: Subscription) {
  editing.value = row
  saveError.value = ''
  Object.assign(form, { status: row.status, planId: row.plan.id, endsAt: dateInput(row.endsAt), trialEndsAt: dateInput(row.trialEndsAt) })
  editorOpen.value = true
}
async function save() {
  if (!editing.value) return
  saving.value = true
  saveError.value = ''
  try {
    await apiClient.patch(`/platform/subscriptions/${editing.value.id}`, { status: form.status, planId: form.planId, endsAt: form.endsAt || null, trialEndsAt: form.trialEndsAt || null })
    toast.success(`Subscription for ${editing.value.institute.name} updated.`)
    editorOpen.value = false
    void load()
  } catch (cause) {
    saveError.value = apiErrorMessage(cause, 'Could not update this subscription.')
  } finally {
    saving.value = false
  }
}
onMounted(load)
</script>

<template>
  <PageSkeleton
    v-if="loading && !loaded"
    name="subscriptions"
  />
  <div v-else>
    <PageHeader
      eyebrow="Universal admin"
      title="Subscriptions"
      description="Review and update institute subscription records."
    />
    <ErrorState
      v-if="error"
      class="mb-5"
      :message="error"
      @retry="load"
    />
    <template v-if="loaded">
      <div class="mb-5 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <StatCard
          v-for="option in statuses"
          :key="option.value"
          :label="option.label"
          :value="counts[option.value]"
          hint="Subscription records"
        />
      </div>
      <Card class="overflow-hidden">
        <div class="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div class="space-y-1.5">
            <CardTitle>Subscription directory</CardTitle><CardDescription>{{ total }} {{ total === 1 ? 'record' : 'records' }}</CardDescription>
          </div>
          <div class="flex flex-wrap gap-2">
            <SearchInput
              v-model="searchText"
              class="w-full sm:w-64"
              placeholder="Search institute"
              aria-label="Search subscriptions"
              @search="search"
            />
            <AppSelect
              v-model="statusFilter"
              class="w-40"
              aria-label="Filter subscriptions by status"
              :options="statusFilters"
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
          :icon="CreditCard"
          title="No subscriptions found"
          description="Try another search or status."
        />
        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead class="px-5">
                Institute
              </TableHead><TableHead>Plan</TableHead><TableHead>Status</TableHead><TableHead>Trial ends</TableHead><TableHead>Subscription ends</TableHead><TableHead class="px-5 text-right">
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
                  {{ row.institute.name }}
                </p><p class="text-xs text-muted-foreground">
                  {{ row.institute.slug }}
                </p>
              </TableCell>
              <TableCell>
                <p>{{ row.plan.name }}</p><p class="whitespace-nowrap text-xs text-muted-foreground">
                  {{ formatPrice(row.plan.monthlyPrice) }} / month
                </p>
              </TableCell>
              <TableCell><StatusBadge :status="row.status" /></TableCell>
              <TableCell class="whitespace-nowrap">
                {{ date(row.trialEndsAt) }}
              </TableCell>
              <TableCell class="whitespace-nowrap">
                {{ date(row.endsAt) }}
              </TableCell>
              <TableCell class="px-5 text-right">
                <Button
                  size="sm"
                  variant="outline"
                  :aria-label="`Manage subscription for ${row.institute.name}`"
                  @click="edit(row)"
                >
                  <Pencil />Manage
                </Button>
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

    <AppModal
      v-model:open="editorOpen"
      title="Manage subscription"
      :description="editing?.institute.name"
      :busy="saving"
    >
      <form
        id="subscription-form"
        class="grid gap-5 sm:grid-cols-2"
        @submit.prevent="save"
      >
        <Alert
          v-if="saveError"
          variant="destructive"
          class="sm:col-span-2"
        >
          <AlertDescription>{{ saveError }}</AlertDescription>
        </Alert>
        <FormField
          v-slot="{ id }"
          label="Status"
        >
          <AppSelect
            :id="id"
            v-model="form.status"
            :options="statuses"
          />
        </FormField>
        <FormField
          v-slot="{ id }"
          label="Plan"
        >
          <AppSelect
            :id="id"
            v-model="form.planId"
            :options="planOptions"
          />
        </FormField>
        <FormField
          v-slot="{ id }"
          label="Trial ends"
        >
          <Input
            :id="id"
            v-model="form.trialEndsAt"
            type="date"
          />
        </FormField>
        <FormField
          v-slot="{ id }"
          label="Subscription ends"
        >
          <Input
            :id="id"
            v-model="form.endsAt"
            type="date"
          />
        </FormField>
      </form>
      <template #footer>
        <Button
          variant="outline"
          :disabled="saving"
          @click="editorOpen = false"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          form="subscription-form"
          :disabled="saving"
        >
          <Spinner v-if="saving" />Save subscription
        </Button>
      </template>
    </AppModal>
  </div>
</template>

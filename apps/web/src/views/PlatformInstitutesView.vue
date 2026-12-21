<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Building2, ChevronLeft, ChevronRight, Eye, Pause, Play, Search, ShieldCheck, XCircle } from 'lucide-vue-next'
import { apiClient } from '@/lib/api'
import { useRouter } from 'vue-router'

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

const statuses: Array<{ label: string; value: InstituteStatus | '' }> = [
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
const status = ref<InstituteStatus | ''>('')
const loading = ref(false)
const busyId = ref('')
const error = ref('')
const notice = ref('')
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))

async function loadInstitutes() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiClient.get<InstituteResponse>('/platform/institutes', { params: { page: page.value, pageSize, search: appliedSearch.value || undefined, status: status.value || undefined } })
    rows.value = data.items
    counts.value = data.statusCounts
    total.value = data.total
  } catch {
    error.value = 'We could not load institute records. Please try again.'
  } finally {
    loading.value = false
  }
}

function search() { appliedSearch.value = searchText.value.trim(); page.value = 1; void loadInstitutes() }
function applyStatusFilter(value: string) { status.value = value as InstituteStatus | ''; page.value = 1; void loadInstitutes() }
function formatDate(value: string) { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) }
function location(row: InstituteRow) { return [row.city, row.country].filter(Boolean).join(', ') || 'Location not provided' }

async function decide(row: InstituteRow, decision: 'approve' | 'reject') {
  const verb = decision === 'approve' ? 'approve' : 'reject'
  if (!window.confirm(`${verb === 'approve' ? 'Approve' : 'Reject'} ${row.name}?`)) return
  busyId.value = row.id
  error.value = ''
  notice.value = ''
  try {
    await apiClient.patch(`/platform/institutes/${row.id}/${decision}`)
    notice.value = `${row.name} was ${decision === 'approve' ? 'approved' : 'rejected'}.`
    await loadInstitutes()
  } catch {
    error.value = `Could not ${verb} this institute. It may have already been reviewed.`
  } finally {
    busyId.value = ''
  }
}

async function changeStatus(row: InstituteRow, next: 'ACTIVE' | 'SUSPENDED') {
  const verb = next === 'SUSPENDED' ? 'suspend' : 'reactivate'
  if (!window.confirm(`${next === 'SUSPENDED' ? 'Suspend' : 'Reactivate'} ${row.name}?`)) return
  busyId.value = row.id
  error.value = ''
  notice.value = ''
  try {
    await apiClient.patch(`/platform/institutes/${row.id}/status`, { status: next })
    notice.value = `${row.name} was ${next === 'SUSPENDED' ? 'suspended' : 'reactivated'}.`
    await loadInstitutes()
  } catch {
    error.value = `Could not ${verb} this institute.`
  } finally {
    busyId.value = ''
  }
}

onMounted(() => { void loadInstitutes() })
</script>

<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">
        UNIVERSAL ADMIN
      </p>
      <h1>Institutes</h1>
      <p class="heading-sub">
        Review registrations and monitor schools on the platform.
      </p>
    </div>
  </div>

  <div class="platform-stat-grid">
    <article class="platform-stat">
      <span>All institutes</span><strong>{{ Object.values(counts).reduce((sum, value) => sum + value, 0) }}</strong><small>Registered workspaces</small>
    </article>
    <article class="platform-stat pending">
      <span>Pending review</span><strong>{{ counts.PENDING }}</strong><small>Waiting for a decision</small>
    </article>
    <article class="platform-stat active">
      <span>Active</span><strong>{{ counts.ACTIVE }}</strong><small>Approved institutes</small>
    </article>
    <article class="platform-stat">
      <span>Suspended / rejected</span><strong>{{ counts.SUSPENDED + counts.REJECTED }}</strong><small>Inactive workspaces</small>
    </article>
  </div>

  <section class="panel institutes-panel">
    <div class="institute-toolbar">
      <div><h2>Institute directory</h2><p>{{ total }} {{ total === 1 ? 'institute' : 'institutes' }}</p></div>
      <div class="institute-filters">
        <label class="institute-search"><Search :size="16" /><input
          v-model="searchText"
          placeholder="Search name, email, or slug"
          aria-label="Search institutes"
          @keyup.enter="search"
        ></label>
        <select
          :value="status"
          aria-label="Filter by status"
          @change="applyStatusFilter(($event.target as HTMLSelectElement).value)"
        >
          <option
            v-for="option in statuses"
            :key="option.label"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
        <button
          class="secondary-btn"
          @click="search"
        >
          Search
        </button>
      </div>
    </div>

    <p
      v-if="notice"
      class="platform-notice"
      role="status"
    >
      {{ notice }}
    </p>
    <p
      v-if="error"
      class="platform-error"
      role="alert"
    >
      {{ error }}
    </p>
    <div
      v-if="loading"
      class="platform-loading"
      aria-live="polite"
    >
      Loading institutes…
    </div>
    <div
      v-else-if="!rows.length"
      class="platform-empty"
    >
      <Building2 :size="24" /><strong>No institutes found</strong><span>Try another search or status filter.</span>
    </div>
    <div
      v-else
      class="institute-table-wrap"
    >
      <table class="institute-table">
        <thead><tr><th>Institute</th><th>Administrator</th><th>Plan</th><th>Status</th><th>Registered</th><th>Actions</th></tr></thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="row.id"
          >
            <td>
              <div class="institute-name-cell">
                <span class="institute-avatar"><Building2 :size="16" /></span><div><strong>{{ row.name }}</strong><small>{{ row.instituteType }} · {{ location(row) }}</small></div>
              </div>
            </td>
            <td>
              <div class="institute-admin-cell">
                <strong>{{ row.administrator?.fullName ?? '—' }}</strong><small>{{ row.administrator?.email ?? row.email }}</small>
              </div>
            </td>
            <td><strong>{{ row.subscription?.plan.name ?? 'No plan' }}</strong><small class="cell-sub">{{ row.subscription?.status ?? '—' }}</small></td>
            <td>
              <span
                class="status-pill"
                :class="row.status.toLowerCase()"
              >{{ row.status.toLowerCase().replace(/^./, letter => letter.toUpperCase()) }}</span>
            </td>
            <td>{{ formatDate(row.createdAt) }}</td>
            <td>
              <div class="institute-actions">
                <button
                  class="details-btn"
                  :aria-label="`View ${row.name} details`"
                  @click="router.push(`/platform/institutes/${row.id}`)"
                >
                  <Eye :size="14" />Details
                </button>
                <template v-if="row.status === 'PENDING'">
                  <button
                    class="approve-btn"
                    :disabled="busyId === row.id"
                    :aria-label="`Approve ${row.name}`"
                    @click="decide(row, 'approve')"
                  >
                    <ShieldCheck :size="15" />Approve
                  </button><button
                    class="reject-btn"
                    :disabled="busyId === row.id"
                    :aria-label="`Reject ${row.name}`"
                    @click="decide(row, 'reject')"
                  >
                    <XCircle :size="15" />Reject
                  </button>
                </template>
                <button
                  v-else-if="row.status === 'ACTIVE'"
                  class="reject-btn"
                  :disabled="busyId === row.id"
                  @click="changeStatus(row, 'SUSPENDED')"
                >
                  <Pause :size="14" />Suspend
                </button>
                <button
                  v-else-if="row.status === 'SUSPENDED'"
                  class="approve-btn"
                  :disabled="busyId === row.id"
                  @click="changeStatus(row, 'ACTIVE')"
                >
                  <Play :size="14" />Reactivate
                </button>
                <span
                  v-else
                  class="no-action"
                >Reviewed</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="institute-pagination">
      <span>Page {{ page }} of {{ pageCount }}</span>
      <div>
        <button
          class="icon-btn"
          aria-label="Previous page"
          :disabled="page <= 1 || loading"
          @click="page--; loadInstitutes()"
        >
          <ChevronLeft :size="17" />
        </button><button
          class="icon-btn"
          aria-label="Next page"
          :disabled="page >= pageCount || loading"
          @click="page++; loadInstitutes()"
        >
          <ChevronRight :size="17" />
        </button>
      </div>
    </div>
  </section>
</template>

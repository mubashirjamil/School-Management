<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ChevronLeft, ChevronRight, Pencil, Search, X } from 'lucide-vue-next'
import { apiClient } from '@/lib/api'
type SubscriptionStatus = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'EXPIRED'
type Subscription = { id: string; status: SubscriptionStatus; startsAt: string; endsAt: string | null; trialEndsAt: string | null; createdAt: string; institute: { id: string; name: string; slug: string; status: string }; plan: { id: string; name: string; monthlyPrice: string; yearlyPrice: string } }
type Plan = { id: string; name: string; isActive: boolean }
type Response = { items: Subscription[]; page: number; pageSize: number; total: number; statusCounts: Record<SubscriptionStatus, number> }
const statuses: Array<{ label: string; value: SubscriptionStatus | '' }> = [{ label: 'All statuses', value: '' }, { label: 'Trial', value: 'TRIAL' }, { label: 'Active', value: 'ACTIVE' }, { label: 'Past due', value: 'PAST_DUE' }, { label: 'Cancelled', value: 'CANCELLED' }, { label: 'Expired', value: 'EXPIRED' }]
const rows = ref<Subscription[]>([])
const plans = ref<Plan[]>([])
const counts = ref<Record<SubscriptionStatus, number>>({ TRIAL: 0, ACTIVE: 0, PAST_DUE: 0, CANCELLED: 0, EXPIRED: 0 })
const statusFilter = ref<SubscriptionStatus | ''>('')
const searchText = ref('')
const appliedSearch = ref('')
const page = ref(1)
const pageSize = 10
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const editorOpen = ref(false)
const editing = ref<Subscription | null>(null)
const form = reactive({ status: 'TRIAL' as SubscriptionStatus, planId: '', endsAt: '', trialEndsAt: '' })
const pages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
function date(value: string | null) { return value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : 'No end date' }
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
  } catch {
    error.value = 'Could not load subscriptions.'
  } finally {
    loading.value = false
  }
}
function search() { appliedSearch.value = searchText.value.trim(); page.value = 1; void load() }
function setStatus(value: string) { statusFilter.value = value as SubscriptionStatus | ''; page.value = 1; void load() }
function edit(row: Subscription) {
  editing.value = row
  Object.assign(form, { status: row.status, planId: row.plan.id, endsAt: dateInput(row.endsAt), trialEndsAt: dateInput(row.trialEndsAt) })
  editorOpen.value = true
}
async function save() {
  if (!editing.value) return
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    await apiClient.patch(`/platform/subscriptions/${editing.value.id}`, { status: form.status, planId: form.planId, endsAt: form.endsAt || null, trialEndsAt: form.trialEndsAt || null })
    notice.value = `Subscription for ${editing.value.institute.name} updated.`
    editorOpen.value = false
    await load()
  } catch {
    error.value = 'Could not update this subscription.'
  } finally {
    saving.value = false
  }
}
onMounted(() => { void load() })
</script>

<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">
        UNIVERSAL ADMIN
      </p><h1>Subscriptions</h1><p class="heading-sub">
        Review and update institute subscription records.
      </p>
    </div>
  </div>
  <div class="platform-stat-grid subscription-stats">
    <article
      v-for="option in statuses.slice(1)"
      :key="option.value"
      class="platform-stat"
    >
      <span>{{ option.label }}</span><strong>{{ counts[option.value as SubscriptionStatus] }}</strong><small>Subscription records</small>
    </article>
  </div>
  <section class="panel institutes-panel">
    <div class="institute-toolbar">
      <div><h2>Subscription directory</h2><p>{{ total }} records</p></div><div class="institute-filters">
        <label class="institute-search"><Search :size="15" /><input
          v-model="searchText"
          placeholder="Search institute"
          aria-label="Search subscriptions"
          @keyup.enter="search"
        ></label><select
          :value="statusFilter"
          aria-label="Filter subscriptions by status"
          @change="setStatus(($event.target as HTMLSelectElement).value)"
        >
          <option
            v-for="option in statuses"
            :key="option.label"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select><button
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
    </p><p
      v-if="error"
      class="platform-error"
      role="alert"
    >
      {{ error }}
    </p>
    <div
      v-if="loading"
      class="platform-loading"
    >
      Loading subscriptions…
    </div>
    <div
      v-else-if="!rows.length"
      class="platform-empty"
    >
      <Search :size="22" /><strong>No subscriptions found</strong><span>Try another search or status.</span>
    </div>
    <div
      v-else
      class="institute-table-wrap"
    >
      <table class="institute-table">
        <thead><tr><th>Institute</th><th>Plan</th><th>Status</th><th>Trial ends</th><th>Subscription ends</th><th>Actions</th></tr></thead><tbody>
          <tr
            v-for="row in rows"
            :key="row.id"
          >
            <td><strong>{{ row.institute.name }}</strong><small class="cell-sub">{{ row.institute.slug }}</small></td><td><strong>{{ row.plan.name }}</strong><small class="cell-sub">${{ Number(row.plan.monthlyPrice).toFixed(2) }} / month</small></td><td>
              <span
                class="status-pill"
                :class="row.status.toLowerCase()"
              >{{ row.status.replace('_', ' ') }}</span>
            </td><td>{{ date(row.trialEndsAt) }}</td><td>{{ date(row.endsAt) }}</td><td>
              <button
                class="details-btn"
                :aria-label="`Edit subscription for ${row.institute.name}`"
                @click="edit(row)"
              >
                <Pencil :size="14" />Manage
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="institute-pagination">
      <span>Page {{ page }} of {{ pages }}</span><div>
        <button
          class="icon-btn"
          aria-label="Previous page"
          :disabled="page <= 1 || loading"
          @click="page--; load()"
        >
          <ChevronLeft :size="17" />
        </button><button
          class="icon-btn"
          aria-label="Next page"
          :disabled="page >= pages || loading"
          @click="page++; load()"
        >
          <ChevronRight :size="17" />
        </button>
      </div>
    </div>
  </section>
  <div
    v-if="editorOpen && editing"
    class="plan-editor-scrim"
    @click.self="editorOpen = false"
  >
    <section
      class="plan-editor"
      role="dialog"
      aria-modal="true"
      aria-label="Manage subscription"
    >
      <div class="plan-editor-head">
        <div>
          <p class="eyebrow">
            {{ editing.institute.name }}
          </p><h2>Manage subscription</h2>
        </div><button
          class="icon-btn"
          aria-label="Close editor"
          @click="editorOpen = false"
        >
          <X :size="18" />
        </button>
      </div><form
        class="plan-edit-form"
        @submit.prevent="save"
      >
        <label class="wide-field">Subscription status<select
          v-model="form.status"
          required
        ><option
          v-for="option in statuses.slice(1)"
          :key="option.value"
          :value="option.value"
        >{{ option.label }}</option></select></label><label class="wide-field">Plan<select
          v-model="form.planId"
          required
        ><option
          v-for="plan in plans"
          :key="plan.id"
          :value="plan.id"
        >{{ plan.name }}</option></select></label><label>Trial ends<input
          v-model="form.trialEndsAt"
          type="date"
        ></label><label>Subscription ends<input
          v-model="form.endsAt"
          type="date"
        ></label><div class="plan-editor-actions">
          <button
            class="secondary-btn"
            type="button"
            @click="editorOpen = false"
          >
            Cancel
          </button><button
            class="primary-btn"
            :disabled="saving"
            type="submit"
          >
            {{ saving ? 'Saving…' : 'Save subscription' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Activity, ArrowRight, Building2, Clock3, Users } from 'lucide-vue-next'
import { apiClient } from '@/lib/api'

type Overview = {
  institutes: Record<'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED', number>
  subscriptions: Record<string, number>
  activeUsers: number
  recentRegistrations: Array<{ id: string; name: string; instituteType: string; status: string; createdAt: string }>
  recentActivity: Array<{ id: string; action: string; entityType: string; entityId: string | null; createdAt: string; actor: { fullName: string } | null }>
}
const router = useRouter()
const overview = ref<Overview | null>(null)
const loading = ref(true)
const error = ref('')
const totalInstitutes = computed(() => overview.value ? Object.values(overview.value.institutes).reduce((sum, count) => sum + count, 0) : 0)
const totalSubscriptions = computed(() => overview.value ? Object.values(overview.value.subscriptions).reduce((sum, count) => sum + count, 0) : 0)
function formatDate(value: string) { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) }
function formatTime(value: string) { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) }
function readable(value: string) { return value.replace(/[._]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()) }
async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiClient.get<Overview>('/platform/overview')
    overview.value = data
  } catch {
    error.value = 'Could not load platform metrics.'
  } finally {
    loading.value = false
  }
}
onMounted(() => { void load() })
</script>

<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">
        UNIVERSAL ADMIN
      </p><h1>Platform overview</h1><p class="heading-sub">
        Live activity across all registered institutes.
      </p>
    </div>
    <button
      class="primary-btn"
      @click="router.push('/platform/institutes')"
    >
      <Building2 :size="16" />Manage institutes
    </button>
  </div>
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
  >
    Loading platform overview…
  </div>
  <template v-else-if="overview">
    <div class="platform-stat-grid">
      <article class="platform-stat">
        <span>Total institutes</span><strong>{{ totalInstitutes }}</strong><small>All registered workspaces</small>
      </article>
      <article class="platform-stat active">
        <span>Active institutes</span><strong>{{ overview.institutes.ACTIVE }}</strong><small>Approved and active</small>
      </article>
      <article class="platform-stat pending">
        <span>Awaiting review</span><strong>{{ overview.institutes.PENDING }}</strong><small>Pending registrations</small>
      </article>
      <article class="platform-stat">
        <span>Active users</span><strong>{{ overview.activeUsers }}</strong><small>Platform-wide accounts</small>
      </article>
    </div>
    <div class="platform-stat-grid subscription-stats">
      <article
        v-for="(count, status) in overview.subscriptions"
        :key="status"
        class="platform-stat"
      >
        <span>{{ readable(status) }} subscriptions</span><strong>{{ count }}</strong><small>All subscription records</small>
      </article>
      <article class="platform-stat">
        <span>Total subscriptions</span><strong>{{ totalSubscriptions }}</strong><small>Current and historical records</small>
      </article>
      <article class="platform-stat">
        <span>Suspended institutes</span><strong>{{ overview.institutes.SUSPENDED }}</strong><small>Access currently disabled</small>
      </article>
      <article class="platform-stat">
        <span>Rejected registrations</span><strong>{{ overview.institutes.REJECTED }}</strong><small>Not approved</small>
      </article>
    </div>
    <div class="platform-overview-columns">
      <section class="panel platform-overview-panel">
        <div class="panel-head">
          <div><h2>Recent registrations</h2><p>Newest school workspaces</p></div><button
            class="text-link"
            @click="router.push('/platform/institutes')"
          >
            View all <ArrowRight :size="15" />
          </button>
        </div>
        <div
          v-if="overview.recentRegistrations.length"
          class="platform-registration-list"
        >
          <button
            v-for="institute in overview.recentRegistrations"
            :key="institute.id"
            @click="router.push(`/platform/institutes/${institute.id}`)"
          >
            <span class="institute-avatar"><Building2 :size="16" /></span><span class="platform-registration-copy"><strong>{{ institute.name }}</strong><small>{{ institute.instituteType }} · {{ formatDate(institute.createdAt) }}</small></span><span
              class="status-pill"
              :class="institute.status.toLowerCase()"
            >{{ readable(institute.status) }}</span>
          </button>
        </div>
        <div
          v-else
          class="platform-empty"
        >
          <Building2 :size="22" /><strong>No registrations yet</strong><span>New school registrations will appear here.</span>
        </div>
      </section>
      <section class="panel platform-overview-panel">
        <div class="panel-head">
          <div><h2>Platform activity</h2><p>Latest administrative changes</p></div><button
            class="text-link"
            @click="router.push('/platform/audit-logs')"
          >
            Audit log <ArrowRight :size="15" />
          </button>
        </div>
        <div
          v-if="overview.recentActivity.length"
          class="platform-activity-list"
        >
          <article
            v-for="event in overview.recentActivity"
            :key="event.id"
          >
            <span class="activity-icon"><Activity :size="15" /></span><div><strong>{{ readable(event.action) }}</strong><small>{{ event.actor?.fullName ?? 'System' }} · {{ event.entityType }}{{ event.entityId ? ` · ${event.entityId.slice(0, 8)}` : '' }}</small></div><time><Clock3 :size="12" />{{ formatTime(event.createdAt) }}</time>
          </article>
        </div>
        <div
          v-else
          class="platform-empty"
        >
          <Users :size="22" /><strong>No activity recorded</strong><span>Platform events will appear here.</span>
        </div>
      </section>
    </div>
  </template>
</template>

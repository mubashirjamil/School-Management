<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Activity, ArrowRight, Building2 } from 'lucide-vue-next'
import EmptyState from '@/components/app/EmptyState.vue'
import ErrorState from '@/components/app/ErrorState.vue'
import PageHeader from '@/components/app/PageHeader.vue'
import StatCard from '@/components/app/StatCard.vue'
import StatusBadge from '@/components/app/StatusBadge.vue'
import PageSkeleton from '@/components/skeletons/PageSkeleton.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { apiClient } from '@/lib/api'
import { formatDate, formatDateTime, readable } from '@/lib/format'

type Overview = {
  institutes: Record<'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED', number>
  subscriptions: Record<string, number>
  activeUsers: number
  recentRegistrations: Array<{ id: string; name: string; instituteType: string; status: string; createdAt: string }>
  recentActivity: Array<{ id: string; action: string; entityType: string; entityId: string | null; createdAt: string; actor: { fullName: string } | null }>
}
const overview = ref<Overview | null>(null)
const loading = ref(true)
const error = ref('')
function sum(counts: Record<string, number>) { return Object.values(counts).reduce((total, count) => total + count, 0) }
const stats = computed(() => overview.value
  ? [
      { label: 'Total institutes', value: sum(overview.value.institutes), hint: 'All registered workspaces' },
      { label: 'Active institutes', value: overview.value.institutes.ACTIVE, hint: 'Approved and active', tone: 'success' as const },
      { label: 'Awaiting review', value: overview.value.institutes.PENDING, hint: 'Pending registrations', tone: 'warning' as const },
      { label: 'Suspended institutes', value: overview.value.institutes.SUSPENDED, hint: 'Access currently disabled' },
      { label: 'Rejected registrations', value: overview.value.institutes.REJECTED, hint: 'Not approved' },
      { label: 'Active users', value: overview.value.activeUsers, hint: 'Platform-wide accounts' },
      { label: 'Total subscriptions', value: sum(overview.value.subscriptions), hint: 'Current and historical records' },
      ...Object.entries(overview.value.subscriptions).map(([status, value]) => ({ label: `${readable(status.toLowerCase())} subscriptions`, value, hint: 'All subscription records' })),
    ]
  : [])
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
onMounted(load)
</script>

<template>
  <PageSkeleton
    v-if="loading"
    name="platform-dashboard"
  />
  <div v-else>
    <PageHeader
      eyebrow="Universal admin"
      title="Platform overview"
      description="Live activity across all registered institutes."
    >
      <template #actions>
        <Button as-child>
          <RouterLink to="/platform/institutes">
            <Building2 />Manage institutes
          </RouterLink>
        </Button>
      </template>
    </PageHeader>
    <ErrorState
      v-if="error"
      :message="error"
      @retry="load"
    />
    <template v-else-if="overview">
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          v-for="stat in stats"
          :key="stat.label"
          v-bind="stat"
        />
      </div>
      <div class="mt-5 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader class="flex-row items-start justify-between gap-3">
            <div class="space-y-1.5">
              <CardTitle>Recent registrations</CardTitle><CardDescription>Newest school workspaces</CardDescription>
            </div>
            <Button
              as-child
              variant="link"
              class="h-auto p-0"
            >
              <RouterLink to="/platform/institutes">
                View all <ArrowRight />
              </RouterLink>
            </Button>
          </CardHeader>
          <CardContent class="divide-y">
            <RouterLink
              v-for="institute in overview.recentRegistrations"
              :key="institute.id"
              :to="`/platform/institutes/${institute.id}`"
              class="-mx-2 flex items-center gap-3 rounded-md px-2 py-3 transition-colors hover:bg-accent"
            >
              <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Building2 class="size-4" /></span>
              <span class="grid min-w-0 flex-1"><span class="truncate text-sm font-medium">{{ institute.name }}</span><span class="truncate text-xs text-muted-foreground">{{ institute.instituteType }} · {{ formatDate(institute.createdAt) }}</span></span>
              <StatusBadge :status="institute.status" />
            </RouterLink>
            <EmptyState
              v-if="!overview.recentRegistrations.length"
              :icon="Building2"
              title="No registrations yet"
              description="New school registrations will appear here."
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader class="flex-row items-start justify-between gap-3">
            <div class="space-y-1.5">
              <CardTitle>Platform activity</CardTitle><CardDescription>Latest administrative changes</CardDescription>
            </div>
            <Button
              as-child
              variant="link"
              class="h-auto p-0"
            >
              <RouterLink to="/platform/audit-logs">
                Audit log <ArrowRight />
              </RouterLink>
            </Button>
          </CardHeader>
          <CardContent class="divide-y">
            <div
              v-for="event in overview.recentActivity"
              :key="event.id"
              class="flex items-center gap-3 py-3"
            >
              <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Activity class="size-4" /></span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium">
                  {{ readable(event.action) }}
                </p><p class="truncate text-xs text-muted-foreground">
                  {{ event.actor?.fullName ?? 'System' }} · {{ event.entityType }}
                </p>
              </div>
              <time
                class="shrink-0 text-xs text-muted-foreground"
                :datetime="event.createdAt"
              >{{ formatDateTime(event.createdAt) }}</time>
            </div>
            <EmptyState
              v-if="!overview.recentActivity.length"
              :icon="Activity"
              title="No activity recorded"
              description="Platform events will appear here."
            />
          </CardContent>
        </Card>
      </div>
    </template>
  </div>
</template>

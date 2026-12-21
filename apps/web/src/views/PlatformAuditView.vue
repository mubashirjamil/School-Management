<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ChevronLeft, ChevronRight, Search } from 'lucide-vue-next'
import { apiClient } from '@/lib/api'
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
const loading = ref(false)
const error = ref('')
const pages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiClient.get<AuditResponse>('/platform/audit-logs', { params: { page: page.value, pageSize, action: action.value || undefined, entityType: entityType.value || undefined } })
    rows.value = data.items
    total.value = data.total
  } catch {
    error.value = 'Could not load audit history.'
  } finally {
    loading.value = false
  }
}
function search() { action.value = actionInput.value.trim(); entityType.value = entityTypeInput.value.trim(); page.value = 1; void load() }
function readable(value: string) { return value.replace(/[._]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()) }
function dateTime(value: string) { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) }
onMounted(() => { void load() })
</script>

<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">
        UNIVERSAL ADMIN
      </p><h1>Audit history</h1><p class="heading-sub">
        Review recorded sign-ins and platform changes.
      </p>
    </div>
  </div>
  <section class="panel institutes-panel">
    <div class="institute-toolbar">
      <div><h2>Audit events</h2><p>{{ total }} records</p></div><div class="audit-filters">
        <label class="institute-search"><Search :size="15" /><input
          v-model="actionInput"
          placeholder="Filter action"
          aria-label="Filter audit action"
          @keyup.enter="search"
        ></label><label class="institute-search"><Search :size="15" /><input
          v-model="entityTypeInput"
          placeholder="Filter audit entity"
          aria-label="Filter audit entity"
          @keyup.enter="search"
        ></label><button
          class="secondary-btn"
          @click="search"
        >
          Search
        </button>
      </div>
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
      Loading audit events…
    </div>
    <div
      v-else-if="!rows.length"
      class="platform-empty"
    >
      <Search :size="22" /><strong>No audit events found</strong><span>Try another filter.</span>
    </div>
    <div
      v-else
      class="institute-table-wrap"
    >
      <table class="institute-table">
        <thead><tr><th>Time</th><th>Action</th><th>Entity</th><th>Actor</th><th>Institute</th><th>IP address</th></tr></thead><tbody>
          <tr
            v-for="item in rows"
            :key="item.id"
          >
            <td>{{ dateTime(item.createdAt) }}</td><td><strong>{{ readable(item.action) }}</strong></td><td>
              {{ item.entityType }}<small
                v-if="item.entityId"
                class="cell-sub"
              >{{ item.entityId }}</small>
            </td><td>
              {{ item.actor?.fullName ?? 'System' }}<small
                v-if="item.actor"
                class="cell-sub"
              >{{ item.actor.email }}</small>
            </td><td>{{ item.instituteId ?? 'Platform' }}</td><td>{{ item.ipAddress ?? '—' }}</td>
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
</template>

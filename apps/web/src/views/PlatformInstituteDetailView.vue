<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Building2, Save, ShieldCheck } from 'lucide-vue-next'
import { apiClient } from '@/lib/api'

type InstituteStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED'
type InstituteDetails = {
  id: string; name: string; slug: string; instituteType: string; email: string; phone: string | null; slogan: string | null
  address: string | null; city: string | null; country: string | null; currency: string; timezone: string; status: InstituteStatus
  createdAt: string; memberships: Array<{ user: { id: string; fullName: string; email: string; status: string }; roleLinks: Array<{ role: { key: string; name: string } }> }>
  subscriptions: Array<{ status: string; trialEndsAt: string | null; plan: { name: string; monthlyPrice: string; yearlyPrice: string } }>
  campuses: Array<{ id: string; name: string; code: string }>
}
type InstituteForm = { name: string; instituteType: string; email: string; phone: string; slogan: string; address: string; city: string; country: string; currency: string; timezone: string }

const route = useRoute()
const router = useRouter()
const institute = ref<InstituteDetails | null>(null)
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const editing = ref(false)
const form = reactive<InstituteForm>({ name: '', instituteType: '', email: '', phone: '', slogan: '', address: '', city: '', country: '', currency: 'USD', timezone: 'UTC' })

function copyToForm(item: InstituteDetails) {
  Object.assign(form, { name: item.name, instituteType: item.instituteType, email: item.email, phone: item.phone ?? '', slogan: item.slogan ?? '', address: item.address ?? '', city: item.city ?? '', country: item.country ?? '', currency: item.currency, timezone: item.timezone })
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiClient.get<InstituteDetails>(`/platform/institutes/${String(route.params.instituteId)}`)
    institute.value = data
    copyToForm(data)
  } catch {
    error.value = 'Could not load this institute.'
  } finally {
    loading.value = false
  }
}
async function save() {
  if (!institute.value) return
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const { data } = await apiClient.patch<InstituteDetails>(`/platform/institutes/${institute.value.id}`, form)
    institute.value = { ...institute.value, ...data }
    copyToForm(institute.value)
    editing.value = false
    notice.value = 'Institute details saved.'
  } catch {
    error.value = 'Could not save institute details. Check the fields and try again.'
  } finally {
    saving.value = false
  }
}
async function changeStatus(status: 'ACTIVE' | 'SUSPENDED') {
  if (!institute.value || !window.confirm(`${status === 'SUSPENDED' ? 'Suspend' : 'Reactivate'} ${institute.value.name}?`)) return
  error.value = ''
  notice.value = ''
  try {
    await apiClient.patch(`/platform/institutes/${institute.value.id}/status`, { status })
    await load()
    notice.value = status === 'SUSPENDED' ? 'Institute suspended. Its active sessions were revoked.' : 'Institute reactivated.'
  } catch {
    error.value = 'That status change could not be completed.'
  }
}
function formatDate(value: string) { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) }
onMounted(() => { void load() })
</script>

<template>
  <div class="page-heading">
    <div>
      <button
        class="back-link"
        @click="router.push('/platform/institutes')"
      >
        <ArrowLeft :size="15" />Back to institutes
      </button>
      <p class="eyebrow">
        UNIVERSAL ADMIN · INSTITUTE DETAILS
      </p>
      <h1>{{ institute?.name ?? (loading ? 'Loading institute…' : 'Institute not found') }}</h1>
      <p
        v-if="institute"
        class="heading-sub"
      >
        {{ institute.slug }} · Registered {{ formatDate(institute.createdAt) }}
      </p>
    </div>
    <div
      v-if="institute"
      class="heading-actions"
    >
      <span
        class="status-pill"
        :class="institute.status.toLowerCase()"
      >{{ institute.status }}</span>
      <button
        v-if="institute.status === 'ACTIVE'"
        class="reject-btn"
        @click="changeStatus('SUSPENDED')"
      >
        Suspend institute
      </button>
      <button
        v-else-if="institute.status === 'SUSPENDED'"
        class="approve-btn"
        @click="changeStatus('ACTIVE')"
      >
        <ShieldCheck :size="15" />Reactivate
      </button>
      <button
        v-if="!editing"
        class="primary-btn"
        @click="editing = true"
      >
        Edit details
      </button>
      <button
        v-else
        class="secondary-btn"
        @click="editing = false; copyToForm(institute)"
      >
        Cancel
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
  <p
    v-if="notice"
    class="platform-notice"
    role="status"
  >
    {{ notice }}
  </p>
  <div
    v-if="loading"
    class="platform-loading"
  >
    Loading institute details…
  </div>
  <template v-else-if="institute">
    <section class="panel institute-detail-panel">
      <div class="detail-section-heading">
        <span class="institute-avatar"><Building2 :size="17" /></span><div><h2>Institute profile</h2><p>Contact and regional settings</p></div>
      </div>
      <form
        v-if="editing"
        class="institute-edit-grid"
        @submit.prevent="save"
      >
        <label>Institute name<input
          v-model.trim="form.name"
          required
          maxlength="160"
        ></label>
        <label>Institute type<input
          v-model.trim="form.instituteType"
          required
          maxlength="80"
        ></label>
        <label>Contact email<input
          v-model.trim="form.email"
          type="email"
          required
          maxlength="320"
        ></label>
        <label>Phone<input
          v-model.trim="form.phone"
          maxlength="40"
        ></label>
        <label>Slogan<input
          v-model.trim="form.slogan"
          maxlength="160"
        ></label>
        <label>City<input
          v-model.trim="form.city"
          maxlength="100"
        ></label>
        <label>Country<input
          v-model.trim="form.country"
          maxlength="100"
        ></label>
        <label>Currency<input
          v-model.trim="form.currency"
          required
          maxlength="12"
        ></label>
        <label>Timezone<input
          v-model.trim="form.timezone"
          required
          maxlength="80"
        ></label>
        <label class="wide-field">Address<input
          v-model.trim="form.address"
          maxlength="200"
        ></label>
        <button
          class="primary-btn"
          :disabled="saving"
        >
          <Save :size="15" />{{ saving ? 'Saving…' : 'Save changes' }}
        </button>
      </form>
      <dl
        v-else
        class="institute-detail-grid"
      >
        <div><dt>Institute type</dt><dd>{{ institute.instituteType }}</dd></div><div><dt>Contact email</dt><dd>{{ institute.email }}</dd></div>
        <div><dt>Phone</dt><dd>{{ institute.phone || 'Not provided' }}</dd></div><div><dt>Slogan</dt><dd>{{ institute.slogan || 'Not provided' }}</dd></div>
        <div><dt>Location</dt><dd>{{ [institute.address, institute.city, institute.country].filter(Boolean).join(', ') || 'Not provided' }}</dd></div>
        <div><dt>Currency / timezone</dt><dd>{{ institute.currency }} · {{ institute.timezone }}</dd></div>
      </dl>
    </section>

    <div class="detail-columns">
      <section class="panel institute-detail-panel">
        <div class="detail-section-heading">
          <div><h2>Subscription</h2><p>Most recent subscription</p></div>
        </div>
        <template v-if="institute.subscriptions[0]">
          <p class="detail-plan-name">
            {{ institute.subscriptions[0].plan.name }}
          </p><p class="detail-muted">
            {{ institute.subscriptions[0].status }} · ${{ institute.subscriptions[0].plan.monthlyPrice }}/month · ${{ institute.subscriptions[0].plan.yearlyPrice }}/year
          </p><p
            v-if="institute.subscriptions[0].trialEndsAt"
            class="detail-muted"
          >
            Trial ends {{ formatDate(institute.subscriptions[0].trialEndsAt) }}
          </p>
        </template>
        <p
          v-else
          class="detail-muted"
        >
          No subscription on record.
        </p>
      </section>
      <section class="panel institute-detail-panel">
        <div class="detail-section-heading">
          <div><h2>Campuses</h2><p>{{ institute.campuses.length }} campus records</p></div>
        </div>
        <ul
          v-if="institute.campuses.length"
          class="detail-list"
        >
          <li
            v-for="campus in institute.campuses"
            :key="campus.id"
          >
            <strong>{{ campus.name }}</strong><span>{{ campus.code }}</span>
          </li>
        </ul>
        <p
          v-else
          class="detail-muted"
        >
          No campuses created yet.
        </p>
      </section>
    </div>

    <section class="panel institute-detail-panel members-panel">
      <div class="detail-section-heading">
        <div><h2>Institute users</h2><p>{{ institute.memberships.length }} memberships</p></div>
      </div>
      <div class="members-list">
        <div
          v-for="membership in institute.memberships"
          :key="membership.user.id"
        >
          <div><strong>{{ membership.user.fullName }}</strong><small>{{ membership.user.email }}</small></div><span>{{ membership.roleLinks.map(link => link.role.name).join(', ') || 'No role' }}</span>
        </div><p
          v-if="!institute.memberships.length"
          class="detail-muted"
        >
          No users found.
        </p>
      </div>
    </section>
  </template>
</template>

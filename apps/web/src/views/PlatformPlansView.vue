<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { BadgeCheck, CirclePlus, Pencil, X } from 'lucide-vue-next'
import { apiClient } from '@/lib/api'

type Plan = { id: string; name: string; monthlyPrice: string; yearlyPrice: string; trialDays: number; studentLimit: number | null; teacherLimit: number | null; campusLimit: number | null; storageLimitMb: number | null; features: string[]; isActive: boolean; _count: { subscriptions: number } }
type PlanLimitInput = number | null | string
type PlanForm = { name: string; monthlyPrice: number; yearlyPrice: number; trialDays: number; studentLimit: PlanLimitInput; teacherLimit: PlanLimitInput; campusLimit: PlanLimitInput; storageLimitMb: PlanLimitInput; featuresText: string; isActive: boolean }
const plans = ref<Plan[]>([])
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const editorOpen = ref(false)
const editingId = ref('')
const form = reactive<PlanForm>({ name: '', monthlyPrice: 0, yearlyPrice: 0, trialDays: 14, studentLimit: null, teacherLimit: null, campusLimit: 1, storageLimitMb: 1024, featuresText: '', isActive: true })
const activePlans = computed(() => plans.value.filter(plan => plan.isActive).length)
function nullableLimit(value: PlanLimitInput) { return value === null || value === '' ? null : Number(value) }

function resetForm() {
  Object.assign(form, { name: '', monthlyPrice: 0, yearlyPrice: 0, trialDays: 14, studentLimit: null, teacherLimit: null, campusLimit: 1, storageLimitMb: 1024, featuresText: '', isActive: true })
  editingId.value = ''
}
function edit(plan: Plan) {
  editingId.value = plan.id
  Object.assign(form, { name: plan.name, monthlyPrice: Number(plan.monthlyPrice), yearlyPrice: Number(plan.yearlyPrice), trialDays: plan.trialDays, studentLimit: plan.studentLimit, teacherLimit: plan.teacherLimit, campusLimit: plan.campusLimit, storageLimitMb: plan.storageLimitMb, featuresText: plan.features.join(', '), isActive: plan.isActive })
  editorOpen.value = true
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiClient.get<Plan[]>('/platform/plans')
    plans.value = data
  } catch {
    error.value = 'Could not load subscription plans.'
  } finally {
    loading.value = false
  }
}
async function save() {
  error.value = ''
  notice.value = ''
  saving.value = true
  const payload = { name: form.name.trim(), monthlyPrice: Number(form.monthlyPrice), yearlyPrice: Number(form.yearlyPrice), trialDays: Number(form.trialDays), studentLimit: nullableLimit(form.studentLimit), teacherLimit: nullableLimit(form.teacherLimit), campusLimit: nullableLimit(form.campusLimit), storageLimitMb: nullableLimit(form.storageLimitMb), features: form.featuresText.split(',').map(feature => feature.trim()).filter(Boolean), isActive: form.isActive }
  try {
    if (editingId.value) await apiClient.patch(`/platform/plans/${editingId.value}`, payload)
    else await apiClient.post('/platform/plans', payload)
    notice.value = editingId.value ? 'Plan updated.' : 'Plan created.'
    editorOpen.value = false
    resetForm()
    await load()
  } catch {
    error.value = 'Could not save this plan. Check the fields and make sure the name is unique.'
  } finally {
    saving.value = false
  }
}
async function toggle(plan: Plan) {
  if (!window.confirm(`${plan.isActive ? 'Deactivate' : 'Activate'} the ${plan.name} plan?`)) return
  error.value = ''
  notice.value = ''
  try {
    await apiClient.patch(`/platform/plans/${plan.id}`, { isActive: !plan.isActive })
    notice.value = `${plan.name} is now ${plan.isActive ? 'inactive' : 'active'}.`
    await load()
  } catch {
    error.value = 'Could not change the plan status.'
  }
}
function limitLabel(value: number | null, unit: string) { return value === null ? 'Unlimited' : `${value.toLocaleString()} ${unit}` }
onMounted(() => { void load() })
</script>

<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">
        UNIVERSAL ADMIN
      </p><h1>Subscription plans</h1><p class="heading-sub">
        Set pricing, trials, limits, and feature access for schools.
      </p>
    </div>
    <button
      class="primary-btn"
      @click="resetForm(); editorOpen = true"
    >
      <CirclePlus :size="16" />New plan
    </button>
  </div>
  <div class="platform-stat-grid">
    <article class="platform-stat">
      <span>All plans</span><strong>{{ plans.length }}</strong><small>Including archived plans</small>
    </article>
    <article class="platform-stat active">
      <span>Active plans</span><strong>{{ activePlans }}</strong><small>Available for registration</small>
    </article>
    <article class="platform-stat">
      <span>Subscribers</span><strong>{{ plans.reduce((sum, plan) => sum + plan._count.subscriptions, 0) }}</strong><small>Current and historical</small>
    </article>
    <article class="platform-stat">
      <span>Trial options</span><strong>{{ plans.filter(plan => plan.trialDays > 0).length }}</strong><small>Plans with a free trial</small>
    </article>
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
  <section
    v-if="loading"
    class="panel platform-loading"
  >
    Loading plans…
  </section>
  <section
    v-else-if="!plans.length"
    class="panel platform-empty"
  >
    <BadgeCheck :size="24" /><strong>No subscription plans yet</strong><span>Create a plan before schools register.</span>
  </section>
  <div
    v-else
    class="platform-plan-grid"
  >
    <article
      v-for="plan in plans"
      :key="plan.id"
      class="panel plan-admin-card"
    >
      <div class="plan-admin-top">
        <div>
          <span
            class="plan-status"
            :class="{ inactive: !plan.isActive }"
          >{{ plan.isActive ? 'Active' : 'Inactive' }}</span><h2>{{ plan.name }}</h2>
        </div><button
          class="icon-btn"
          :aria-label="`Edit ${plan.name}`"
          @click="edit(plan)"
        >
          <Pencil :size="16" />
        </button>
      </div>
      <div class="plan-prices">
        <div><strong>${{ Number(plan.monthlyPrice).toFixed(2) }}</strong><span>/ month</span></div><div><strong>${{ Number(plan.yearlyPrice).toFixed(2) }}</strong><span>/ year</span></div>
      </div>
      <p class="plan-admin-trial">
        {{ plan.trialDays }} trial days · {{ plan._count.subscriptions }} subscriptions
      </p>
      <ul class="plan-limit-list">
        <li>{{ limitLabel(plan.studentLimit, 'students') }}</li><li>{{ limitLabel(plan.teacherLimit, 'teachers') }}</li><li>{{ limitLabel(plan.campusLimit, 'campuses') }}</li><li>{{ limitLabel(plan.storageLimitMb, 'MB storage') }}</li>
      </ul>
      <div class="plan-feature-list">
        <span
          v-for="feature in plan.features"
          :key="feature"
        >{{ feature }}</span><small v-if="!plan.features.length">No feature flags configured</small>
      </div>
      <button
        class="plan-toggle"
        :class="{ deactivate: plan.isActive }"
        @click="toggle(plan)"
      >
        {{ plan.isActive ? 'Deactivate plan' : 'Activate plan' }}
      </button>
    </article>
  </div>

  <div
    v-if="editorOpen"
    class="plan-editor-scrim"
    @click.self="editorOpen = false"
  >
    <section
      class="plan-editor"
      role="dialog"
      aria-modal="true"
      :aria-label="editingId ? 'Edit plan' : 'Create plan'"
    >
      <div class="plan-editor-head">
        <div>
          <p class="eyebrow">
            PLATFORM BILLING
          </p><h2>{{ editingId ? 'Edit plan' : 'Create plan' }}</h2>
        </div><button
          class="icon-btn"
          aria-label="Close editor"
          @click="editorOpen = false"
        >
          <X :size="18" />
        </button>
      </div>
      <form
        class="plan-edit-form"
        @submit.prevent="save"
      >
        <label class="wide-field">Plan name<input
          v-model.trim="form.name"
          required
          maxlength="80"
          placeholder="Growth"
        ></label>
        <label>Monthly price<input
          v-model.number="form.monthlyPrice"
          required
          type="number"
          min="0"
          step="0.01"
        ></label>
        <label>Yearly price<input
          v-model.number="form.yearlyPrice"
          required
          type="number"
          min="0"
          step="0.01"
        ></label>
        <label>Trial days<input
          v-model.number="form.trialDays"
          required
          type="number"
          min="0"
          max="365"
        ></label>
        <label>Student limit<input
          v-model.number="form.studentLimit"
          type="number"
          min="1"
          placeholder="Unlimited"
        ></label>
        <label>Teacher limit<input
          v-model.number="form.teacherLimit"
          type="number"
          min="1"
          placeholder="Unlimited"
        ></label>
        <label>Campus limit<input
          v-model.number="form.campusLimit"
          type="number"
          min="1"
          placeholder="Unlimited"
        ></label>
        <label>Storage limit (MB)<input
          v-model.number="form.storageLimitMb"
          type="number"
          min="1"
          placeholder="Unlimited"
        ></label>
        <label class="wide-field">Feature flags<input
          v-model.trim="form.featuresText"
          placeholder="students, attendance, academics"
        ><small>Separate features with commas.</small></label>
        <label class="plan-checkbox"><input
          v-model="form.isActive"
          type="checkbox"
        >Available for new registrations</label>
        <div class="plan-editor-actions">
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
            {{ saving ? 'Saving…' : editingId ? 'Save changes' : 'Create plan' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>

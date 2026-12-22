<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { BadgeCheck, CirclePlus, Pencil } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import AppModal from '@/components/app/AppModal.vue'
import ConfirmDialog from '@/components/app/ConfirmDialog.vue'
import EmptyState from '@/components/app/EmptyState.vue'
import ErrorState from '@/components/app/ErrorState.vue'
import FormField from '@/components/app/FormField.vue'
import PageHeader from '@/components/app/PageHeader.vue'
import StatCard from '@/components/app/StatCard.vue'
import StatusBadge from '@/components/app/StatusBadge.vue'
import PageSkeleton from '@/components/skeletons/PageSkeleton.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { apiClient } from '@/lib/api'
import { apiErrorMessage } from '@/lib/errors'
import { formatPrice } from '@/lib/format'

type Plan = { id: string; name: string; monthlyPrice: string; yearlyPrice: string; trialDays: number; studentLimit: number | null; teacherLimit: number | null; campusLimit: number | null; storageLimitMb: number | null; features: string[]; isActive: boolean; _count: { subscriptions: number } }
type LimitKey = 'studentLimit' | 'teacherLimit' | 'campusLimit' | 'storageLimitMb'
type PlanForm = { name: string; monthlyPrice: number | string; yearlyPrice: number | string; trialDays: number | string; featuresText: string; isActive: boolean } & Record<LimitKey, number | string>

const limits: Array<{ key: LimitKey; label: string; unit: string }> = [
  { key: 'studentLimit', label: 'Student limit', unit: 'students' },
  { key: 'teacherLimit', label: 'Teacher limit', unit: 'teachers' },
  { key: 'campusLimit', label: 'Campus limit', unit: 'campuses' },
  { key: 'storageLimitMb', label: 'Storage limit (MB)', unit: 'MB storage' },
]
const blank: PlanForm = { name: '', monthlyPrice: 0, yearlyPrice: 0, trialDays: 14, studentLimit: '', teacherLimit: '', campusLimit: 1, storageLimitMb: 1024, featuresText: '', isActive: true }

const plans = ref<Plan[]>([])
const loading = ref(true)
const loaded = ref(false)
const error = ref('')
const editorOpen = ref(false)
const editingId = ref('')
const saving = ref(false)
const saveError = ref('')
const form = reactive<PlanForm>({ ...blank })
const activePlans = computed(() => plans.value.filter(plan => plan.isActive).length)
const subscribers = computed(() => plans.value.reduce((sum, plan) => sum + plan._count.subscriptions, 0))
const trialPlans = computed(() => plans.value.filter(plan => plan.trialDays > 0).length)
function nullableLimit(value: number | string) { return value === '' ? null : Number(value) }
function limitLabel(value: number | null, unit: string) { return `${value === null ? 'Unlimited' : value.toLocaleString()} ${unit}` }

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiClient.get<Plan[]>('/platform/plans')
    plans.value = data
    loaded.value = true
  } catch {
    error.value = 'Could not load subscription plans.'
  } finally {
    loading.value = false
  }
}
function openEditor(plan?: Plan) {
  editingId.value = plan?.id ?? ''
  saveError.value = ''
  Object.assign(form, plan
    ? { name: plan.name, monthlyPrice: Number(plan.monthlyPrice), yearlyPrice: Number(plan.yearlyPrice), trialDays: plan.trialDays, studentLimit: plan.studentLimit ?? '', teacherLimit: plan.teacherLimit ?? '', campusLimit: plan.campusLimit ?? '', storageLimitMb: plan.storageLimitMb ?? '', featuresText: plan.features.join(', '), isActive: plan.isActive }
    : blank)
  editorOpen.value = true
}
async function save() {
  saving.value = true
  saveError.value = ''
  const payload = { name: form.name.trim(), monthlyPrice: Number(form.monthlyPrice), yearlyPrice: Number(form.yearlyPrice), trialDays: Number(form.trialDays), studentLimit: nullableLimit(form.studentLimit), teacherLimit: nullableLimit(form.teacherLimit), campusLimit: nullableLimit(form.campusLimit), storageLimitMb: nullableLimit(form.storageLimitMb), features: form.featuresText.split(',').map(feature => feature.trim()).filter(Boolean), isActive: form.isActive }
  try {
    if (editingId.value) await apiClient.patch(`/platform/plans/${editingId.value}`, payload)
    else await apiClient.post('/platform/plans', payload)
    toast.success(editingId.value ? 'Plan updated.' : 'Plan created.')
    editorOpen.value = false
    void load()
  } catch (cause) {
    saveError.value = apiErrorMessage(cause, 'Could not save this plan. Check the fields and make sure the name is unique.')
  } finally {
    saving.value = false
  }
}

const confirmOpen = ref(false)
const toggling = ref<Plan | null>(null)
function askToggle(plan: Plan) { toggling.value = { ...plan }; confirmOpen.value = true }
async function toggle() {
  const plan = toggling.value
  if (!plan) return
  await apiClient.patch(`/platform/plans/${plan.id}`, { isActive: !plan.isActive })
  toast.success(`${plan.name} is now ${plan.isActive ? 'inactive' : 'active'}.`)
  void load()
}
onMounted(load)
</script>

<template>
  <PageSkeleton
    v-if="loading && !loaded"
    name="plans"
  />
  <div v-else>
    <PageHeader
      eyebrow="Universal admin"
      title="Subscription plans"
      description="Set pricing, trials, limits, and feature access for schools."
    >
      <template #actions>
        <Button @click="openEditor()">
          <CirclePlus />New plan
        </Button>
      </template>
    </PageHeader>
    <ErrorState
      v-if="error"
      class="mb-5"
      :message="error"
      @retry="load"
    />
    <template v-if="loaded">
      <div class="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="All plans"
          :value="plans.length"
          hint="Including inactive plans"
        />
        <StatCard
          label="Active plans"
          :value="activePlans"
          hint="Available for registration"
          tone="success"
        />
        <StatCard
          label="Subscribers"
          :value="subscribers"
          hint="Current and historical"
        />
        <StatCard
          label="Trial options"
          :value="trialPlans"
          hint="Plans with a free trial"
        />
      </div>
      <Card v-if="!plans.length">
        <EmptyState
          :icon="BadgeCheck"
          title="No subscription plans yet"
          description="Create a plan before schools register."
        >
          <Button @click="openEditor()">
            <CirclePlus />New plan
          </Button>
        </EmptyState>
      </Card>
      <div
        v-else
        class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        <Card
          v-for="plan in plans"
          :key="plan.id"
          class="flex flex-col"
        >
          <CardHeader class="flex-row items-start justify-between gap-3">
            <div class="space-y-2">
              <CardTitle class="text-lg">
                {{ plan.name }}
              </CardTitle><StatusBadge :status="plan.isActive ? 'ACTIVE' : 'INACTIVE'" />
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              :aria-label="`Edit ${plan.name}`"
              @click="openEditor(plan)"
            >
              <Pencil />
            </Button>
          </CardHeader>
          <CardContent class="flex-1 space-y-5 text-sm">
            <div class="flex flex-wrap gap-x-6 gap-y-2">
              <p><span class="font-heading text-2xl font-bold">{{ formatPrice(plan.monthlyPrice) }}</span> <span class="text-muted-foreground">/ month</span></p>
              <p><span class="font-heading text-2xl font-bold">{{ formatPrice(plan.yearlyPrice) }}</span> <span class="text-muted-foreground">/ year</span></p>
            </div>
            <p class="text-muted-foreground">
              {{ plan.trialDays }} trial days · {{ plan._count.subscriptions }} {{ plan._count.subscriptions === 1 ? 'subscription' : 'subscriptions' }}
            </p>
            <ul class="grid grid-cols-2 gap-2 border-y py-4">
              <li
                v-for="limit in limits"
                :key="limit.key"
              >
                {{ limitLabel(plan[limit.key], limit.unit) }}
              </li>
            </ul>
            <div class="flex flex-wrap gap-1.5">
              <Badge
                v-for="feature in plan.features"
                :key="feature"
                variant="secondary"
              >
                {{ feature }}
              </Badge>
              <span
                v-if="!plan.features.length"
                class="text-muted-foreground"
              >No feature flags configured</span>
            </div>
          </CardContent>
          <CardFooter>
            <Button
              variant="outline"
              class="w-full"
              :class="{ 'text-destructive hover:text-destructive': plan.isActive }"
              @click="askToggle(plan)"
            >
              {{ plan.isActive ? 'Deactivate plan' : 'Activate plan' }}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </template>

    <AppModal
      v-model:open="editorOpen"
      :title="editingId ? 'Edit plan' : 'Create plan'"
      description="Pricing, trial and limits. Leave a limit empty for unlimited."
      size="lg"
      :busy="saving"
    >
      <form
        id="plan-form"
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
          label="Plan name"
        >
          <Input
            :id="id"
            v-model="form.name"
            required
            maxlength="80"
            placeholder="Growth"
          />
        </FormField>
        <FormField
          v-slot="{ id }"
          label="Trial days"
        >
          <Input
            :id="id"
            v-model="form.trialDays"
            required
            type="number"
            min="0"
            max="365"
          />
        </FormField>
        <FormField
          v-slot="{ id }"
          label="Monthly price"
        >
          <Input
            :id="id"
            v-model="form.monthlyPrice"
            required
            type="number"
            min="0"
            step="0.01"
          />
        </FormField>
        <FormField
          v-slot="{ id }"
          label="Yearly price"
        >
          <Input
            :id="id"
            v-model="form.yearlyPrice"
            required
            type="number"
            min="0"
            step="0.01"
          />
        </FormField>
        <FormField
          v-for="limit in limits"
          :key="limit.key"
          v-slot="{ id }"
          :label="limit.label"
        >
          <Input
            :id="id"
            v-model="form[limit.key]"
            type="number"
            min="1"
            placeholder="Unlimited"
          />
        </FormField>
        <FormField
          v-slot="{ id }"
          class="sm:col-span-2"
          label="Feature flags"
          hint="Separate features with commas."
        >
          <Input
            :id="id"
            v-model="form.featuresText"
            placeholder="students, attendance, academics"
          />
        </FormField>
        <Field
          orientation="horizontal"
          class="sm:col-span-2"
        >
          <FieldContent>
            <FieldLabel for="plan-active">
              Available for new registrations
            </FieldLabel><FieldDescription>Inactive plans are hidden from the sign-up page.</FieldDescription>
          </FieldContent>
          <Switch
            id="plan-active"
            v-model="form.isActive"
          />
        </Field>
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
          form="plan-form"
          :disabled="saving"
        >
          <Spinner v-if="saving" />{{ editingId ? 'Save changes' : 'Create plan' }}
        </Button>
      </template>
    </AppModal>
    <ConfirmDialog
      v-if="toggling"
      v-model:open="confirmOpen"
      :title="`${toggling.isActive ? 'Deactivate' : 'Activate'} the ${toggling.name} plan?`"
      :description="toggling.isActive ? 'New schools can no longer choose it. Existing subscriptions are not changed.' : 'New schools can choose it when they register.'"
      :confirm-label="toggling.isActive ? 'Deactivate' : 'Activate'"
      :destructive="toggling.isActive"
      error-message="Could not change the plan status."
      :action="toggle"
    />
  </div>
</template>

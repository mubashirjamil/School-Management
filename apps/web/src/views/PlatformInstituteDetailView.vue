<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowLeft, Pause, Pencil, Play } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import AppModal from '@/components/app/AppModal.vue'
import ConfirmDialog from '@/components/app/ConfirmDialog.vue'
import ErrorState from '@/components/app/ErrorState.vue'
import FormField from '@/components/app/FormField.vue'
import PageHeader from '@/components/app/PageHeader.vue'
import StatusBadge from '@/components/app/StatusBadge.vue'
import PageSkeleton from '@/components/skeletons/PageSkeleton.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { apiClient } from '@/lib/api'
import { apiErrorMessage } from '@/lib/errors'
import { formatDate, formatPrice, initials } from '@/lib/format'

type InstituteStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED'
type InstituteDetails = {
  id: string; name: string; slug: string; instituteType: string; email: string; phone: string | null; slogan: string | null
  address: string | null; city: string | null; country: string | null; currency: string; timezone: string; status: InstituteStatus
  createdAt: string; memberships: Array<{ user: { id: string; fullName: string; email: string; status: string }; roleLinks: Array<{ role: { key: string; name: string } }> }>
  subscriptions: Array<{ status: string; trialEndsAt: string | null; plan: { name: string; monthlyPrice: string; yearlyPrice: string } }>
  campuses: Array<{ id: string; name: string; code: string }>
}
const fields = [
  { key: 'name', label: 'Institute name', maxlength: 160, required: true },
  { key: 'instituteType', label: 'Institute type', maxlength: 80, required: true },
  { key: 'email', label: 'Contact email', maxlength: 320, required: true, type: 'email' },
  { key: 'phone', label: 'Phone', maxlength: 40 },
  { key: 'slogan', label: 'Slogan', maxlength: 160 },
  { key: 'city', label: 'City', maxlength: 100 },
  { key: 'country', label: 'Country', maxlength: 100 },
  { key: 'currency', label: 'Currency', maxlength: 12, required: true },
  { key: 'timezone', label: 'Timezone', maxlength: 80, required: true },
  { key: 'address', label: 'Address', maxlength: 200, wide: true },
] as const satisfies ReadonlyArray<{ key: string; label: string; maxlength: number; required?: boolean; type?: string; wide?: boolean }>
type FieldKey = (typeof fields)[number]['key']

const route = useRoute()
const institute = ref<InstituteDetails | null>(null)
const loading = ref(true)
const error = ref('')
const editing = ref(false)
const saving = ref(false)
const saveError = ref('')
const form = reactive(Object.fromEntries(fields.map(field => [field.key, ''])) as Record<FieldKey, string>)
const subscription = computed(() => institute.value?.subscriptions[0])
const facts = computed(() => institute.value
  ? [
      ['Institute type', institute.value.instituteType],
      ['Contact email', institute.value.email],
      ['Phone', institute.value.phone],
      ['Slogan', institute.value.slogan],
      ['Location', [institute.value.address, institute.value.city, institute.value.country].filter(Boolean).join(', ')],
      ['Currency / timezone', `${institute.value.currency} · ${institute.value.timezone}`],
    ]
  : [])

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiClient.get<InstituteDetails>(`/platform/institutes/${String(route.params.instituteId)}`)
    institute.value = data
  } catch {
    error.value = 'Could not load this institute.'
  } finally {
    loading.value = false
  }
}
function openEditor() {
  if (!institute.value) return
  for (const { key } of fields) form[key] = institute.value[key] ?? ''
  saveError.value = ''
  editing.value = true
}
async function save() {
  if (!institute.value) return
  saving.value = true
  saveError.value = ''
  try {
    const payload = Object.fromEntries(fields.map(({ key }) => [key, form[key].trim()]))
    const { data } = await apiClient.patch<Partial<InstituteDetails>>(`/platform/institutes/${institute.value.id}`, payload)
    institute.value = { ...institute.value, ...data }
    editing.value = false
    toast.success('Institute details saved.')
  } catch (cause) {
    saveError.value = apiErrorMessage(cause, 'Could not save institute details. Check the fields and try again.')
  } finally {
    saving.value = false
  }
}

const confirmOpen = ref(false)
const suspending = ref(false)
function askStatus(suspend: boolean) { suspending.value = suspend; confirmOpen.value = true }
async function changeStatus() {
  if (!institute.value) return
  const status = suspending.value ? 'SUSPENDED' : 'ACTIVE'
  await apiClient.patch(`/platform/institutes/${institute.value.id}/status`, { status })
  institute.value.status = status
  toast.success(suspending.value ? 'Institute suspended. Its active sessions were revoked.' : 'Institute reactivated.')
}
onMounted(load)
</script>

<template>
  <PageSkeleton
    v-if="loading"
    name="institute-detail"
  />
  <div v-else>
    <PageHeader
      eyebrow="Institute details"
      :title="institute?.name ?? 'Institute not found'"
      :description="institute ? `${institute.slug} · Registered ${formatDate(institute.createdAt)}` : undefined"
    >
      <template #above>
        <Button
          as-child
          variant="link"
          class="h-auto p-0 pb-2 text-muted-foreground"
        >
          <RouterLink to="/platform/institutes">
            <ArrowLeft />Back to institutes
          </RouterLink>
        </Button>
      </template>
      <template
        v-if="institute"
        #actions
      >
        <StatusBadge :status="institute.status" />
        <Button
          v-if="institute.status === 'ACTIVE'"
          variant="outline"
          class="text-destructive hover:text-destructive"
          @click="askStatus(true)"
        >
          <Pause />Suspend
        </Button>
        <Button
          v-else-if="institute.status === 'SUSPENDED'"
          variant="outline"
          @click="askStatus(false)"
        >
          <Play />Reactivate
        </Button>
        <Button @click="openEditor">
          <Pencil />Edit details
        </Button>
      </template>
    </PageHeader>
    <ErrorState
      v-if="error"
      :message="error"
      @retry="load"
    />

    <div
      v-if="institute"
      class="space-y-4"
    >
      <Card>
        <CardHeader>
          <CardTitle>Institute profile</CardTitle><CardDescription>Contact and regional settings</CardDescription>
        </CardHeader>
        <CardContent>
          <dl class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="[label, value] in facts"
              :key="label!"
              class="min-w-0"
            >
              <dt class="text-xs text-muted-foreground">
                {{ label }}
              </dt><dd class="mt-1 break-words text-sm">
                {{ value || 'Not provided' }}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
      <div class="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Subscription</CardTitle><CardDescription>Most recent subscription</CardDescription>
          </CardHeader>
          <CardContent class="space-y-2 text-sm">
            <template v-if="subscription">
              <p class="flex items-center gap-2 font-heading text-lg font-bold">
                {{ subscription.plan.name }}<StatusBadge :status="subscription.status" />
              </p>
              <p class="text-muted-foreground">
                {{ formatPrice(subscription.plan.monthlyPrice) }} / month · {{ formatPrice(subscription.plan.yearlyPrice) }} / year
              </p>
              <p
                v-if="subscription.trialEndsAt"
                class="text-muted-foreground"
              >
                Trial ends {{ formatDate(subscription.trialEndsAt) }}
              </p>
            </template>
            <p
              v-else
              class="text-muted-foreground"
            >
              No subscription on record.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Campuses</CardTitle><CardDescription>{{ institute.campuses.length }} campus {{ institute.campuses.length === 1 ? 'record' : 'records' }}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul
              v-if="institute.campuses.length"
              class="divide-y text-sm"
            >
              <li
                v-for="campus in institute.campuses"
                :key="campus.id"
                class="flex items-center justify-between py-2.5"
              >
                <span class="font-medium">{{ campus.name }}</span><Badge variant="outline">
                  {{ campus.code }}
                </Badge>
              </li>
            </ul>
            <p
              v-else
              class="text-sm text-muted-foreground"
            >
              No campuses created yet.
            </p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Institute users</CardTitle><CardDescription>{{ institute.memberships.length }} {{ institute.memberships.length === 1 ? 'membership' : 'memberships' }}</CardDescription>
        </CardHeader>
        <CardContent class="divide-y">
          <div
            v-for="membership in institute.memberships"
            :key="membership.user.id"
            class="flex flex-wrap items-center gap-3 py-3"
          >
            <Avatar class="size-9">
              <AvatarFallback class="bg-accent text-xs font-semibold text-accent-foreground">
                {{ initials(membership.user.fullName) }}
              </AvatarFallback>
            </Avatar>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">
                {{ membership.user.fullName }}
              </p><p class="truncate text-xs text-muted-foreground">
                {{ membership.user.email }}
              </p>
            </div>
            <Badge
              v-for="link in membership.roleLinks"
              :key="link.role.key"
              variant="secondary"
            >
              {{ link.role.name }}
            </Badge>
            <span
              v-if="!membership.roleLinks.length"
              class="text-sm text-muted-foreground"
            >No role</span>
          </div>
          <p
            v-if="!institute.memberships.length"
            class="text-sm text-muted-foreground"
          >
            No users found.
          </p>
        </CardContent>
      </Card>

      <AppModal
        v-model:open="editing"
        title="Edit institute"
        description="Contact and regional settings for this school."
        size="lg"
        :busy="saving"
      >
        <form
          id="institute-form"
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
            v-for="field in fields"
            :key="field.key"
            v-slot="{ id }"
            :label="field.label"
            :optional="!('required' in field)"
            :class="'wide' in field ? 'sm:col-span-2' : ''"
          >
            <Input
              :id="id"
              v-model="form[field.key]"
              :type="'type' in field ? field.type : 'text'"
              :required="'required' in field"
              :maxlength="field.maxlength"
            />
          </FormField>
        </form>
        <template #footer>
          <Button
            variant="outline"
            :disabled="saving"
            @click="editing = false"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="institute-form"
            :disabled="saving"
          >
            <Spinner v-if="saving" />Save changes
          </Button>
        </template>
      </AppModal>
      <ConfirmDialog
        v-model:open="confirmOpen"
        :title="`${suspending ? 'Suspend' : 'Reactivate'} ${institute.name}?`"
        :description="suspending ? 'Everyone in this school is signed out and loses access until you reactivate it.' : 'Everyone in this school can sign in again.'"
        :confirm-label="suspending ? 'Suspend' : 'Reactivate'"
        :destructive="suspending"
        error-message="That status change could not be completed."
        :action="changeStatus"
      />
    </div>
  </div>
</template>

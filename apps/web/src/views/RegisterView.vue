<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { z } from 'zod'
import { ArrowLeft, ArrowRight, BadgeCheck } from 'lucide-vue-next'
import AppSelect from '@/components/app/AppSelect.vue'
import BrandMark from '@/components/app/BrandMark.vue'
import ErrorState from '@/components/app/ErrorState.vue'
import FormField from '@/components/app/FormField.vue'
import PageHeader from '@/components/app/PageHeader.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { apiClient } from '@/lib/api'
import { apiErrorMessage } from '@/lib/errors'

type Plan = { id: string; name: string; monthlyPrice: number | string; yearlyPrice: number | string; trialDays: number; studentLimit: number | null; features: string[] }
type RegistrationResult = { institute: { id: string; name: string; slug: string; status: string }; trialDays: number; approvalRequired: boolean }
const plans = ref<Plan[]>([])
const loadingPlans = ref(true)
const planError = ref('')
const busy = ref(false)
const errorMessage = ref('')
const result = ref<RegistrationResult | null>(null)
const form = reactive({ instituteName: '', instituteType: 'School', slogan: '', instituteEmail: '', phone: '', address: '', city: '', country: '', administratorName: '', administratorEmail: '', administratorPassword: '', planName: '' })
const instituteTypes = ['School', 'College', 'University', 'Other'].map(value => ({ label: value, value }))
const schema = z.object({
  instituteName: z.string().trim().min(2, 'Enter the institute name.').max(120),
  instituteType: z.string().min(2).max(60),
  slogan: z.string().trim().max(160).optional(),
  instituteEmail: z.string().trim().email('Enter a valid institute email.'),
  phone: z.string().trim().max(40).optional(), address: z.string().trim().max(500).optional(), city: z.string().trim().max(100).optional(), country: z.string().trim().max(100).optional(),
  administratorName: z.string().trim().min(2, 'Enter the administrator name.').max(120),
  administratorEmail: z.string().trim().email('Enter a valid administrator email.'),
  administratorPassword: z.string().min(10, 'Use at least 10 characters.').max(72).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, 'Include upper- and lower-case letters and a number.'),
  planName: z.string().min(2, 'Choose a subscription plan.'),
})

async function loadPlans() {
  loadingPlans.value = true
  planError.value = ''
  try {
    const { data } = await apiClient.get<Plan[]>('/auth/plans')
    plans.value = data
    if (data[0]) form.planName = data[0].name
    else planError.value = 'Subscription plans are unavailable.'
  } catch { planError.value = 'Could not load subscription plans.' }
  finally { loadingPlans.value = false }
}
onMounted(loadPlans)

async function submit() {
  errorMessage.value = ''
  const parsed = schema.safeParse(form)
  if (!parsed.success) { errorMessage.value = parsed.error.issues[0]?.message ?? 'Review the required fields.'; return }
  busy.value = true
  try {
    // Creating a school writes many records, so allow longer than the usual 10 seconds.
    const { data } = await apiClient.post<RegistrationResult>('/auth/register', parsed.data, { timeout: 45_000 })
    result.value = data
  } catch (error) {
    errorMessage.value = apiErrorMessage(error, 'We could not submit your registration. Check your connection and try again.')
  } finally { busy.value = false }
}
</script>

<template>
  <main class="mx-auto min-h-screen max-w-3xl px-4 pb-14">
    <header class="flex h-20 items-center justify-between gap-4">
      <RouterLink to="/login">
        <BrandMark />
      </RouterLink>
      <p class="text-right text-sm text-muted-foreground">
        Already have an account? <RouterLink
          class="font-medium text-primary underline-offset-4 hover:underline"
          to="/login"
        >
          Sign in
        </RouterLink>
      </p>
    </header>

    <Card
      v-if="result"
      class="mx-auto mt-12 max-w-lg"
    >
      <CardHeader>
        <span class="mb-3 flex size-12 items-center justify-center rounded-xl bg-success/10 text-success"><BadgeCheck class="size-6" /></span>
        <CardTitle class="text-xl">
          {{ result.approvalRequired ? 'We’ll review your school' : 'Your school workspace is ready' }}
        </CardTitle>
        <CardDescription>{{ result.approvalRequired ? 'Your registration is waiting for platform approval. We’ll activate your workspace after review.' : 'Your school has been registered and its trial is active.' }}</CardDescription>
      </CardHeader>
      <CardContent>
        <dl class="grid grid-cols-2 gap-3 rounded-lg bg-muted p-4 text-sm [&>dd]:text-right [&>dd]:font-medium [&>dt]:text-muted-foreground">
          <dt>School</dt><dd>{{ result.institute.name }}</dd>
          <dt>Workspace address</dt><dd>{{ result.institute.slug }}</dd>
          <dt>Trial</dt><dd>{{ result.trialDays ? `${result.trialDays} days` : 'No trial period' }}</dd>
        </dl>
      </CardContent>
      <CardFooter>
        <Button as-child>
          <RouterLink to="/login">
            Continue to sign in <ArrowRight />
          </RouterLink>
        </Button>
      </CardFooter>
    </Card>

    <section
      v-else
      class="mt-6"
    >
      <PageHeader
        title="Register your school"
        description="Create your school workspace. Your first administrator account will be set up at the same time."
      >
        <template #above>
          <Button
            as-child
            variant="link"
            class="h-auto p-0 pb-2 text-muted-foreground"
          >
            <RouterLink to="/login">
              <ArrowLeft />Back to sign in
            </RouterLink>
          </Button>
        </template>
      </PageHeader>
      <form
        class="space-y-4"
        @submit.prevent="submit"
      >
        <Card>
          <CardHeader><CardTitle>School details</CardTitle></CardHeader>
          <CardContent class="grid gap-5 sm:grid-cols-2">
            <FormField
              v-slot="{ id }"
              label="Institute name"
            >
              <Input
                :id="id"
                v-model="form.instituteName"
                required
                maxlength="120"
                placeholder="Northfield Academy"
              />
            </FormField>
            <FormField
              v-slot="{ id }"
              label="Institute type"
            >
              <AppSelect
                :id="id"
                v-model="form.instituteType"
                :options="instituteTypes"
              />
            </FormField>
            <FormField
              v-slot="{ id }"
              label="Institute email"
            >
              <Input
                :id="id"
                v-model="form.instituteEmail"
                type="email"
                required
                placeholder="office@school.com"
              />
            </FormField>
            <FormField
              v-slot="{ id }"
              label="Phone"
              optional
            >
              <Input
                :id="id"
                v-model="form.phone"
                type="tel"
                maxlength="40"
                placeholder="+1 555 0100"
              />
            </FormField>
            <FormField
              v-slot="{ id }"
              label="Slogan"
              optional
              class="sm:col-span-2"
            >
              <Input
                :id="id"
                v-model="form.slogan"
                maxlength="160"
                placeholder="A short school motto"
              />
            </FormField>
            <FormField
              v-slot="{ id }"
              label="Address"
              optional
              class="sm:col-span-2"
            >
              <Input
                :id="id"
                v-model="form.address"
                maxlength="500"
                placeholder="Street address"
              />
            </FormField>
            <FormField
              v-slot="{ id }"
              label="City"
              optional
            >
              <Input
                :id="id"
                v-model="form.city"
                maxlength="100"
                placeholder="City"
              />
            </FormField>
            <FormField
              v-slot="{ id }"
              label="Country"
              optional
            >
              <Input
                :id="id"
                v-model="form.country"
                maxlength="100"
                placeholder="Country"
              />
            </FormField>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Administrator account</CardTitle></CardHeader>
          <CardContent class="grid gap-5 sm:grid-cols-2">
            <FormField
              v-slot="{ id }"
              label="Full name"
            >
              <Input
                :id="id"
                v-model="form.administratorName"
                required
                maxlength="120"
                placeholder="Administrator name"
              />
            </FormField>
            <FormField
              v-slot="{ id }"
              label="Email address"
            >
              <Input
                :id="id"
                v-model="form.administratorEmail"
                type="email"
                required
                placeholder="admin@school.com"
              />
            </FormField>
            <FormField
              v-slot="{ id }"
              class="sm:col-span-2"
              label="Password"
              hint="Use upper- and lower-case letters and a number."
            >
              <Input
                :id="id"
                v-model="form.administratorPassword"
                type="password"
                autocomplete="new-password"
                minlength="10"
                maxlength="72"
                required
                placeholder="At least 10 characters"
              />
            </FormField>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Choose a plan</CardTitle></CardHeader>
          <CardContent>
            <div
              v-if="loadingPlans"
              class="space-y-3"
              role="status"
              aria-label="Loading plans"
            >
              <Skeleton
                v-for="row in 3"
                :key="row"
                class="h-16"
              />
            </div>
            <ErrorState
              v-else-if="planError"
              :message="planError"
              @retry="loadPlans"
            />
            <RadioGroup
              v-else
              v-model="form.planName"
              aria-label="Subscription plan"
            >
              <FieldLabel
                v-for="plan in plans"
                :key="plan.id"
                :for="`plan-${plan.id}`"
                class="cursor-pointer"
              >
                <Field orientation="horizontal">
                  <RadioGroupItem
                    :id="`plan-${plan.id}`"
                    :value="plan.name"
                  />
                  <FieldContent>
                    <FieldTitle>{{ plan.name }}</FieldTitle>
                    <FieldDescription>{{ plan.trialDays ? `${plan.trialDays} day trial · ` : '' }}{{ plan.studentLimit ? `Up to ${plan.studentLimit} students` : 'Flexible enrollment' }}</FieldDescription>
                  </FieldContent>
                  <span class="whitespace-nowrap font-heading font-bold">${{ Number(plan.monthlyPrice).toFixed(0) }}<span class="font-sans text-xs font-normal text-muted-foreground"> /month</span></span>
                </Field>
              </FieldLabel>
            </RadioGroup>
          </CardContent>
        </Card>
        <Alert
          v-if="errorMessage"
          variant="destructive"
        >
          <AlertDescription>{{ errorMessage }}</AlertDescription>
        </Alert>
        <Button
          type="submit"
          size="lg"
          :disabled="busy || loadingPlans || !plans.length"
        >
          <Spinner v-if="busy" />Create school workspace<ArrowRight />
        </Button>
        <p class="text-xs text-muted-foreground">
          By registering, you confirm that you’re authorized to create this school workspace.
        </p>
      </form>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { z } from 'zod'
import axios from 'axios'
import { ArrowLeft, ArrowRight, BadgeCheck, GraduationCap } from 'lucide-vue-next'
import { apiClient } from '@/lib/api'

type Plan = { id: string; name: string; monthlyPrice: number | string; yearlyPrice: number | string; trialDays: number; studentLimit: number | null; features: string[] }
type RegistrationResult = { institute: { id: string; name: string; slug: string; status: string }; trialDays: number; approvalRequired: boolean }
const router = useRouter()
const plans = ref<Plan[]>([])
const loadingPlans = ref(true)
const busy = ref(false)
const errorMessage = ref('')
const result = ref<RegistrationResult | null>(null)
const form = ref({ instituteName: '', instituteType: 'School', slogan: '', instituteEmail: '', phone: '', address: '', city: '', country: '', administratorName: '', administratorEmail: '', administratorPassword: '', planName: '' })
const schema = z.object({
  instituteName: z.string().trim().min(2, 'Enter the institute name.').max(120),
  instituteType: z.string().min(2).max(60),
  slogan: z.string().max(160).optional(),
  instituteEmail: z.string().email('Enter a valid institute email.'),
  phone: z.string().max(40).optional(), address: z.string().max(500).optional(), city: z.string().max(100).optional(), country: z.string().max(100).optional(),
  administratorName: z.string().trim().min(2, 'Enter the administrator name.').max(120),
  administratorEmail: z.string().email('Enter a valid administrator email.'),
  administratorPassword: z.string().min(10, 'Use at least 10 characters.').max(72).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, 'Include upper- and lower-case letters and a number.'),
  planName: z.string().min(2, 'Choose a subscription plan.'),
})
const planError = computed(() => loadingPlans.value ? '' : plans.value.length ? '' : 'Subscription plans are unavailable. Try again later.')

onMounted(async () => {
  try {
    const { data } = await apiClient.get<Plan[]>('/auth/plans')
    plans.value = data
    if (data[0]) form.value.planName = data[0].name
  } catch { errorMessage.value = 'Could not load subscription plans. Please refresh and try again.' }
  finally { loadingPlans.value = false }
})

async function submit() {
  errorMessage.value = ''
  const parsed = schema.safeParse(form.value)
  if (!parsed.success) { errorMessage.value = parsed.error.issues[0]?.message ?? 'Review the required fields.'; return }
  busy.value = true
  try {
    const { data } = await apiClient.post<RegistrationResult>('/auth/register', parsed.data)
    result.value = data
  } catch (error) {
    if (axios.isAxiosError(error) && typeof error.response?.data?.message === 'string') errorMessage.value = error.response.data.message
    else errorMessage.value = 'We could not submit your registration. Check your connection and try again.'
  } finally { busy.value = false }
}
</script>

<template>
  <main class="register-page">
    <header class="register-top">
      <RouterLink
        class="auth-brand"
        to="/login"
      >
        <span class="auth-brand-mark"><GraduationCap :size="20" /></span><span>campus<span class="brand-dot">.</span></span>
      </RouterLink><span>Already have an account? <RouterLink to="/login">Sign in</RouterLink></span>
    </header>
    <section
      v-if="result"
      class="registration-success"
    >
      <div class="success-icon">
        <BadgeCheck :size="28" />
      </div><p class="eyebrow">
        REGISTRATION SUBMITTED
      </p><h1>{{ result.approvalRequired ? 'We’ll review your school' : 'Your school workspace is ready' }}</h1><p>{{ result.approvalRequired ? 'Your registration is waiting for platform approval. We’ll activate your workspace after review.' : 'Your school has been registered and its trial is active.' }}</p><div class="registration-summary">
        <span>School</span><strong>{{ result.institute.name }}</strong><span>Workspace address</span><strong>{{ result.institute.slug }}</strong><span>Trial</span><strong>{{ result.trialDays ? `${result.trialDays} days` : 'No trial period' }}</strong>
      </div><button
        class="primary-btn"
        @click="router.push('/login')"
      >
        Continue to sign in <ArrowRight :size="16" />
      </button>
    </section>
    <section
      v-else
      class="register-content"
    >
      <div class="register-heading">
        <RouterLink
          class="back-link"
          to="/login"
        >
          <ArrowLeft :size="15" /> Back to sign in
        </RouterLink><p class="eyebrow">
          GET STARTED
        </p><h1>Register your school</h1><p>Create your school workspace. Your first administrator account will be set up at the same time.</p>
      </div>
      <form
        class="register-form"
        @submit.prevent="submit"
      >
        <section class="form-section">
          <h2>School details</h2><div class="form-grid">
            <label>Institute name<input
              v-model="form.instituteName"
              required
              maxlength="120"
              placeholder="Northfield Academy"
            ></label><label>Institute type<select v-model="form.instituteType"><option>School</option><option>College</option><option>University</option><option>Other</option></select></label><label>Slogan <small>Optional</small><input
              v-model.trim="form.slogan"
              maxlength="160"
              placeholder="A short school motto"
            ></label><label>Institute email<input
              v-model.trim="form.instituteEmail"
              type="email"
              required
              placeholder="office@school.com"
            ></label><label>Phone <small>Optional</small><input
              v-model.trim="form.phone"
              type="tel"
              placeholder="+1 555 0100"
            ></label><label class="wide-field">Address <small>Optional</small><input
              v-model.trim="form.address"
              placeholder="Street address"
            ></label><label>City <small>Optional</small><input
              v-model.trim="form.city"
              placeholder="City"
            ></label><label>Country <small>Optional</small><input
              v-model.trim="form.country"
              placeholder="Country"
            ></label>
          </div>
        </section>
        <section class="form-section">
          <h2>Administrator account</h2><div class="form-grid">
            <label>Full name<input
              v-model.trim="form.administratorName"
              required
              maxlength="120"
              placeholder="Administrator name"
            ></label><label>Email address<input
              v-model.trim="form.administratorEmail"
              type="email"
              required
              placeholder="admin@school.com"
            ></label><label class="wide-field">Password<input
              v-model="form.administratorPassword"
              type="password"
              autocomplete="new-password"
              minlength="10"
              maxlength="72"
              required
              placeholder="At least 10 characters"
            ><small>Use upper- and lower-case letters and a number.</small></label>
          </div>
        </section>
        <section class="form-section">
          <h2>Choose a plan</h2><div
            v-if="loadingPlans"
            class="plan-loading"
          >
            Loading available plans…
          </div><div
            v-else
            class="plan-grid"
          >
            <label
              v-for="plan in plans"
              :key="plan.id"
              class="plan-option"
              :class="{ selected: form.planName === plan.name }"
            ><input
              v-model="form.planName"
              type="radio"
              name="plan"
              :value="plan.name"
            ><span><strong>{{ plan.name }}</strong><small>{{ plan.trialDays ? `${plan.trialDays} day trial · ` : '' }}{{ plan.studentLimit ? `Up to ${plan.studentLimit} students` : 'Flexible enrollment' }}</small></span><b>${{ Number(plan.monthlyPrice).toFixed(0) }}<small>/month</small></b></label><p
              v-if="planError"
              class="form-error"
            >
              {{ planError }}
            </p>
          </div>
        </section>
        <p
          v-if="errorMessage"
          class="form-error"
          role="alert"
        >
          {{ errorMessage }}
        </p><button
          class="primary-btn register-submit"
          type="submit"
          :disabled="busy || loadingPlans || !plans.length"
        >
          {{ busy ? 'Submitting registration…' : 'Create school workspace' }}<ArrowRight :size="16" />
        </button><p class="terms-note">
          By registering, you confirm that you’re authorized to create this school workspace.
        </p>
      </form>
    </section>
  </main>
</template>

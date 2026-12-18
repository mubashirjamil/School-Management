<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { z } from 'zod'
import { GraduationCap, LockKeyhole, LogIn, Mail } from 'lucide-vue-next'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const email = ref('')
const password = ref('')
const instituteSlug = ref('')
const instituteChoices = ref<{ name: string; slug: string; status: string }[]>([])
const errorMessage = ref('')
const busy = ref(false)
const schema = z.object({ email: z.string().email(), password: z.string().min(1), instituteSlug: z.string().optional() })
const canChooseInstitute = computed(() => instituteChoices.value.length > 0)

async function submit() {
  errorMessage.value = ''
  instituteChoices.value = []
  const parsed = schema.safeParse({ email: email.value, password: password.value, instituteSlug: instituteSlug.value || undefined })
  if (!parsed.success) { errorMessage.value = 'Enter a valid email address and password.'; return }
  busy.value = true
  try {
    await auth.login(parsed.data.email, parsed.data.password, parsed.data.instituteSlug)
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : '/'
    await router.replace(redirect)
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 409 && Array.isArray(error.response.data?.institutes)) {
      instituteChoices.value = error.response.data.institutes
      errorMessage.value = 'This account belongs to more than one school. Choose which school to open.'
    } else if (axios.isAxiosError(error) && typeof error.response?.data?.message === 'string') {
      errorMessage.value = error.response.data.message
    } else {
      errorMessage.value = 'We could not sign you in. Check your details and try again.'
    }
  } finally { busy.value = false }
}
</script>

<template>
  <main class="auth-page">
    <section class="auth-card">
      <div class="auth-brand">
        <span class="auth-brand-mark"><GraduationCap :size="20" /></span><span>campus<span class="brand-dot">.</span></span>
      </div>
      <p class="eyebrow">
        SCHOOL MANAGEMENT WORKSPACE
      </p>
      <h1>Welcome back</h1>
      <p class="auth-subtitle">
        Sign in to continue to your school workspace.
      </p>
      <form
        class="auth-form"
        @submit.prevent="submit"
      >
        <label>Email address<span class="auth-input-wrap"><Mail :size="16" /><input
          v-model.trim="email"
          type="email"
          autocomplete="username"
          placeholder="you@school.com"
          required
        ></span></label>
        <label>Password<span class="auth-input-wrap"><LockKeyhole :size="16" /><input
          v-model="password"
          type="password"
          autocomplete="current-password"
          placeholder="Enter your password"
          required
        ></span></label>
        <label v-if="canChooseInstitute">School<span class="auth-input-wrap"><select
          v-model="instituteSlug"
          required
        ><option
          value=""
          disabled
        >Select a school</option><option
          v-for="school in instituteChoices"
          :key="school.slug"
          :value="school.slug"
        >{{ school.name }} · {{ school.status.toLowerCase() }}</option></select></span></label>
        <p
          v-if="errorMessage"
          class="form-error"
          role="alert"
        >
          {{ errorMessage }}
        </p>
        <button
          class="primary-btn auth-submit"
          type="submit"
          :disabled="busy"
        >
          <LogIn :size="16" />{{ busy ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>
      <p class="auth-footnote">
        New school to Campus? <RouterLink to="/register">
          Register your school
        </RouterLink>
      </p>
    </section>
    <aside class="auth-aside">
      <div class="auth-aside-mark">
        <GraduationCap :size="25" />
      </div><p class="eyebrow">
        ONE WORKSPACE, EVERY SCHOOL DAY
      </p><h2>Less admin.<br>More learning.</h2><p>Bring your school community and daily operations together in one secure workspace.</p><div class="auth-aside-line" /><small>Multi-tenant school management</small>
    </aside>
  </main>
</template>

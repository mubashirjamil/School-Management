<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { z } from 'zod'
import { GraduationCap, LockKeyhole, LogIn, Mail } from 'lucide-vue-next'
import axios from 'axios'
import AppSelect from '@/components/app/AppSelect.vue'
import BrandMark from '@/components/app/BrandMark.vue'
import FormField from '@/components/app/FormField.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Spinner } from '@/components/ui/spinner'
import { apiErrorMessage } from '@/lib/errors'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const email = ref('')
const password = ref('')
const instituteSlug = ref('')
const schools = ref<Array<{ label: string; value: string }>>([])
const errorMessage = ref('')
const busy = ref(false)
const schema = z.object({ email: z.string().trim().email(), password: z.string().min(1), instituteSlug: z.string().optional() })

async function submit() {
  errorMessage.value = ''
  const parsed = schema.safeParse({ email: email.value, password: password.value, instituteSlug: instituteSlug.value || undefined })
  if (!parsed.success) { errorMessage.value = 'Enter a valid email address and password.'; return }
  busy.value = true
  try {
    await auth.login(parsed.data.email, parsed.data.password, parsed.data.instituteSlug)
    const redirect = typeof route.query.redirect === 'string' && /^\/(?!\/)/.test(route.query.redirect) ? route.query.redirect : '/'
    await router.replace(redirect)
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 409 && Array.isArray(error.response.data?.institutes)) {
      const choices = error.response.data.institutes as Array<{ name: string; slug: string; status: string }>
      schools.value = choices.map(school => ({ label: `${school.name} · ${school.status.toLowerCase()}`, value: school.slug }))
      errorMessage.value = 'This account belongs to more than one school. Choose which school to open.'
    } else {
      schools.value = []
      instituteSlug.value = ''
      errorMessage.value = apiErrorMessage(error, 'We could not sign you in. Check your details and try again.')
    }
  } finally { busy.value = false }
}
</script>

<template>
  <main class="grid min-h-screen bg-background md:grid-cols-[1.2fr_1fr]">
    <section class="m-auto w-full max-w-md px-6 py-10">
      <BrandMark class="mb-12" />
      <h1 class="text-3xl font-bold tracking-tight">
        Welcome back
      </h1>
      <p class="mt-2 text-sm text-muted-foreground">
        Sign in to continue to your school workspace.
      </p>
      <form
        class="mt-8 space-y-5"
        @submit.prevent="submit"
      >
        <FormField
          v-slot="{ id }"
          label="Email address"
        >
          <InputGroup>
            <InputGroupAddon><Mail /></InputGroupAddon><InputGroupInput
              :id="id"
              v-model="email"
              type="email"
              autocomplete="username"
              placeholder="you@school.com"
              required
            />
          </InputGroup>
        </FormField>
        <FormField
          v-slot="{ id }"
          label="Password"
        >
          <InputGroup>
            <InputGroupAddon><LockKeyhole /></InputGroupAddon><InputGroupInput
              :id="id"
              v-model="password"
              type="password"
              autocomplete="current-password"
              placeholder="Enter your password"
              required
            />
          </InputGroup>
        </FormField>
        <FormField
          v-if="schools.length"
          v-slot="{ id }"
          label="School"
        >
          <AppSelect
            :id="id"
            v-model="instituteSlug"
            placeholder="Select a school"
            :options="schools"
          />
        </FormField>
        <Alert
          v-if="errorMessage"
          variant="destructive"
        >
          <AlertDescription>{{ errorMessage }}</AlertDescription>
        </Alert>
        <Button
          type="submit"
          size="lg"
          class="w-full"
          :disabled="busy || (schools.length > 0 && !instituteSlug)"
        >
          <Spinner v-if="busy" /><LogIn v-else />Sign in
        </Button>
      </form>
      <p class="mt-6 text-center text-sm text-muted-foreground">
        New school to Campus? <RouterLink
          class="font-medium text-primary underline-offset-4 hover:underline"
          to="/register"
        >
          Register your school
        </RouterLink>
      </p>
    </section>
    <aside class="m-4 hidden flex-col justify-center rounded-2xl bg-accent p-10 md:flex lg:p-20">
      <span class="mb-8 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground"><GraduationCap class="size-6" /></span>
      <h2 class="text-4xl font-bold leading-tight tracking-tight lg:text-5xl">
        Less admin.<br>More learning.
      </h2>
      <p class="mt-4 max-w-sm leading-relaxed text-muted-foreground">
        Bring your school community and daily operations together in one secure workspace.
      </p>
    </aside>
  </main>
</template>

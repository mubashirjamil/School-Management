<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Save } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import ErrorState from '@/components/app/ErrorState.vue'
import PageHeader from '@/components/app/PageHeader.vue'
import PageSkeleton from '@/components/skeletons/PageSkeleton.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldContent, FieldDescription, FieldLabel, FieldSeparator } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { apiClient } from '@/lib/api'
import { apiErrorMessage } from '@/lib/errors'

type Settings = { registrationRequiresApproval: boolean; defaultTrialDays: number | string }
const form = reactive<Settings>({ registrationRequiresApproval: true, defaultTrialDays: 14 })
const loading = ref(true)
const saving = ref(false)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiClient.get<Settings>('/platform/settings')
    if (data) Object.assign(form, data)
  } catch {
    error.value = 'Could not load platform settings.'
  } finally {
    loading.value = false
  }
}
async function save() {
  saving.value = true
  try {
    const { data } = await apiClient.patch<Settings>('/platform/settings', { registrationRequiresApproval: form.registrationRequiresApproval, defaultTrialDays: Number(form.defaultTrialDays) })
    Object.assign(form, data)
    toast.success('Platform settings saved.')
  } catch (cause) {
    toast.error(apiErrorMessage(cause, 'Could not save platform settings.'))
  } finally {
    saving.value = false
  }
}
onMounted(load)
</script>

<template>
  <PageSkeleton
    v-if="loading"
    name="settings"
  />
  <div v-else>
    <PageHeader
      eyebrow="Universal admin"
      title="Platform settings"
      description="Control institute registration and default trials."
    />
    <ErrorState
      v-if="error"
      :message="error"
      @retry="load"
    />
    <form
      v-else
      @submit.prevent="save"
    >
      <Card class="max-w-3xl">
        <CardHeader>
          <CardTitle>Registration defaults</CardTitle><CardDescription>Applied to new institute registrations.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-5">
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel for="require-approval">
                Require platform approval
              </FieldLabel><FieldDescription>New schools stay pending until a platform administrator approves them.</FieldDescription>
            </FieldContent>
            <Switch
              id="require-approval"
              v-model="form.registrationRequiresApproval"
            />
          </Field>
          <FieldSeparator />
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel for="trial-days">
                Default trial length (days)
              </FieldLabel><FieldDescription>Used when a subscription plan has no trial period.</FieldDescription>
            </FieldContent>
            <Input
              id="trial-days"
              v-model="form.defaultTrialDays"
              class="w-24"
              required
              type="number"
              min="0"
              max="365"
            />
          </Field>
        </CardContent>
        <CardFooter>
          <Button
            type="submit"
            :disabled="saving"
          >
            <Spinner v-if="saving" /><Save v-else />Save settings
          </Button>
        </CardFooter>
      </Card>
    </form>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Save } from 'lucide-vue-next'
import { apiClient } from '@/lib/api'
type Settings = { registrationRequiresApproval: boolean; defaultTrialDays: number }
const form = reactive<Settings>({ registrationRequiresApproval: true, defaultTrialDays: 14 })
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')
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
  error.value = ''
  notice.value = ''
  try {
    const { data } = await apiClient.patch<Settings>('/platform/settings', form)
    Object.assign(form, data)
    notice.value = 'Platform settings saved.'
  } catch {
    error.value = 'Could not save platform settings.'
  } finally {
    saving.value = false
  }
}
onMounted(() => { void load() })
</script>

<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">
        UNIVERSAL ADMIN
      </p><h1>Platform settings</h1><p class="heading-sub">
        Control institute registration and default trials.
      </p>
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
    Loading settings…
  </div>
  <form
    v-else
    class="panel platform-settings-panel"
    @submit.prevent="save"
  >
    <div class="panel-head">
      <div><h2>Registration defaults</h2><p>Applied to new institute registrations.</p></div>
    </div>
    <label class="settings-toggle"><span><strong>Require platform approval</strong><small>New schools stay pending until a platform administrator approves them.</small></span><input
      v-model="form.registrationRequiresApproval"
      type="checkbox"
    ></label>
    <label class="settings-trial"><span><strong>Default trial length</strong><small>Used when a subscription plan has no trial period.</small></span><span><input
      v-model.number="form.defaultTrialDays"
      required
      type="number"
      min="0"
      max="365"
    > days</span></label>
    <button
      class="primary-btn"
      :disabled="saving"
    >
      <Save :size="15" />{{ saving ? 'Saving…' : 'Save settings' }}
    </button>
  </form>
</template>

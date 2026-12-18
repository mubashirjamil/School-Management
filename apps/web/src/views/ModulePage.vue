<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowRight, Construction, GraduationCap } from 'lucide-vue-next'
const route = useRoute()
const moduleName = computed(() => String(route.params.module ?? 'workspace').replace(/^./, s => s.toUpperCase()))
const descriptions: Record<string, string> = { Students: 'Manage admissions, student profiles, enrollment, and guardians.', Teachers: 'Organize teaching staff, assignments, and employee records.', Academics: 'Set up sessions, classes, sections, subjects, and timetables.', Attendance: 'Review daily attendance and follow up on absences.', Finance: 'Manage fee structures, collections, and school expenses.', Reports: 'Explore school performance and export operational reports.', Settings: 'Configure your school workspace and preferences.' }
</script>
<template>
  <div class="module-page">
    <div class="module-icon">
      <GraduationCap :size="23" />
    </div><p class="eyebrow">
      SCHOOL WORKSPACE
    </p><h1>{{ moduleName }}</h1><p>{{ descriptions[moduleName] ?? 'Manage your school workspace.' }}</p><div class="module-status">
      <Construction :size="17" /><span>This module is scheduled for a later implementation phase.</span>
    </div><button
      class="primary-btn"
      @click="$router.push('/')"
    >
      Back to dashboard <ArrowRight :size="16" />
    </button>
  </div>
</template>

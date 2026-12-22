<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowRight, Construction, GraduationCap } from 'lucide-vue-next'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const route = useRoute()
const moduleName = computed(() => String(route.params.module ?? 'workspace').replace(/^./, s => s.toUpperCase()))
const descriptions: Record<string, string> = { Students: 'Manage admissions, student profiles, enrollment, and guardians.', Teachers: 'Organize teaching staff, assignments, and employee records.', Academics: 'Set up sessions, classes, sections, subjects, and timetables.', Attendance: 'Review daily attendance and follow up on absences.', Finance: 'Manage fee structures, collections, and school expenses.', Reports: 'Explore school performance and export operational reports.', Settings: 'Configure your school workspace and preferences.' }
</script>

<template>
  <Card class="flex max-w-3xl flex-col items-start gap-4 p-8 sm:p-11">
    <span class="flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground"><GraduationCap class="size-6" /></span>
    <div class="space-y-1.5">
      <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        School workspace
      </p>
      <h1 class="text-2xl font-bold tracking-tight">
        {{ moduleName }}
      </h1>
      <p class="text-sm text-muted-foreground">
        {{ descriptions[moduleName] ?? 'Manage your school workspace.' }}
      </p>
    </div>
    <Alert class="w-auto">
      <Construction class="size-4" /><AlertDescription>This module is scheduled for a later implementation phase.</AlertDescription>
    </Alert>
    <Button as-child>
      <RouterLink to="/">
        Back to dashboard <ArrowRight />
      </RouterLink>
    </Button>
  </Card>
</template>

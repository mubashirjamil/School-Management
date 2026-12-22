<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Download, GraduationCap, Info, Plus, Users, Wallet } from 'lucide-vue-next'
import AppSelect from '@/components/app/AppSelect.vue'
import PageHeader from '@/components/app/PageHeader.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { initials } from '@/lib/format'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{ searchQuery?: string }>()
const auth = useAuthStore()
const greetingName = computed(() => auth.user?.fullName.split(' ')[0] ?? 'there')
const period = ref('This month')
const periods = ['This week', 'This month', 'This year'].map(value => ({ label: value, value }))
const today = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())
function downloadCalendar() {
  const text = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Campus//School Calendar//EN\r\nEND:VCALENDAR\r\n'
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'school-calendar.ics'
  anchor.click()
  URL.revokeObjectURL(url)
}
const metrics = [
  { title: 'Total students', value: '1,284', change: '+8.2%', positive: true, icon: GraduationCap },
  { title: 'Teaching staff', value: '86', change: '+4.1%', positive: true, icon: Users },
  { title: 'Fee collection', value: '$42,680', change: '+12.5%', positive: true, icon: Wallet },
  { title: 'Attendance rate', value: '94.8%', change: '-1.2%', positive: false, icon: CalendarDays },
]
const enrollment = [[45, 28], [60, 35], [54, 31], [72, 42], [62, 37], [80, 48], [66, 40], [74, 45], [88, 53], [68, 43], [52, 31], [40, 25]]
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const activities = [
  { name: 'James Mitchell', action: 'was enrolled in', subject: 'Grade 8 — Section A', time: '10 min ago' },
  { name: 'Emily Roberts', action: 'submitted fees for', subject: 'October · $450.00', time: '32 min ago' },
  { name: 'David Wilson', action: 'marked attendance for', subject: 'Grade 10 — Mathematics', time: '1 hour ago' },
  { name: 'Sophia Patel', action: 'published results for', subject: 'Midterm Examination', time: '2 hours ago' },
]
const events = [
  { day: 24, title: 'Parent–Teacher Conference', detail: '10:00 AM – 2:00 PM · Main Hall', tag: 'Meeting', variant: 'info' as const },
  { day: 26, title: 'Science Fair', detail: '9:00 AM – 1:00 PM · School Grounds', tag: 'Academic', variant: 'success' as const },
  { day: 28, title: 'Midterm Examinations', detail: 'All grades · Examination Hall', tag: 'Examination', variant: 'warning' as const },
]
const visibleActivities = computed(() => activities.filter(row => `${row.name} ${row.action} ${row.subject}`.toLowerCase().includes(props.searchQuery?.toLowerCase() ?? '')))
</script>

<template>
  <div>
    <PageHeader
      :eyebrow="`${today} · Sample overview`"
      :title="`Welcome, ${greetingName}`"
      description="Sample figures shown while live school data is being connected."
    >
      <template #actions>
        <AppSelect
          v-model="period"
          class="w-36"
          aria-label="Period"
          :options="periods"
        />
        <Button as-child>
          <RouterLink to="/students">
            <Plus />Add student
          </RouterLink>
        </Button>
      </template>
    </PageHeader>
    <Alert
      v-if="auth.user?.instituteStatus === 'PENDING'"
      class="mb-5"
    >
      <Info class="size-4" /><AlertTitle>Registration submitted</AlertTitle><AlertDescription>Your school workspace is waiting for platform approval.</AlertDescription>
    </Alert>
    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Card
        v-for="item in metrics"
        :key="item.title"
        class="space-y-2 p-5"
      >
        <div class="flex items-center justify-between">
          <p class="text-sm text-muted-foreground">
            {{ item.title }}
          </p>
          <component
            :is="item.icon"
            class="size-4 shrink-0 text-muted-foreground"
          />
        </div>
        <p class="font-heading text-2xl font-bold tracking-tight">
          {{ item.value }}
        </p>
        <p class="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <span
            class="inline-flex items-center gap-0.5 font-medium"
            :class="item.positive ? 'text-success' : 'text-warning'"
          ><component
            :is="item.positive ? ArrowUpRight : ArrowDownRight"
            class="size-3.5"
          />{{ item.change }}</span>vs last month
        </p>
      </Card>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-5">
      <Card class="lg:col-span-3">
        <CardHeader class="flex-row flex-wrap items-start justify-between gap-3">
          <div class="space-y-1.5">
            <CardTitle>Student enrollment</CardTitle><CardDescription>Enrollment overview throughout the year</CardDescription>
          </div>
          <Badge variant="outline">
            Sample data
          </Badge>
        </CardHeader>
        <CardContent>
          <div class="mb-4 flex gap-4 text-xs text-muted-foreground">
            <span class="flex items-center gap-1.5"><i class="size-2 rounded-full bg-primary" />New enrollments</span><span class="flex items-center gap-1.5"><i class="size-2 rounded-full bg-primary/25" />Graduations</span>
          </div>
          <div class="flex h-44 justify-between gap-2">
            <div
              v-for="([joined, left], index) in enrollment"
              :key="months[index]"
              class="flex flex-1 flex-col items-center gap-2"
            >
              <div class="flex w-full flex-1 items-end justify-center gap-0.5">
                <span
                  class="w-2.5 rounded-t bg-primary"
                  :style="{ height: `${joined}%` }"
                /><span
                  class="w-2.5 rounded-t bg-primary/25"
                  :style="{ height: `${left}%` }"
                />
              </div>
              <span class="text-xs text-muted-foreground">{{ months[index] }}</span>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card class="lg:col-span-2">
        <CardHeader><CardTitle>Attendance overview</CardTitle><CardDescription>Sample attendance figures</CardDescription></CardHeader>
        <CardContent class="space-y-5">
          <div
            class="mx-auto grid size-36 place-items-center rounded-full"
            style="background: conic-gradient(hsl(var(--primary)) 0 94.8%, hsl(var(--muted)) 94.8% 100%)"
          >
            <div class="grid size-28 place-content-center rounded-full bg-card text-center">
              <span class="font-heading text-2xl font-bold">94.8%</span><span class="text-xs text-muted-foreground">Present today</span>
            </div>
          </div>
          <dl class="flex justify-between border-y py-3 text-sm">
            <div
              v-for="[label, value] in [['Present', '1,218'], ['Absent', '42'], ['Late', '24']]"
              :key="label"
              class="flex gap-1.5"
            >
              <dt class="text-muted-foreground">
                {{ label }}
              </dt><dd class="font-medium">
                {{ value }}
              </dd>
            </div>
          </dl>
          <Button
            as-child
            variant="link"
            class="h-auto p-0"
          >
            <RouterLink to="/attendance">
              View attendance report <ArrowRight />
            </RouterLink>
          </Button>
        </CardContent>
      </Card>
      <Card class="lg:col-span-3">
        <CardHeader class="flex-row items-start justify-between gap-3">
          <div class="space-y-1.5">
            <CardTitle>Recent activity</CardTitle><CardDescription>Sample updates · illustrative only</CardDescription>
          </div>
          <Button
            as-child
            variant="link"
            class="h-auto p-0"
          >
            <RouterLink to="/reports">
              View all <ArrowRight />
            </RouterLink>
          </Button>
        </CardHeader>
        <CardContent class="divide-y">
          <div
            v-for="activity in visibleActivities"
            :key="activity.name"
            class="flex items-center gap-3 py-3"
          >
            <Avatar class="size-9">
              <AvatarFallback class="bg-accent text-xs font-semibold text-accent-foreground">
                {{ initials(activity.name) }}
              </AvatarFallback>
            </Avatar>
            <div class="min-w-0 flex-1 text-sm">
              <p><span class="font-medium">{{ activity.name }}</span> <span class="text-muted-foreground">{{ activity.action }}</span></p><p class="text-xs font-medium">
                {{ activity.subject }}
              </p>
            </div>
            <time class="shrink-0 text-xs text-muted-foreground">{{ activity.time }}</time>
          </div>
          <p
            v-if="!visibleActivities.length"
            class="py-8 text-center text-sm text-muted-foreground"
          >
            No recent activity matches your search.
          </p>
        </CardContent>
      </Card>
      <Card class="lg:col-span-2">
        <CardHeader><CardTitle>Upcoming events</CardTitle><CardDescription>Sample events · illustrative only</CardDescription></CardHeader>
        <CardContent class="space-y-4">
          <div
            v-for="event in events"
            :key="event.day"
            class="flex items-center gap-3"
          >
            <div class="grid h-11 w-10 shrink-0 place-content-center rounded-md bg-accent text-center leading-tight text-accent-foreground">
              <span class="text-sm font-bold">{{ event.day }}</span><span class="text-xs">Oct</span>
            </div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">
                {{ event.title }}
              </p><p class="truncate text-xs text-muted-foreground">
                {{ event.detail }}
              </p>
            </div>
            <Badge :variant="event.variant">
              {{ event.tag }}
            </Badge>
          </div>
          <Button
            variant="outline"
            class="w-full"
            @click="downloadCalendar"
          >
            <Download />Download blank calendar file
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

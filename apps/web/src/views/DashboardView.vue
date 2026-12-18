<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, Download, Ellipsis, GraduationCap, Plus, Users, Wallet } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
const props = defineProps<{ searchQuery?: string }>()
const auth = useAuthStore()
const greetingName = computed(() => auth.user?.fullName.split(' ')[0] ?? 'there')
const period = ref('This month')
const periodOpen = ref(false)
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
  { title: 'Total students', value: '1,284', change: '+8.2%', positive: true, note: 'vs last month', icon: GraduationCap, tone: 'violet', points: 'M2 25 C12 24 12 18 20 19 S30 11 38 14 S49 9 58 11 S69 5 78 8 S88 3 98 2' },
  { title: 'Teaching staff', value: '86', change: '+4.1%', positive: true, note: 'vs last month', icon: Users, tone: 'blue', points: 'M2 22 C12 22 16 18 22 20 S32 14 40 16 S48 9 58 12 S69 7 78 9 S90 3 98 4' },
  { title: 'Fee collection', value: '$42,680', change: '+12.5%', positive: true, note: 'vs last month', icon: Wallet, tone: 'green', points: 'M2 24 C12 21 15 23 23 17 S32 18 40 13 S49 14 58 9 S69 11 78 6 S90 4 98 2' },
  { title: 'Attendance rate', value: '94.8%', change: '-1.2%', positive: false, note: 'vs last month', icon: CalendarDays, tone: 'amber', points: 'M2 7 C10 9 16 5 24 11 S34 9 42 14 S50 12 60 15 S71 13 80 18 S90 16 98 20' },
]
const activities = [
  { initials: 'JM', name: 'James Mitchell', action: 'was enrolled in', subject: 'Grade 8 — Section A', time: '10 min ago', tone: 'lavender' },
  { initials: 'ER', name: 'Emily Roberts', action: 'submitted fees for', subject: 'October · $450.00', time: '32 min ago', tone: 'peach' },
  { initials: 'DW', name: 'David Wilson', action: 'marked attendance for', subject: 'Grade 10 — Mathematics', time: '1 hour ago', tone: 'mint' },
  { initials: 'SP', name: 'Sophia Patel', action: 'published results for', subject: 'Midterm Examination', time: '2 hours ago', tone: 'blue-tint' },
]
const visibleActivities = computed(() => activities.filter(row => `${row.name} ${row.action} ${row.subject}`.toLowerCase().includes(props.searchQuery?.toLowerCase() ?? '')))
</script>

<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">
        {{ today }} · SAMPLE OVERVIEW
      </p><h1>Good morning, {{ greetingName }} <span>✦</span></h1><p class="heading-sub">
        Sample figures shown while live school data is being connected.
      </p>
    </div><div class="heading-actions">
      <div class="period-wrap">
        <button
          class="secondary-btn"
          @click="periodOpen = !periodOpen"
        >
          <CalendarDays :size="16" />{{ period }}<ChevronDown :size="15" />
        </button><div
          v-if="periodOpen"
          class="period-menu"
        >
          <button
            v-for="choice in ['This week','This month','This year']"
            :key="choice"
            @click="period = choice; periodOpen = false"
          >
            {{ choice }}
          </button>
        </div>
      </div><button
        class="primary-btn"
        @click="$router.push('/students')"
      >
        <Plus :size="17" /> Add student
      </button>
    </div>
  </div>
  <div
    v-if="auth.user?.instituteStatus === 'PENDING'"
    class="approval-banner"
    role="status"
  >
    <strong>Registration submitted</strong><span>Your school workspace is waiting for platform approval.</span>
  </div>
  <div class="metric-grid">
    <article
      v-for="item in metrics"
      :key="item.title"
      class="metric-card"
    >
      <div class="metric-top">
        <div
          class="metric-icon"
          :class="item.tone"
        >
          <component
            :is="item.icon"
            :size="18"
          />
        </div><span
          class="icon-btn metric-more"
          aria-hidden="true"
        ><Ellipsis :size="19" /></span>
      </div><p class="metric-title">
        {{ item.title }}
      </p><div class="metric-bottom">
        <div>
          <strong class="metric-value">{{ item.value }}</strong><div
            class="metric-change"
            :class="item.positive ? 'up' : 'down'"
          >
            <component
              :is="item.positive ? ArrowUpRight : ArrowDownRight"
              :size="14"
            /><b>{{ item.change }}</b><span>{{ item.note }}</span>
          </div>
        </div><svg
          class="sparkline"
          viewBox="0 0 100 28"
          preserveAspectRatio="none"
        ><path
          :d="item.points"
          fill="none"
          :class="`line-${item.tone}`"
          stroke-width="2.2"
          stroke-linecap="round"
        /></svg>
      </div>
    </article>
  </div>
  <div class="dashboard-grid">
    <section class="panel enrollment-panel">
      <div class="panel-head">
        <div><h2>Student enrollment</h2><p>Enrollment overview throughout the year</p></div><button class="select-btn">
          2024 <ChevronDown :size="14" />
        </button>
      </div><div class="chart-legend">
        <span><i class="legend-dot violet-dot" />New enrollments</span><span><i class="legend-dot slate-dot" />Graduations</span>
      </div><div class="chart-wrap">
        <div class="y-axis">
          <span>200</span><span>150</span><span>100</span><span>50</span><span>0</span>
        </div><div class="chart-main">
          <div class="chart-lines">
            <i
              v-for="n in 5"
              :key="n"
            />
          </div><div class="bar-chart">
            <div
              v-for="(month, index) in ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']"
              :key="month"
              class="bar-group"
            >
              <div class="bars">
                <span
                  class="bar enroll"
                  :style="{ height: `${[45,60,54,72,62,80,66,74,88,68,52,40][index]}%` }"
                /><span
                  class="bar grad"
                  :style="{ height: `${[28,35,31,42,37,48,40,45,53,43,31,25][index]}%` }"
                />
              </div><small>{{ month }}</small>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section class="panel attendance-panel">
      <div class="panel-head">
        <div><h2>Attendance overview</h2><p>Sample attendance figures</p></div><span
          class="icon-btn"
          aria-hidden="true"
        ><Ellipsis :size="19" /></span>
      </div><div class="attendance-visual">
        <div class="donut">
          <div class="donut-center">
            <strong>94.8%</strong><span>Present today</span>
          </div>
        </div>
      </div><div class="attendance-stats">
        <div><i class="legend-dot violet-dot" /><span>Present</span><b>1,218</b></div><div><i class="legend-dot pale-dot" /><span>Absent</span><b>42</b></div><div><i class="legend-dot amber-dot" /><span>Late</span><b>24</b></div>
      </div><button
        class="text-link"
        @click="$router.push('/attendance')"
      >
        View attendance report <ArrowRight :size="15" />
      </button>
    </section>
    <section class="panel activity-panel">
      <div class="panel-head">
        <div><h2>Recent activity</h2><p>Latest updates from your school</p></div><button
          class="text-link"
          @click="$router.push('/reports')"
        >
          View all <ArrowRight :size="15" />
        </button>
      </div><div class="activity-list">
        <div
          v-for="activity in visibleActivities"
          :key="activity.name"
          class="activity-row"
        >
          <div
            class="activity-avatar"
            :class="activity.tone"
          >
            {{ activity.initials }}
          </div><div class="activity-copy">
            <p><strong>{{ activity.name }}</strong> {{ activity.action }}</p><b>{{ activity.subject }}</b>
          </div><time>{{ activity.time }}</time>
        </div><div
          v-if="!visibleActivities.length"
          class="empty-state"
        >
          No recent activity matches your search.
        </div>
      </div>
    </section>
    <section class="panel events-panel">
      <div class="panel-head">
        <div><h2>Upcoming events</h2><p>Sample events · illustrative only</p></div><button
          class="text-link"
          @click="$router.push('/academics')"
        >
          Full calendar <ArrowRight :size="15" />
        </button>
      </div><div class="event-list">
        <article class="event-row">
          <div class="event-date indigo-date">
            <b>24</b><small>OCT</small>
          </div><div class="event-info">
            <strong>Parent–Teacher Conference</strong><span>10:00 AM – 2:00 PM · Main Hall</span>
          </div><span class="event-tag conference">Meeting</span>
        </article><article class="event-row">
          <div class="event-date green-date">
            <b>26</b><small>OCT</small>
          </div><div class="event-info">
            <strong>Science Fair</strong><span>9:00 AM – 1:00 PM · School Grounds</span>
          </div><span class="event-tag academic">Academic</span>
        </article><article class="event-row">
          <div class="event-date orange-date">
            <b>28</b><small>OCT</small>
          </div><div class="event-info">
            <strong>Midterm Examinations</strong><span>All grades · Examination Hall</span>
          </div><span class="event-tag exam">Examination</span>
        </article>
      </div><button
        class="download-link"
        @click="downloadCalendar"
      >
        <Download :size="15" /> Download blank calendar file
      </button>
    </section>
  </div>
</template>

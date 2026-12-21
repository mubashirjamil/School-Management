<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bell, BookOpen, Building2, CalendarDays, ChartNoAxesCombined, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, CreditCard, GraduationCap, LayoutDashboard, Menu, Search, ScrollText, Settings, Users, Wallet, X } from 'lucide-vue-next'
import { useAuthStore } from './stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const collapsed = ref(false)
const mobileOpen = ref(false)
const search = ref('')
const notificationsOpen = ref(false)
const schoolNavGroups = [
  { label: 'OVERVIEW', links: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard }] },
  { label: 'ACADEMIC', links: [{ label: 'Students', to: '/students', icon: GraduationCap }, { label: 'Teachers', to: '/teachers', icon: Users }, { label: 'Academics', to: '/academics', icon: BookOpen }, { label: 'Attendance', to: '/attendance', icon: CalendarDays }] },
  { label: 'MANAGEMENT', links: [{ label: 'Finance', to: '/finance', icon: Wallet }, { label: 'Reports', to: '/reports', icon: ChartNoAxesCombined }] },
]
const navGroups = computed(() => auth.user?.isPlatformAdmin
  ? [{ label: 'PLATFORM', links: [{ label: 'Institutes', to: '/platform/institutes', icon: Building2 }, { label: 'Plans', to: '/platform/plans', icon: CreditCard }, { label: 'Subscriptions', to: '/platform/subscriptions', icon: Wallet }, { label: 'Settings', to: '/platform/settings', icon: Settings }, { label: 'Audit history', to: '/platform/audit-logs', icon: ScrollText }] }, ...schoolNavGroups]
  : schoolNavGroups)
const title = computed(() => String(route.meta.title ?? route.params.module ?? 'Workspace').replace(/^./, s => s.toUpperCase()))
function navigate(to: string) { router.push(to); mobileOpen.value = false }
async function logout() { await auth.logout(); await router.push('/login') }
</script>

<template>
  <div
    v-if="!route.meta.publicPage"
    class="app-frame"
  >
    <div
      v-if="mobileOpen"
      class="mobile-scrim"
      @click="mobileOpen = false"
    />
    <aside
      class="sidebar"
      :class="{ compact: collapsed, 'mobile-open': mobileOpen }"
    >
      <div class="brand-row">
        <div class="brand-mark">
          <GraduationCap :size="19" />
        </div><span
          v-if="!collapsed"
          class="brand-name"
        >campus<span class="brand-dot">.</span></span><button
          class="icon-btn collapse-btn"
          aria-label="Collapse sidebar"
          @click="collapsed = !collapsed"
        >
          <ChevronLeft
            v-if="!collapsed"
            :size="17"
          /><ChevronRight
            v-else
            :size="17"
          />
        </button><button
          class="icon-btn mobile-close"
          aria-label="Close menu"
          @click="mobileOpen = false"
        >
          <X :size="18" />
        </button>
      </div>
      <div class="school-switch">
        <div class="school-avatar">
          {{ auth.user?.instituteSlug?.charAt(0).toUpperCase() ?? 'P' }}
        </div><span
          v-if="!collapsed"
          class="school-copy"
        ><strong>{{ auth.user?.instituteSlug ?? 'Platform workspace' }}</strong><small>{{ auth.user?.instituteStatus === 'PENDING' ? 'Pending approval' : 'School workspace' }}</small></span><ChevronDown
          v-if="!collapsed"
          class="muted-icon"
          :size="15"
        />
      </div>
      <nav class="side-nav">
        <div
          v-for="group in navGroups"
          :key="group.label"
          class="nav-group"
        >
          <p
            v-if="!collapsed"
            class="nav-label"
          >
            {{ group.label }}
          </p><button
            v-for="item in group.links"
            :key="item.to"
            class="nav-link"
            :class="{ active: route.path === item.to }"
            :title="collapsed ? item.label : undefined"
            @click="navigate(item.to)"
          >
            <component
              :is="item.icon"
              :size="18"
              :stroke-width="1.8"
            /><span v-if="!collapsed">{{ item.label }}</span>
          </button>
        </div>
      </nav>
      <div class="sidebar-bottom">
        <button
          class="nav-link"
          :class="{ active: route.path === '/settings' }"
          @click="navigate('/settings')"
        >
          <Settings :size="18" /><span v-if="!collapsed">Settings</span>
        </button><button
          class="help-card"
          @click="navigate('/settings')"
        >
          <CircleHelp :size="17" /><span v-if="!collapsed">Help & support</span><ChevronRight
            v-if="!collapsed"
            :size="15"
            class="help-chevron"
          />
        </button><button
          class="profile-row"
          aria-label="Sign out"
          @click="logout"
        >
          <div class="profile-avatar">
            {{ auth.user?.fullName.split(' ').map(part => part[0]).slice(0, 2).join('') }}
          </div><div
            v-if="!collapsed"
            class="profile-copy"
          >
            <strong>{{ auth.user?.fullName }}</strong><small>{{ auth.user?.instituteSlug ?? 'Platform administrator' }} · Sign out</small>
          </div><ChevronDown
            v-if="!collapsed"
            class="muted-icon"
            :size="15"
          />
        </button>
      </div>
    </aside>
    <main class="main-area">
      <header class="topbar">
        <div class="topbar-left">
          <button
            class="icon-btn menu-btn"
            aria-label="Open menu"
            @click="mobileOpen = true"
          >
            <Menu :size="19" />
          </button><div class="breadcrumbs">
            <span>Workspace</span><ChevronRight :size="14" /><strong>{{ title }}</strong>
          </div>
        </div><div class="topbar-actions">
          <label class="search-box"><Search :size="16" /><input
            v-model="search"
            placeholder="Search activity..."
            aria-label="Search recent activity"
          ><kbd>⌘ K</kbd></label><div class="notification-wrap">
            <button
              class="icon-btn notification-btn"
              aria-label="Notifications"
              :aria-expanded="notificationsOpen"
              @click="notificationsOpen = !notificationsOpen"
            >
              <Bell :size="19" /><i />
            </button><div
              v-if="notificationsOpen"
              class="notification-popover"
            >
              <strong>Notifications</strong><p>You’re all caught up.</p>
            </div>
          </div><div class="top-divider" /><div class="top-profile">
            <div class="profile-avatar small">
              {{ auth.user?.fullName.split(' ').map(part => part[0]).slice(0, 2).join('') }}
            </div><ChevronDown
              class="muted-icon"
              :size="15"
            />
          </div>
        </div>
      </header><section class="page-content">
        <router-view :search-query="search" />
      </section>
    </main>
  </div><router-view v-else />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { BookOpen, Building2, CalendarDays, ChartNoAxesCombined, CreditCard, GraduationCap, LayoutDashboard, ScrollText, Settings, SlidersHorizontal, Users, Wallet } from 'lucide-vue-next'
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSkeleton, SidebarRail, useSidebar } from '@/components/ui/sidebar'
import { useAuthStore } from '@/stores/auth'
import UserMenu from './UserMenu.vue'

const props = defineProps<{ currentPath: string }>()
const auth = useAuthStore()
const { setOpenMobile } = useSidebar()

const schoolGroups = [
  { label: 'Overview', links: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard }] },
  { label: 'Academic', links: [{ label: 'Students', to: '/students', icon: GraduationCap }, { label: 'Teachers', to: '/teachers', icon: Users }, { label: 'Academics', to: '/academics', icon: BookOpen }, { label: 'Attendance', to: '/attendance', icon: CalendarDays }] },
  { label: 'Management', links: [{ label: 'Finance', to: '/finance', icon: Wallet }, { label: 'Reports', to: '/reports', icon: ChartNoAxesCombined }, { label: 'Settings', to: '/settings', icon: Settings }] },
]
const platformGroup = { label: 'Platform', links: [{ label: 'Institutes', to: '/platform/institutes', icon: Building2 }, { label: 'Plans', to: '/platform/plans', icon: CreditCard }, { label: 'Subscriptions', to: '/platform/subscriptions', icon: Wallet }, { label: 'Platform settings', to: '/platform/settings', icon: SlidersHorizontal }, { label: 'Audit history', to: '/platform/audit-logs', icon: ScrollText }] }
const groups = computed(() => auth.user?.isPlatformAdmin ? [platformGroup, ...schoolGroups] : schoolGroups)
function isActive(to: string) { return props.currentPath === to || (to !== '/' && props.currentPath.startsWith(`${to}/`)) }
</script>

<template>
  <Sidebar collapsible="icon">
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            as-child
          >
            <RouterLink
              to="/"
              @click="setOpenMobile(false)"
            >
              <span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><GraduationCap class="size-4" /></span>
              <span class="grid flex-1 leading-tight">
                <span class="truncate font-heading text-base font-extrabold text-foreground">campus<span class="text-primary">.</span></span>
                <span class="truncate text-xs text-muted-foreground">{{ auth.user?.instituteSlug ?? 'Platform workspace' }}{{ auth.user?.instituteStatus === 'PENDING' ? ' · Pending approval' : '' }}</span>
              </span>
            </RouterLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
    <SidebarContent class="scrollbar-thin">
      <SidebarGroup v-if="!auth.user">
        <SidebarMenu>
          <SidebarMenuItem
            v-for="index in 8"
            :key="index"
          >
            <SidebarMenuSkeleton show-icon />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
      <template v-else>
        <SidebarGroup
          v-for="group in groups"
          :key="group.label"
        >
          <SidebarGroupLabel>{{ group.label }}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem
                v-for="item in group.links"
                :key="item.to"
              >
                <SidebarMenuButton
                  as-child
                  :is-active="isActive(item.to)"
                  :tooltip="item.label"
                >
                  <RouterLink
                    :to="item.to"
                    :aria-current="isActive(item.to) ? 'page' : undefined"
                    @click="setOpenMobile(false)"
                  >
                    <component :is="item.icon" /><span>{{ item.label }}</span>
                  </RouterLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </template>
    </SidebarContent>
    <SidebarFooter>
      <UserMenu />
    </SidebarFooter>
    <SidebarRail />
  </Sidebar>
</template>

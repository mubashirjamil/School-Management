<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ChevronsUpDown, LogOut } from 'lucide-vue-next'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSkeleton, useSidebar } from '@/components/ui/sidebar'
import { initials } from '@/lib/format'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const { isMobile } = useSidebar()
async function logout() {
  try { await auth.logout() }
  finally { await router.push('/login') }
}
</script>

<template>
  <SidebarMenu>
    <SidebarMenuItem>
      <SidebarMenuSkeleton
        v-if="!auth.user"
        show-icon
      />
      <DropdownMenu v-else>
        <DropdownMenuTrigger as-child>
          <SidebarMenuButton
            size="lg"
            aria-label="Account menu"
          >
            <Avatar class="size-8">
              <AvatarFallback class="bg-accent text-xs font-semibold text-accent-foreground">
                {{ initials(auth.user.fullName) }}
              </AvatarFallback>
            </Avatar>
            <span class="grid flex-1 text-left leading-tight">
              <span class="truncate text-sm font-semibold text-foreground">{{ auth.user.fullName }}</span>
              <span class="truncate text-xs text-muted-foreground">{{ auth.user.isPlatformAdmin ? 'Platform administrator' : auth.user.email }}</span>
            </span>
            <ChevronsUpDown class="ml-auto" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          class="w-56"
          :side="isMobile ? 'top' : 'right'"
          align="end"
        >
          <DropdownMenuLabel class="truncate font-normal text-muted-foreground">
            {{ auth.user.email }}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem @select="logout">
            <LogOut />Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  </SidebarMenu>
</template>

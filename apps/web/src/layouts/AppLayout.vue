<script setup lang="ts">
import { computed, ref } from 'vue'
import type { RouteLocationNormalized } from 'vue-router'
import { Bell } from 'lucide-vue-next'
import SearchInput from '@/components/app/SearchInput.vue'
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { useAuthStore } from '@/stores/auth'
import AppSidebar from './AppSidebar.vue'

const props = defineProps<{ target: RouteLocationNormalized }>()
const auth = useAuthStore()
const search = ref('')
const title = computed(() => {
  const module = props.target.params.module
  return typeof module === 'string' ? module.replace(/^./, letter => letter.toUpperCase()) : props.target.meta.title
})
// Only the school dashboard has something to search from the top bar today.
const canSearch = computed(() => props.target.name === 'dashboard' && auth.user && !auth.user.isPlatformAdmin)
</script>

<template>
  <SidebarProvider>
    <AppSidebar :current-path="target.path" />
    <SidebarInset class="min-w-0 bg-canvas">
      <header class="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur sm:px-6">
        <SidebarTrigger class="-ml-1" />
        <Separator
          orientation="vertical"
          class="h-5"
        />
        <Breadcrumb class="min-w-0 flex-1">
          <BreadcrumbList class="flex-nowrap">
            <BreadcrumbItem class="hidden sm:inline-flex">
              Workspace
            </BreadcrumbItem>
            <BreadcrumbSeparator class="hidden sm:block" />
            <BreadcrumbItem><BreadcrumbPage>{{ title }}</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <SearchInput
          v-if="canSearch"
          v-model="search"
          class="hidden w-56 md:flex"
          placeholder="Search activity…"
          aria-label="Search recent activity"
        />
        <Popover>
          <PopoverTrigger as-child>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Notifications"
            >
              <Bell />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            class="w-64"
          >
            <p class="text-sm font-semibold">
              Notifications
            </p>
            <p class="mt-1 text-sm text-muted-foreground">
              You’re all caught up.
            </p>
          </PopoverContent>
        </Popover>
      </header>
      <div class="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
        <slot :search="search" />
      </div>
    </SidebarInset>
  </SidebarProvider>
</template>

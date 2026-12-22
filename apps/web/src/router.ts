import { shallowRef } from 'vue'
import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'
import { toast } from 'vue-sonner'
import type { SkeletonName } from './components/skeletons'
import { useAuthStore } from './stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    title: string
    /** Which page skeleton to show while the page's code and data load. */
    skeleton: SkeletonName
    publicPage?: boolean
    platformAdminOnly?: boolean
  }
}

/** The page being opened, while its code is still downloading. App.vue shows that page's skeleton. */
export const pendingRoute = shallowRef<RouteLocationNormalized | null>(null)

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('./views/LoginView.vue'), meta: { publicPage: true, title: 'Sign in', skeleton: 'login' } },
    { path: '/register', name: 'register', component: () => import('./views/RegisterView.vue'), meta: { publicPage: true, title: 'Register school', skeleton: 'register' } },
    { path: '/', name: 'dashboard', component: () => import('./views/DashboardHomeView.vue'), meta: { title: 'Dashboard', skeleton: 'dashboard' } },
    { path: '/platform/settings', name: 'platform-settings', component: () => import('./views/PlatformSettingsView.vue'), meta: { title: 'Platform settings', platformAdminOnly: true, skeleton: 'settings' } },
    { path: '/platform/audit-logs', name: 'platform-audit-logs', component: () => import('./views/PlatformAuditView.vue'), meta: { title: 'Audit history', platformAdminOnly: true, skeleton: 'audit' } },
    { path: '/platform/subscriptions', name: 'platform-subscriptions', component: () => import('./views/PlatformSubscriptionsView.vue'), meta: { title: 'Subscriptions', platformAdminOnly: true, skeleton: 'subscriptions' } },
    { path: '/platform/plans', name: 'platform-plans', component: () => import('./views/PlatformPlansView.vue'), meta: { title: 'Plans', platformAdminOnly: true, skeleton: 'plans' } },
    { path: '/platform/institutes', name: 'platform-institutes', component: () => import('./views/PlatformInstitutesView.vue'), meta: { title: 'Institutes', platformAdminOnly: true, skeleton: 'institutes' } },
    { path: '/platform/institutes/:instituteId', name: 'platform-institute-detail', component: () => import('./views/PlatformInstituteDetailView.vue'), meta: { title: 'Institute details', platformAdminOnly: true, skeleton: 'institute-detail' } },
    { path: '/:module(students|teachers|academics|attendance|finance|reports|settings)', name: 'module', component: () => import('./views/ModulePage.vue'), meta: { title: 'Workspace', skeleton: 'module' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to, from) => {
  if (to.path !== from.path || !from.matched.length) pendingRoute.value = to
  if (to.meta.publicPage) return true
  const auth = useAuthStore()
  await auth.restoreSession()
  if (!auth.authenticated) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.meta.platformAdminOnly && !auth.user?.isPlatformAdmin) return { name: 'dashboard' }
  return true
})
router.afterEach(() => { pendingRoute.value = null })
router.onError((error) => {
  pendingRoute.value = null
  console.error(error)
  // Usually the connection dropped, or a new version was deployed and the old page file is gone.
  toast.error('This page could not be opened.', { action: { label: 'Reload', onClick: () => window.location.reload() } })
})

export default router

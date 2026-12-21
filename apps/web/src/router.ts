import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from './views/DashboardHomeView.vue'
import ModulePage from './views/ModulePage.vue'
import LoginView from './views/LoginView.vue'
import RegisterView from './views/RegisterView.vue'
import PlatformInstitutesView from './views/PlatformInstitutesView.vue'
import PlatformInstituteDetailView from './views/PlatformInstituteDetailView.vue'
import PlatformPlansView from './views/PlatformPlansView.vue'
import PlatformSettingsView from './views/PlatformSettingsView.vue'
import PlatformAuditView from './views/PlatformAuditView.vue'
import PlatformSubscriptionsView from './views/PlatformSubscriptionsView.vue'
import { useAuthStore } from './stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: LoginView, meta: { publicPage: true, title: 'Sign in' } },
    { path: '/register', name: 'register', component: RegisterView, meta: { publicPage: true, title: 'Register school' } },
    { path: '/', name: 'dashboard', component: Dashboard, meta: { title: 'Dashboard' } },
    { path: '/platform/settings', name: 'platform-settings', component: PlatformSettingsView, meta: { title: 'Platform settings', platformAdminOnly: true } },
    { path: '/platform/audit-logs', name: 'platform-audit-logs', component: PlatformAuditView, meta: { title: 'Audit history', platformAdminOnly: true } },
    { path: '/platform/subscriptions', name: 'platform-subscriptions', component: PlatformSubscriptionsView, meta: { title: 'Subscriptions', platformAdminOnly: true } },
    { path: '/platform/plans', name: 'platform-plans', component: PlatformPlansView, meta: { title: 'Plans', platformAdminOnly: true } },
    { path: '/platform/institutes', name: 'platform-institutes', component: PlatformInstitutesView, meta: { title: 'Institutes', platformAdminOnly: true } },
    { path: '/platform/institutes/:instituteId', name: 'platform-institute-detail', component: PlatformInstituteDetailView, meta: { title: 'Institute details', platformAdminOnly: true } },
    { path: '/:module(students|teachers|academics|attendance|finance|reports|settings)', name: 'module', component: ModulePage, meta: { title: 'Workspace' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  if (to.meta.publicPage) return true
  const auth = useAuthStore()
  await auth.restoreSession()
  if (!auth.authenticated) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.meta.platformAdminOnly && !auth.user?.isPlatformAdmin) return { name: 'dashboard' }
  return true
})

export default router

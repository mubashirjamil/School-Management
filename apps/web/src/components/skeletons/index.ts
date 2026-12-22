import type { Component } from 'vue'
import AuditSkeleton from './AuditSkeleton.vue'
import DashboardSkeleton from './DashboardSkeleton.vue'
import InstituteDetailSkeleton from './InstituteDetailSkeleton.vue'
import InstitutesSkeleton from './InstitutesSkeleton.vue'
import LoginSkeleton from './LoginSkeleton.vue'
import ModuleSkeleton from './ModuleSkeleton.vue'
import PlansSkeleton from './PlansSkeleton.vue'
import PlatformDashboardSkeleton from './PlatformDashboardSkeleton.vue'
import RegisterSkeleton from './RegisterSkeleton.vue'
import SettingsSkeleton from './SettingsSkeleton.vue'
import SubscriptionsSkeleton from './SubscriptionsSkeleton.vue'

/** One skeleton per page. Add a page's skeleton here, then name it in the route's `meta.skeleton`. */
export const skeletons = {
  audit: AuditSkeleton,
  dashboard: DashboardSkeleton,
  'institute-detail': InstituteDetailSkeleton,
  institutes: InstitutesSkeleton,
  login: LoginSkeleton,
  module: ModuleSkeleton,
  plans: PlansSkeleton,
  'platform-dashboard': PlatformDashboardSkeleton,
  register: RegisterSkeleton,
  settings: SettingsSkeleton,
  subscriptions: SubscriptionsSkeleton,
} satisfies Record<string, Component>

export type SkeletonName = keyof typeof skeletons

import {
  Activity,
  BookOpenCheck,
  CalendarCheck2,
  ChartNoAxesCombined,
  GraduationCap,
  LayoutDashboard,
  type LucideIcon,
  WalletCards,
  Bell,
  Shield,
  Settings2,
  BookOpen,
  UsersRound,
} from 'lucide-react'
import type { FeatureManifestEntry, RoleCode } from '@/features/demo-access/types'

export type NavigationItem = {
  code: string
  label: string
  path: string
  icon: LucideIcon
  tone: 'mint' | 'lilac' | 'peach'
}

const displayConfig: readonly Omit<NavigationItem, 'label' | 'path'>[] = [
  { code: 'overview', icon: LayoutDashboard, tone: 'mint' },
  { code: 'academics', icon: GraduationCap, tone: 'lilac' },
  { code: 'attendance', icon: CalendarCheck2, tone: 'mint' },
  { code: 'exams', icon: BookOpenCheck, tone: 'peach' },
  { code: 'fees', icon: WalletCards, tone: 'peach' },
  { code: 'reports', icon: ChartNoAxesCombined, tone: 'lilac' },
  { code: 'activity', icon: Activity, tone: 'mint' },
  { code: 'syllabus', icon: BookOpen, tone: 'lilac' },
  { code: 'parent', icon: UsersRound, tone: 'peach' },
  { code: 'notifications', icon: Bell, tone: 'peach' },
  { code: 'platform', icon: Shield, tone: 'lilac' },
  { code: 'settings', icon: Settings2, tone: 'mint' },
]

const mobilePriority: Record<RoleCode, readonly string[]> = {
  PlatformAdmin: [],
  Principal: ['overview', 'attendance', 'fees', 'academics', 'exams', 'reports', 'activity'],
  Teacher: ['attendance', 'exams', 'syllabus', 'activity', 'overview', 'academics'],
  Student: ['syllabus', 'exams', 'attendance', 'fees', 'overview', 'academics'],
  Parent: ['parent', 'exams', 'attendance', 'fees', 'overview'],
  Accountant: ['fees', 'overview'],
}

export function getNavigationItems(
  manifest: readonly FeatureManifestEntry[],
  layout: 'desktop' | 'mobile',
  roleCode?: RoleCode,
): NavigationItem[] {
  const items = displayConfig.flatMap((config) => {
    const feature = manifest.find((item) => item.code === config.code)
    const layoutEnabled =
      layout === 'desktop' ? feature?.enabledOnDesktop : feature?.enabledOnMobile
    return feature && layoutEnabled
      ? [{ ...config, code: feature.code, label: feature.label, path: feature.path }]
      : []
  })
  if (layout === 'desktop' || !roleCode) return items
  const order = mobilePriority[roleCode]
  return items
    .filter((item) => order.includes(item.code))
    .sort((first, second) => order.indexOf(first.code) - order.indexOf(second.code))
}

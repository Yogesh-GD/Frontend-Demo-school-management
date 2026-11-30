import { lazy, Suspense } from 'react'

const RoleDashboardPage = lazy(() =>
  import('./phase-two-pages').then((module) => ({ default: module.RoleDashboardPage })),
)

export function DashboardPage() {
  return (
    <Suspense fallback={<p className="phase-page">Loading your overview…</p>}>
      <RoleDashboardPage />
    </Suspense>
  )
}

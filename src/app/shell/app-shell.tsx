import { Outlet } from 'react-router-dom'
import { AppSidebar } from '@/app/shell/app-sidebar'
import { MobileNavigation } from '@/app/shell/mobile-navigation'
import { Topbar } from '@/app/shell/topbar'
import { useLayoutStore } from '@/stores/layout-store'
import { useBootstrap } from '@/features/demo-access/hooks'
import { useTenantTheme } from '@/shared/auth/use-tenant-theme'

export function AppShell() {
  const collapsed = useLayoutStore((state) => state.sidebarCollapsed)
  const { data } = useBootstrap()
  useTenantTheme(data?.branding?.theme)

  return (
    <div className={`app-frame${collapsed ? ' app-frame--collapsed' : ''}`}>
      <AppSidebar />
      <div className="app-main">
        <Topbar />
        <main id="main-content" className="page-container">
          <Outlet />
        </main>
      </div>
      <MobileNavigation />
    </div>
  )
}

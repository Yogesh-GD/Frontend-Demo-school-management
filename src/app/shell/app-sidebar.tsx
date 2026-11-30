import { ChevronLeft, Command, Settings2 } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { getNavigationItems } from '@/app/shell/navigation'
import { useBootstrap } from '@/features/demo-access/hooks'
import { useLayoutStore } from '@/stores/layout-store'

export function AppSidebar() {
  const collapsed = useLayoutStore((state) => state.sidebarCollapsed)
  const toggleSidebar = useLayoutStore((state) => state.toggleSidebar)
  const { data } = useBootstrap()
  const items = getNavigationItems(data?.featureManifest ?? [], 'desktop', data?.role.code)
  const primaryItems = items.filter(
    (item) => !['activity', 'notifications', 'settings'].includes(item.code),
  )
  const secondaryItems = items.filter((item) => ['activity', 'notifications'].includes(item.code))
  const tenantName = data?.tenant?.name ?? 'Platform workspace'
  const tenantInitial = data?.tenant?.name[0] ?? 'P'

  return (
    <aside className="sidebar" aria-label="School workspace">
      <NavLink to="/app" className="brand-lockup" aria-label="Schoolhouse home">
        <span className="brand-mark">
          <Command size={19} strokeWidth={2.2} />
        </span>
        <span className="brand-copy">
          <strong>schoolhouse</strong>
          <small>LEARNING, IN SYNC</small>
        </span>
      </NavLink>

      <div className="school-switcher">
        <span className="school-avatar">{tenantInitial}</span>
        <span className="school-copy">
          <strong>{tenantName}</strong>
          <small>{data?.role.name ?? 'Demo workspace'}</small>
        </span>
      </div>

      <nav className="nav-groups" aria-label="Main navigation">
        <p className="nav-label">WORKSPACE</p>
        {primaryItems.map(({ code, label, path, icon: Icon }) => (
          <NavLink
            key={code}
            to={path}
            end={path === '/app'}
            aria-label={collapsed ? label : undefined}
            title={collapsed ? label : undefined}
            className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
        {secondaryItems.length > 0 && <p className="nav-label nav-label--spaced">YOUR SCHOOL</p>}
        {secondaryItems.map(({ code, label, path, icon: Icon }) => (
          <NavLink
            key={code}
            to={path}
            aria-label={collapsed ? label : undefined}
            title={collapsed ? label : undefined}
            className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        {items
          .filter((item) => item.code === 'settings')
          .map(({ code, label, path }) => (
            <NavLink
              key={code}
              to={path}
              aria-label={collapsed ? label : undefined}
              title={collapsed ? label : undefined}
              className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}
            >
              <Settings2 size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        <div className="sidebar-user">
          <span className="user-avatar">{data?.user.initials ?? 'D'}</span>
          <span className="user-copy">
            <strong>{data?.user.fullName ?? 'Demo account'}</strong>
            <small>{data?.role.name ?? 'Demo role'}</small>
          </span>
          <button
            className="icon-button collapse-button"
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <ChevronLeft size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}

import { NavLink } from 'react-router-dom'
import { getNavigationItems } from '@/app/shell/navigation'
import { useBootstrap } from '@/features/demo-access/hooks'

export function MobileNavigation() {
  const { data } = useBootstrap()
  const items = getNavigationItems(data?.featureManifest ?? [], 'mobile', data?.role.code)
    .filter((item) => item.code !== 'settings' && item.code !== 'notifications')
    .slice(0, 4)
  if (items.length === 0) return null

  return (
    <nav
      className="mobile-navigation"
      aria-label="Primary navigation"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map(({ code, label, path, icon: Icon }) => (
        <NavLink
          key={code}
          to={path}
          end={path === '/app'}
          className={({ isActive }) =>
            `mobile-nav-link${isActive ? ' mobile-nav-link--active' : ''}`
          }
        >
          <Icon size={19} strokeWidth={1.9} />
          <span>{label === 'Overview' ? 'Home' : label.split(' ')[0]}</span>
        </NavLink>
      ))}
    </nav>
  )
}

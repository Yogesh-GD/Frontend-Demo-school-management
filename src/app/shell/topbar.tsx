import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Bell, ChevronDown, Search } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getNavigationItems } from '@/app/shell/navigation'
import {
  useBootstrap,
  useDemoAccounts,
  useResetDemoData,
  useSignInDemo,
} from '@/features/demo-access/hooks'
import { useDemoSessionStore } from '@/stores/demo-session-store'
import { queryClient } from '@/shared/lib/query-client'
import { useNotifications } from '@/features/notifications/hooks'

export function Topbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { data } = useBootstrap()
  const notifications = useNotifications(data?.user.id)
  const unreadCount = notifications.data?.filter((item) => !item.read).length ?? 0
  const accounts = useDemoAccounts()
  const signIn = useSignInDemo()
  const reset = useResetDemoData()
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const resetDialogRef = useRef<HTMLDialogElement>(null)
  const cancelResetRef = useRef<HTMLButtonElement>(null)
  const [resetMessage, setResetMessage] = useState('')
  const items = getNavigationItems(data?.featureManifest ?? [], 'desktop', data?.role.code)
  const canViewNotifications =
    data?.featureManifest.some((item) => item.code === 'notifications' && item.enabledOnDesktop) ??
    false
  const title = items.find((item) => item.path === pathname)?.label ?? 'School workspace'
  const matches = useMemo(
    () => items.filter((item) => item.label.toLowerCase().includes(search.trim().toLowerCase())),
    [items, search],
  )

  useEffect(() => {
    const dialog = resetDialogRef.current
    if (confirmReset && dialog && !dialog.open) {
      dialog.showModal()
      cancelResetRef.current?.focus()
    }
    if (!confirmReset && dialog?.open) dialog.close()
  }, [confirmReset])

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!matches[0]) return
    navigate(matches[0].path)
    setSearch('')
    setSearchOpen(false)
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setSearch('')
      setSearchOpen(false)
    }
  }

  function signOut() {
    useDemoSessionStore.getState().clearSession()
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  function resetDemo() {
    reset.mutate(undefined, {
      onSuccess: () => {
        setConfirmReset(false)
        setResetMessage('Demo data was reset to its original sample state.')
      },
    })
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-title">
          <span className="topbar-eyebrow">
            {data?.tenant?.name.toUpperCase() ?? 'SCHOOLHOUSE PLATFORM'}
          </span>
          <h1>{title}</h1>
        </div>
        <div className="topbar-actions">
          <div className="topbar-popover-anchor search-anchor">
            <form className="search-control" role="search" onSubmit={submitSearch}>
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                aria-label="Search available school areas"
                placeholder="Search available areas..."
                value={search}
                onFocus={() => setSearchOpen(true)}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setSearchOpen(true)
                }}
                onKeyDown={handleSearchKeyDown}
              />
              <kbd>↵</kbd>
            </form>
            {searchOpen && search.trim() && (
              <div
                className="topbar-popover search-results"
                role="listbox"
                aria-label="Matching school areas"
              >
                {matches.length ? (
                  matches.map(({ code, label, path, icon: Icon }) => (
                    <Link
                      key={code}
                      to={path}
                      role="option"
                      onClick={() => {
                        setSearch('')
                        setSearchOpen(false)
                      }}
                    >
                      <Icon size={15} /> {label}
                    </Link>
                  ))
                ) : (
                  <p>No matching school areas</p>
                )}
              </div>
            )}
          </div>
          {canViewNotifications && (
            <div className="topbar-popover-anchor">
              <button
                className="icon-button notification-button"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen)
                  setProfileOpen(false)
                }}
              >
                <Bell size={19} strokeWidth={1.8} />
                {unreadCount > 0 && <span aria-label={`${unreadCount} unread notifications`} />}
              </button>
              {notificationsOpen && (
                <div className="topbar-popover notification-popover">
                  <strong>
                    {unreadCount ? `${unreadCount} unread updates` : 'You’re up to date'}
                  </strong>
                  <div className="notification-preview-list">
                    {notifications.data
                      ?.filter((item) => !item.read)
                      .slice(0, 3)
                      .map((item) => (
                        <p key={item.id}>
                          <b>{item.title}</b>
                          <small>{item.body}</small>
                        </p>
                      ))}
                  </div>
                  {!notifications.data?.length && (
                    <p>Notification delivery is simulated in this demo.</p>
                  )}
                  {items.find((item) => item.code === 'notifications') && (
                    <Link to="/app/notifications" onClick={() => setNotificationsOpen(false)}>
                      View notifications
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
          <div className="topbar-popover-anchor profile-anchor">
            <button
              className="profile-control"
              aria-label="Account menu"
              aria-expanded={profileOpen}
              onClick={() => {
                setProfileOpen(!profileOpen)
                setNotificationsOpen(false)
                setResetMessage('')
              }}
            >
              <span className="user-avatar user-avatar--small">{data?.user.initials ?? 'D'}</span>
              <ChevronDown size={15} />
            </button>
            {profileOpen && (
              <div className="topbar-popover profile-popover">
                <strong>{data?.user.fullName}</strong>
                <p>
                  {data?.role.name} · {data?.tenant?.name ?? 'Platform workspace'}
                </p>
                <Link
                  className="menu-action"
                  to="/app/profile"
                  onClick={() => setProfileOpen(false)}
                >
                  View profile
                </Link>
                <div className="account-switcher-list">
                  <span className="menu-section-label">SWITCH DEMO ACCOUNT</span>
                  {accounts.data?.map((account) => (
                    <button
                      key={account.userId}
                      className="account-switch-option"
                      disabled={account.userId === data?.user.id || signIn.isPending}
                      onClick={() =>
                        signIn.mutate(account.userId, { onSuccess: () => setProfileOpen(false) })
                      }
                    >
                      <span className="account-option-avatar">{account.initials}</span>
                      <span>
                        <strong>{account.roleName}</strong>
                        <small>{account.tenantName}</small>
                      </span>
                      {account.userId === data?.user.id && (
                        <span className="current-account-indicator" aria-label="Current account">
                          ✓
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                {resetMessage && (
                  <p className="reset-status" role="status">
                    {resetMessage}
                  </p>
                )}
                <button className="menu-action" onClick={() => setConfirmReset(true)}>
                  Reset demo data
                </button>
                <button className="menu-action menu-action--signout" onClick={signOut}>
                  Sign out of demo
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      {confirmReset && (
        <dialog
          ref={resetDialogRef}
          className="reset-dialog"
          role="alertdialog"
          aria-labelledby="reset-title"
          aria-describedby="reset-description"
          onCancel={() => setConfirmReset(false)}
        >
          <span className="eyebrow">DEMO DATA</span>
          <h2 id="reset-title">Reset demo data?</h2>
          <p id="reset-description">
            Sample data and demo edits will return to their original starting state. This only
            affects this local demo.
          </p>
          {reset.isError && (
            <p className="login-error" role="alert">
              {reset.error instanceof Error ? reset.error.message : 'Demo data could not be reset.'}
            </p>
          )}
          <div className="reset-dialog-actions">
            <button
              ref={cancelResetRef}
              className="button button--secondary"
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </button>
            <button
              className="button button--primary"
              disabled={reset.isPending}
              onClick={resetDemo}
            >
              {reset.isPending ? 'Resetting…' : 'Reset demo data'}
            </button>
          </div>
        </dialog>
      )}
    </>
  )
}

import type { ReactNode } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import type { ModuleCode } from '@/features/demo-access/types'
import { useBootstrap } from '@/features/demo-access/hooks'
import { useDemoSessionStore } from '@/stores/demo-session-store'
import { useLayoutMode } from '@/shared/hooks/use-layout-mode'
import { queryClient } from '@/shared/lib/query-client'

function LoadingAccess() {
  return (
    <main className="access-state" aria-live="polite">
      <span className="eyebrow">LOADING DEMO WORKSPACE</span>
      <div className="access-loader" />
    </main>
  )
}

function AccessProblem({ message }: { message: string }) {
  return (
    <main className="access-state">
      <span className="eyebrow">WORKSPACE UNAVAILABLE</span>
      <h1>We couldn’t load this demo workspace.</h1>
      <p>{message}</p>
      <Link className="primary-button" to="/login">
        Return to demo sign in
      </Link>
    </main>
  )
}

export function RequireAuth() {
  const userId = useDemoSessionStore((state) => state.userId)
  const location = useLocation()
  const bootstrap = useBootstrap()
  if (!userId) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (bootstrap.isLoading) return <LoadingAccess />
  if (bootstrap.isError || !bootstrap.data)
    return (
      <AccessProblem
        message={
          bootstrap.error instanceof Error
            ? bootstrap.error.message
            : 'Try signing in with a demo account again.'
        }
      />
    )
  return <Outlet />
}

function Gate({
  allowed,
  message,
  children,
}: {
  allowed: boolean
  message: string
  children?: ReactNode
}) {
  const bootstrap = useBootstrap()
  const layout = useLayoutMode()
  const navigate = useNavigate()
  const location = useLocation()
  const signOut = useDemoSessionStore((state) => state.clearSession)
  const returnFeature = bootstrap.data?.featureManifest.find((item) => {
    const enabled = layout === 'mobile' ? item.enabledOnMobile : item.enabledOnDesktop
    return enabled && item.path !== location.pathname
  })

  function chooseAnotherAccount() {
    signOut()
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  if (allowed) return children ?? <Outlet />
  return (
    <section className="route-access-denied">
      <span className="eyebrow">ACCESS UNAVAILABLE IN THIS DEMO</span>
      <h2>This area isn’t enabled for your account.</h2>
      <p>{message}</p>
      {returnFeature ? (
        <Link to={returnFeature.path} className="text-link">
          Return to {returnFeature.label}
        </Link>
      ) : (
        <button className="text-link" onClick={chooseAnotherAccount}>
          Sign out and choose another demo account
        </button>
      )}
    </section>
  )
}

export function RequireModule({ code, children }: { code: ModuleCode; children?: ReactNode }) {
  const bootstrap = useBootstrap()
  return (
    <Gate
      allowed={Boolean(bootstrap.data?.enabledModules.includes(code))}
      message={`The ${code} module is not enabled for this demo school.`}
    >
      {children}
    </Gate>
  )
}

export function RequirePermission({ code, children }: { code: string; children?: ReactNode }) {
  const bootstrap = useBootstrap()
  return (
    <Gate
      allowed={Boolean(bootstrap.data?.effectivePermissions.includes(code))}
      message="Your demo role does not include the permission needed for this page."
    >
      {children}
    </Gate>
  )
}

export function RequireFeature({ code, children }: { code: string; children?: ReactNode }) {
  const bootstrap = useBootstrap()
  const layout = useLayoutMode()
  const feature = bootstrap.data?.featureManifest.find((item) => item.code === code)
  const available = layout === 'mobile' ? feature?.enabledOnMobile : feature?.enabledOnDesktop
  return (
    <Gate
      allowed={Boolean(available)}
      message="The feature requires an enabled module, an effective permission and availability on this screen size."
    >
      {children}
    </Gate>
  )
}

import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, GraduationCap, ShieldCheck, Sparkles } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useDemoAccounts, useSignInDemo } from '@/features/demo-access/hooks'
import { useDemoSessionStore } from '@/stores/demo-session-store'

export function SignInPage() {
  const navigate = useNavigate()
  const userId = useDemoSessionStore((state) => state.userId)
  const accounts = useDemoAccounts()
  const signIn = useSignInDemo()
  const [selectedUserId, setSelectedUserId] = useState('')
  const [accountEmail, setAccountEmail] = useState('')
  const [error, setError] = useState('')
  const selectedAccount = accounts.data?.find((account) => account.userId === selectedUserId)

  useEffect(() => {
    if (selectedUserId || !accounts.data?.length) return
    const firstAccount = accounts.data[0]
    if (firstAccount) setSelectedUserId(firstAccount.userId)
  }, [accounts.data, selectedUserId])

  if (userId) return <Navigate to="/app" replace />

  function chooseAccount(userId: string) {
    const account = accounts.data?.find((item) => item.userId === userId)
    setSelectedUserId(userId)
    setAccountEmail(account?.email ?? '')
    setError('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const lookup = accountEmail.trim() || selectedAccount?.userId || ''
    setError('')
    signIn.mutate(lookup, {
      onSuccess: () => navigate('/app', { replace: true }),
      onError: (cause) =>
        setError(cause instanceof Error ? cause.message : 'Demo sign-in failed. Please try again.'),
    })
  }

  return (
    <main className="demo-login-page">
      <section className="login-intro">
        <Link to="/login" className="brand-lockup" aria-label="Schoolhouse demo sign in">
          <span className="brand-mark">
            <GraduationCap size={19} />
          </span>
          <span className="brand-copy">
            <strong>schoolhouse</strong>
            <small>LEARNING, IN SYNC</small>
          </span>
        </Link>
        <div className="login-intro-copy">
          <span className="eyebrow">
            <Sparkles size={13} /> A BETTER SCHOOL DAY STARTS HERE
          </span>
          <h1>
            Every part of school,
            <br />
            <em>in the right place.</em>
          </h1>
          <p>
            Choose a demo role to explore the school workspace. Each role has its own sample school
            context and access.
          </p>
        </div>
        <div className="login-privacy">
          <ShieldCheck size={16} />
          <span>
            <strong>Demo environment</strong>
            <small>No real school credentials are requested or used.</small>
          </span>
        </div>
        <span className="login-decoration login-decoration--one" />
        <span className="login-decoration login-decoration--two" />
      </section>

      <section className="login-panel" aria-labelledby="demo-sign-in-heading">
        <div className="login-heading">
          <span className="eyebrow">WELCOME TO SCHOOLHOUSE</span>
          <h2 id="demo-sign-in-heading">Choose your demo account</h2>
          <p>Try the platform from the perspective of each school role.</p>
        </div>

        {accounts.isLoading && (
          <div className="login-state" aria-live="polite">
            Loading demo accounts…
          </div>
        )}
        {accounts.isError && (
          <div className="login-error" role="alert">
            {accounts.error instanceof Error
              ? accounts.error.message
              : 'Demo accounts could not be loaded.'}
          </div>
        )}

        {accounts.data && (
          <form onSubmit={submit}>
            <div className="demo-account-list" role="group" aria-label="Available demo roles">
              {accounts.data.map((account) => (
                <button
                  key={account.userId}
                  type="button"
                  aria-pressed={selectedUserId === account.userId}
                  className={`demo-account-card${selectedUserId === account.userId ? ' demo-account-card--selected' : ''}`}
                  onClick={() => chooseAccount(account.userId)}
                >
                  <span className="demo-account-avatar">{account.initials}</span>
                  <span className="demo-account-copy">
                    <strong>{account.roleName}</strong>
                    <small>{account.fullName}</small>
                  </span>
                  <span className="demo-account-tenant">{account.tenantName}</span>
                  <span className="demo-account-radio" aria-hidden="true" />
                </button>
              ))}
            </div>

            <label className="demo-email-label" htmlFor="demo-account-email">
              Demo account email <span>Optional</span>
            </label>
            <input
              id="demo-account-email"
              className="demo-email-input"
              type="email"
              autoComplete="off"
              placeholder={selectedAccount?.email ?? 'Choose a role above or enter its demo email'}
              value={accountEmail}
              onChange={(event) => {
                setAccountEmail(event.target.value)
                setSelectedUserId('')
                setError('')
              }}
            />
            <p className="demo-email-hint">
              Use a listed demo account only. No password is needed.
            </p>
            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="login-submit"
              disabled={signIn.isPending || (!selectedAccount && !accountEmail.trim())}
            >
              {signIn.isPending ? 'Opening demo workspace…' : 'Enter demo workspace'}
              <ArrowRight size={16} />
            </button>
            <p className="demo-auth-note">
              <ShieldCheck size={14} /> Demo authentication only. This is not production security.
            </p>
          </form>
        )}
      </section>
    </main>
  )
}

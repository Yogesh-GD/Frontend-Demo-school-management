import { lazy, Suspense, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { useBootstrap, useUpdateDemoProfile } from '@/features/demo-access/hooks'
import { useDemoSessionStore } from '@/stores/demo-session-store'
import {
  useNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '@/features/notifications/hooks'
import { usePrincipalDashboard } from '@/features/reports/hooks'
import { usePlatformTenants } from '@/features/platform/hooks'
import { useLinkedChildren } from '@/features/parent-portal/hooks'
import { useFeeWorkspace } from '@/features/fees/hooks'
import { formatMoney, sumMoney } from '@/shared/lib/money'
import { useTeacherActivityWorkspace } from '@/features/teacher-activity/hooks'
import { useExamWorkspace } from '@/features/exams/hooks'

const AttendanceChart = lazy(() => import('./attendance-chart'))

function Metric({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <article className="phase-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </article>
  )
}

export function RoleDashboardPage() {
  const { data } = useBootstrap()
  const role = data?.role.code
  if (role === 'Principal') return <PrincipalDashboard />
  if (role === 'PlatformAdmin') return <PlatformDashboard />
  if (role === 'Parent') return <ParentDashboard />
  if (role === 'Accountant') return <AccountantDashboard />
  if (role === 'Teacher') return <TeacherDashboard />
  return <StudentDashboard />
}

function PrincipalDashboard() {
  const { data } = useBootstrap()
  const query = usePrincipalDashboard(data?.tenant?.id)
  const exams = useExamWorkspace(data?.user.id)
  const activity = useTeacherActivityWorkspace(data?.user.id)
  const summary = query.data
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">SCHOOL OVERVIEW</span>
          <h2>Good morning, {data?.user.fullName?.split(' ')[0]}</h2>
          <p>A quick read on today across {data?.tenant?.name}.</p>
        </div>
        <Link className="button button--secondary" to="/app/reports">
          Open reports
        </Link>
      </header>
      {query.isLoading ? (
        <p>Loading school summary…</p>
      ) : query.isError ? (
        <p role="alert">School summary could not be loaded.</p>
      ) : (
        <div className="phase-metrics">
          <Metric label="Students" value={summary?.studentCount ?? '—'} />
          <Metric label="Teachers" value={summary?.teacherCount ?? '—'} />
          <Metric label="Sections" value={summary?.sectionCount ?? '—'} />
          <Metric
            label="Attendance today"
            value={summary ? `${summary.attendancePresent} / ${summary.attendanceExpected}` : '—'}
            note="Present / expected"
          />
          <Metric
            label="Outstanding fees"
            value={
              summary
                ? new Intl.NumberFormat(undefined, {
                    style: 'currency',
                    currency: summary.currency,
                    maximumFractionDigits: 0,
                  }).format(summary.outstandingAmount)
                : '—'
            }
          />
          <Metric
            label="Published exams"
            value={exams.data?.exams.filter((exam) => exam.status === 'Published').length ?? '—'}
          />
        </div>
      )}
      {summary && (
        <section className="phase-panel phase-chart-panel">
          <h3>Attendance snapshot</h3>
          <p>Student counts from the current demo snapshot.</p>
          <Suspense
            fallback={<div className="phase-chart" aria-label="Loading attendance chart" />}
          >
            <AttendanceChart
              present={summary.attendancePresent}
              expected={summary.attendanceExpected}
            />
          </Suspense>
        </section>
      )}
      <section className="phase-panel">
        <h3>Recent school activity</h3>
        {activity.isLoading ? (
          <p>Loading recent activity…</p>
        ) : activity.isError ? (
          <p role="alert">Recent activity could not be loaded.</p>
        ) : (
          activity.data
            ?.slice()
            .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
            .slice(0, 4)
            .map((item) => (
              <p className="phase-list-row" key={item.id}>
                <strong>{item.title}</strong>
                <span>{new Date(item.occurredAt).toLocaleDateString()}</span>
              </p>
            ))
        )}
        {activity.data?.length === 0 && <p>No recent teaching activity is available.</p>}
      </section>
      <p className="phase-footnote">
        Counts come from the local demo snapshot. Small sample figures are shown as counts, without
        trend or percentage claims.
      </p>
    </div>
  )
}

function PlatformDashboard() {
  const { data, isLoading, isError } = usePlatformTenants()
  const [search, setSearch] = useState('')
  const tenants = useMemo(
    () =>
      (data ?? []).filter((tenant) =>
        `${tenant.name} ${tenant.code} ${tenant.status}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [data, search],
  )
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">PLATFORM ADMINISTRATION</span>
          <h2>Platform overview</h2>
          <p>Tenant status and enabled modules across the demo platform.</p>
        </div>
      </header>
      <div className="phase-metrics">
        <Metric label="Tenants" value={data?.length ?? '—'} />
        <Metric
          label="Active"
          value={data?.filter((tenant) => tenant.status === 'Active').length ?? '—'}
        />
        <Metric
          label="Suspended"
          value={data?.filter((tenant) => tenant.status === 'Suspended').length ?? '—'}
        />
      </div>
      <section className="phase-panel">
        <div className="phase-panel-heading">
          <h3>Tenants</h3>
          <input
            aria-label="Search tenants"
            placeholder="Search tenants…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {isLoading ? (
          <p>Loading tenants…</p>
        ) : isError ? (
          <p role="alert">Tenant list could not be loaded.</p>
        ) : (
          <div className="phase-table-wrap">
            <table className="phase-table">
              <thead>
                <tr>
                  <th>School</th>
                  <th>Code</th>
                  <th>Status</th>
                  <th>Modules</th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((tenant) => (
                  <tr key={tenant.id}>
                    <td>{tenant.name}</td>
                    <td>{tenant.code}</td>
                    <td>
                      <span className={`status-pill status-pill--${tenant.status.toLowerCase()}`}>
                        {tenant.status}
                      </span>
                    </td>
                    <td>{tenant.enabledModules.length} enabled</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {tenants.length === 0 && <p>No tenants match this search.</p>}
          </div>
        )}
      </section>
    </div>
  )
}

function ParentDashboard() {
  const { data } = useBootstrap()
  const children = useLinkedChildren(data?.user.id)
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">FAMILY OVERVIEW</span>
          <h2>Your children</h2>
          <p>Only children linked to this demo account are shown.</p>
        </div>
      </header>
      {children.isLoading ? (
        <p>Loading linked children…</p>
      ) : children.isError ? (
        <p role="alert">Linked children could not be loaded.</p>
      ) : (
        <div className="phase-child-grid">
          {children.data?.map((child) => (
            <article className="phase-panel" key={child.id}>
              <span className="eyebrow">
                {child.gradeName} · {child.sectionName}
              </span>
              <h3>{child.fullName}</h3>
              <p>Admission code {child.admissionCode}</p>
              <div className="phase-link-row">
                <Link to="/app/attendance">Attendance</Link>
                <Link to="/app/exams">Results</Link>
                <Link to="/app/fees">Fees</Link>
              </div>
            </article>
          ))}
          {children.data?.length === 0 && <p>No linked children are available in this demo.</p>}
        </div>
      )}
    </div>
  )
}

function AccountantDashboard() {
  const { data } = useBootstrap()
  const fees = useFeeWorkspace(data?.user.id)
  const currency = data?.tenant?.currency ?? 'USD'
  const outstanding = sumMoney(fees.data?.invoices.map((invoice) => invoice.balanceAmount) ?? [])
  const collected = sumMoney(fees.data?.payments.map((payment) => payment.amount) ?? [])
  const format = (value: number) => formatMoney(value, fees.data?.currency ?? currency)
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">FEE OPERATIONS</span>
          <h2>Collection overview</h2>
          <p>Review the local demo billing snapshot.</p>
        </div>
        <Link className="button button--secondary" to="/app/fees">
          Open fees
        </Link>
      </header>
      {fees.isLoading ? (
        <p>Loading fee summary…</p>
      ) : fees.isError ? (
        <p role="alert">Fee summary could not be loaded.</p>
      ) : (
        <div className="phase-metrics">
          <Metric label="Invoices" value={fees.data?.invoices.length ?? 0} />
          <Metric label="Outstanding" value={format(outstanding)} />
          <Metric label="Collected" value={format(collected)} />
          <Metric
            label="Paid invoices"
            value={fees.data?.invoices.filter((invoice) => invoice.status === 'Paid').length ?? 0}
          />
        </div>
      )}
    </div>
  )
}

function TeacherDashboard() {
  const { data } = useBootstrap()
  const activity = useTeacherActivityWorkspace(data?.user.id)
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">TEACHER WORKSPACE</span>
          <h2>Your classroom day</h2>
          <p>Recent teaching notes from your demo account.</p>
        </div>
      </header>
      <div className="phase-link-grid">
        <Link to="/app/attendance">Mark attendance</Link>
        <Link to="/app/syllabus">Review syllabus</Link>
        <Link to="/app/exams">Exam schedule</Link>
      </div>
      <section className="phase-panel">
        <h3>Recent activity</h3>
        {activity.isLoading ? (
          <p>Loading teaching activity…</p>
        ) : activity.isError ? (
          <p role="alert">Activity could not be loaded.</p>
        ) : (
          activity.data?.map((item) => (
            <p className="phase-list-row" key={item.id}>
              <strong>{item.title}</strong>
              <span>{new Date(item.occurredAt).toLocaleDateString()}</span>
            </p>
          ))
        )}
        {activity.data?.length === 0 && <p>No activity has been recorded yet.</p>}
        <small>Signed in as {data?.user.fullName}</small>
      </section>
    </div>
  )
}

function StudentDashboard() {
  const { data } = useBootstrap()
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">STUDENT OVERVIEW</span>
          <h2>Welcome back, {data?.user.fullName?.split(' ')[0]}</h2>
          <p>Your published results and school tools are ready here.</p>
        </div>
      </header>
      <div className="phase-link-grid">
        <Link to="/app/exams">Published results</Link>
        <Link to="/app/attendance">Attendance</Link>
        <Link to="/app/syllabus">Syllabus progress</Link>
        <Link to="/app/fees">Fee summary</Link>
      </div>
      <section className="phase-panel">
        <h3>Demo privacy</h3>
        <p>
          This account only sees its own published results and fee records in the feature areas.
        </p>
      </section>
    </div>
  )
}

export function NotificationsPage() {
  const { data: bootstrap } = useBootstrap()
  const query = useNotifications(bootstrap?.user.id)
  const markOne = useMarkNotificationRead(bootstrap?.user.id)
  const markAll = useMarkAllNotificationsRead(bootstrap?.user.id)
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const rows = (query.data ?? []).filter(
    (item) => filter === 'all' || (filter === 'unread' ? !item.read : item.read),
  )
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">ACCOUNT UPDATES</span>
          <h2>Notifications</h2>
          <p>Updates for {bootstrap?.user.fullName}. Delivery is not enabled in this demo.</p>
        </div>
        <button
          className="button button--secondary"
          disabled={!query.data?.some((item) => !item.read) || markAll.isPending}
          onClick={() => markAll.mutate()}
        >
          Mark all read
        </button>
      </header>
      <div className="phase-filters" role="group" aria-label="Notification filter">
        {(['all', 'unread', 'read'] as const).map((item) => (
          <button
            key={item}
            className={filter === item ? 'is-selected' : ''}
            onClick={() => setFilter(item)}
          >
            {item[0]?.toUpperCase()}
            {item.slice(1)}
          </button>
        ))}
      </div>
      {query.isLoading ? (
        <p>Loading notifications…</p>
      ) : query.isError ? (
        <p role="alert">Notifications could not be loaded.</p>
      ) : rows.length ? (
        <div className="phase-notifications">
          {rows.map((item) => (
            <article
              className={`phase-notification${item.read ? '' : ' phase-notification--unread'}`}
              key={item.id}
            >
              <button
                className="phase-notification-main"
                aria-expanded={expanded === item.id}
                onClick={() => {
                  setExpanded(expanded === item.id ? null : item.id)
                  if (!item.read) markOne.mutate(item.id)
                }}
              >
                <span className="notification-dot" />
                <span>
                  <strong>{item.title}</strong>
                  <small>{new Date(item.createdAt).toLocaleString()}</small>
                </span>
                <span>{expanded === item.id ? '−' : '+'}</span>
              </button>
              {expanded === item.id && <p>{item.body}</p>}
              {!item.read && <span className="unread-label">Unread</span>}
            </article>
          ))}
        </div>
      ) : (
        <section className="phase-panel">
          <h3>Nothing here</h3>
          <p>No {filter === 'all' ? '' : filter + ' '}notifications for this account.</p>
        </section>
      )}
    </div>
  )
}

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Enter at least 2 characters.')
    .max(80, 'Name must be 80 characters or fewer.'),
})
type ProfileForm = z.infer<typeof profileSchema>

export function ProfilePage() {
  const { data } = useBootstrap()
  const userId = useDemoSessionStore((state) => state.userId)
  const update = useUpdateDemoProfile()
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    values: { fullName: data?.user.fullName ?? '' },
  })
  const [saved, setSaved] = useState(false)
  const submit = handleSubmit((values) =>
    update.mutate(
      { userId: userId!, fullName: values.fullName },
      {
        onSuccess: () => {
          reset({ fullName: values.fullName.trim() })
          setSaved(true)
        },
      },
    ),
  )
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">ACCOUNT</span>
          <h2>Your profile</h2>
          <p>Update the display name used in this local demo.</p>
        </div>
      </header>
      <form className="phase-panel phase-form" onSubmit={submit}>
        <label>
          Full name
          <input {...register('fullName')} autoComplete="name" />
        </label>
        {errors.fullName && <span className="field-error">{errors.fullName.message}</span>}
        <label>
          Email
          <input value={data?.user.email ?? ''} readOnly />
        </label>
        <div className="phase-readonly-grid">
          <span>
            <small>Role</small>
            <strong>{data?.role.name}</strong>
          </span>
          <span>
            <small>School</small>
            <strong>{data?.tenant?.name ?? 'Platform workspace'}</strong>
          </span>
        </div>
        {update.isError && (
          <p role="alert" className="field-error">
            {update.error.message}
          </p>
        )}
        {saved && (
          <p role="status" className="phase-success">
            Profile updated for this demo session.
          </p>
        )}
        <button className="button button--primary" disabled={!isDirty || update.isPending}>
          {update.isPending ? 'Saving…' : 'Save profile'}
        </button>
      </form>
      <section className="phase-panel phase-password-note">
        <h3>Password settings</h3>
        <p>
          Password changes are a preview only. This frontend demo does not store or change
          credentials.
        </p>
        <button
          type="button"
          className="button button--secondary"
          onClick={() =>
            window.alert(
              'Password change is a demo-only preview. No credentials were stored or changed.',
            )
          }
        >
          Preview password change
        </button>
      </section>
    </div>
  )
}

export function SettingsPage() {
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">PREFERENCES</span>
          <h2>Settings</h2>
          <p>Local display preferences for this demo account.</p>
        </div>
      </header>
      <section className="phase-panel">
        <h3>Account security</h3>
        <p>Password change is available as a non-persistent preview from your profile.</p>
        <Link to="/app/profile" className="text-link">
          Open profile settings
        </Link>
      </section>
    </div>
  )
}

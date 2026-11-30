import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useBootstrap } from '@/features/demo-access/hooks'
import { useLinkedChildren } from '@/features/parent-portal/hooks'
import { useAcademicSnapshot } from '@/features/academic/hooks'
import { useAttendanceWorkspace } from '@/features/attendance/hooks'
import { useExamWorkspace } from '@/features/exams/hooks'
import { useSyllabusWorkspace } from '@/features/syllabus/hooks'
import { useFeeWorkspace } from '@/features/fees/hooks'
import { formatMoney, sumMoney } from '@/shared/lib/money'

type ParentTab = 'overview' | 'attendance' | 'exams' | 'syllabus' | 'fees'
const tabs: readonly { id: ParentTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'exams', label: 'Exams & results' },
  { id: 'syllabus', label: 'Syllabus' },
  { id: 'fees', label: 'Fees' },
]

export function ParentPortalPage() {
  const { data: bootstrap } = useBootstrap()
  const children = useLinkedChildren(bootstrap?.user.id)
  const academic = useAcademicSnapshot(bootstrap?.tenant?.id)
  const attendance = useAttendanceWorkspace(bootstrap?.user.id)
  const exams = useExamWorkspace(bootstrap?.user.id)
  const syllabus = useSyllabusWorkspace(bootstrap?.user.id)
  const fees = useFeeWorkspace(bootstrap?.user.id)
  const [childId, setChildId] = useState('')
  const [tab, setTab] = useState<ParentTab>('overview')
  if (
    children.isLoading ||
    academic.isLoading ||
    attendance.isLoading ||
    exams.isLoading ||
    syllabus.isLoading ||
    fees.isLoading
  )
    return (
      <div className="phase-page">
        <p>Loading linked child information…</p>
      </div>
    )
  if (
    children.isError ||
    academic.isError ||
    attendance.isError ||
    exams.isError ||
    syllabus.isError ||
    fees.isError
  )
    return (
      <div className="phase-page">
        <p role="alert">Parent information could not be loaded.</p>
      </div>
    )
  const child = children.data?.find((item) => item.id === childId) ?? children.data?.[0]
  if (!child)
    return (
      <div className="phase-page">
        <header className="phase-heading">
          <div>
            <span className="eyebrow">PARENT PORTAL</span>
            <h2>No linked children</h2>
            <p>This demo parent account has no linked student records.</p>
          </div>
        </header>
      </div>
    )
  const student = academic.data?.students.find((item) => item.id === child.id)
  const childAttendanceSessions =
    attendance.data?.sessions.filter((session) => session.sectionId === student?.sectionId) ?? []
  const childAttendanceRecords =
    attendance.data?.records.filter((record) => record.studentId === child.id) ?? []
  const childResults =
    exams.data?.results.filter((result) => result.studentId === child.id && result.published) ?? []
  const childSchedules =
    exams.data?.schedules.filter((schedule) => schedule.sectionId === student?.sectionId) ?? []
  const childTopics =
    syllabus.data?.topics.filter((topic) => topic.gradeId === student?.gradeId) ?? []
  const childInvoices =
    fees.data?.invoices.filter((invoice) => invoice.studentId === child.id) ?? []
  const outstanding = sumMoney(childInvoices.map((invoice) => invoice.balanceAmount))
  const currency = fees.data?.currency ?? bootstrap?.tenant?.currency ?? 'USD'
  const upcoming = childSchedules
    .filter((schedule) => Date.parse(schedule.startsAt) > Date.now())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))

  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">PARENT PORTAL · {bootstrap?.tenant?.name}</span>
          <h2>{child.fullName}</h2>
          <p>
            {child.gradeName} · Section {child.sectionName} · {child.admissionCode}
          </p>
        </div>
        <label className="child-switcher">
          Selected child
          <select
            aria-label="Select linked child"
            value={child.id}
            onChange={(event) => setChildId(event.target.value)}
          >
            {children.data?.map((item) => (
              <option key={item.id} value={item.id}>
                {item.fullName} · {item.gradeName}
              </option>
            ))}
          </select>
        </label>
      </header>
      <div className="parent-tabs" role="tablist" aria-label="Child information">
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? 'is-selected' : ''}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tab === 'overview' && (
        <>
          <section className="phase-metrics">
            <Metric label="Attendance records" value={childAttendanceRecords.length} />
            <Metric label="Published results" value={childResults.length} />
            <Metric label="Syllabus topics" value={childTopics.length} />
            <Metric label="Outstanding fees" value={formatMoney(outstanding, currency)} />
          </section>
          <div className="phase-child-grid">
            <section className="phase-panel">
              <h3>Next scheduled exam</h3>
              {upcoming[0] ? (
                <p>
                  {exams.data?.exams.find((exam) => exam.id === upcoming[0]?.examId)?.name} ·{' '}
                  {new Date(upcoming[0].startsAt).toLocaleString()}
                </p>
              ) : (
                <p>No upcoming exam is scheduled for this section.</p>
              )}
            </section>
            <section className="phase-panel">
              <h3>Attendance snapshot</h3>
              {childAttendanceRecords.length ? (
                <p>
                  {childAttendanceRecords.filter((record) => record.status === 'Present').length}{' '}
                  present ·{' '}
                  {childAttendanceRecords.filter((record) => record.status === 'Absent').length}{' '}
                  absent ·{' '}
                  {childAttendanceRecords.filter((record) => record.status === 'Late').length} late
                  · {childAttendanceRecords.filter((record) => record.status === 'Excused').length}{' '}
                  excused
                </p>
              ) : (
                <p>No attendance history is available yet.</p>
              )}
            </section>
          </div>
        </>
      )}
      {tab === 'attendance' && (
        <section className="phase-panel">
          <h3>{child.fullName} · attendance history</h3>
          {childAttendanceSessions.length ? (
            childAttendanceSessions
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((session) => {
                const record = childAttendanceRecords.find((item) => item.sessionId === session.id)
                return (
                  <div className="attendance-history-row" key={session.id}>
                    <strong>{session.date}</strong>
                    <span>
                      {record?.status ?? 'No attendance mark'}
                      {record?.remark ? ` · ${record.remark}` : ''}
                    </span>
                  </div>
                )
              })
          ) : (
            <p>No attendance history is available for this child.</p>
          )}
        </section>
      )}
      {tab === 'exams' && (
        <div className="phase-child-grid">
          <section className="phase-panel">
            <h3>Upcoming schedule</h3>
            {upcoming.length ? (
              upcoming.map((schedule) => (
                <p key={schedule.id}>
                  {exams.data?.exams.find((exam) => exam.id === schedule.examId)?.name} ·{' '}
                  {
                    academic.data?.subjects.find((subject) => subject.id === schedule.subjectId)
                      ?.name
                  }{' '}
                  · {new Date(schedule.startsAt).toLocaleString()}
                </p>
              ))
            ) : (
              <p>No upcoming exams are scheduled.</p>
            )}
          </section>
          <section className="phase-panel">
            <h3>Published results</h3>
            {childResults.length ? (
              childResults.map((result) => (
                <p key={result.id}>
                  {exams.data?.exams.find((exam) => exam.id === result.examId)?.name} ·{' '}
                  {academic.data?.subjects.find((subject) => subject.id === result.subjectId)?.name}{' '}
                  · {result.status === 'Absent' ? 'Absent' : `${result.score} / ${result.maxScore}`}
                </p>
              ))
            ) : (
              <p>No published results are available.</p>
            )}
            <small>Unpublished results are not sent to this parent view.</small>
          </section>
        </div>
      )}
      {tab === 'syllabus' && (
        <section className="phase-panel">
          <h3>{child.fullName} · syllabus progress</h3>
          {childTopics.length ? (
            childTopics.map((topic) => (
              <div className="syllabus-topic-summary" key={topic.id}>
                <div>
                  <strong>{topic.title}</strong>
                  <span>
                    {
                      academic.data?.subjects.find((subject) => subject.id === topic.subjectId)
                        ?.name
                    }
                  </span>
                </div>
                <span>
                  {topic.progressPercent}% ·{' '}
                  {topic.progressPercent === 100
                    ? 'Complete'
                    : topic.progressPercent === 0
                      ? 'Not started'
                      : 'In progress'}
                </span>
                <progress
                  aria-label={`${topic.title} completion`}
                  max={100}
                  value={topic.progressPercent}
                >
                  {topic.progressPercent}%
                </progress>
              </div>
            ))
          ) : (
            <p>No syllabus progress is available for this child.</p>
          )}
        </section>
      )}
      {tab === 'fees' && (
        <section className="phase-panel">
          <div className="phase-panel-heading">
            <h3>{child.fullName} · fee overview</h3>
            <Link className="text-link" to="/app/fees">
              Open fee center
            </Link>
          </div>
          {childInvoices.length ? (
            <div className="phase-table-wrap">
              <table className="phase-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Due date</th>
                    <th>Total</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {childInvoices.map((invoice) => (
                    <tr key={invoice.id}>
                      <td>{invoice.installmentLabel}</td>
                      <td>{invoice.dueOn}</td>
                      <td>{formatMoney(invoice.totalAmount, invoice.currency)}</td>
                      <td>{formatMoney(invoice.paidAmount, invoice.currency)}</td>
                      <td>{formatMoney(invoice.balanceAmount, invoice.currency)}</td>
                      <td>
                        <span
                          className={`status-pill status-pill--${invoice.status.toLowerCase()}`}
                        >
                          {invoice.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No fee invoices are available for this child.</p>
          )}
        </section>
      )}
      <p className="phase-footnote">
        Parent information is limited to children linked to this demo account.
      </p>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <article className="phase-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

export default ParentPortalPage

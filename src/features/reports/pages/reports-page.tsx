import { useMemo, useState } from 'react'
import { useBootstrap } from '@/features/demo-access/hooks'
import { useAcademicSnapshot } from '@/features/academic/hooks'
import { useAttendanceWorkspace } from '@/features/attendance/hooks'
import { useExamWorkspace } from '@/features/exams/hooks'
import { useFeeWorkspace } from '@/features/fees/hooks'
import { useTeacherActivityWorkspace } from '@/features/teacher-activity/hooks'
import { usePrincipalDashboard } from '@/features/reports/hooks'
import { formatMoney, sumMoney } from '@/shared/lib/money'

type ReportTab = 'student' | 'teacher' | 'fees'
export function ReportsPage() {
  const { data: bootstrap } = useBootstrap()
  const tenantId = bootstrap?.tenant?.id
  const userId = bootstrap?.user.id
  const academic = useAcademicSnapshot(tenantId)
  const attendance = useAttendanceWorkspace(userId)
  const exams = useExamWorkspace(userId)
  const fees = useFeeWorkspace(userId)
  const activity = useTeacherActivityWorkspace(userId)
  const dashboard = usePrincipalDashboard(tenantId)
  const [tab, setTab] = useState<ReportTab>('student')
  const [studentId, setStudentId] = useState('')
  const loading = [academic, attendance, exams, fees, activity, dashboard].some(
    (query) => query.isLoading,
  )
  const error = [academic, attendance, exams, fees, activity, dashboard].some(
    (query) => query.isError,
  )
  const student =
    academic.data?.students.find((item) => item.id === studentId) ?? academic.data?.students[0]
  const history = useMemo(() => {
    if (!student) return []
    const sessions =
      attendance.data?.sessions.filter((item) => item.sectionId === student.sectionId) ?? []
    const records = attendance.data?.records.filter((item) => item.studentId === student.id) ?? []
    return sessions
      .map((session) => ({
        session,
        record: records.find((item) => item.sessionId === session.id),
      }))
      .sort((a, b) => b.session.date.localeCompare(a.session.date))
  }, [student, attendance.data])
  if (loading)
    return (
      <div className="phase-page">
        <p>Loading school reports…</p>
      </div>
    )
  if (error)
    return (
      <div className="phase-page">
        <p role="alert">Reports could not be loaded for this school.</p>
      </div>
    )
  const data = academic.data!
  const feeData = fees.data!
  const feeCollection = sumMoney(feeData.payments.map((item) => item.amount))
  const outstanding = sumMoney(feeData.invoices.map((item) => item.balanceAmount))
  const currency = feeData.currency
  const attendanceRows = history
  const studentResults =
    exams.data?.results.filter((item) => item.studentId === student?.id && item.published) ?? []
  const linkedActivity = activity.data ?? []
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">SCHOOL REPORTS</span>
          <h2>School insights</h2>
          <p>Student history, teacher activity and fee collection for {bootstrap?.tenant?.name}.</p>
        </div>
      </header>
      <section className="phase-metrics">
        <Metric label="Students" value={dashboard.data?.studentCount ?? data.students.length} />
        <Metric label="Teachers" value={dashboard.data?.teacherCount ?? data.teachers.length} />
        <Metric label="Fee collection" value={formatMoney(feeCollection, currency)} />
        <Metric label="Outstanding" value={formatMoney(outstanding, currency)} />
      </section>
      <div className="report-tabs" role="tablist" aria-label="Report type">
        {(
          [
            ['student', 'Student 360'],
            ['teacher', 'Teacher activity'],
            ['fees', 'Fee collection'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'is-selected' : ''}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'student' && (
        <section className="phase-panel">
          <div className="phase-panel-heading">
            <h3>Student 360 history</h3>
            <select
              aria-label="Select student"
              value={student?.id ?? ''}
              onChange={(event) => setStudentId(event.target.value)}
            >
              {data.students.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.fullName} · {item.admissionCode}
                </option>
              ))}
            </select>
          </div>
          {student ? (
            <>
              <p>
                {data.grades.find((item) => item.id === student.gradeId)?.name} · Section{' '}
                {data.sections.find((item) => item.id === student.sectionId)?.name} ·{' '}
                {student.admissionCode}
              </p>
              <div className="phase-child-grid">
                <article>
                  <h4>Attendance history</h4>
                  {attendanceRows.length ? (
                    attendanceRows.map(({ session, record }) => (
                      <div className="attendance-history-row" key={session.id}>
                        <strong>{session.date}</strong>
                        <span>
                          {record?.status ?? 'Not marked'}
                          {record?.remark ? ` · ${record.remark}` : ''}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p>No attendance history.</p>
                  )}
                </article>
                <article>
                  <h4>Published results</h4>
                  {studentResults.length ? (
                    studentResults.map((item) => (
                      <div className="attendance-history-row" key={item.id}>
                        <strong>
                          {exams.data?.exams.find((exam) => exam.id === item.examId)?.name}
                        </strong>
                        <span>
                          {item.status === 'Absent' ? 'Absent' : `${item.score} / ${item.maxScore}`}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p>No published results.</p>
                  )}
                </article>
              </div>
              <h4>Fee invoices</h4>
              {feeData.invoices
                .filter((item) => item.studentId === student.id)
                .map((item) => (
                  <p key={item.id}>
                    {item.installmentLabel} · {item.status} · Balance{' '}
                    {formatMoney(item.balanceAmount, item.currency)}
                  </p>
                ))}
            </>
          ) : (
            <p>No student records.</p>
          )}
        </section>
      )}
      {tab === 'teacher' && (
        <section className="phase-panel">
          <h3>Teacher activity timeline</h3>
          {linkedActivity.length ? (
            <div className="phase-table-wrap">
              <table className="phase-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Teacher</th>
                    <th>Section</th>
                    <th>Subject</th>
                    <th>Type</th>
                    <th>Activity</th>
                  </tr>
                </thead>
                <tbody>
                  {linkedActivity
                    .slice()
                    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
                    .map((item) => (
                      <tr key={item.id}>
                        <td>{new Date(item.occurredAt).toLocaleDateString()}</td>
                        <td>
                          {data.teachers.find((teacher) => teacher.id === item.teacherId)?.fullName}
                        </td>
                        <td>
                          {data.sections.find((section) => section.id === item.sectionId)?.name}
                        </td>
                        <td>
                          {data.subjects.find((subject) => subject.id === item.subjectId)?.name}
                        </td>
                        <td>{item.kind === 'Homework' ? 'Homework' : 'Lesson note'}</td>
                        <td>{item.title}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No teacher activity has been recorded.</p>
          )}
        </section>
      )}
      {tab === 'fees' && (
        <section className="phase-panel">
          <div className="phase-panel-heading">
            <h3>Fee collection report</h3>
            <span>{feeData.invoices.length} invoices</span>
          </div>
          <div className="phase-metrics">
            <Metric label="Collected" value={formatMoney(feeCollection, currency)} />
            <Metric label="Outstanding" value={formatMoney(outstanding, currency)} />
            <Metric
              label="Overdue invoices"
              value={feeData.invoices.filter((item) => item.status === 'Overdue').length}
            />
            <Metric
              label="Paid invoices"
              value={feeData.invoices.filter((item) => item.status === 'Paid').length}
            />
          </div>
          <div className="phase-table-wrap">
            <table className="phase-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Installment</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {feeData.invoices.map((item) => (
                  <tr key={item.id}>
                    <td>{item.studentName}</td>
                    <td>{item.installmentLabel}</td>
                    <td>{formatMoney(item.totalAmount, item.currency)}</td>
                    <td>{formatMoney(item.paidAmount, item.currency)}</td>
                    <td>{formatMoney(item.balanceAmount, item.currency)}</td>
                    <td>{item.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <article className="phase-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}
export default ReportsPage

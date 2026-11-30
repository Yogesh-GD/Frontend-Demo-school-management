import { useMemo, useState } from 'react'
import { useBootstrap } from '@/features/demo-access/hooks'
import {
  useAttendanceWorkspace,
  useLockAttendance,
  useSaveAttendanceDraft,
  useSubmitAttendance,
} from '@/features/attendance/hooks'
import type {
  AttendanceDraftInput,
  AttendanceSessionDto,
  AttendanceRecordDto,
} from '@/features/attendance/api'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

type Mark = AttendanceRecordDto['status'] | ''
const marks: readonly AttendanceRecordDto['status'][] = ['Present', 'Absent', 'Late', 'Excused']

export function AttendancePage() {
  const { data: bootstrap } = useBootstrap()
  const workspace = useAttendanceWorkspace(bootstrap?.user.id)
  const save = useSaveAttendanceDraft()
  const submit = useSubmitAttendance()
  const lock = useLockAttendance()
  const role = bootstrap?.role.code
  const [sectionId, setSectionId] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [marksByStudent, setMarksByStudent] = useState<Record<string, Mark>>({})
  const [remarks, setRemarks] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const sections = workspace.data?.sections ?? []
  const activeSectionId = sections.some((section) => section.id === sectionId)
    ? sectionId
    : (sections[0]?.id ?? '')
  const selectedSection = sections.find((section) => section.id === activeSectionId)
  const sessions = workspace.data?.sessions ?? []
  const todaySessions = sessions.filter((session) => session.date === date)
  const currentSession = todaySessions.find((session) => session.sectionId === activeSectionId)
  const recordsByStudent = useMemo(
    () =>
      new Map(
        (workspace.data?.records ?? []).map((record) => [
          `${record.sessionId}:${record.studentId}`,
          record,
        ]),
      ),
    [workspace.data?.records],
  )
  function currentMark(studentId: string): Mark {
    if (marksByStudent[studentId] !== undefined) return marksByStudent[studentId]!
    return currentSession
      ? (recordsByStudent.get(`${currentSession.id}:${studentId}`)?.status ?? '')
      : ''
  }
  function currentRemark(studentId: string) {
    if (remarks[studentId] !== undefined) return remarks[studentId]
    return currentSession
      ? (recordsByStudent.get(`${currentSession.id}:${studentId}`)?.remark ?? '')
      : ''
  }
  function buildDraft(): AttendanceDraftInput {
    return {
      sectionId: activeSectionId,
      date,
      records: (selectedSection?.students ?? []).flatMap((student) => {
        const status = currentMark(student.id)
        return status
          ? [
              {
                studentId: student.id,
                status,
                remark: currentRemark(student.id).trim() || undefined,
              },
            ]
          : []
      }),
    }
  }
  function saveDraft() {
    setNotice('')
    save.mutate(buildDraft(), {
      onSuccess: () => setNotice('Attendance draft saved in this demo.'),
    })
  }
  function submitAttendance() {
    const draft = buildDraft()
    if (draft.records.length !== selectedSection?.students.length) {
      setNotice('Choose a status for every student before submitting.')
      return
    }
    if (!currentSession) {
      setNotice('Save the draft before submitting it.')
      return
    }
    if (
      !window.confirm(
        `Submit attendance for ${selectedSection?.gradeName} ${selectedSection?.name} on ${date}?`,
      )
    )
      return
    submit.mutate(currentSession.id, { onSuccess: () => setNotice('Attendance submitted.') })
  }

  if (workspace.isLoading)
    return (
      <div className="phase-page">
        <p>Loading attendance…</p>
      </div>
    )
  if (workspace.isError)
    return (
      <div className="phase-page">
        <p role="alert">{workspace.error.message}</p>
      </div>
    )
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">ATTENDANCE</span>
          <h2>
            {role === 'Principal'
              ? 'School attendance'
              : role === 'Teacher'
                ? 'Take attendance'
                : 'Attendance history'}
          </h2>
          <p>{bootstrap?.tenant?.name} · attendance records in the local demo</p>
        </div>
      </header>
      {role === 'Teacher' ? (
        <section className="phase-panel attendance-panel">
          <div className="attendance-controls">
            <label>
              Assigned section
              <select
                aria-label="Assigned section"
                value={activeSectionId}
                onChange={(event) => {
                  setSectionId(event.target.value)
                  setMarksByStudent({})
                  setRemarks({})
                }}
              >
                {sections.map((section) => (
                  <option value={section.id} key={section.id}>
                    {section.gradeName} · {section.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Date
              <input
                aria-label="Attendance date"
                type="date"
                value={date}
                onChange={(event) => {
                  setDate(event.target.value)
                  setMarksByStudent({})
                  setRemarks({})
                }}
              />
            </label>
          </div>
          {!selectedSection ? (
            <p>No assigned sections are available for this demo teacher.</p>
          ) : (
            <>
              <div className="attendance-title-row">
                <h3>
                  {selectedSection.gradeName} · {selectedSection.name}
                </h3>
                {currentSession && (
                  <span
                    className={`status-pill status-pill--${currentSession.status.toLowerCase()}`}
                  >
                    {currentSession.status}
                  </span>
                )}
              </div>
              <p>Set a status for each student. Drafts can be changed before they are submitted.</p>
              <div className="phase-table-wrap">
                <table className="phase-table attendance-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Attendance status</th>
                      <th>Remark (optional)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSection.students.map((student) => (
                      <tr key={student.id}>
                        <td>
                          <strong>{student.fullName}</strong>
                          <small>{student.admissionCode}</small>
                        </td>
                        <td>
                          <select
                            aria-label={`Attendance status for ${student.fullName}`}
                            value={currentMark(student.id)}
                            disabled={
                              currentSession?.status !== undefined &&
                              currentSession.status !== 'Draft'
                            }
                            onChange={(event) =>
                              setMarksByStudent((current) => ({
                                ...current,
                                [student.id]: event.target.value as Mark,
                              }))
                            }
                          >
                            <option value="">Choose status</option>
                            {marks.map((mark) => (
                              <option key={mark}>{mark}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            aria-label={`Remark for ${student.fullName}`}
                            placeholder="Add a note"
                            value={currentRemark(student.id)}
                            disabled={
                              currentSession?.status !== undefined &&
                              currentSession.status !== 'Draft'
                            }
                            onChange={(event) =>
                              setRemarks((current) => ({
                                ...current,
                                [student.id]: event.target.value,
                              }))
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="attendance-sticky-actions">
                {currentSession?.status !== 'Submitted' && currentSession?.status !== 'Locked' && (
                  <button
                    className="button button--secondary"
                    disabled={save.isPending}
                    onClick={saveDraft}
                  >
                    {save.isPending ? 'Saving…' : 'Save draft'}
                  </button>
                )}
                {currentSession?.status === 'Draft' && (
                  <button
                    className="button button--primary"
                    disabled={submit.isPending}
                    onClick={submitAttendance}
                  >
                    {submit.isPending ? 'Submitting…' : 'Submit attendance'}
                  </button>
                )}
              </div>
            </>
          )}
          {(save.isError || submit.isError) && (
            <p className="field-error" role="alert">
              {save.error?.message ?? submit.error?.message}
            </p>
          )}
          {notice && (
            <p className="phase-success" role="status">
              {notice}
            </p>
          )}
        </section>
      ) : role === 'Principal' ? (
        <PrincipalAttendance
          sections={sections}
          sessions={sessions}
          records={workspace.data?.records ?? []}
          lock={lock}
          onLock={(session) => {
            if (
              window.confirm(
                `Lock the submitted session for ${session.date}? This demo action cannot be undone.`,
              )
            )
              lock.mutate(session.id)
          }}
        />
      ) : (
        <ReadOnlyAttendance
          role={role}
          sessions={sessions}
          records={workspace.data?.records ?? []}
          sections={sections}
        />
      )}
    </div>
  )
}

function PrincipalAttendance({
  sections,
  sessions,
  records,
  lock,
  onLock,
}: {
  sections: NonNullable<ReturnType<typeof useAttendanceWorkspace>['data']>['sections']
  sessions: readonly AttendanceSessionDto[]
  records: readonly AttendanceRecordDto[]
  lock: ReturnType<typeof useLockAttendance>
  onLock: (session: AttendanceSessionDto) => void
}) {
  const [filter, setFilter] = useState('all')
  const [correction, setCorrection] = useState<AttendanceSessionDto | null>(null)
  const [correctionLog, setCorrectionLog] = useState<{ date: string; reason: string } | null>(null)
  const filtered = sessions.filter((session) => filter === 'all' || session.sectionId === filter)
  return (
    <>
      <section className="phase-metrics">
        <Metric label="Sections" value={sections.length} />
        <Metric label="Sessions" value={sessions.length} />
        <Metric
          label="Submitted"
          value={sessions.filter((session) => session.status !== 'Draft').length}
        />
      </section>
      <section className="phase-panel">
        <div className="phase-panel-heading">
          <h3>Section/day summaries</h3>
          <select
            aria-label="Filter attendance by section"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">All sections</option>
            {sections.map((section) => (
              <option value={section.id} key={section.id}>
                {section.gradeName} · {section.name}
              </option>
            ))}
          </select>
        </div>
        {filtered.length ? (
          <div className="phase-table-wrap">
            <table className="phase-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Section</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Late</th>
                  <th>Excused</th>
                  <th>Status</th>
                  <th />
                  <th>Correction preview</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((session) => {
                  const sessionRecords = records.filter((record) => record.sessionId === session.id)
                  return (
                    <tr key={session.id}>
                      <td>{session.date}</td>
                      <td>
                        {sections.find((section) => section.id === session.sectionId)?.gradeName} ·{' '}
                        {sections.find((section) => section.id === session.sectionId)?.name}
                      </td>
                      {marks.map((mark) => (
                        <td key={mark}>
                          {sessionRecords.filter((record) => record.status === mark).length}
                        </td>
                      ))}
                      <td>
                        <span
                          className={`status-pill status-pill--${session.status.toLowerCase()}`}
                        >
                          {session.status}
                        </span>
                      </td>
                      <td>
                        {session.status === 'Submitted' && (
                          <button
                            className="text-link"
                            disabled={lock.isPending}
                            onClick={() => onLock(session)}
                          >
                            Lock
                          </button>
                        )}
                      </td>
                      <td>
                        {session.status !== 'Draft' && (
                          <button className="text-link" onClick={() => setCorrection(session)}>
                            Preview
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No attendance sessions match this section.</p>
        )}
        {lock.isError && (
          <p role="alert" className="field-error">
            {lock.error.message}
          </p>
        )}
      </section>
      {correctionLog && (
        <section className="phase-panel" role="status">
          <h3>Correction preview history</h3>
          <p>
            {correctionLog.date} · {correctionLog.reason}
          </p>
          <small>
            This preview is local to the current page and did not change submitted attendance.
          </small>
        </section>
      )}
      {correction && (
        <CorrectionPreview
          session={correction}
          onClose={() => setCorrection(null)}
          onSave={(reason) => {
            setCorrectionLog({ date: correction.date, reason })
            setCorrection(null)
          }}
        />
      )}
    </>
  )
}

const correctionSchema = z.object({
  reason: z.string().trim().min(8, 'Enter at least 8 characters describing the correction.'),
})
function CorrectionPreview({
  session,
  onClose,
  onSave,
}: {
  session: AttendanceSessionDto
  onClose: () => void
  onSave: (reason: string) => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof correctionSchema>>({ resolver: zodResolver(correctionSchema) })
  return (
    <dialog className="phase-dialog" open aria-labelledby="correction-title">
      <form className="phase-form" onSubmit={handleSubmit(({ reason }) => onSave(reason))}>
        <span className="eyebrow">DEMO WORKFLOW PREVIEW</span>
        <h2 id="correction-title">Attendance correction</h2>
        <p>
          Session {session.date} is {session.status.toLowerCase()}. This preview records a reason
          locally without changing the submitted records.
        </p>
        <label>
          Correction reason
          <textarea rows={4} {...register('reason')} />
        </label>
        {errors.reason && <span className="field-error">{errors.reason.message}</span>}
        <div className="phase-action-row">
          <button type="button" className="button button--secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button button--primary">Save preview</button>
        </div>
      </form>
    </dialog>
  )
}

function ReadOnlyAttendance({
  role,
  sessions,
  records,
  sections,
}: {
  role: string | undefined
  sessions: readonly AttendanceSessionDto[]
  records: readonly AttendanceRecordDto[]
  sections: NonNullable<ReturnType<typeof useAttendanceWorkspace>['data']>['sections']
}) {
  return (
    <>
      <section className="phase-metrics">
        <Metric label="Sessions" value={sessions.length} />
        <Metric
          label="Present"
          value={records.filter((record) => record.status === 'Present').length}
        />
        <Metric
          label="Absent"
          value={records.filter((record) => record.status === 'Absent').length}
        />
        <Metric
          label="Excused"
          value={records.filter((record) => record.status === 'Excused').length}
        />
      </section>
      <section className="phase-panel">
        <h3>{role === 'Parent' ? 'Linked children' : 'My attendance history'}</h3>
        {sessions.length ? (
          sessions
            .slice()
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((session) => {
              const sessionRecords = records.filter((record) => record.sessionId === session.id)
              const section = sections.find((item) => item.id === session.sectionId)
              return (
                <div className="attendance-history-row" key={session.id}>
                  <strong>
                    {session.date} · {section?.gradeName} {section?.name}
                  </strong>
                  {sessionRecords.map((record) => (
                    <span key={record.id}>
                      {role === 'Parent'
                        ? `${section?.students.find((student) => student.id === record.studentId)?.fullName ?? 'Linked student'} · `
                        : ''}
                      {record.status}
                      {record.remark ? ` · ${record.remark}` : ''}
                    </span>
                  ))}
                </div>
              )
            })
        ) : (
          <p>No attendance history is available for this account.</p>
        )}
      </section>
    </>
  )
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <article className="phase-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

export default AttendancePage

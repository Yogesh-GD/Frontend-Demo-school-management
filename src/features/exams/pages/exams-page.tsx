import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useBootstrap } from '@/features/demo-access/hooks'
import { useAcademicSnapshot } from '@/features/academic/hooks'
import {
  useExamWorkspace,
  usePublishExamResults,
  useSaveExam,
  useSaveExamPaper,
  useSaveExamResult,
  useSaveExamSchedule,
} from '@/features/exams/hooks'
import type { ExamDto, ExamResultDto, ExamScheduleDto } from '@/features/exams/api'

const examSchema = z.object({
  name: z.string().trim().min(3, 'Enter at least 3 characters.').max(80),
  termId: z.string().min(1, 'Choose a term.'),
})
const scheduleSchema = z.object({
  sectionId: z.string().min(1, 'Choose a section.'),
  subjectId: z.string().min(1, 'Choose a subject.'),
  startsAt: z.string().min(1, 'Choose a date and time.'),
  durationMinutes: z.number().int().min(15).max(240),
})
const paperSchema = z.object({
  fileName: z.string().trim().min(1, 'Enter paper metadata.').max(120),
})
const resultSchema = z.object({
  status: z.enum(['Scored', 'Absent']),
  score: z.number().min(0),
  maxScore: z.number().gt(0),
})

export function ExamsPage() {
  const { data: bootstrap } = useBootstrap()
  const exams = useExamWorkspace(bootstrap?.user.id)
  const academic = useAcademicSnapshot(bootstrap?.tenant?.id)
  const [editingExam, setEditingExam] = useState<ExamDto | null | undefined>(undefined)
  const [scheduleFor, setScheduleFor] = useState<ExamDto | null>(null)
  const [paperFor, setPaperFor] = useState<ExamScheduleDto | null>(null)
  const publish = usePublishExamResults()
  const role = bootstrap?.role.code
  const canCreateExam = role === 'Principal'
  const canSchedule = bootstrap?.effectivePermissions.includes('EXAMS.schedule.view') ?? false
  const canUpload = bootstrap?.effectivePermissions.includes('EXAMS.paper.upload') ?? false
  const canEnterMarks = bootstrap?.effectivePermissions.includes('EXAMS.marks.enter') ?? false
  const canPublish = bootstrap?.effectivePermissions.includes('EXAMS.result.publish') ?? false

  if (exams.isLoading || academic.isLoading)
    return (
      <div className="phase-page">
        <p>Loading exams and results…</p>
      </div>
    )
  if (exams.isError || academic.isError)
    return (
      <div className="phase-page">
        <p role="alert">Exam data could not be loaded.</p>
      </div>
    )
  const workspace = exams.data!
  const schoolData = academic.data!
  const parentOrStudent = role === 'Student' || role === 'Parent'
  const subjectsById = new Map(schoolData.subjects.map((subject) => [subject.id, subject.name]))
  const studentsById = new Map(schoolData.students.map((student) => [student.id, student.fullName]))

  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">EXAMS & RESULTS</span>
          <h2>{parentOrStudent ? 'Exam schedule and results' : 'Exams workspace'}</h2>
          <p>{bootstrap?.tenant?.name} · published results are clearly separated from drafts</p>
        </div>
        {canCreateExam && (
          <button className="button button--primary" onClick={() => setEditingExam(null)}>
            Create exam
          </button>
        )}
      </header>
      {parentOrStudent && (
        <section className="phase-panel">
          <h3>{role === 'Parent' ? 'Linked children' : 'My report card preview'}</h3>
          <p>Only published results for this account are included.</p>
          <button className="button button--secondary" onClick={() => window.print()}>
            Print report card preview
          </button>
        </section>
      )}
      <div className="exam-card-list">
        {workspace.exams.map((exam) => {
          const schedules = workspace.schedules.filter((schedule) => schedule.examId === exam.id)
          const results = workspace.results.filter((result) => result.examId === exam.id)
          const hasDraftResults = results.some((result) => !result.published)
          return (
            <article className="phase-panel exam-card" key={exam.id}>
              <div className="exam-card-title">
                <div>
                  <span className="eyebrow">
                    {schoolData.terms.find((term) => term.id === exam.termId)?.label ?? 'Term'}
                  </span>
                  <h3>{exam.name}</h3>
                </div>
                <span className={`status-pill status-pill--${exam.status.toLowerCase()}`}>
                  {exam.status}
                </span>
              </div>
              <div className="exam-card-meta">
                <span>
                  {schedules.length} schedule{schedules.length === 1 ? '' : 's'}
                </span>
                <span>
                  {results.length} result{results.length === 1 ? '' : 's'}
                </span>
                {hasDraftResults && (
                  <span className="status-pill status-pill--draft">Unpublished results</span>
                )}
              </div>
              {canCreateExam && exam.status === 'Draft' && (
                <button className="text-link" onClick={() => setEditingExam(exam)}>
                  Edit exam details
                </button>
              )}
              {canSchedule && exam.status === 'Draft' && (
                <button className="button button--secondary" onClick={() => setScheduleFor(exam)}>
                  Add schedule
                </button>
              )}
              {schedules.length > 0 && (
                <div className="exam-schedule-list">
                  {schedules.map((schedule) => {
                    const section = schoolData.sections.find(
                      (item) => item.id === schedule.sectionId,
                    )
                    const gradeName =
                      schoolData.grades.find((grade) => grade.id === section?.gradeId)?.name ??
                      'Grade'
                    const scheduleResults = results.filter(
                      (result) =>
                        result.subjectId === schedule.subjectId &&
                        section &&
                        schoolData.students.some(
                          (student) =>
                            student.id === result.studentId && student.sectionId === section.id,
                        ),
                    )
                    return (
                      <section className="exam-schedule" key={schedule.id}>
                        <div className="exam-schedule-header">
                          <div>
                            <strong>
                              {gradeName} · {section?.name} ·{' '}
                              {subjectsById.get(schedule.subjectId) ?? 'Subject'}
                            </strong>
                            {Date.parse(schedule.startsAt) > Date.now() && (
                              <span className="status-pill status-pill--active">Upcoming</span>
                            )}
                            <small>
                              {new Date(schedule.startsAt).toLocaleString()} ·{' '}
                              {schedule.durationMinutes} minutes
                            </small>
                          </div>
                          {canUpload && exam.status === 'Draft' && (
                            <button className="text-link" onClick={() => setPaperFor(schedule)}>
                              Add paper metadata
                            </button>
                          )}
                        </div>
                        {workspace.papers
                          .filter((paper) => paper.scheduleId === schedule.id)
                          .map((paper) => (
                            <small className="exam-paper-chip" key={paper.id}>
                              Paper metadata: {paper.fileName}
                            </small>
                          ))}
                        {canEnterMarks && exam.status === 'Draft' && (
                          <details className="exam-marks-details">
                            <summary>Enter marks</summary>
                            <div className="phase-table-wrap">
                              <table className="phase-table">
                                <thead>
                                  <tr>
                                    <th>Student</th>
                                    <th>Mark / status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {schoolData.students
                                    .filter((student) => student.sectionId === schedule.sectionId)
                                    .map((student) => (
                                      <ResultEditor
                                        key={`${exam.id}:${schedule.id}:${student.id}`}
                                        exam={exam}
                                        schedule={schedule}
                                        studentId={student.id}
                                        studentName={student.fullName}
                                        current={workspace.results.find(
                                          (result) =>
                                            result.examId === exam.id &&
                                            result.studentId === student.id &&
                                            result.subjectId === schedule.subjectId,
                                        )}
                                      />
                                    ))}
                                </tbody>
                              </table>
                            </div>
                          </details>
                        )}
                        {scheduleResults.length > 0 && (
                          <div className="phase-table-wrap">
                            <table className="phase-table">
                              <thead>
                                <tr>
                                  <th>Student</th>
                                  <th>Result</th>
                                  <th>Publication</th>
                                </tr>
                              </thead>
                              <tbody>
                                {scheduleResults.map((result) => (
                                  <tr key={result.id}>
                                    <td>
                                      {studentsById.get(result.studentId) ?? 'Linked student'}
                                    </td>
                                    <td>
                                      {result.status === 'Absent'
                                        ? 'Absent'
                                        : `${result.score} / ${result.maxScore}`}
                                    </td>
                                    <td>{result.published ? 'Published' : 'Unpublished draft'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </section>
                    )
                  })}
                </div>
              )}
              {canPublish && exam.status === 'Draft' && (
                <button
                  className="button button--primary"
                  disabled={!results.length || publish.isPending}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Publish ${results.length} result${results.length === 1 ? '' : 's'} for ${exam.name}? Students and linked parents will be able to view them.`,
                      )
                    )
                      publish.mutate(exam.id)
                  }}
                >
                  {publish.isPending ? 'Publishing…' : 'Publish results'}
                </button>
              )}
            </article>
          )
        })}
        {workspace.exams.length === 0 && (
          <section className="phase-panel">
            <h3>No exams available</h3>
            <p>There are no exams for this account yet.</p>
          </section>
        )}
      </div>
      {publish.isError && (
        <p role="alert" className="field-error">
          {publish.error.message}
        </p>
      )}
      {editingExam !== undefined && (
        <ExamEditor
          initial={editingExam}
          tenantId={workspace.tenantId}
          terms={schoolData.terms}
          onClose={() => setEditingExam(undefined)}
        />
      )}
      {scheduleFor && (
        <ScheduleEditor
          exam={scheduleFor}
          sections={schoolData.sections.map((section) => ({
            ...section,
            gradeName:
              schoolData.grades.find((grade) => grade.id === section.gradeId)?.name ?? 'Grade',
          }))}
          subjects={schoolData.subjects}
          onClose={() => setScheduleFor(null)}
        />
      )}
      {paperFor && <PaperEditor schedule={paperFor} onClose={() => setPaperFor(null)} />}
    </div>
  )
}

function ExamEditor({
  initial,
  tenantId,
  terms,
  onClose,
}: {
  initial: ExamDto | null
  tenantId: string
  terms: readonly { id: string; label: string }[]
  onClose: () => void
}) {
  const save = useSaveExam()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof examSchema>>({
    resolver: zodResolver(examSchema),
    defaultValues: initial ? { name: initial.name, termId: initial.termId } : undefined,
  })
  return (
    <dialog className="phase-dialog" open aria-labelledby="exam-editor-title">
      <form
        className="phase-form"
        onSubmit={handleSubmit((values) =>
          save.mutate({ ...values, tenantId, id: initial?.id }, { onSuccess: onClose }),
        )}
      >
        <span className="eyebrow">EXAM DETAILS</span>
        <h2 id="exam-editor-title">{initial ? 'Edit exam' : 'Create exam'}</h2>
        <label>
          Exam name
          <input {...register('name')} />
        </label>
        {errors.name && <span className="field-error">{errors.name.message}</span>}
        <label>
          Term
          <select {...register('termId')}>
            <option value="">Choose a term</option>
            {terms.map((term) => (
              <option key={term.id} value={term.id}>
                {term.label}
              </option>
            ))}
          </select>
        </label>
        {errors.termId && <span className="field-error">{errors.termId.message}</span>}
        {save.isError && (
          <p role="alert" className="field-error">
            {save.error.message}
          </p>
        )}
        <DialogActions onClose={onClose} pending={save.isPending} label="Save exam" />
      </form>
    </dialog>
  )
}

function ScheduleEditor({
  exam,
  sections,
  subjects,
  onClose,
}: {
  exam: ExamDto
  sections: readonly { id: string; name: string; gradeName: string }[]
  subjects: readonly { id: string; name: string }[]
  onClose: () => void
}) {
  const save = useSaveExamSchedule()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof scheduleSchema>>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: { durationMinutes: 60 },
  })
  return (
    <dialog className="phase-dialog" open aria-labelledby="schedule-editor-title">
      <form
        className="phase-form"
        onSubmit={handleSubmit((values) =>
          save.mutate(
            { ...values, examId: exam.id, startsAt: new Date(values.startsAt).toISOString() },
            { onSuccess: onClose },
          ),
        )}
      >
        <span className="eyebrow">EXAM SCHEDULE</span>
        <h2 id="schedule-editor-title">Add schedule</h2>
        <label>
          Section
          <select {...register('sectionId')}>
            <option value="">Choose a section</option>
            {sections.map((item) => (
              <option value={item.id} key={item.id}>
                {item.gradeName} · {item.name}
              </option>
            ))}
          </select>
        </label>
        {errors.sectionId && <span className="field-error">{errors.sectionId.message}</span>}
        <label>
          Subject
          <select {...register('subjectId')}>
            <option value="">Choose a subject</option>
            {subjects.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {errors.subjectId && <span className="field-error">{errors.subjectId.message}</span>}
        <label>
          Starts at
          <input type="datetime-local" {...register('startsAt')} />
        </label>
        {errors.startsAt && <span className="field-error">{errors.startsAt.message}</span>}
        <label>
          Duration (minutes)
          <input
            type="number"
            min="15"
            max="240"
            {...register('durationMinutes', { valueAsNumber: true })}
          />
        </label>
        {errors.durationMinutes && (
          <span className="field-error">Use a duration from 15 to 240 minutes.</span>
        )}
        {save.isError && (
          <p role="alert" className="field-error">
            {save.error.message}
          </p>
        )}
        <DialogActions onClose={onClose} pending={save.isPending} label="Save schedule" />
      </form>
    </dialog>
  )
}

function PaperEditor({ schedule, onClose }: { schedule: ExamScheduleDto; onClose: () => void }) {
  const save = useSaveExamPaper()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof paperSchema>>({ resolver: zodResolver(paperSchema) })
  return (
    <dialog className="phase-dialog" open aria-labelledby="paper-editor-title">
      <form
        className="phase-form"
        onSubmit={handleSubmit((values) =>
          save.mutate(
            { scheduleId: schedule.id, fileName: values.fileName },
            { onSuccess: onClose },
          ),
        )}
      >
        <span className="eyebrow">DEMO FILE METADATA</span>
        <h2 id="paper-editor-title">Add paper metadata</h2>
        <p>No document is uploaded or stored. Enter a display name to preview the record.</p>
        <label>
          Paper name
          <input {...register('fileName')} placeholder="e.g. Winter Science paper.pdf" />
        </label>
        {errors.fileName && <span className="field-error">{errors.fileName.message}</span>}
        {save.isError && (
          <p role="alert" className="field-error">
            {save.error.message}
          </p>
        )}
        <DialogActions onClose={onClose} pending={save.isPending} label="Save metadata" />
      </form>
    </dialog>
  )
}

function ResultEditor({
  exam,
  schedule,
  studentId,
  studentName,
  current,
}: {
  exam: ExamDto
  schedule: ExamScheduleDto
  studentId: string
  studentName: string
  current?: ExamResultDto
}) {
  const save = useSaveExamResult()
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm<z.infer<typeof resultSchema>>({
    resolver: zodResolver(resultSchema),
    defaultValues: {
      status: current?.status ?? 'Scored',
      score: current?.score ?? 0,
      maxScore: current?.maxScore ?? 100,
    },
  })
  const status = watch('status')
  return (
    <tr>
      <td>{studentName}</td>
      <td>
        <form
          className="result-entry-form"
          onSubmit={handleSubmit((values) =>
            save.mutate(
              { examId: exam.id, studentId, subjectId: schedule.subjectId, ...values },
              { onSuccess: () => reset(values) },
            ),
          )}
        >
          <select aria-label={`Result status for ${studentName}`} {...register('status')}>
            <option value="Scored">Scored</option>
            <option value="Absent">Absent</option>
          </select>
          <input
            aria-label={`Score for ${studentName}`}
            type="number"
            min="0"
            max="10000"
            step="0.5"
            disabled={status === 'Absent'}
            {...register('score', { valueAsNumber: true })}
          />
          <span>/</span>
          <input
            aria-label={`Maximum score for ${studentName}`}
            type="number"
            min="1"
            max="10000"
            step="0.5"
            {...register('maxScore', { valueAsNumber: true })}
          />
          <button className="text-link" disabled={!isDirty || save.isPending}>
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
          {errors.score && <span className="field-error">Check the score.</span>}
          {errors.maxScore && <span className="field-error">Check the maximum.</span>}
          {save.isError && <span className="field-error">{save.error.message}</span>}
        </form>
      </td>
      <td>{current?.published ? 'Published' : 'Draft'}</td>
    </tr>
  )
}

function DialogActions({
  onClose,
  pending,
  label,
}: {
  onClose: () => void
  pending: boolean
  label: string
}) {
  return (
    <div className="phase-action-row">
      <button type="button" className="button button--secondary" onClick={onClose}>
        Cancel
      </button>
      <button className="button button--primary" disabled={pending}>
        {pending ? 'Saving…' : label}
      </button>
    </div>
  )
}

export default ExamsPage

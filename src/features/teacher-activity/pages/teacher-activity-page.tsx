import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useBootstrap } from '@/features/demo-access/hooks'
import { useAcademicSnapshot } from '@/features/academic/hooks'
import {
  useAddTeacherActivity,
  useTeacherActivityWorkspace,
} from '@/features/teacher-activity/hooks'

const activitySchema = z.object({
  sectionId: z.string().min(1, 'Choose a section.'),
  subjectId: z.string().min(1, 'Choose a subject.'),
  kind: z.enum(['LessonNote', 'Homework']),
  title: z.string().trim().min(3, 'Enter at least 3 characters.').max(120),
})

export function TeacherActivityPage() {
  const { data: bootstrap } = useBootstrap()
  const activity = useTeacherActivityWorkspace(bootstrap?.user.id)
  const academic = useAcademicSnapshot(bootstrap?.tenant?.id)
  const add = useAddTeacherActivity()
  const [filter, setFilter] = useState<'all' | 'LessonNote' | 'Homework'>('all')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('')
  const [search, setSearch] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const canCreate =
    bootstrap?.effectivePermissions.includes('TEACHER_ACTIVITY.activity.create') ?? false
  const visible = useMemo(
    () =>
      (activity.data ?? [])
        .filter((item) => {
          const subject =
            academic.data?.subjects.find((entry) => entry.id === item.subjectId)?.name ?? ''
          const section = academic.data?.sections.find((entry) => entry.id === item.sectionId)
          const textMatch =
            `${item.title} ${subject} ${section?.gradeId ?? ''} ${section?.name ?? ''}`
              .toLowerCase()
              .includes(search.toLowerCase())
          return (
            (filter === 'all' || item.kind === filter) &&
            (subjectFilter === 'all' || item.subjectId === subjectFilter) &&
            (!dateFilter || item.occurredAt.slice(0, 10) === dateFilter) &&
            textMatch
          )
        })
        .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
    [academic.data, activity.data, dateFilter, filter, search, subjectFilter],
  )

  if (activity.isLoading || academic.isLoading)
    return (
      <div className="phase-page">
        <p>Loading teacher activity…</p>
      </div>
    )
  if (activity.isError || academic.isError)
    return (
      <div className="phase-page">
        <p role="alert">Teacher activity could not be loaded.</p>
      </div>
    )
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">TEACHER ACTIVITY</span>
          <h2>Classroom timeline</h2>
          <p>
            {bootstrap?.role.code === 'Principal'
              ? 'School activity across your teachers'
              : 'Your notes and homework for assigned classes'}
          </p>
        </div>
        {canCreate && (
          <button className="button button--primary" onClick={() => setEditorOpen(true)}>
            Add activity
          </button>
        )}
      </header>
      <section className="phase-panel">
        <div className="activity-filters">
          <div className="phase-filters" role="group" aria-label="Filter activity type">
            {(['all', 'LessonNote', 'Homework'] as const).map((item) => (
              <button
                key={item}
                className={filter === item ? 'is-selected' : ''}
                onClick={() => setFilter(item)}
              >
                {item === 'all'
                  ? 'All activity'
                  : item === 'LessonNote'
                    ? 'Lesson notes'
                    : 'Homework'}
              </button>
            ))}
          </div>
          <label>
            Date
            <input
              aria-label="Filter activity by date"
              type="date"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
            />
          </label>
          <label>
            Subject
            <select
              aria-label="Filter activity by subject"
              value={subjectFilter}
              onChange={(event) => setSubjectFilter(event.target.value)}
            >
              <option value="all">All subjects</option>
              {academic.data?.subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
          <input
            aria-label="Search teacher activity"
            placeholder="Search activity…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="activity-timeline">
          {visible.map((item) => {
            const section = academic.data?.sections.find((entry) => entry.id === item.sectionId)
            const teacher = academic.data?.teachers.find((entry) => entry.id === item.teacherId)
            return (
              <article className="activity-timeline-item" key={item.id}>
                <span className="activity-timeline-mark" />
                <div>
                  <div className="activity-row-title">
                    <strong>{item.title}</strong>
                    <span className="status-pill">
                      {item.kind === 'LessonNote' ? 'Lesson note' : 'Homework'}
                    </span>
                  </div>
                  <p>
                    {teacher?.fullName ?? 'Teacher'} ·{' '}
                    {academic.data?.grades.find((grade) => grade.id === section?.gradeId)?.name}{' '}
                    {section?.name} ·{' '}
                    {academic.data?.subjects.find((subject) => subject.id === item.subjectId)
                      ?.name ?? 'Subject'}
                  </p>
                  <small>{new Date(item.occurredAt).toLocaleString()} · Demo activity</small>
                </div>
              </article>
            )
          })}
          {visible.length === 0 && (
            <div className="empty-state">
              <h3>No activity found</h3>
              <p>Adjust the filters or add a new activity entry.</p>
            </div>
          )}
        </div>
      </section>
      {editorOpen && (
        <ActivityEditor
          sections={academic.data?.sections ?? []}
          subjects={academic.data?.subjects ?? []}
          add={add}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </div>
  )
}

function ActivityEditor({
  sections,
  subjects,
  add,
  onClose,
}: {
  sections: readonly { id: string; name: string; gradeId: string }[]
  subjects: readonly { id: string; name: string }[]
  add: ReturnType<typeof useAddTeacherActivity>
  onClose: () => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof activitySchema>>({
    resolver: zodResolver(activitySchema),
    defaultValues: { kind: 'LessonNote' },
  })
  return (
    <dialog className="phase-dialog" open aria-labelledby="activity-editor-title">
      <form
        className="phase-form"
        onSubmit={handleSubmit((values) => add.mutate(values, { onSuccess: onClose }))}
      >
        <span className="eyebrow">MANUAL DEMO ENTRY</span>
        <h2 id="activity-editor-title">Add classroom activity</h2>
        <label>
          Section
          <select {...register('sectionId')}>
            <option value="">Choose a section</option>
            {sections.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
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
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {errors.subjectId && <span className="field-error">{errors.subjectId.message}</span>}
        <label>
          Activity type
          <select {...register('kind')}>
            <option value="LessonNote">Lesson note</option>
            <option value="Homework">Homework</option>
          </select>
        </label>
        <label>
          Title
          <input {...register('title')} placeholder="What happened in class?" />
        </label>
        {errors.title && <span className="field-error">{errors.title.message}</span>}
        {add.isError && (
          <p role="alert" className="field-error">
            {add.error.message}
          </p>
        )}
        <div className="phase-action-row">
          <button type="button" className="button button--secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button button--primary" disabled={add.isPending}>
            {add.isPending ? 'Saving…' : 'Save activity'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default TeacherActivityPage

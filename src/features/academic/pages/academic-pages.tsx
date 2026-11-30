import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useBootstrap } from '@/features/demo-access/hooks'
import { useAcademicSnapshot, useSaveStudent, useSaveTeacher } from '@/features/academic/hooks'

type RecordType = 'students' | 'teachers' | 'classes' | 'subjects' | 'years' | 'guardians'
const recordLabels: Record<RecordType, string> = {
  students: 'Students',
  teachers: 'Teachers',
  classes: 'Classes & sections',
  subjects: 'Subjects',
  years: 'Academic years',
  guardians: 'Guardians',
}

const studentSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter at least 2 characters.').max(80),
  admissionCode: z.string().trim().min(2, 'Enter an admission code.'),
  gradeId: z.string().min(1, 'Choose a grade.'),
  sectionId: z.string().min(1, 'Choose a section.'),
})
const teacherSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter at least 2 characters.').max(80),
  staffCode: z.string().trim().min(2, 'Enter a staff code.'),
  subjectId: z.string().min(1, 'Choose a subject.'),
})

export function AcademicDirectoryPage() {
  const { data: bootstrap } = useBootstrap()
  const snapshot = useAcademicSnapshot(bootstrap?.tenant?.id)
  const [type, setType] = useState<RecordType>('students')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<{ type: 'students' | 'teachers'; id?: string } | null>(
    null,
  )
  const canManage = bootstrap?.effectivePermissions.includes('ACADEMIC.student.manage') ?? false
  const canManageTeachers =
    bootstrap?.effectivePermissions.includes('ACADEMIC.teacher.manage') ?? false
  const tenantId = bootstrap?.tenant?.id
  const records: { id: string; primary: string; secondary: string; detail?: string }[] =
    useMemo(() => {
      const data = snapshot.data
      if (!data) return [] as { id: string; primary: string; secondary: string; detail?: string }[]
      if (type === 'students')
        return data.students.map((item) => ({
          id: item.id,
          primary: item.fullName,
          secondary: item.admissionCode,
          detail: `${data.grades.find((grade) => grade.id === item.gradeId)?.name ?? 'Class'} · ${data.sections.find((section) => section.id === item.sectionId)?.name ?? 'Section'}`,
        }))
      if (type === 'teachers')
        return data.teachers.map((item) => ({
          id: item.id,
          primary: item.fullName,
          secondary: item.staffCode,
          detail:
            item.subjectIds
              .map((id) => data.subjects.find((subject) => subject.id === id)?.name)
              .filter(Boolean)
              .join(', ') || 'No subjects assigned',
        }))
      if (type === 'classes')
        return data.sections.map((item) => ({
          id: item.id,
          primary: `${data.grades.find((grade) => grade.id === item.gradeId)?.name ?? 'Class'} · ${item.name}`,
          secondary: `Homeroom: ${data.teachers.find((teacher) => teacher.id === item.homeroomTeacherId)?.fullName ?? 'Not assigned'}`,
        }))
      if (type === 'subjects')
        return data.subjects.map((item) => ({
          id: item.id,
          primary: item.name,
          secondary: item.code,
        }))
      if (type === 'years')
        return data.academicYears.map((item) => ({
          id: item.id,
          primary: item.label,
          secondary: item.current ? 'Current academic year' : 'Previous academic year',
          detail:
            data.terms
              .filter((term) => term.academicYearId === item.id)
              .map((term) => term.label)
              .join(' · ') || 'No terms',
        }))
      return data.guardians.map((item) => ({
        id: item.id,
        primary: item.fullName,
        secondary: item.relationship,
        detail: `${item.studentIds.length} linked student${item.studentIds.length === 1 ? '' : 's'}`,
      }))
    }, [snapshot.data, type])
  const filtered = records.filter((item) =>
    `${item.primary} ${item.secondary} ${item.detail ?? ''}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  )

  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">ACADEMIC STRUCTURE</span>
          <h2>School records</h2>
          <p>{bootstrap?.tenant?.name} · linked demo records</p>
        </div>
        {(canManage || canManageTeachers) && (
          <div className="phase-action-row">
            {canManageTeachers && (
              <button
                className="button button--secondary"
                onClick={() => setEditing({ type: 'teachers' })}
              >
                Add teacher
              </button>
            )}
            {canManage && (
              <button
                className="button button--primary"
                onClick={() => setEditing({ type: 'students' })}
              >
                Add student
              </button>
            )}
          </div>
        )}
      </header>
      <div className="phase-filters" role="tablist" aria-label="Academic record type">
        {(Object.keys(recordLabels) as RecordType[]).map((item) => (
          <button
            role="tab"
            aria-selected={type === item}
            key={item}
            className={type === item ? 'is-selected' : ''}
            onClick={() => {
              setType(item)
              setSearch('')
            }}
          >
            {recordLabels[item]}
          </button>
        ))}
      </div>
      <section className="phase-panel">
        <div className="phase-panel-heading">
          <h3>{recordLabels[type]}</h3>
          <input
            aria-label={`Search ${recordLabels[type].toLowerCase()}`}
            placeholder={`Search ${recordLabels[type].toLowerCase()}…`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {snapshot.isLoading ? (
          <p>Loading school records…</p>
        ) : snapshot.isError ? (
          <p role="alert">School records could not be loaded.</p>
        ) : (
          <div className="phase-table-wrap">
            <table className="phase-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code / relationship</th>
                  <th>Details</th>
                  <th> </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>{item.primary}</td>
                    <td>{item.secondary}</td>
                    <td>{item.detail ?? '—'}</td>
                    <td>
                      {(type === 'students' || type === 'teachers') && (
                        <>
                          <Link to={`/app/academics/${type}/${item.id}`} className="text-link">
                            View profile
                          </Link>
                          {(type === 'students' ? canManage : canManageTeachers) && (
                            <button
                              className="text-link phase-edit-link"
                              onClick={() => setEditing({ type, id: item.id })}
                            >
                              Edit
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <p>No matching records.</p>}
          </div>
        )}
      </section>
      {editing?.type === 'students' && tenantId && snapshot.data && (
        <StudentEditor
          tenantId={tenantId}
          grades={snapshot.data.grades}
          sections={snapshot.data.sections}
          initial={snapshot.data.students.find((item) => item.id === editing.id)}
          onClose={() => setEditing(null)}
        />
      )}
      {editing?.type === 'teachers' && tenantId && snapshot.data && (
        <TeacherEditor
          tenantId={tenantId}
          subjects={snapshot.data.subjects}
          initial={snapshot.data.teachers.find((item) => item.id === editing.id)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function StudentEditor({
  tenantId,
  grades,
  sections,
  initial,
  onClose,
}: {
  tenantId: string
  grades: readonly { id: string; name: string }[]
  sections: readonly { id: string; gradeId: string; name: string }[]
  initial?: {
    id: string
    userId: string
    fullName: string
    admissionCode: string
    gradeId: string
    sectionId: string
  }
  onClose: () => void
}) {
  const save = useSaveStudent()
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<z.infer<typeof studentSchema>>({
    resolver: zodResolver(studentSchema),
    defaultValues: initial,
  })
  const selectedGrade = watch('gradeId')
  const availableSections = sections.filter((item) => item.gradeId === selectedGrade)
  const submit = handleSubmit((values) =>
    save.mutate(
      {
        ...values,
        tenantId,
        userId: initial?.userId ?? `demo-person-${Date.now()}`,
        id: initial?.id,
      },
      { onSuccess: onClose },
    ),
  )
  return (
    <dialog className="phase-dialog" open aria-labelledby="student-editor-title">
      <form className="phase-form" onSubmit={submit}>
        <span className="eyebrow">ACADEMIC RECORD</span>
        <h2 id="student-editor-title">{initial ? 'Edit student' : 'Add student'}</h2>
        <label>
          Full name
          <input {...register('fullName')} />
        </label>
        {errors.fullName && <span className="field-error">{errors.fullName.message}</span>}
        <label>
          Admission code
          <input {...register('admissionCode')} />
        </label>
        {errors.admissionCode && (
          <span className="field-error">{errors.admissionCode.message}</span>
        )}
        <label>
          Grade
          <select {...register('gradeId')}>
            <option value="">Choose a grade</option>
            {grades.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {errors.gradeId && <span className="field-error">{errors.gradeId.message}</span>}
        <label>
          Section
          <select {...register('sectionId')}>
            <option value="">Choose a section</option>
            {availableSections.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {errors.sectionId && <span className="field-error">{errors.sectionId.message}</span>}
        {save.isError && (
          <p role="alert" className="field-error">
            {save.error.message}
          </p>
        )}
        <div className="phase-action-row">
          <button type="button" className="button button--secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button button--primary" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save student'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

function TeacherEditor({
  tenantId,
  subjects,
  initial,
  onClose,
}: {
  tenantId: string
  subjects: readonly { id: string; name: string }[]
  initial?: {
    id: string
    userId: string
    fullName: string
    staffCode: string
    subjectIds: readonly string[]
  }
  onClose: () => void
}) {
  const save = useSaveTeacher()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof teacherSchema>>({
    resolver: zodResolver(teacherSchema),
    defaultValues: initial
      ? {
          fullName: initial.fullName,
          staffCode: initial.staffCode,
          subjectId: initial.subjectIds[0] ?? '',
        }
      : undefined,
  })
  const submit = handleSubmit((values) =>
    save.mutate(
      {
        tenantId,
        fullName: values.fullName,
        staffCode: values.staffCode,
        subjectIds: [values.subjectId],
        userId: initial?.userId ?? `demo-person-${Date.now()}`,
        id: initial?.id,
      },
      { onSuccess: onClose },
    ),
  )
  return (
    <dialog className="phase-dialog" open aria-labelledby="teacher-editor-title">
      <form className="phase-form" onSubmit={submit}>
        <span className="eyebrow">ACADEMIC RECORD</span>
        <h2 id="teacher-editor-title">{initial ? 'Edit teacher' : 'Add teacher'}</h2>
        <label>
          Full name
          <input {...register('fullName')} />
        </label>
        {errors.fullName && <span className="field-error">{errors.fullName.message}</span>}
        <label>
          Staff code
          <input {...register('staffCode')} />
        </label>
        {errors.staffCode && <span className="field-error">{errors.staffCode.message}</span>}
        <label>
          Primary subject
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
        {save.isError && (
          <p role="alert" className="field-error">
            {save.error.message}
          </p>
        )}
        <div className="phase-action-row">
          <button type="button" className="button button--secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button button--primary" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save teacher'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export function AcademicRecordPage() {
  const { kind, recordId } = useParams()
  const navigate = useNavigate()
  const { data: bootstrap } = useBootstrap()
  const snapshot = useAcademicSnapshot(bootstrap?.tenant?.id)
  if (snapshot.isLoading) return <p>Loading academic profile…</p>
  if (snapshot.isError || !snapshot.data || !recordId)
    return <p role="alert">Academic profile could not be loaded.</p>
  const data = snapshot.data
  if (kind === 'students') {
    const student = data.students.find((item) => item.id === recordId)
    if (!student) return <p>This student is not available in the current school view.</p>
    const grade = data.grades.find((item) => item.id === student.gradeId)
    const section = data.sections.find((item) => item.id === student.sectionId)
    const enrollment = data.enrollments.filter((item) => item.studentId === student.id)
    const guardians = data.guardians.filter((item) => item.studentIds.includes(student.id))
    return (
      <div className="phase-page">
        <button className="text-link" onClick={() => navigate('/app/academics')}>
          ← School records
        </button>
        <header className="phase-heading">
          <div>
            <span className="eyebrow">STUDENT PROFILE</span>
            <h2>{student.fullName}</h2>
            <p>
              {student.admissionCode} · {grade?.name} · Section {section?.name}
            </p>
          </div>
        </header>
        <div className="phase-child-grid">
          <section className="phase-panel">
            <h3>Personal and class</h3>
            <p>Current grade: {grade?.name ?? 'Not assigned'}</p>
            <p>Current section: {section?.name ?? 'Not assigned'}</p>
          </section>
          <section className="phase-panel">
            <h3>Guardians</h3>
            {guardians.map((item) => (
              <p key={item.id}>
                {item.fullName} · {item.relationship}
              </p>
            ))}
            {guardians.length === 0 && <p>No linked guardian is available.</p>}
          </section>
          <section className="phase-panel">
            <h3>Enrollment history</h3>
            {enrollment.map((item) => (
              <p key={item.id}>
                {data.academicYears.find((year) => year.id === item.academicYearId)?.label ??
                  'Academic year'}{' '}
                · {item.status}
              </p>
            ))}
            {enrollment.length === 0 && <p>No enrollment history is available.</p>}
          </section>
        </div>
        <section className="phase-panel">
          <h3>Related areas</h3>
          <div className="phase-link-row">
            <Link to="/app/attendance">Attendance summary</Link>
            <Link to="/app/exams">Published results</Link>
            <Link to="/app/fees">Fee status</Link>
          </div>
          <p>Attendance, exam and fee details are available in their respective areas.</p>
        </section>
      </div>
    )
  }
  if (kind === 'teachers') {
    const teacher = data.teachers.find((item) => item.id === recordId)
    if (!teacher) return <p>This teacher is not available in the current school view.</p>
    const assignments = data.teacherAssignments.filter((item) => item.teacherId === teacher.id)
    return (
      <div className="phase-page">
        <button className="text-link" onClick={() => navigate('/app/academics')}>
          ← School records
        </button>
        <header className="phase-heading">
          <div>
            <span className="eyebrow">TEACHER PROFILE</span>
            <h2>{teacher.fullName}</h2>
            <p>
              {teacher.staffCode} ·{' '}
              {data.subjects
                .filter((item) => teacher.subjectIds.includes(item.id))
                .map((item) => item.name)
                .join(', ')}
            </p>
          </div>
        </header>
        <section className="phase-panel">
          <h3>Teaching assignments</h3>
          {assignments.map((item) => (
            <p key={item.id}>
              {
                data.grades.find(
                  (grade) =>
                    grade.id ===
                    data.sections.find((section) => section.id === item.sectionId)?.gradeId,
                )?.name
              }{' '}
              · {data.sections.find((section) => section.id === item.sectionId)?.name} ·{' '}
              {data.subjects.find((subject) => subject.id === item.subjectId)?.name}
            </p>
          ))}
          {assignments.length === 0 && <p>No sections are assigned yet.</p>}
        </section>
        <section className="phase-panel">
          <h3>Teacher tools</h3>
          <div className="phase-link-row">
            <Link to="/app/attendance">Attendance sessions</Link>
            <Link to="/app/activity">Teaching activity</Link>
            <Link to="/app/syllabus">Syllabus progress</Link>
          </div>
        </section>
      </div>
    )
  }
  return <p>That academic profile was not found.</p>
}

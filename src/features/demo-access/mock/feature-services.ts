import type { FeatureServices } from '@/shared/data/feature-services'
import type { MockDemoStore } from '@/shared/data/mock-demo-store'
import { fromMinorUnits, toMinorUnits } from '@/shared/lib/money'

const MOCK_DELAY_MS = 140

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

function copy<T>(rows: readonly T[]): T[] {
  return rows.map((row) => structuredClone(row))
}

export function createMockFeatureServices(store: MockDemoStore): FeatureServices {
  return {
    academic: {
      async getAcademicSnapshot(tenantId, userId) {
        await delay()
        const data = store.data
        const viewer = data.users.find((item) => item.id === userId)
        if (
          !viewer ||
          viewer.tenantId !== tenantId ||
          !['Principal', 'Teacher', 'Student', 'Parent'].includes(viewer.roleCode)
        ) {
          throw new Error('Academic records are unavailable for this demo account.')
        }
        const academicYears = data.academicYears.filter((item) => item.tenantId === tenantId)
        const yearIds = new Set(academicYears.map((item) => item.id))
        const terms = data.terms.filter((item) => yearIds.has(item.academicYearId))
        const grades = data.grades.filter((item) => item.tenantId === tenantId)
        const gradeIds = new Set(grades.map((item) => item.id))
        let sections = data.sections.filter((item) => gradeIds.has(item.gradeId))
        let students = data.students.filter((item) => item.tenantId === tenantId)
        let teachers = data.teachers.filter((item) => item.tenantId === tenantId)
        if (viewer?.roleCode === 'Student') {
          students = students.filter((item) => item.userId === viewer.id)
          const ownSectionIds = new Set(students.map((item) => item.sectionId))
          sections = sections.filter((item) => ownSectionIds.has(item.id))
          const homeroomTeachers = new Set(sections.map((item) => item.homeroomTeacherId))
          const assignedTeachers = new Set(
            data.teacherAssignments
              .filter((item) => ownSectionIds.has(item.sectionId))
              .map((item) => item.teacherId),
          )
          teachers = teachers.filter(
            (item) => homeroomTeachers.has(item.id) || assignedTeachers.has(item.id),
          )
        }
        if (viewer?.roleCode === 'Parent') {
          const linked = new Set(
            data.guardians.find((item) => item.userId === viewer.id)?.studentIds ?? [],
          )
          students = students.filter((item) => linked.has(item.id))
          const ownSectionIds = new Set(students.map((item) => item.sectionId))
          sections = sections.filter((item) => ownSectionIds.has(item.id))
          const homeroomTeachers = new Set(sections.map((item) => item.homeroomTeacherId))
          const assignedTeachers = new Set(
            data.teacherAssignments
              .filter((item) => ownSectionIds.has(item.sectionId))
              .map((item) => item.teacherId),
          )
          teachers = teachers.filter(
            (item) => homeroomTeachers.has(item.id) || assignedTeachers.has(item.id),
          )
        }
        if (viewer?.roleCode === 'Teacher') {
          teachers = teachers.filter((item) => item.userId === viewer.id)
          const teacherIdsForViewer = new Set(teachers.map((item) => item.id))
          const assignedSections = new Set(
            data.teacherAssignments
              .filter((item) => teacherIdsForViewer.has(item.teacherId))
              .map((item) => item.sectionId),
          )
          sections = sections.filter((item) => assignedSections.has(item.id))
          students = students.filter((item) => assignedSections.has(item.sectionId))
        }
        const visibleGradeIds = new Set(sections.map((item) => item.gradeId))
        const visibleSections = new Set(sections.map((item) => item.id))
        const visibleStudentIds = new Set(students.map((item) => item.id))
        const visibleTeachers = new Set(teachers.map((item) => item.id))
        const visibleSubjectIds =
          viewer?.roleCode === 'Teacher'
            ? new Set(
                data.teacherAssignments
                  .filter(
                    (item) =>
                      visibleTeachers.has(item.teacherId) && visibleSections.has(item.sectionId),
                  )
                  .map((item) => item.subjectId),
              )
            : viewer?.roleCode === 'Student' || viewer?.roleCode === 'Parent'
              ? new Set(
                  data.teacherAssignments
                    .filter((item) => visibleSections.has(item.sectionId))
                    .map((item) => item.subjectId),
                )
              : null
        return {
          academicYears: copy(academicYears),
          terms: copy(terms),
          grades: copy(grades.filter((item) => visibleGradeIds.has(item.id))),
          sections: copy(sections),
          subjects: copy(
            data.subjects.filter(
              (item) =>
                item.tenantId === tenantId &&
                (!visibleSubjectIds || visibleSubjectIds.has(item.id)),
            ),
          ),
          students: copy(students),
          teachers: copy(teachers),
          guardians: copy(
            data.guardians.filter(
              (item) =>
                item.tenantId === tenantId &&
                (!['Student', 'Parent'].includes(viewer?.roleCode ?? '') ||
                  item.studentIds.some((id) => visibleStudentIds.has(id))),
            ),
          ),
          enrollments: copy(
            data.enrollments.filter(
              (item) =>
                visibleStudentIds.has(item.studentId) &&
                visibleSections.has(item.sectionId) &&
                yearIds.has(item.academicYearId),
            ),
          ),
          teacherAssignments: copy(
            data.teacherAssignments.filter(
              (item) => visibleTeachers.has(item.teacherId) && visibleSections.has(item.sectionId),
            ),
          ),
        }
      },
      async saveStudent(input, actorUserId) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        if (actor?.roleCode !== 'Principal' || actor.tenantId !== input.tenantId)
          throw new Error('Only a principal can manage students in this school.')
        const grade = store.data.grades.find(
          (item) => item.id === input.gradeId && item.tenantId === actor.tenantId,
        )
        const section = store.data.sections.find(
          (item) => item.id === input.sectionId && item.gradeId === grade?.id,
        )
        if (!grade || !section) throw new Error('Choose a valid grade and section in this school.')
        if (
          store.data.students.some(
            (item) =>
              item.tenantId === actor.tenantId &&
              item.admissionCode.toLowerCase() === input.admissionCode.toLowerCase() &&
              item.id !== input.id,
          )
        )
          throw new Error('That admission code is already in use at this school.')
        const existing = input.id
          ? store.data.students.find(
              (item) => item.id === input.id && item.tenantId === actor.tenantId,
            )
          : null
        const row = { ...input, id: existing?.id ?? `student-${crypto.randomUUID()}` }
        if (existing) Object.assign(existing, row)
        else {
          store.data.students.push(row)
          const year = store.data.academicYears.find(
            (item) => item.tenantId === actor.tenantId && item.current,
          )
          if (year)
            store.data.enrollments.push({
              id: `enrollment-${crypto.randomUUID()}`,
              studentId: row.id,
              sectionId: row.sectionId,
              academicYearId: year.id,
              status: 'Active',
            })
        }
        const linkedUser = store.data.users.find((item) => item.id === row.userId)
        if (linkedUser) {
          linkedUser.fullName = row.fullName
          linkedUser.initials = row.fullName
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join('')
        }
        for (const enrollment of store.data.enrollments)
          if (enrollment.studentId === row.id && enrollment.status === 'Active')
            enrollment.sectionId = row.sectionId
        return structuredClone(row)
      },
      async saveTeacher(input, actorUserId) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        if (actor?.roleCode !== 'Principal' || actor.tenantId !== input.tenantId)
          throw new Error('Only a principal can manage teachers in this school.')
        if (
          !input.subjectIds.every((id) =>
            store.data.subjects.some((item) => item.id === id && item.tenantId === actor.tenantId),
          )
        )
          throw new Error('Choose subjects available at this school.')
        if (
          store.data.teachers.some(
            (item) =>
              item.tenantId === actor.tenantId &&
              item.staffCode.toLowerCase() === input.staffCode.toLowerCase() &&
              item.id !== input.id,
          )
        )
          throw new Error('That staff code is already in use at this school.')
        const existing = input.id
          ? store.data.teachers.find(
              (item) => item.id === input.id && item.tenantId === actor.tenantId,
            )
          : null
        const row = { ...input, id: existing?.id ?? `teacher-${crypto.randomUUID()}` }
        if (existing) Object.assign(existing, row)
        else store.data.teachers.push(row)
        const linkedUser = store.data.users.find((item) => item.id === row.userId)
        if (linkedUser) {
          linkedUser.fullName = row.fullName
          linkedUser.initials = row.fullName
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join('')
        }
        return structuredClone(row)
      },
    },
    attendance: {
      async getAttendanceWorkspace(userId) {
        await delay()
        const data = store.data
        const viewer = data.users.find((item) => item.id === userId)
        if (!viewer) throw new Error('That demo account is unavailable.')
        const tenantSections = data.sections.filter((section) =>
          data.grades.some(
            (grade) => grade.id === section.gradeId && grade.tenantId === viewer.tenantId,
          ),
        )
        const tenantStudents = data.students.filter(
          (student) => student.tenantId === viewer.tenantId,
        )
        let visibleSections = tenantSections
        let visibleStudents = tenantStudents
        if (viewer.roleCode === 'Teacher') {
          const teacherIds = new Set(
            data.teachers
              .filter((teacher) => teacher.userId === userId)
              .map((teacher) => teacher.id),
          )
          const assigned = new Set(
            data.teacherAssignments
              .filter((assignment) => teacherIds.has(assignment.teacherId))
              .map((assignment) => assignment.sectionId),
          )
          visibleSections = tenantSections.filter((section) => assigned.has(section.id))
          visibleStudents = tenantStudents.filter((student) => assigned.has(student.sectionId))
        } else if (viewer.roleCode === 'Student') {
          visibleStudents = tenantStudents.filter((student) => student.userId === userId)
          const ownSections = new Set(visibleStudents.map((student) => student.sectionId))
          visibleSections = tenantSections.filter((section) => ownSections.has(section.id))
        } else if (viewer.roleCode === 'Parent') {
          const linked = new Set(
            data.guardians.find((guardian) => guardian.userId === userId)?.studentIds ?? [],
          )
          visibleStudents = tenantStudents.filter((student) => linked.has(student.id))
          const childSections = new Set(visibleStudents.map((student) => student.sectionId))
          visibleSections = tenantSections.filter((section) => childSections.has(section.id))
        } else if (viewer.roleCode !== 'Principal') {
          throw new Error('Attendance is unavailable for this demo role.')
        }
        const sectionIds = new Set(visibleSections.map((section) => section.id))
        const studentIds = new Set(visibleStudents.map((student) => student.id))
        const sessions = data.attendanceSessions.filter((session) =>
          sectionIds.has(session.sectionId),
        )
        const sessionIds = new Set(sessions.map((session) => session.id))
        return {
          sections: visibleSections.map((section) => ({
            id: section.id,
            name: section.name,
            gradeName: data.grades.find((grade) => grade.id === section.gradeId)?.name ?? 'Class',
            students: visibleStudents
              .filter((student) => student.sectionId === section.id)
              .map((student) => ({
                id: student.id,
                fullName: student.fullName,
                admissionCode: student.admissionCode,
              })),
          })),
          sessions: copy(sessions),
          records: copy(
            data.attendanceRecords.filter(
              (record) => sessionIds.has(record.sessionId) && studentIds.has(record.studentId),
            ),
          ),
        }
      },
      async saveDraft(actorUserId, input) {
        await delay()
        const actor = store.data.users.find((user) => user.id === actorUserId)
        const teacher = store.data.teachers.find((item) => item.userId === actorUserId)
        const section = store.data.sections.find((item) => item.id === input.sectionId)
        const grade = section && store.data.grades.find((item) => item.id === section.gradeId)
        const assigned = Boolean(
          teacher &&
            store.data.teacherAssignments.some(
              (item) => item.teacherId === teacher.id && item.sectionId === section?.id,
            ),
        )
        if (
          actor?.roleCode !== 'Teacher' ||
          !teacher ||
          !section ||
          grade?.tenantId !== actor.tenantId ||
          !assigned
        )
          throw new Error('Only the assigned teacher can save attendance for this section.')
        const parsedDate = new Date(`${input.date}T00:00:00.000Z`)
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
          Number.isNaN(parsedDate.getTime()) ||
          parsedDate.toISOString().slice(0, 10) !== input.date
        )
          throw new Error('Choose a valid attendance date.')
        const current = store.data.attendanceSessions.find(
          (item) => item.sectionId === input.sectionId && item.date === input.date,
        )
        if (current?.status === 'Locked' || current?.status === 'Submitted')
          throw new Error('Submitted attendance cannot be edited.')
        const sectionStudentIds = new Set(
          store.data.students
            .filter(
              (student) =>
                student.sectionId === input.sectionId && student.tenantId === actor.tenantId,
            )
            .map((student) => student.id),
        )
        if (input.records.some((record) => !sectionStudentIds.has(record.studentId)))
          throw new Error('Attendance records must belong to students in this section.')
        if (
          input.records.some(
            (record) => !['Present', 'Absent', 'Late', 'Excused'].includes(record.status),
          )
        )
          throw new Error('Choose a valid attendance status for each student.')
        const session = current ?? {
          id: `attendance-${crypto.randomUUID()}`,
          sectionId: input.sectionId,
          teacherId: teacher.id,
          date: input.date,
          status: 'Draft' as const,
        }
        if (!current) store.data.attendanceSessions.push(session)
        for (const record of input.records) {
          const existing = store.data.attendanceRecords.find(
            (item) => item.sessionId === session.id && item.studentId === record.studentId,
          )
          if (existing) Object.assign(existing, record)
          else
            store.data.attendanceRecords.push({
              ...record,
              id: `attendance-record-${crypto.randomUUID()}`,
              sessionId: session.id,
            })
        }
        return structuredClone(session)
      },
      async submitSession(actorUserId, sessionId) {
        await delay()
        const actor = store.data.users.find((user) => user.id === actorUserId)
        const session = store.data.attendanceSessions.find((item) => item.id === sessionId)
        const teacher = store.data.teachers.find((item) => item.userId === actorUserId)
        const assigned = Boolean(
          teacher &&
            store.data.teacherAssignments.some(
              (item) => item.teacherId === teacher.id && item.sectionId === session?.sectionId,
            ),
        )
        if (
          actor?.roleCode !== 'Teacher' ||
          !session ||
          session.status !== 'Draft' ||
          !teacher ||
          session.teacherId !== teacher.id ||
          !assigned
        )
          throw new Error('Only the assigned teacher can submit a draft attendance session.')
        const section = store.data.sections.find((item) => item.id === session.sectionId)
        const activeStudentIds = store.data.students
          .filter(
            (student) =>
              student.sectionId === session.sectionId &&
              store.data.enrollments.some(
                (enrollment) =>
                  enrollment.studentId === student.id && enrollment.status === 'Active',
              ),
          )
          .map((student) => student.id)
        const recorded = new Set(
          store.data.attendanceRecords
            .filter((record) => record.sessionId === session.id)
            .map((record) => record.studentId),
        )
        if (!section || activeStudentIds.some((id) => !recorded.has(id)))
          throw new Error('Mark every active student before submitting attendance.')
        session.status = 'Submitted'
      },
      async lockSession(actorUserId, sessionId) {
        await delay()
        const actor = store.data.users.find((user) => user.id === actorUserId)
        const session = store.data.attendanceSessions.find((item) => item.id === sessionId)
        const section = session && store.data.sections.find((item) => item.id === session.sectionId)
        const grade = section && store.data.grades.find((item) => item.id === section.gradeId)
        if (
          actor?.roleCode !== 'Principal' ||
          !session ||
          session.status !== 'Submitted' ||
          grade?.tenantId !== actor.tenantId
        )
          throw new Error(
            'Only a principal can lock a submitted attendance session for this school.',
          )
        session.status = 'Locked'
      },
    },
    exams: {
      async getExamWorkspace(userId) {
        await delay()
        const data = store.data
        const viewer = data.users.find((item) => item.id === userId)
        if (!viewer?.tenantId) throw new Error('Exam data is unavailable for this demo account.')
        const tenantSections = data.sections.filter((section) =>
          data.grades.some(
            (grade) => grade.id === section.gradeId && grade.tenantId === viewer.tenantId,
          ),
        )
        const tenantStudents = data.students.filter(
          (student) => student.tenantId === viewer.tenantId,
        )
        let allowedSections = new Set(tenantSections.map((section) => section.id))
        let allowedStudents = new Set(tenantStudents.map((student) => student.id))
        const studentRole = viewer.roleCode === 'Student' || viewer.roleCode === 'Parent'
        if (viewer.roleCode === 'Teacher') {
          const teacherIds = new Set(
            data.teachers
              .filter((teacher) => teacher.userId === userId)
              .map((teacher) => teacher.id),
          )
          allowedSections = new Set(
            data.teacherAssignments
              .filter((assignment) => teacherIds.has(assignment.teacherId))
              .map((assignment) => assignment.sectionId),
          )
          allowedStudents = new Set(
            tenantStudents
              .filter((student) => allowedSections.has(student.sectionId))
              .map((student) => student.id),
          )
        } else if (viewer.roleCode === 'Student') {
          allowedStudents = new Set(
            tenantStudents
              .filter((student) => student.userId === userId)
              .map((student) => student.id),
          )
          allowedSections = new Set(
            tenantStudents
              .filter((student) => allowedStudents.has(student.id))
              .map((student) => student.sectionId),
          )
        } else if (viewer.roleCode === 'Parent') {
          const linked = new Set(
            data.guardians.find((guardian) => guardian.userId === userId)?.studentIds ?? [],
          )
          allowedStudents = new Set(
            tenantStudents.filter((student) => linked.has(student.id)).map((student) => student.id),
          )
          allowedSections = new Set(
            tenantStudents
              .filter((student) => allowedStudents.has(student.id))
              .map((student) => student.sectionId),
          )
        } else if (viewer.roleCode !== 'Principal') {
          throw new Error('Exam data is unavailable for this demo role.')
        }
        const exams = data.exams.filter(
          (item) =>
            item.tenantId === viewer.tenantId && (!studentRole || item.status === 'Published'),
        )
        const examIds = new Set(exams.map((item) => item.id))
        const schedules = data.examSchedules.filter(
          (item) => examIds.has(item.examId) && allowedSections.has(item.sectionId),
        )
        const scheduleIds = new Set(schedules.map((item) => item.id))
        return {
          tenantId: viewer.tenantId,
          currency: data.tenants.find((tenant) => tenant.id === viewer.tenantId)?.currency ?? 'USD',
          exams: copy(exams),
          schedules: copy(schedules),
          papers: copy(
            data.examPapers.filter(
              (item) =>
                scheduleIds.has(item.scheduleId) && (!studentRole || item.status === 'Available'),
            ),
          ),
          results: copy(
            data.examResults.filter(
              (item) =>
                examIds.has(item.examId) &&
                allowedStudents.has(item.studentId) &&
                (!studentRole || item.published),
            ),
          ).map((item) => ({ ...item, status: item.status ?? 'Scored' })),
        }
      },
      async saveExam(actorUserId, input) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const term = store.data.terms.find((item) => item.id === input.termId)
        const year =
          term && store.data.academicYears.find((item) => item.id === term.academicYearId)
        if (
          actor?.roleCode !== 'Principal' ||
          actor.tenantId !== input.tenantId ||
          year?.tenantId !== actor.tenantId
        )
          throw new Error('Only a principal can create an exam for this school.')
        if (input.name.trim().length < 3)
          throw new Error('Enter an exam name with at least 3 characters.')
        const existing = input.id
          ? store.data.exams.find(
              (item) => item.id === input.id && item.tenantId === actor.tenantId,
            )
          : null
        if (existing?.status === 'Published')
          throw new Error('Published exams cannot be edited in this demo.')
        const row = {
          id: existing?.id ?? `exam-${crypto.randomUUID()}`,
          tenantId: input.tenantId,
          termId: input.termId,
          name: input.name.trim(),
          status: 'Draft' as const,
        }
        if (existing) Object.assign(existing, row)
        else store.data.exams.push(row)
        return structuredClone(row)
      },
      async saveSchedule(actorUserId, input) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const exam = store.data.exams.find((item) => item.id === input.examId)
        const section = store.data.sections.find((item) => item.id === input.sectionId)
        const grade = section && store.data.grades.find((item) => item.id === section.gradeId)
        const subject = store.data.subjects.find((item) => item.id === input.subjectId)
        const teacher = store.data.teachers.find((item) => item.userId === actorUserId)
        const assigned = Boolean(
          teacher &&
            store.data.teacherAssignments.some(
              (item) =>
                item.teacherId === teacher.id &&
                item.sectionId === section?.id &&
                item.subjectId === input.subjectId,
            ),
        )
        if (
          !actor ||
          !exam ||
          !section ||
          grade?.tenantId !== actor.tenantId ||
          exam.tenantId !== actor.tenantId ||
          subject?.tenantId !== actor.tenantId ||
          (actor.roleCode !== 'Principal' && !(actor.roleCode === 'Teacher' && assigned))
        )
          throw new Error('This demo account cannot schedule this exam section and subject.')
        const startsAt = Date.parse(input.startsAt)
        if (
          !Number.isFinite(startsAt) ||
          !Number.isInteger(input.durationMinutes) ||
          input.durationMinutes < 15 ||
          input.durationMinutes > 240
        )
          throw new Error('Enter a valid exam time and duration between 15 and 240 minutes.')
        const row = { ...input, id: `schedule-${crypto.randomUUID()}` }
        store.data.examSchedules.push(row)
        return structuredClone(row)
      },
      async savePaper(actorUserId, scheduleId, fileName) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const schedule = store.data.examSchedules.find((item) => item.id === scheduleId)
        const section =
          schedule && store.data.sections.find((item) => item.id === schedule.sectionId)
        const grade = section && store.data.grades.find((item) => item.id === section.gradeId)
        const teacher = store.data.teachers.find((item) => item.userId === actorUserId)
        const assigned = Boolean(
          teacher &&
            schedule &&
            store.data.teacherAssignments.some(
              (item) =>
                item.teacherId === teacher.id &&
                item.sectionId === schedule.sectionId &&
                item.subjectId === schedule.subjectId,
            ),
        )
        if (
          !actor ||
          grade?.tenantId !== actor.tenantId ||
          (actor.roleCode !== 'Principal' && !(actor.roleCode === 'Teacher' && assigned))
        )
          throw new Error('This demo account cannot add paper metadata to this schedule.')
        const name = fileName.trim()
        if (!name || name.length > 120)
          throw new Error(
            'Enter a paper name up to 120 characters. No file is uploaded in this demo.',
          )
        const row = {
          id: `paper-${crypto.randomUUID()}`,
          scheduleId,
          fileName: name,
          status: 'Available' as const,
        }
        store.data.examPapers.push(row)
        return structuredClone(row)
      },
      async saveResult(actorUserId, input) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const exam = store.data.exams.find((item) => item.id === input.examId)
        const student = store.data.students.find((item) => item.id === input.studentId)
        const section = student && store.data.sections.find((item) => item.id === student.sectionId)
        const grade = section && store.data.grades.find((item) => item.id === section.gradeId)
        const schedule = store.data.examSchedules.find(
          (item) =>
            item.examId === input.examId &&
            item.sectionId === student?.sectionId &&
            item.subjectId === input.subjectId,
        )
        const teacher = store.data.teachers.find((item) => item.userId === actorUserId)
        const assigned = Boolean(
          teacher &&
            schedule &&
            store.data.teacherAssignments.some(
              (item) =>
                item.teacherId === teacher.id &&
                item.sectionId === schedule.sectionId &&
                item.subjectId === schedule.subjectId,
            ),
        )
        if (
          !actor ||
          !exam ||
          !student ||
          grade?.tenantId !== actor.tenantId ||
          exam.tenantId !== actor.tenantId ||
          (actor.roleCode !== 'Principal' && !(actor.roleCode === 'Teacher' && assigned))
        )
          throw new Error('This demo account cannot enter a result for this student and subject.')
        if (
          !Number.isFinite(input.maxScore) ||
          input.maxScore <= 0 ||
          (input.status === 'Scored' &&
            (!Number.isFinite(input.score) || input.score < 0 || input.score > input.maxScore))
        )
          throw new Error('Marks must be between zero and the maximum score.')
        if (exam.status === 'Published')
          throw new Error('Published exam results cannot be edited in this demo.')
        const existing = store.data.examResults.find(
          (item) =>
            item.examId === input.examId &&
            item.studentId === input.studentId &&
            item.subjectId === input.subjectId,
        )
        const row = {
          ...input,
          score: input.status === 'Absent' ? 0 : input.score,
          published: false,
          id: existing?.id ?? `result-${crypto.randomUUID()}`,
        }
        if (existing) Object.assign(existing, row)
        else store.data.examResults.push(row)
        return { ...structuredClone(row), status: row.status }
      },
      async publishResults(actorUserId, examId) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const exam = store.data.exams.find((item) => item.id === examId)
        if (actor?.roleCode !== 'Principal' || !exam || exam.tenantId !== actor.tenantId)
          throw new Error('Only a principal can publish results for this school.')
        const results = store.data.examResults.filter((item) => item.examId === examId)
        if (results.length === 0) throw new Error('Enter at least one result before publishing.')
        exam.status = 'Published'
        for (const result of results) result.published = true
      },
    },
    syllabus: {
      async getSyllabusWorkspace(userId) {
        await delay()
        const data = store.data
        const viewer = data.users.find((item) => item.id === userId)
        if (!viewer) throw new Error('That demo account is unavailable.')
        const tenantGrades = new Set(
          data.grades
            .filter((grade) => grade.tenantId === viewer.tenantId)
            .map((grade) => grade.id),
        )
        let allowedGradeIds = tenantGrades
        let allowedSubjectIds = new Set(
          data.subjects
            .filter((subject) => subject.tenantId === viewer.tenantId)
            .map((subject) => subject.id),
        )
        if (viewer.roleCode === 'Teacher') {
          const teacherIds = new Set(
            data.teachers
              .filter((teacher) => teacher.userId === userId)
              .map((teacher) => teacher.id),
          )
          const assignments = data.teacherAssignments.filter((assignment) =>
            teacherIds.has(assignment.teacherId),
          )
          const gradeBySection = new Map(
            data.sections.map((section) => [
              section.id,
              data.grades.find((grade) => grade.id === section.gradeId)?.id,
            ]),
          )
          allowedGradeIds = new Set(
            assignments
              .map((assignment) => gradeBySection.get(assignment.sectionId))
              .filter((id): id is string => Boolean(id)),
          )
          allowedSubjectIds = new Set(assignments.map((assignment) => assignment.subjectId))
        } else if (viewer.roleCode === 'Student') {
          const student = data.students.find((item) => item.userId === userId)
          allowedGradeIds = new Set(student ? [student.gradeId] : [])
        } else if (viewer.roleCode === 'Parent') {
          const linked = new Set(
            data.guardians.find((guardian) => guardian.userId === userId)?.studentIds ?? [],
          )
          allowedGradeIds = new Set(
            data.students
              .filter((student) => linked.has(student.id))
              .map((student) => student.gradeId),
          )
        } else if (viewer.roleCode !== 'Principal') {
          throw new Error('Syllabus is unavailable for this demo role.')
        }
        const units = data.syllabusUnits.filter(
          (unit) => allowedGradeIds.has(unit.gradeId) && allowedSubjectIds.has(unit.subjectId),
        )
        const unitIds = new Set(units.map((unit) => unit.id))
        return {
          units: copy(units),
          topics: copy(data.syllabusTopics.filter((topic) => unitIds.has(topic.unitId))),
        }
      },
      async updateTopicProgress(actorUserId, topicId, progressPercent) {
        await delay()
        if (!Number.isInteger(progressPercent) || progressPercent < 0 || progressPercent > 100)
          throw new Error('Progress must be a whole number from 0 to 100.')
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const topic = store.data.syllabusTopics.find((item) => item.id === topicId)
        const unit = topic && store.data.syllabusUnits.find((item) => item.id === topic.unitId)
        if (!actor || !topic || !unit || unit.gradeId !== topic.gradeId)
          throw new Error('That syllabus topic is unavailable.')
        if (actor.roleCode === 'Teacher') {
          const teacherIds = new Set(
            store.data.teachers
              .filter((teacher) => teacher.userId === actorUserId)
              .map((teacher) => teacher.id),
          )
          const assigned = store.data.teacherAssignments.some(
            (assignment) =>
              teacherIds.has(assignment.teacherId) &&
              assignment.subjectId === topic.subjectId &&
              store.data.sections.some(
                (section) =>
                  section.id === assignment.sectionId && section.gradeId === topic.gradeId,
              ),
          )
          if (!assigned) throw new Error('Only the assigned teacher can update this topic.')
        } else if (
          actor.roleCode !== 'Principal' ||
          actor.tenantId !== store.data.grades.find((grade) => grade.id === topic.gradeId)?.tenantId
        ) {
          throw new Error('This demo account cannot update syllabus progress.')
        }
        topic.progressPercent = progressPercent
      },
    },
    teacherActivity: {
      async getTeacherActivityWorkspace(userId) {
        await delay()
        const viewer = store.data.users.find((item) => item.id === userId)
        if (!viewer?.tenantId)
          throw new Error('Teacher activity is unavailable for this demo account.')
        const teacherIds =
          viewer.roleCode === 'Principal'
            ? new Set(
                store.data.teachers
                  .filter((item) => item.tenantId === viewer.tenantId)
                  .map((item) => item.id),
              )
            : viewer.roleCode === 'Teacher'
              ? new Set(
                  store.data.teachers
                    .filter((item) => item.userId === userId && item.tenantId === viewer.tenantId)
                    .map((item) => item.id),
                )
              : null
        if (!teacherIds) throw new Error('Teacher activity is unavailable for this demo role.')
        return copy(store.data.teacherActivities.filter((item) => teacherIds.has(item.teacherId)))
      },
      async addActivity(actorUserId, input) {
        await delay()
        const teacher = store.data.teachers.find((item) => item.userId === actorUserId)
        const section = store.data.sections.find((item) => item.id === input.sectionId)
        const grade = section && store.data.grades.find((item) => item.id === section.gradeId)
        const assigned = Boolean(
          teacher &&
            store.data.teacherAssignments.some(
              (item) =>
                item.teacherId === teacher.id &&
                item.sectionId === input.sectionId &&
                item.subjectId === input.subjectId,
            ),
        )
        const actor = store.data.users.find((item) => item.id === actorUserId)
        if (
          actor?.roleCode !== 'Teacher' ||
          !teacher ||
          grade?.tenantId !== actor.tenantId ||
          !assigned
        )
          throw new Error('Only an assigned teacher can add activity for this section and subject.')
        const title = input.title.trim()
        if (title.length < 3 || title.length > 120)
          throw new Error('Enter an activity title between 3 and 120 characters.')
        const row = {
          id: `activity-${crypto.randomUUID()}`,
          teacherId: teacher.id,
          sectionId: input.sectionId,
          subjectId: input.subjectId,
          kind: input.kind,
          title,
          occurredAt: new Date().toISOString(),
        }
        store.data.teacherActivities.push(row)
        return structuredClone(row)
      },
    },
    fees: {
      async getFeeWorkspace(userId) {
        await delay()
        const viewer = store.data.users.find((item) => item.id === userId)
        if (!viewer?.tenantId) throw new Error('Fee data is unavailable for this demo account.')
        const tenantStudents = store.data.students.filter(
          (item) => item.tenantId === viewer.tenantId,
        )
        let visibleStudentIds = new Set(tenantStudents.map((item) => item.id))
        if (viewer.roleCode === 'Student') {
          visibleStudentIds = new Set(
            tenantStudents.filter((item) => item.userId === userId).map((item) => item.id),
          )
        } else if (viewer.roleCode === 'Parent') {
          const linked = new Set(
            store.data.guardians.find((item) => item.userId === userId)?.studentIds ?? [],
          )
          visibleStudentIds = new Set(
            tenantStudents.filter((item) => linked.has(item.id)).map((item) => item.id),
          )
        } else if (!['Principal', 'Accountant'].includes(viewer.roleCode)) {
          throw new Error('Fee data is unavailable for this demo role.')
        }
        const invoices = store.data.invoices.filter((item) => visibleStudentIds.has(item.studentId))
        const invoiceIds = new Set(invoices.map((item) => item.id))
        const payments = store.data.payments.filter((item) => invoiceIds.has(item.invoiceId))
        const paymentIds = new Set(payments.map((item) => item.id))
        const feeHeads = store.data.feeHeads.filter((item) => item.tenantId === viewer.tenantId)
        const tenantStructures = store.data.feeStructures.filter(
          (item) => item.tenantId === viewer.tenantId,
        )
        const tenantInstallments = store.data.installments.filter((item) =>
          tenantStructures.some((structure) => structure.id === item.structureId),
        )
        const effectiveInvoices = invoices.map((invoice) => {
          const paidMinor = payments
            .filter((payment) => payment.invoiceId === invoice.id)
            .reduce((sum, payment) => sum + toMinorUnits(payment.amount), 0)
          const totalMinor = toMinorUnits(invoice.totalAmount)
          const balanceMinor = Math.max(0, totalMinor - paidMinor)
          const installment = store.data.installments.find(
            (item) => item.id === invoice.installmentId,
          )
          const student = store.data.students.find((item) => item.id === invoice.studentId)
          const status: 'Pending' | 'Partial' | 'Paid' | 'Overdue' | 'Cancelled' =
            invoice.status === 'Cancelled'
              ? 'Cancelled'
              : balanceMinor === 0
                ? 'Paid'
                : installment && installment.dueOn < new Date().toISOString().slice(0, 10)
                  ? 'Overdue'
                  : paidMinor > 0
                    ? 'Partial'
                    : 'Pending'
          return {
            ...structuredClone(invoice),
            studentName: student?.fullName ?? 'Student',
            admissionCode: student?.admissionCode ?? '',
            installmentLabel: installment?.label ?? 'Installment',
            dueOn: installment?.dueOn ?? '',
            paidAmount: fromMinorUnits(paidMinor),
            balanceAmount: fromMinorUnits(balanceMinor),
            status,
          }
        })
        return {
          tenantId: viewer.tenantId,
          currency:
            store.data.tenants.find((item) => item.id === viewer.tenantId)?.currency ?? 'USD',
          feeHeads: copy(feeHeads),
          structures: copy(tenantStructures),
          installments: copy(tenantInstallments),
          invoices: effectiveInvoices,
          payments: copy(payments),
          receipts: copy(store.data.receipts.filter((item) => paymentIds.has(item.paymentId))),
        }
      },
      async createFeeHead(actorUserId, name) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const normalized = name.trim()
        if (!actor?.tenantId || actor.roleCode !== 'Principal' || !actor.roleId)
          throw new Error('Only a principal can manage fee heads.')
        if (normalized.length < 2 || normalized.length > 60)
          throw new Error('Enter a fee head name from 2 to 60 characters.')
        if (
          store.data.feeHeads.some(
            (item) =>
              item.tenantId === actor.tenantId &&
              item.name.toLowerCase() === normalized.toLowerCase(),
          )
        )
          throw new Error('That fee head already exists.')
        const row = {
          id: `fee-head-${crypto.randomUUID()}`,
          tenantId: actor.tenantId,
          name: normalized,
        }
        store.data.feeHeads.push(row)
        return structuredClone(row)
      },
      async createFeeStructure(actorUserId, input) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        if (actor?.roleCode !== 'Principal' || actor.tenantId !== input.tenantId)
          throw new Error('Only a principal can create fee structures for this school.')
        const grade = store.data.grades.find(
          (item) => item.id === input.gradeId && item.tenantId === actor.tenantId,
        )
        const feeHead = store.data.feeHeads.find(
          (item) => item.id === input.feeHeadId && item.tenantId === actor.tenantId,
        )
        const year = store.data.academicYears.find(
          (item) => item.id === input.academicYearId && item.tenantId === actor.tenantId,
        )
        if (!grade || !feeHead || !year || !Number.isFinite(input.amount) || input.amount <= 0)
          throw new Error('Choose valid school records and a positive fee amount.')
        const previous = store.data.feeStructures.filter(
          (item) =>
            item.tenantId === actor.tenantId &&
            item.gradeId === input.gradeId &&
            item.feeHeadId === input.feeHeadId &&
            item.academicYearId === input.academicYearId,
        )
        const row = {
          ...input,
          amount: fromMinorUnits(toMinorUnits(input.amount)),
          id: `fee-structure-${crypto.randomUUID()}`,
          version: Math.max(0, ...previous.map((item) => item.version)) + 1,
          status: 'Draft' as const,
        }
        store.data.feeStructures.push(row)
        return structuredClone(row)
      },
      async createInstallment(actorUserId, input) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const structure = store.data.feeStructures.find((item) => item.id === input.structureId)
        const normalized = input.label.trim()
        if (
          actor?.roleCode !== 'Principal' ||
          structure?.tenantId !== actor.tenantId ||
          structure.status !== 'Draft'
        )
          throw new Error('Installments can only be added to a draft structure in this school.')
        const dueOn = new Date(`${input.dueOn}T00:00:00.000Z`)
        const existingInstallments = store.data.installments.filter(
          (item) => item.structureId === structure.id,
        )
        const allocated = existingInstallments.reduce(
          (sum, item) => sum + toMinorUnits(item.amount),
          0,
        )
        if (
          normalized.length < 2 ||
          !/^\d{4}-\d{2}-\d{2}$/.test(input.dueOn) ||
          Number.isNaN(dueOn.getTime()) ||
          dueOn.toISOString().slice(0, 10) !== input.dueOn ||
          !Number.isFinite(input.amount) ||
          input.amount <= 0 ||
          allocated + toMinorUnits(input.amount) > toMinorUnits(structure.amount)
        )
          throw new Error(
            'Enter a valid label, due date and positive installment amount that fits the structure total.',
          )
        const row = {
          ...input,
          label: normalized,
          amount: fromMinorUnits(toMinorUnits(input.amount)),
          id: `installment-${crypto.randomUUID()}`,
        }
        store.data.installments.push(row)
        return structuredClone(row)
      },
      async publishFeeStructure(actorUserId, structureId) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const structure = store.data.feeStructures.find((item) => item.id === structureId)
        if (
          actor?.roleCode !== 'Principal' ||
          structure?.tenantId !== actor.tenantId ||
          structure.status !== 'Draft'
        )
          throw new Error('Only a principal can publish a draft fee structure for this school.')
        if (!store.data.installments.some((item) => item.structureId === structure.id))
          throw new Error('Add an installment before publishing this structure.')
        for (const previous of store.data.feeStructures)
          if (
            previous.tenantId === structure.tenantId &&
            previous.gradeId === structure.gradeId &&
            previous.feeHeadId === structure.feeHeadId &&
            previous.academicYearId === structure.academicYearId &&
            previous.status === 'Active'
          )
            previous.status = 'Archived'
        structure.status = 'Active'
      },
      async createInvoice(actorUserId, input) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const student = store.data.students.find((item) => item.id === input.studentId)
        const installment = store.data.installments.find((item) => item.id === input.installmentId)
        const structure =
          installment &&
          store.data.feeStructures.find((item) => item.id === installment.structureId)
        if (
          !actor?.tenantId ||
          !['Principal', 'Accountant'].includes(actor.roleCode) ||
          !student ||
          student.tenantId !== actor.tenantId ||
          !installment ||
          !structure ||
          structure.tenantId !== actor.tenantId
        )
          throw new Error('Only school fee staff can create an invoice for this student.')
        if (structure.status !== 'Active')
          throw new Error('Invoices can only use an active fee structure.')
        if (
          store.data.invoices.some(
            (invoice) =>
              invoice.studentId === input.studentId &&
              invoice.installmentId === input.installmentId,
          )
        )
          throw new Error('An invoice already exists for this student and installment.')
        const row = {
          id: `invoice-${crypto.randomUUID()}`,
          studentId: input.studentId,
          academicYearId: structure.academicYearId,
          installmentId: installment.id,
          totalAmount: fromMinorUnits(toMinorUnits(installment.amount)),
          currency: structure.currency,
          status: 'Pending' as const,
        }
        store.data.invoices.push(row)
        return structuredClone(row)
      },
      async simulatePayment(actorUserId, invoiceId, amount) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const invoice = store.data.invoices.find((item) => item.id === invoiceId)
        const student = invoice && store.data.students.find((item) => item.id === invoice.studentId)
        const parentCanPay = Boolean(
          invoice &&
            store.data.guardians.some(
              (guardian) =>
                guardian.userId === actorUserId && guardian.studentIds.includes(invoice.studentId),
            ),
        )
        const selfCanPay = actor?.roleCode === 'Student' && student?.userId === actorUserId
        const staffCanPay = actor?.roleCode === 'Principal' || actor?.roleCode === 'Accountant'
        if (
          !actor?.tenantId ||
          !invoice ||
          student?.tenantId !== actor.tenantId ||
          !(parentCanPay || selfCanPay || staffCanPay)
        )
          throw new Error('This demo account cannot record a payment for this invoice.')
        if (invoice.status === 'Cancelled')
          throw new Error('Cancelled invoices cannot accept payments.')
        const alreadyPaid = store.data.payments
          .filter((payment) => payment.invoiceId === invoiceId)
          .reduce((sum, payment) => sum + toMinorUnits(payment.amount), 0)
        const amountMinor = toMinorUnits(amount)
        const balance = toMinorUnits(invoice.totalAmount) - alreadyPaid
        if (amountMinor <= 0 || amountMinor > balance)
          throw new Error(
            'Enter a payment amount greater than zero and no more than the remaining balance.',
          )
        const paid = fromMinorUnits(amountMinor)
        const paymentId = `payment-${crypto.randomUUID()}`
        const receiptId = `receipt-${crypto.randomUUID()}`
        const row = {
          id: paymentId,
          invoiceId,
          amount: paid,
          currency: invoice.currency,
          method: 'Simulated cash' as const,
          receivedOn: new Date().toISOString().slice(0, 10),
          receiptId,
        }
        store.data.payments.push(row)
        store.data.receipts.push({
          id: receiptId,
          paymentId,
          receiptNumber: `DEMO-${Date.now().toString(36).toUpperCase()}`,
          issuedOn: row.receivedOn,
        })
        const paidAfter = alreadyPaid + amountMinor
        invoice.status = paidAfter >= toMinorUnits(invoice.totalAmount) ? 'Paid' : 'Partial'
        return structuredClone(row)
      },
    },
    parentPortal: {
      async getLinkedChildren(parentUserId) {
        await delay()
        const guardian = store.data.guardians.find((item) => item.userId === parentUserId)
        if (!guardian) return []
        return guardian.studentIds.flatMap((studentId) => {
          const student = store.data.students.find(
            (item) => item.id === studentId && item.tenantId === guardian.tenantId,
          )
          if (!student) return []
          const grade = store.data.grades.find((item) => item.id === student.gradeId)
          const section = store.data.sections.find((item) => item.id === student.sectionId)
          if (!grade || !section) return []
          return [
            {
              id: student.id,
              fullName: student.fullName,
              admissionCode: student.admissionCode,
              gradeName: grade.name,
              sectionName: section.name,
            },
          ]
        })
      },
    },
    reports: {
      async getPrincipalDashboard(tenantId) {
        await delay()
        const aggregate = store.data.dashboardAggregates.find((item) => item.tenantId === tenantId)
        if (!aggregate) return null
        const grades = new Set(
          store.data.grades.filter((item) => item.tenantId === tenantId).map((item) => item.id),
        )
        const sections = new Set(
          store.data.sections.filter((item) => grades.has(item.gradeId)).map((item) => item.id),
        )
        const students = new Set(
          store.data.students.filter((item) => item.tenantId === tenantId).map((item) => item.id),
        )
        const teachers = store.data.teachers.filter((item) => item.tenantId === tenantId)
        const latestSubmittedDate = store.data.attendanceSessions
          .filter((session) => sections.has(session.sectionId) && session.status !== 'Draft')
          .map((session) => session.date)
          .sort()
          .at(-1)
        const latestSessionIds = new Set(
          store.data.attendanceSessions
            .filter(
              (session) =>
                session.date === latestSubmittedDate &&
                sections.has(session.sectionId) &&
                session.status !== 'Draft',
            )
            .map((session) => session.id),
        )
        const latestRecords = store.data.attendanceRecords.filter(
          (record) => latestSessionIds.has(record.sessionId) && students.has(record.studentId),
        )
        const invoices = store.data.invoices.filter(
          (invoice) => students.has(invoice.studentId) && invoice.status !== 'Cancelled',
        )
        const outstandingMinor = invoices.reduce((total, invoice) => {
          const paidMinor = store.data.payments
            .filter((payment) => payment.invoiceId === invoice.id)
            .reduce((sum, payment) => sum + toMinorUnits(payment.amount), 0)
          return total + Math.max(0, toMinorUnits(invoice.totalAmount) - paidMinor)
        }, 0)
        return {
          ...structuredClone(aggregate),
          studentCount: students.size,
          teacherCount: teachers.length,
          sectionCount: sections.size,
          attendancePresent: latestRecords.filter((record) => record.status === 'Present').length,
          attendanceExpected: latestRecords.length,
          outstandingAmount: fromMinorUnits(outstandingMinor),
        }
      },
    },
    notifications: {
      async listNotifications(userId) {
        await delay()
        return copy(store.data.notifications.filter((item) => item.userId === userId))
      },
      async markNotificationRead(userId, notificationId) {
        await delay()
        const notification = store.data.notifications.find(
          (item) => item.id === notificationId && item.userId === userId,
        )
        if (!notification) throw new Error('Notification was not found for this account.')
        notification.read = true
      },
      async markAllNotificationsRead(userId) {
        await delay()
        for (const notification of store.data.notifications)
          if (notification.userId === userId) notification.read = true
      },
    },
    platform: {
      async listTenants() {
        await delay()
        return store.data.tenants.map((tenant) => ({
          id: tenant.id,
          name: tenant.name,
          code: tenant.code,
          status: tenant.status,
          timezone: tenant.timezone,
          currency: tenant.currency,
          planCode: tenant.planCode,
          enabledModules: [...tenant.enabledModules],
          branding: structuredClone(tenant.branding),
        }))
      },
      async updateTenant(actorUserId, tenantId, input) {
        await delay()
        const actor = store.data.users.find((item) => item.id === actorUserId)
        const tenant = store.data.tenants.find((item) => item.id === tenantId)
        if (actor?.roleCode !== 'PlatformAdmin' || !tenant)
          throw new Error('Only a platform administrator can update an existing tenant.')
        if (input.name !== undefined) {
          const name = input.name.trim()
          if (name.length < 2 || name.length > 80)
            throw new Error('Tenant name must be 2 to 80 characters.')
          tenant.name = name
        }
        if (input.status !== undefined) tenant.status = input.status
        if (input.planCode !== undefined) tenant.planCode = input.planCode
        if (input.enabledModules !== undefined) {
          if (
            !input.enabledModules.includes('CORE') ||
            new Set(input.enabledModules).size !== input.enabledModules.length
          )
            throw new Error('Tenant modules must be unique and include Core / Identity.')
          tenant.enabledModules = [...input.enabledModules]
        }
        if (input.branding !== undefined) {
          const { logoInitials, theme } = input.branding
          if (
            !/^[A-Z0-9]{1,3}$/.test(logoInitials) ||
            ![theme.primary, theme.accent, theme.background, theme.surface].every((color) =>
              /^#[0-9a-fA-F]{6}$/.test(color),
            )
          )
            throw new Error('Enter valid branding initials and six-digit hex colors.')
          tenant.branding = structuredClone(input.branding)
        }
        return {
          id: tenant.id,
          name: tenant.name,
          code: tenant.code,
          status: tenant.status,
          timezone: tenant.timezone,
          currency: tenant.currency,
          planCode: tenant.planCode,
          enabledModules: [...tenant.enabledModules],
          branding: structuredClone(tenant.branding),
        }
      },
    },
  }
}

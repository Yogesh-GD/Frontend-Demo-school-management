export type AcademicYearDto = { id: string; tenantId: string; label: string; current: boolean }
export type TermDto = {
  id: string
  academicYearId: string
  label: string
  startsOn: string
  endsOn: string
}
export type GradeDto = { id: string; tenantId: string; name: string; sortOrder: number }
export type SectionDto = { id: string; gradeId: string; name: string; homeroomTeacherId: string }
export type SubjectDto = { id: string; tenantId: string; name: string; code: string }
export type StudentDto = {
  id: string
  tenantId: string
  userId: string
  fullName: string
  admissionCode: string
  gradeId: string
  sectionId: string
}
export type TeacherDto = {
  id: string
  tenantId: string
  userId: string
  fullName: string
  staffCode: string
  subjectIds: readonly string[]
}
export type GuardianDto = {
  id: string
  tenantId: string
  userId: string
  fullName: string
  relationship: string
  studentIds: readonly string[]
}
export type EnrollmentDto = {
  id: string
  studentId: string
  sectionId: string
  academicYearId: string
  status: 'Active' | 'Completed'
}
export type TeacherAssignmentDto = {
  id: string
  teacherId: string
  sectionId: string
  subjectId: string
}

export type AcademicSnapshot = {
  academicYears: readonly AcademicYearDto[]
  terms: readonly TermDto[]
  grades: readonly GradeDto[]
  sections: readonly SectionDto[]
  subjects: readonly SubjectDto[]
  students: readonly StudentDto[]
  teachers: readonly TeacherDto[]
  guardians: readonly GuardianDto[]
  enrollments: readonly EnrollmentDto[]
  teacherAssignments: readonly TeacherAssignmentDto[]
}

export type StudentInput = Omit<StudentDto, 'id'> & { id?: string }
export type TeacherInput = Omit<TeacherDto, 'id'> & { id?: string }

export interface AcademicService {
  getAcademicSnapshot(tenantId: string, userId: string): Promise<AcademicSnapshot>
  saveStudent(input: StudentInput, actorUserId: string): Promise<StudentDto>
  saveTeacher(input: TeacherInput, actorUserId: string): Promise<TeacherDto>
}

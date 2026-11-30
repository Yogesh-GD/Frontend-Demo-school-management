export type RoleCode =
  | 'PlatformAdmin'
  | 'Principal'
  | 'Teacher'
  | 'Student'
  | 'Parent'
  | 'Accountant'

export type ModuleCode =
  | 'CORE'
  | 'ACADEMIC'
  | 'ATTENDANCE'
  | 'EXAMS'
  | 'SYLLABUS'
  | 'TEACHER_ACTIVITY'
  | 'FEES'
  | 'PARENT_PORTAL'
  | 'REPORTS'
  | 'NOTIFICATIONS'
  | 'PLATFORM'

export type PermissionEffect = 'Allow' | 'Deny'

export type TenantTheme = {
  primary: string
  accent: string
  background: string
  surface: string
}

export type DemoTenant = {
  id: string
  name: string
  code: string
  status: 'Active' | 'Suspended'
  timezone: string
  currency: string
  planCode: 'Starter' | 'Growth' | 'Enterprise'
  branding: {
    logoInitials: string
    theme: TenantTheme
  }
  enabledModules: readonly ModuleCode[]
  settings: {
    academicYearLabel: string
    weekStartsOn: 'Monday' | 'Sunday'
  }
}

export type DemoUser = {
  id: string
  tenantId: string | null
  roleId: string
  roleCode: RoleCode
  fullName: string
  email: string
  initials: string
  userType: 'Platform' | 'School'
  relatedStudentIds: readonly string[]
}

export type DemoRole = {
  id: string
  tenantId: string | null
  code: RoleCode
  name: string
  permissionCodes: readonly string[]
}

export type UserPermissionOverride = {
  userId: string
  permissionCode: string
  effect: PermissionEffect
}

export type PermissionDefinition = {
  code: string
  moduleCode: ModuleCode
  label: string
}

export type ModuleDefinition = {
  code: ModuleCode
  name: string
  mobileAvailable: boolean
}

export type FeatureDefinition = {
  code: string
  label: string
  path: string
  moduleCode: ModuleCode
  permissionCode: string
  desktop: boolean
  mobile: boolean
  mobileRoles?: readonly RoleCode[]
}

export type FeatureManifestEntry = FeatureDefinition & {
  available: boolean
  enabledOnDesktop: boolean
  enabledOnMobile: boolean
}

export type DemoAccountOption = {
  userId: string
  fullName: string
  email: string
  roleCode: RoleCode
  roleName: string
  tenantName: string
  tenantId: string | null
  initials: string
}

export type Bootstrap = {
  user: Pick<DemoUser, 'id' | 'fullName' | 'email' | 'initials' | 'userType'>
  tenant: Pick<DemoTenant, 'id' | 'name' | 'code' | 'status' | 'timezone' | 'currency'> | null
  role: Pick<DemoRole, 'id' | 'code' | 'name'>
  effectivePermissions: readonly string[]
  enabledModules: readonly ModuleCode[]
  featureManifest: readonly FeatureManifestEntry[]
  branding: DemoTenant['branding'] | null
  settings: DemoTenant['settings'] | null
}

export type AcademicYearSeed = { id: string; tenantId: string; label: string; current: boolean }
export type TermSeed = {
  id: string
  academicYearId: string
  label: string
  startsOn: string
  endsOn: string
}
export type GradeSeed = { id: string; tenantId: string; name: string; sortOrder: number }
export type SectionSeed = { id: string; gradeId: string; name: string; homeroomTeacherId: string }
export type SubjectSeed = { id: string; tenantId: string; name: string; code: string }
export type StudentSeed = {
  id: string
  tenantId: string
  userId: string
  fullName: string
  admissionCode: string
  gradeId: string
  sectionId: string
}
export type TeacherSeed = {
  id: string
  tenantId: string
  userId: string
  fullName: string
  staffCode: string
  subjectIds: readonly string[]
}
export type GuardianSeed = {
  id: string
  tenantId: string
  userId: string
  fullName: string
  relationship: string
  studentIds: readonly string[]
}
export type EnrollmentSeed = {
  id: string
  studentId: string
  sectionId: string
  academicYearId: string
  status: 'Active' | 'Completed'
}
export type TeacherAssignmentSeed = {
  id: string
  teacherId: string
  sectionId: string
  subjectId: string
}
export type AttendanceSessionSeed = {
  id: string
  sectionId: string
  teacherId: string
  date: string
  status: 'Draft' | 'Submitted' | 'Locked'
}
export type AttendanceRecordSeed = {
  id: string
  sessionId: string
  studentId: string
  status: 'Present' | 'Absent' | 'Late' | 'Excused'
  remark?: string
}
export type ExamSeed = {
  id: string
  tenantId: string
  termId: string
  name: string
  status: 'Draft' | 'Published'
}
export type ExamScheduleSeed = {
  id: string
  examId: string
  sectionId: string
  subjectId: string
  startsAt: string
  durationMinutes: number
}
export type ExamPaperSeed = {
  id: string
  scheduleId: string
  fileName: string
  status: 'Available' | 'Hidden'
}
export type ExamResultSeed = {
  id: string
  examId: string
  studentId: string
  subjectId: string
  score: number
  maxScore: number
  published: boolean
  status?: 'Scored' | 'Absent'
}
export type SyllabusUnitSeed = {
  id: string
  subjectId: string
  gradeId: string
  title: string
  sortOrder: number
}
export type SyllabusTopicSeed = {
  id: string
  unitId: string
  subjectId: string
  gradeId: string
  title: string
  progressPercent: number
}
export type TeacherActivitySeed = {
  id: string
  teacherId: string
  sectionId: string
  kind: 'LessonNote' | 'Homework'
  title: string
  occurredAt: string
  subjectId?: string
}
export type FeeHeadSeed = { id: string; tenantId: string; name: string }
export type FeeStructureSeed = {
  id: string
  tenantId: string
  gradeId: string
  feeHeadId: string
  amount: number
  currency: string
  academicYearId: string
  version: number
  status: 'Draft' | 'Active' | 'Archived'
}
export type InstallmentSeed = {
  id: string
  structureId: string
  label: string
  dueOn: string
  amount: number
}
export type InvoiceSeed = {
  id: string
  studentId: string
  academicYearId: string
  installmentId: string
  totalAmount: number
  currency: string
  status: 'Pending' | 'Partial' | 'Paid' | 'Overdue' | 'Cancelled'
}
export type PaymentSeed = {
  id: string
  invoiceId: string
  amount: number
  currency: string
  method: 'Simulated cash'
  receivedOn: string
  receiptId: string
}
export type ReceiptSeed = { id: string; paymentId: string; receiptNumber: string; issuedOn: string }
export type NotificationSeed = {
  id: string
  userId: string
  title: string
  body: string
  read: boolean
  createdAt: string
}
export type DashboardAggregateSeed = {
  tenantId: string
  academicYearId: string
  studentCount: number
  teacherCount: number
  sectionCount: number
  attendancePresent: number
  attendanceExpected: number
  outstandingAmount: number
  currency: string
}

export type DemoSeedData = {
  tenants: readonly DemoTenant[]
  users: readonly DemoUser[]
  roles: readonly DemoRole[]
  permissionCatalog: readonly PermissionDefinition[]
  moduleCatalog: readonly ModuleDefinition[]
  features: readonly FeatureDefinition[]
  userPermissionOverrides: readonly UserPermissionOverride[]
  academicYears: readonly AcademicYearSeed[]
  terms: readonly TermSeed[]
  grades: readonly GradeSeed[]
  sections: readonly SectionSeed[]
  subjects: readonly SubjectSeed[]
  students: readonly StudentSeed[]
  teachers: readonly TeacherSeed[]
  guardians: readonly GuardianSeed[]
  enrollments: readonly EnrollmentSeed[]
  teacherAssignments: readonly TeacherAssignmentSeed[]
  attendanceSessions: readonly AttendanceSessionSeed[]
  attendanceRecords: readonly AttendanceRecordSeed[]
  exams: readonly ExamSeed[]
  examSchedules: readonly ExamScheduleSeed[]
  examPapers: readonly ExamPaperSeed[]
  examResults: readonly ExamResultSeed[]
  syllabusUnits: readonly SyllabusUnitSeed[]
  syllabusTopics: readonly SyllabusTopicSeed[]
  teacherActivities: readonly TeacherActivitySeed[]
  feeHeads: readonly FeeHeadSeed[]
  feeStructures: readonly FeeStructureSeed[]
  installments: readonly InstallmentSeed[]
  invoices: readonly InvoiceSeed[]
  payments: readonly PaymentSeed[]
  receipts: readonly ReceiptSeed[]
  notifications: readonly NotificationSeed[]
  dashboardAggregates: readonly DashboardAggregateSeed[]
}

export type MutableDemoState = {
  [K in keyof DemoSeedData]: DemoSeedData[K] extends readonly (infer T)[] ? T[] : never
}

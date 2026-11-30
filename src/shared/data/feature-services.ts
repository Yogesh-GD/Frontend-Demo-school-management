import type { AcademicService } from '@/features/academic/api'
import type { AttendanceService } from '@/features/attendance/api'
import type { ExamService } from '@/features/exams/api'
import type { FeeService } from '@/features/fees/api'
import type { NotificationService } from '@/features/notifications/api'
import type { ParentPortalService } from '@/features/parent-portal/api'
import type { PlatformService } from '@/features/platform/api'
import type { ReportService } from '@/features/reports/api'
import type { SyllabusService } from '@/features/syllabus/api'
import type { TeacherActivityService } from '@/features/teacher-activity/api'

export type FeatureServices = {
  academic: AcademicService
  attendance: AttendanceService
  exams: ExamService
  syllabus: SyllabusService
  teacherActivity: TeacherActivityService
  fees: FeeService
  parentPortal: ParentPortalService
  reports: ReportService
  notifications: NotificationService
  platform: PlatformService
}

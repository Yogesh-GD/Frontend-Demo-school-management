export type PrincipalDashboardDto = {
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

export interface ReportService {
  getPrincipalDashboard(tenantId: string): Promise<PrincipalDashboardDto | null>
}

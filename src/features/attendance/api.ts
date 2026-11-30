export type AttendanceSessionDto = {
  id: string
  sectionId: string
  teacherId: string
  date: string
  status: 'Draft' | 'Submitted' | 'Locked'
}
export type AttendanceRecordDto = {
  id: string
  sessionId: string
  studentId: string
  status: 'Present' | 'Absent' | 'Late' | 'Excused'
  remark?: string
}
export type AttendanceSnapshot = {
  sessions: readonly AttendanceSessionDto[]
  records: readonly AttendanceRecordDto[]
}

export type AttendanceWorkspace = AttendanceSnapshot & {
  sections: readonly {
    id: string
    name: string
    gradeName: string
    students: readonly { id: string; fullName: string; admissionCode: string }[]
  }[]
}
export type AttendanceDraftInput = {
  sectionId: string
  date: string
  records: readonly { studentId: string; status: AttendanceRecordDto['status']; remark?: string }[]
}

export interface AttendanceService {
  getAttendanceWorkspace(userId: string): Promise<AttendanceWorkspace>
  saveDraft(actorUserId: string, input: AttendanceDraftInput): Promise<AttendanceSessionDto>
  submitSession(actorUserId: string, sessionId: string): Promise<void>
  lockSession(actorUserId: string, sessionId: string): Promise<void>
}

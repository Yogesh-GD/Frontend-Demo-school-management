export type ExamDto = {
  id: string
  tenantId: string
  termId: string
  name: string
  status: 'Draft' | 'Published'
}
export type ExamScheduleDto = {
  id: string
  examId: string
  sectionId: string
  subjectId: string
  startsAt: string
  durationMinutes: number
}
export type ExamPaperDto = {
  id: string
  scheduleId: string
  fileName: string
  status: 'Available' | 'Hidden'
}
export type ExamResultDto = {
  id: string
  examId: string
  studentId: string
  subjectId: string
  score: number
  maxScore: number
  published: boolean
  status: 'Scored' | 'Absent'
}
export type ExamSnapshot = {
  exams: readonly ExamDto[]
  schedules: readonly ExamScheduleDto[]
  papers: readonly ExamPaperDto[]
  results: readonly ExamResultDto[]
}

export type ExamWorkspace = ExamSnapshot & { tenantId: string; currency: string }
export type ExamInput = { id?: string; tenantId: string; termId: string; name: string }
export type ExamScheduleInput = {
  examId: string
  sectionId: string
  subjectId: string
  startsAt: string
  durationMinutes: number
}
export type ExamResultInput = {
  examId: string
  studentId: string
  subjectId: string
  score: number
  maxScore: number
  status: 'Scored' | 'Absent'
}

export interface ExamService {
  getExamWorkspace(userId: string): Promise<ExamWorkspace>
  saveExam(actorUserId: string, input: ExamInput): Promise<ExamDto>
  saveSchedule(actorUserId: string, input: ExamScheduleInput): Promise<ExamScheduleDto>
  savePaper(actorUserId: string, scheduleId: string, fileName: string): Promise<ExamPaperDto>
  saveResult(actorUserId: string, input: ExamResultInput): Promise<ExamResultDto>
  publishResults(actorUserId: string, examId: string): Promise<void>
}

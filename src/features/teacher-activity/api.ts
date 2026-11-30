export type TeacherActivityDto = {
  id: string
  teacherId: string
  sectionId: string
  kind: 'LessonNote' | 'Homework'
  title: string
  occurredAt: string
  subjectId?: string
}

export type TeacherActivityInput = {
  sectionId: string
  subjectId: string
  kind: 'LessonNote' | 'Homework'
  title: string
}

export interface TeacherActivityService {
  getTeacherActivityWorkspace(userId: string): Promise<readonly TeacherActivityDto[]>
  addActivity(actorUserId: string, input: TeacherActivityInput): Promise<TeacherActivityDto>
}

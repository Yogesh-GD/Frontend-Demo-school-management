export type SyllabusUnitDto = {
  id: string
  subjectId: string
  gradeId: string
  title: string
  sortOrder: number
}
export type SyllabusTopicDto = {
  id: string
  unitId: string
  subjectId: string
  gradeId: string
  title: string
  progressPercent: number
}
export type SyllabusSnapshot = {
  units: readonly SyllabusUnitDto[]
  topics: readonly SyllabusTopicDto[]
}

export interface SyllabusService {
  getSyllabusWorkspace(userId: string): Promise<SyllabusSnapshot>
  updateTopicProgress(actorUserId: string, topicId: string, progressPercent: number): Promise<void>
}

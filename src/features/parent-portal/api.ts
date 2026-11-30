export type LinkedChildDto = {
  id: string
  fullName: string
  admissionCode: string
  gradeName: string
  sectionName: string
}

export interface ParentPortalService {
  getLinkedChildren(parentUserId: string): Promise<readonly LinkedChildDto[]>
}

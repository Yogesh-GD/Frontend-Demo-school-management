export type NotificationDto = {
  id: string
  userId: string
  title: string
  body: string
  read: boolean
  createdAt: string
}

export interface NotificationService {
  listNotifications(userId: string): Promise<readonly NotificationDto[]>
  markNotificationRead(userId: string, notificationId: string): Promise<void>
  markAllNotificationsRead(userId: string): Promise<void>
}

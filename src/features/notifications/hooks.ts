import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { featureServices } from '@/features/demo-access/provider'

export function useNotifications(userId: string | null | undefined) {
  return useQuery({
    queryKey: ['notifications', userId],
    queryFn: () => {
      if (!userId) throw new Error('A signed-in account is required to load notifications.')
      return featureServices.notifications.listNotifications(userId)
    },
    enabled: Boolean(userId),
  })
}

export function useMarkNotificationRead(userId: string | null | undefined) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (notificationId: string) => {
      if (!userId) throw new Error('A signed-in account is required.')
      return featureServices.notifications.markNotificationRead(userId, notificationId)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications', userId] }),
  })
}

export function useMarkAllNotificationsRead(userId: string | null | undefined) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => {
      if (!userId) throw new Error('A signed-in account is required.')
      return featureServices.notifications.markAllNotificationsRead(userId)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications', userId] }),
  })
}

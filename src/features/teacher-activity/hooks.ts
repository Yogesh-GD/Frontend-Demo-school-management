import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { featureServices } from '@/features/demo-access/provider'
import { useDemoSessionStore } from '@/stores/demo-session-store'

export function useTeacherActivityWorkspace(userId: string | null | undefined) {
  return useQuery({
    queryKey: ['teacher-activity', 'workspace', userId],
    queryFn: () => {
      if (!userId) throw new Error('A signed-in account is required to view teacher activity.')
      return featureServices.teacherActivity.getTeacherActivityWorkspace(userId)
    },
    enabled: Boolean(userId),
  })
}

export function useAddTeacherActivity() {
  const client = useQueryClient()
  const actor = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: (input: Parameters<typeof featureServices.teacherActivity.addActivity>[1]) => {
      if (!actor) throw new Error('A signed-in account is required.')
      return featureServices.teacherActivity.addActivity(actor, input)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['teacher-activity'] }),
  })
}

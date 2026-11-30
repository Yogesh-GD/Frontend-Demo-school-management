import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { featureServices } from '@/features/demo-access/provider'
import { useDemoSessionStore } from '@/stores/demo-session-store'

export function useSyllabusWorkspace(userId: string | null | undefined) {
  return useQuery({
    queryKey: ['syllabus', 'workspace', userId],
    queryFn: () => {
      if (!userId) throw new Error('A signed-in account is required to load syllabus progress.')
      return featureServices.syllabus.getSyllabusWorkspace(userId)
    },
    enabled: Boolean(userId),
  })
}

export function useUpdateTopicProgress() {
  const client = useQueryClient()
  const actor = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: ({ topicId, progressPercent }: { topicId: string; progressPercent: number }) => {
      if (!actor) throw new Error('A signed-in account is required.')
      return featureServices.syllabus.updateTopicProgress(actor, topicId, progressPercent)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['syllabus'] }),
  })
}

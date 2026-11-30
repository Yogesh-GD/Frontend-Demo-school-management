import { useQuery } from '@tanstack/react-query'
import { featureServices } from '@/features/demo-access/provider'
import { useDemoSessionStore } from '@/stores/demo-session-store'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useAcademicSnapshot(tenantId: string | null | undefined) {
  const userId = useDemoSessionStore((state) => state.userId)
  return useQuery({
    queryKey: ['academic', 'snapshot', tenantId, userId],
    queryFn: () => {
      if (!tenantId) throw new Error('A tenant is required to load academic data.')
      if (!userId) throw new Error('A signed-in account is required to load school records.')
      return featureServices.academic.getAcademicSnapshot(tenantId, userId)
    },
    enabled: Boolean(tenantId && userId),
  })
}

export function useSaveStudent() {
  const client = useQueryClient()
  const actorUserId = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: (input: Parameters<typeof featureServices.academic.saveStudent>[0]) => {
      if (!actorUserId) throw new Error('A signed-in account is required.')
      return featureServices.academic.saveStudent(input, actorUserId)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['academic', 'snapshot'] }),
  })
}

export function useSaveTeacher() {
  const client = useQueryClient()
  const actorUserId = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: (input: Parameters<typeof featureServices.academic.saveTeacher>[0]) => {
      if (!actorUserId) throw new Error('A signed-in account is required.')
      return featureServices.academic.saveTeacher(input, actorUserId)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['academic', 'snapshot'] }),
  })
}

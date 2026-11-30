import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { featureServices } from '@/features/demo-access/provider'
import { useDemoSessionStore } from '@/stores/demo-session-store'

export function useAttendanceWorkspace(userId: string | null | undefined) {
  return useQuery({
    queryKey: ['attendance', 'workspace', userId],
    queryFn: () => {
      if (!userId) throw new Error('A signed-in account is required to view attendance.')
      return featureServices.attendance.getAttendanceWorkspace(userId)
    },
    enabled: Boolean(userId),
  })
}

export function useSaveAttendanceDraft() {
  const client = useQueryClient()
  const actor = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: (input: Parameters<typeof featureServices.attendance.saveDraft>[1]) => {
      if (!actor) throw new Error('A signed-in account is required.')
      return featureServices.attendance.saveDraft(actor, input)
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['attendance'] }),
        client.invalidateQueries({ queryKey: ['reports', 'principal-dashboard'] }),
      ])
    },
  })
}

function useAttendanceAction(action: 'submitSession' | 'lockSession') {
  const client = useQueryClient()
  const actor = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: (sessionId: string) => {
      if (!actor) throw new Error('A signed-in account is required.')
      return featureServices.attendance[action](actor, sessionId)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['attendance'] }),
  })
}

export function useSubmitAttendance() {
  return useAttendanceAction('submitSession')
}

export function useLockAttendance() {
  return useAttendanceAction('lockSession')
}

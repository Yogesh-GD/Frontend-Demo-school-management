import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { featureServices } from '@/features/demo-access/provider'
import { useDemoSessionStore } from '@/stores/demo-session-store'

export function useExamWorkspace(userId: string | null | undefined) {
  return useQuery({
    queryKey: ['exams', 'workspace', userId],
    queryFn: () => {
      if (!userId) throw new Error('A signed-in account is required to load exams.')
      return featureServices.exams.getExamWorkspace(userId)
    },
    enabled: Boolean(userId),
  })
}

function useExamMutation<TInput>(
  mutationFn: (actorUserId: string, input: TInput) => Promise<unknown>,
) {
  const client = useQueryClient()
  const actor = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: (input: TInput) => {
      if (!actor) throw new Error('A signed-in account is required.')
      return mutationFn(actor, input)
    },
    onSuccess: async () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['exams'] }),
        client.invalidateQueries({ queryKey: ['reports', 'principal-dashboard'] }),
      ]),
  })
}

export const useSaveExam = () => useExamMutation(featureServices.exams.saveExam)
export const useSaveExamSchedule = () => useExamMutation(featureServices.exams.saveSchedule)
export const useSaveExamResult = () => useExamMutation(featureServices.exams.saveResult)

export function useSaveExamPaper() {
  const client = useQueryClient()
  const actor = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: ({ scheduleId, fileName }: { scheduleId: string; fileName: string }) => {
      if (!actor) throw new Error('A signed-in account is required.')
      return featureServices.exams.savePaper(actor, scheduleId, fileName)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['exams'] }),
  })
}

export function usePublishExamResults() {
  const client = useQueryClient()
  const actor = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: (examId: string) => {
      if (!actor) throw new Error('A signed-in account is required.')
      return featureServices.exams.publishResults(actor, examId)
    },
    onSuccess: async () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['exams'] }),
        client.invalidateQueries({ queryKey: ['reports', 'principal-dashboard'] }),
      ]),
  })
}

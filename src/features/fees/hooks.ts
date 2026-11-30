import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { featureServices } from '@/features/demo-access/provider'
import { useDemoSessionStore } from '@/stores/demo-session-store'

export function useFeeWorkspace(userId: string | null | undefined) {
  return useQuery({
    queryKey: ['fees', 'workspace', userId],
    queryFn: () => {
      if (!userId) throw new Error('A signed-in account is required to load fee information.')
      return featureServices.fees.getFeeWorkspace(userId)
    },
    enabled: Boolean(userId),
  })
}

function useFeeMutation<TInput>(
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
        client.invalidateQueries({ queryKey: ['fees'] }),
        client.invalidateQueries({ queryKey: ['reports', 'principal-dashboard'] }),
      ]),
  })
}

export const useCreateFeeHead = () => useFeeMutation(featureServices.fees.createFeeHead)
export const useCreateFeeStructure = () => useFeeMutation(featureServices.fees.createFeeStructure)
export const useCreateInstallment = () => useFeeMutation(featureServices.fees.createInstallment)
export const useCreateInvoice = () => useFeeMutation(featureServices.fees.createInvoice)

export function usePublishFeeStructure() {
  const client = useQueryClient()
  const actor = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: (structureId: string) => {
      if (!actor) throw new Error('A signed-in account is required.')
      return featureServices.fees.publishFeeStructure(actor, structureId)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['fees'] }),
  })
}

export function useSimulatePayment() {
  const client = useQueryClient()
  const actor = useDemoSessionStore((state) => state.userId)
  return useMutation({
    mutationFn: ({ invoiceId, amount }: { invoiceId: string; amount: number }) => {
      if (!actor) throw new Error('A signed-in account is required.')
      return featureServices.fees.simulatePayment(actor, invoiceId, amount)
    },
    onSuccess: async () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['fees'] }),
        client.invalidateQueries({ queryKey: ['reports', 'principal-dashboard'] }),
      ]),
  })
}

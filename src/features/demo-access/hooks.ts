import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { demoAccessService } from './provider'
import { useDemoSessionStore } from '@/stores/demo-session-store'

export const demoAccessKeys = {
  accounts: ['demo-access', 'accounts'] as const,
  bootstrap: (userId: string) => ['demo-access', 'bootstrap', userId] as const,
}

export function useDemoAccounts() {
  return useQuery({
    queryKey: demoAccessKeys.accounts,
    queryFn: () => demoAccessService.listDemoAccounts(),
  })
}

export function useBootstrap() {
  const userId = useDemoSessionStore((state) => state.userId)
  return useQuery({
    queryKey: demoAccessKeys.bootstrap(userId ?? 'signed-out'),
    queryFn: () => {
      if (!userId) throw new Error('A demo account is required to load workspace access.')
      return demoAccessService.getBootstrap(userId)
    },
    enabled: userId !== null,
  })
}

export function useSignInDemo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (accountLookup: string) => demoAccessService.signInDemo(accountLookup),
    onSuccess: (userId) => {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'demo-access' })
      queryClient.removeQueries({ queryKey: ['demo-access', 'bootstrap'] })
      useDemoSessionStore.getState().setUserId(userId)
    },
  })
}

export function useResetDemoData() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => demoAccessService.resetDemoData(),
    onSuccess: async () => {
      await queryClient.invalidateQueries()
    },
  })
}

export function useUpdateDemoProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, fullName }: { userId: string; fullName: string }) =>
      demoAccessService.updateProfile(userId, fullName),
    onSuccess: async (_result, variables) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: demoAccessKeys.bootstrap(variables.userId) }),
        queryClient.invalidateQueries({ queryKey: demoAccessKeys.accounts }),
      ]),
  })
}

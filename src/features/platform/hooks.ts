import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { featureServices } from '@/features/demo-access/provider'
import { useBootstrap } from '@/features/demo-access/hooks'

export function usePlatformTenants() {
  return useQuery({
    queryKey: ['platform', 'tenants'],
    queryFn: () => featureServices.platform.listTenants(),
  })
}

export function useUpdateTenant() {
  const client = useQueryClient()
  const { data } = useBootstrap()
  return useMutation({
    mutationFn: ({
      tenantId,
      input,
    }: {
      tenantId: string
      input: Parameters<typeof featureServices.platform.updateTenant>[2]
    }) => {
      if (!data?.user.id) throw new Error('Sign in as a platform administrator first.')
      return featureServices.platform.updateTenant(data.user.id, tenantId, input)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['platform', 'tenants'] }),
  })
}

import { useQuery } from '@tanstack/react-query'
import { featureServices } from '@/features/demo-access/provider'

export function usePrincipalDashboard(tenantId: string | null | undefined) {
  return useQuery({
    queryKey: ['reports', 'principal-dashboard', tenantId],
    queryFn: () => {
      if (!tenantId) throw new Error('A tenant is required to load the school dashboard.')
      return featureServices.reports.getPrincipalDashboard(tenantId)
    },
    enabled: Boolean(tenantId),
  })
}

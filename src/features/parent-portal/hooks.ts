import { useQuery } from '@tanstack/react-query'
import { featureServices } from '@/features/demo-access/provider'

export function useLinkedChildren(parentUserId: string | null | undefined) {
  return useQuery({
    queryKey: ['parent-portal', 'children', parentUserId],
    queryFn: () => {
      if (!parentUserId) throw new Error('A parent account is required to load linked children.')
      return featureServices.parentPortal.getLinkedChildren(parentUserId)
    },
    enabled: Boolean(parentUserId),
  })
}

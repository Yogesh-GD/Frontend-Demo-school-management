import type { ModuleCode, TenantTheme } from '@/features/demo-access/types'

export type PlatformTenantDto = {
  id: string
  name: string
  code: string
  status: 'Active' | 'Suspended'
  timezone: string
  currency: string
  planCode: 'Starter' | 'Growth' | 'Enterprise'
  enabledModules: readonly ModuleCode[]
  branding: { logoInitials: string; theme: TenantTheme }
}

export interface PlatformService {
  listTenants(): Promise<readonly PlatformTenantDto[]>
  updateTenant(
    actorUserId: string,
    tenantId: string,
    input: Partial<
      Pick<PlatformTenantDto, 'name' | 'status' | 'planCode' | 'enabledModules' | 'branding'>
    >,
  ): Promise<PlatformTenantDto>
}

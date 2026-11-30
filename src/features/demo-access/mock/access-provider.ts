import type { DemoAccessService } from '@/features/demo-access/api'
import { MockDemoStore } from '@/shared/data/mock-demo-store'
import type {
  Bootstrap,
  DemoAccountOption,
  DemoSeedData,
  ModuleCode,
} from '@/features/demo-access/types'

const MOCK_DELAY_MS = 140

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

function getAccountOptions(data: DemoSeedData): DemoAccountOption[] {
  return data.users.map((user) => {
    const role = data.roles.find((item) => item.id === user.roleId)
    const tenant = data.tenants.find((item) => item.id === user.tenantId)
    if (!role) throw new Error(`Missing demo role "${user.roleId}" for user "${user.id}".`)

    return {
      userId: user.id,
      fullName: user.fullName,
      email: user.email,
      roleCode: user.roleCode,
      roleName: role.name,
      tenantName: tenant?.name ?? 'Platform workspace',
      tenantId: user.tenantId,
      initials: user.initials,
    }
  })
}

function getBootstrapFromState(data: DemoSeedData, userId: string): Bootstrap {
  const user = data.users.find((item) => item.id === userId)
  if (!user)
    throw new Error('That demo account is no longer available. Reset demo data and try again.')
  const role = data.roles.find((item) => item.id === user.roleId)
  if (!role) throw new Error(`Missing demo role "${user.roleId}".`)
  const tenant = data.tenants.find((item) => item.id === user.tenantId) ?? null

  const allow = new Set(role.permissionCodes)
  const overrides = data.userPermissionOverrides.filter((override) => override.userId === user.id)
  const denied = new Set(
    overrides.filter((override) => override.effect === 'Deny').map((item) => item.permissionCode),
  )
  for (const override of overrides) {
    if (override.effect === 'Allow' && !denied.has(override.permissionCode))
      allow.add(override.permissionCode)
  }
  for (const code of denied) allow.delete(code)

  const enabledModules: readonly ModuleCode[] = tenant?.enabledModules ?? ['CORE', 'PLATFORM']
  const available = new Set(allow)
  const mobileModules = new Set(
    data.moduleCatalog.filter((module) => module.mobileAvailable).map((item) => item.code),
  )
  const featureManifest = data.features.map((feature) => {
    const enabled =
      enabledModules.includes(feature.moduleCode) && available.has(feature.permissionCode)
    return {
      ...feature,
      available: enabled,
      enabledOnDesktop: enabled && feature.desktop,
      enabledOnMobile:
        enabled &&
        feature.mobile &&
        mobileModules.has(feature.moduleCode) &&
        (!feature.mobileRoles || feature.mobileRoles.includes(user.roleCode)),
    }
  })

  return {
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      initials: user.initials,
      userType: user.userType,
    },
    tenant: tenant
      ? {
          id: tenant.id,
          name: tenant.name,
          code: tenant.code,
          status: tenant.status,
          timezone: tenant.timezone,
          currency: tenant.currency,
        }
      : null,
    role: { id: role.id, code: role.code, name: role.name },
    effectivePermissions: [...allow].sort(),
    enabledModules: [...enabledModules],
    featureManifest,
    branding: tenant ? structuredClone(tenant.branding) : null,
    settings: tenant ? { ...tenant.settings } : null,
  }
}

export function createMockAccessProvider(store = new MockDemoStore()): DemoAccessService {
  return {
    async listDemoAccounts() {
      await delay()
      return getAccountOptions(store.data)
    },
    async signInDemo(accountLookup) {
      await delay()
      const normalized = accountLookup.trim().toLowerCase()
      const account = store.data.users.find(
        (user) => user.id.toLowerCase() === normalized || user.email.toLowerCase() === normalized,
      )
      if (!account) throw new Error('Choose a listed demo account or enter its demo email address.')
      return account.id
    },
    async getBootstrap(userId) {
      await delay()
      return getBootstrapFromState(store.data, userId)
    },
    async resetDemoData() {
      await delay()
      store.reset()
    },
    async updateProfile(userId, fullName) {
      await delay()
      const normalized = fullName.trim()
      if (normalized.length < 2) throw new Error('Enter a name with at least 2 characters.')
      const user = store.data.users.find((item) => item.id === userId)
      if (!user) throw new Error('That demo account is no longer available.')
      user.fullName = normalized
      user.initials = normalized
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join('')
      for (const row of [...store.data.students, ...store.data.teachers, ...store.data.guardians]) {
        if (row.userId === userId) row.fullName = normalized
      }
    },
  }
}

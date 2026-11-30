import { useMemo, useState } from 'react'
import { usePlatformTenants, useUpdateTenant } from '@/features/platform/hooks'
import { moduleCatalog } from '@/features/demo-access/catalog'
import type { PlatformTenantDto } from '@/features/platform/api'
import type { ModuleCode } from '@/features/demo-access/types'

export function PlatformPage() {
  const tenants = usePlatformTenants()
  const update = useUpdateTenant()
  const [search, setSearch] = useState('')
  const [active, setActive] = useState<PlatformTenantDto | null>(null)
  const rows = useMemo(
    () =>
      (tenants.data ?? []).filter((item) =>
        `${item.name} ${item.code} ${item.status}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [tenants.data, search],
  )
  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">PLATFORM ADMINISTRATION</span>
          <h2>Tenant management</h2>
          <p>Manage fictional schools, demo plans, modules and branding.</p>
        </div>
        <div className="phase-metrics platform-metrics">
          <Metric label="Tenants" value={tenants.data?.length ?? '—'} />
          <Metric
            label="Active"
            value={tenants.data?.filter((item) => item.status === 'Active').length ?? '—'}
          />
          <Metric
            label="Suspended"
            value={tenants.data?.filter((item) => item.status === 'Suspended').length ?? '—'}
          />
        </div>
      </header>
      <section className="phase-panel">
        <div className="phase-panel-heading">
          <h3>Schools</h3>
          <input
            aria-label="Search tenants"
            placeholder="Search schools…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {tenants.isLoading ? (
          <p>Loading tenant records…</p>
        ) : tenants.isError ? (
          <p role="alert">Tenant list could not be loaded.</p>
        ) : (
          <div className="phase-table-wrap">
            <table className="phase-table">
              <thead>
                <tr>
                  <th>School</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Modules</th>
                  <th>Brand</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((tenant) => (
                  <tr key={tenant.id}>
                    <td>
                      <strong>{tenant.name}</strong>
                      <small>
                        {tenant.code} · {tenant.timezone} · {tenant.currency}
                      </small>
                    </td>
                    <td>{tenant.planCode}</td>
                    <td>
                      <span className={`status-pill status-pill--${tenant.status.toLowerCase()}`}>
                        {tenant.status}
                      </span>
                    </td>
                    <td>{tenant.enabledModules.length}</td>
                    <td>
                      <span
                        className="tenant-brand-chip"
                        style={{ background: tenant.branding.theme.primary }}
                      >
                        {tenant.branding.logoInitials}
                      </span>
                    </td>
                    <td>
                      <button className="text-link" onClick={() => setActive(tenant)}>
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p>No tenants match this search.</p>}
          </div>
        )}
      </section>
      {active && (
        <TenantEditor
          key={active.id}
          tenant={active}
          onClose={() => setActive(null)}
          onSave={(input) =>
            update.mutate(
              { tenantId: active.id, input },
              { onSuccess: (saved) => setActive(saved) },
            )
          }
          pending={update.isPending}
          error={update.isError ? update.error.message : undefined}
        />
      )}
    </div>
  )
}

function TenantEditor({
  tenant,
  onClose,
  onSave,
  pending,
  error,
}: {
  tenant: PlatformTenantDto
  onClose: () => void
  onSave: (input: Parameters<ReturnType<typeof useUpdateTenant>['mutate']>[0]['input']) => void
  pending: boolean
  error?: string
}) {
  const [name, setName] = useState(tenant.name)
  const [status, setStatus] = useState(tenant.status)
  const [planCode, setPlanCode] = useState(tenant.planCode)
  const [modules, setModules] = useState<ModuleCode[]>([...tenant.enabledModules])
  const [branding, setBranding] = useState(tenant.branding)
  const toggle = (code: ModuleCode) =>
    setModules((current) =>
      code === 'CORE'
        ? current
        : current.includes(code)
          ? current.filter((item) => item !== code)
          : [...current, code],
    )
  return (
    <dialog className="phase-dialog" open aria-labelledby="tenant-editor-title">
      <form
        className="phase-form platform-editor"
        onSubmit={(event) => {
          event.preventDefault()
          onSave({ name, status, planCode, enabledModules: modules, branding })
        }}
      >
        <span className="eyebrow">TENANT SETTINGS · {tenant.code}</span>
        <h2 id="tenant-editor-title">Manage {tenant.name}</h2>
        <label>
          School name
          <input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
        </label>
        <div className="phase-form-grid">
          <label>
            Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as PlatformTenantDto['status'])}
            >
              <option>Active</option>
              <option>Suspended</option>
            </select>
          </label>
          <label>
            Demo plan
            <select
              value={planCode}
              onChange={(event) => setPlanCode(event.target.value as PlatformTenantDto['planCode'])}
            >
              <option>Starter</option>
              <option>Growth</option>
              <option>Enterprise</option>
            </select>
          </label>
        </div>
        <fieldset className="module-checkboxes">
          <legend>Assigned modules</legend>
          {moduleCatalog
            .filter((item) => item.code !== 'PLATFORM')
            .map((module) => (
              <label key={module.code}>
                <input
                  type="checkbox"
                  checked={modules.includes(module.code)}
                  disabled={module.code === 'CORE'}
                  onChange={() => toggle(module.code)}
                />
                {module.name}
              </label>
            ))}
        </fieldset>
        <fieldset className="branding-editor">
          <legend>School branding preview</legend>
          <label>
            Logo initials
            <input
              value={branding.logoInitials}
              maxLength={3}
              onChange={(event) =>
                setBranding({ ...branding, logoInitials: event.target.value.toUpperCase() })
              }
            />
          </label>
          {(['primary', 'accent', 'background', 'surface'] as const).map((key) => (
            <label key={key}>
              {key}
              <input
                type="color"
                value={branding.theme[key]}
                onChange={(event) =>
                  setBranding({
                    ...branding,
                    theme: { ...branding.theme, [key]: event.target.value },
                  })
                }
              />
            </label>
          ))}
          <div
            className="tenant-brand-preview"
            style={{ background: branding.theme.background, color: branding.theme.primary }}
          >
            <span style={{ background: branding.theme.primary, color: branding.theme.surface }}>
              {branding.logoInitials || '?'}
            </span>
            <strong>{name || 'School name preview'}</strong>
            <small style={{ color: branding.theme.accent }}>School portal preview</small>
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
        <div className="phase-action-row">
          <button type="button" className="button button--secondary" onClick={onClose}>
            Close
          </button>
          <button className="button button--primary" disabled={pending}>
            {pending ? 'Saving…' : 'Save tenant settings'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <article className="phase-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}
export default PlatformPage

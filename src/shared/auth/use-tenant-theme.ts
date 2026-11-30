import { useEffect } from 'react'
import type { TenantTheme } from '@/features/demo-access/types'

export function useTenantTheme(theme: TenantTheme | null | undefined) {
  useEffect(() => {
    const root = document.documentElement
    const clearTenantTheme = () => {
      root.style.removeProperty('--color-primary')
      root.style.removeProperty('--color-accent')
      root.style.removeProperty('--color-background')
      root.style.removeProperty('--color-surface')
    }
    if (!theme) {
      clearTenantTheme()
      return
    }
    root.style.setProperty('--color-primary', theme.primary)
    root.style.setProperty('--color-accent', theme.accent)
    root.style.setProperty('--color-background', theme.background)
    root.style.setProperty('--color-surface', theme.surface)
    return clearTenantTheme
  }, [theme])
}

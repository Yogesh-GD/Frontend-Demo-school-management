import { useEffect, useState } from 'react'

export type LayoutMode = 'mobile' | 'desktop'

function currentLayoutMode(): LayoutMode {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'desktop'
  return window.matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop'
}

export function useLayoutMode(): LayoutMode {
  const [mode, setMode] = useState<LayoutMode>(currentLayoutMode)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(max-width: 760px)')
    const update = (event: MediaQueryListEvent | MediaQueryList) =>
      setMode(event.matches ? 'mobile' : 'desktop')
    update(query)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return mode
}

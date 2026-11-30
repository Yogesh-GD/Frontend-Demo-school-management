import { act, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AppShell } from '@/app/shell/app-shell'
import { DashboardPage } from '@/app/pages/dashboard-page'
import { useDemoSessionStore } from '@/stores/demo-session-store'

afterEach(() => act(() => useDemoSessionStore.getState().clearSession()))

describe('AppShell', () => {
  it('renders the desktop workspace and mobile navigation landmarks', async () => {
    act(() => useDemoSessionStore.getState().setUserId('user-principal'))
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/app']}>
          <Routes>
            <Route path="/app" element={<AppShell />}>
              <Route index element={<DashboardPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument()
    expect(
      await screen.findByRole('navigation', { name: 'Primary navigation' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Good morning, Alex' })).toBeInTheDocument()
  })
})

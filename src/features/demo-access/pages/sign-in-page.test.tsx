import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { SignInPage } from '@/features/demo-access/pages/sign-in-page'
import { useDemoSessionStore } from '@/stores/demo-session-store'

afterEach(() => useDemoSessionStore.getState().clearSession())

describe('demo sign-in', () => {
  it('lets a visitor enter with a listed demo account without asking for a password', async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<SignInPage />} />
            <Route path="/app" element={<h1>Demo workspace opened</h1>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByRole('button', { name: /Principal Alex Morgan/ })).toBeInTheDocument()
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Principal Emma Shah/ }))
    await user.click(screen.getByRole('button', { name: /Enter demo workspace/ }))

    expect(
      await screen.findByRole('heading', { name: 'Demo workspace opened' }),
    ).toBeInTheDocument()
    expect(useDemoSessionStore.getState().userId).toBe('user-principal-harborview')
  })
})

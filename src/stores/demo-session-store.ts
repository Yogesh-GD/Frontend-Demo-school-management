import { create } from 'zustand'

type DemoSessionState = {
  userId: string | null
  setUserId: (userId: string) => void
  clearSession: () => void
}

export const useDemoSessionStore = create<DemoSessionState>((set) => ({
  userId: null,
  setUserId: (userId) => set({ userId }),
  clearSession: () => set({ userId: null }),
}))

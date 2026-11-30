import { demoSeedData } from '@/features/demo-access/seed-data'
import type { MutableDemoState } from '@/features/demo-access/types'

export class MockDemoStore {
  private state: MutableDemoState

  constructor() {
    this.state = this.fromSeed()
  }

  get data(): MutableDemoState {
    return this.state
  }

  reset() {
    this.state = this.fromSeed()
  }

  private fromSeed(): MutableDemoState {
    return structuredClone(demoSeedData) as unknown as MutableDemoState
  }
}

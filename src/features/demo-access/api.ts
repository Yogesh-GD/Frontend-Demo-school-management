import type { Bootstrap, DemoAccountOption } from './types'

export interface DemoAccessService {
  listDemoAccounts(): Promise<readonly DemoAccountOption[]>
  signInDemo(accountLookup: string): Promise<string>
  getBootstrap(userId: string): Promise<Bootstrap>
  resetDemoData(): Promise<void>
  updateProfile(userId: string, fullName: string): Promise<void>
}

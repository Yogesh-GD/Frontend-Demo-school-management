import { appConfig } from '@/shared/config/env'
import { MockDemoStore } from '@/shared/data/mock-demo-store'
import type { FeatureServices } from '@/shared/data/feature-services'
import type { DemoAccessService } from './api'
import { createMockAccessProvider } from './mock/access-provider'
import { createMockFeatureServices } from './mock/feature-services'
import {
  createUnavailableHttpFeatureServices,
  createUnavailableHttpProvider,
} from './http/unavailable-provider'

const mockStore = new MockDemoStore()

export const demoAccessService: DemoAccessService =
  appConfig.dataMode === 'mock'
    ? createMockAccessProvider(mockStore)
    : createUnavailableHttpProvider()

export const featureServices: FeatureServices =
  appConfig.dataMode === 'mock'
    ? createMockFeatureServices(mockStore)
    : createUnavailableHttpFeatureServices()

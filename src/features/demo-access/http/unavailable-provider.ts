import type { DemoAccessService } from '@/features/demo-access/api'
import type { FeatureServices } from '@/shared/data/feature-services'

export class HttpProviderUnavailableError extends Error {
  constructor() {
    super('HTTP data mode is not connected yet. Switch VITE_DATA_MODE to "mock" to use demo data.')
    this.name = 'HttpProviderUnavailableError'
  }
}

export function createUnavailableHttpProvider(): DemoAccessService {
  const reject = async (): Promise<never> => {
    throw new HttpProviderUnavailableError()
  }
  return {
    listDemoAccounts: reject,
    signInDemo: reject,
    getBootstrap: reject,
    resetDemoData: reject,
    updateProfile: reject,
  }
}

export function createUnavailableHttpFeatureServices(): FeatureServices {
  const reject = async (): Promise<never> => {
    throw new HttpProviderUnavailableError()
  }
  return {
    academic: { getAcademicSnapshot: reject, saveStudent: reject, saveTeacher: reject },
    attendance: {
      getAttendanceWorkspace: reject,
      saveDraft: reject,
      submitSession: reject,
      lockSession: reject,
    },
    exams: {
      getExamWorkspace: reject,
      saveExam: reject,
      saveSchedule: reject,
      savePaper: reject,
      saveResult: reject,
      publishResults: reject,
    },
    syllabus: { getSyllabusWorkspace: reject, updateTopicProgress: reject },
    teacherActivity: { getTeacherActivityWorkspace: reject, addActivity: reject },
    fees: {
      getFeeWorkspace: reject,
      createFeeHead: reject,
      createFeeStructure: reject,
      createInstallment: reject,
      publishFeeStructure: reject,
      createInvoice: reject,
      simulatePayment: reject,
    },
    parentPortal: { getLinkedChildren: reject },
    reports: { getPrincipalDashboard: reject },
    notifications: {
      listNotifications: reject,
      markNotificationRead: reject,
      markAllNotificationsRead: reject,
    },
    platform: { listTenants: reject, updateTenant: reject },
  }
}

import { describe, expect, it } from 'vitest'
import { createMockAccessProvider } from './access-provider'
import { demoSeedData } from '@/features/demo-access/seed-data'

describe('mock demo access provider', () => {
  it('offers a demo account for each supported role', async () => {
    const provider = createMockAccessProvider()
    const accounts = await provider.listDemoAccounts()

    expect(new Set(accounts.map((account) => account.roleCode))).toEqual(
      new Set(['PlatformAdmin', 'Principal', 'Teacher', 'Student', 'Parent', 'Accountant']),
    )
    expect(accounts.every((account) => account.email.endsWith('.example.test'))).toBe(true)
  })

  it('updates a demo display name and related person records only in memory', async () => {
    const provider = createMockAccessProvider()
    const userId = await provider.signInDemo('mia@northstar.demo.example.test')
    await provider.updateProfile(userId, 'Mia Rivera')
    const bootstrap = await provider.getBootstrap(userId)
    expect(bootstrap.user.fullName).toBe('Mia Rivera')
    expect(bootstrap.user.initials).toBe('MR')
    await expect(provider.updateProfile(userId, ' ')).rejects.toThrow()
  })

  it('builds a role, school and theme bootstrap for every demo account', async () => {
    const provider = createMockAccessProvider()
    const accounts = await provider.listDemoAccounts()

    for (const account of accounts) {
      const userId = await provider.signInDemo(account.userId)
      const bootstrap = await provider.getBootstrap(userId)
      expect(bootstrap.user.id).toBe(account.userId)
      expect(bootstrap.role.code).toBe(account.roleCode)
      expect(bootstrap.tenant?.id ?? null).toBe(account.tenantId)
      expect(bootstrap.featureManifest.length).toBeGreaterThan(0)
      expect(
        bootstrap.featureManifest.every(
          (feature) => !feature.available || bootstrap.enabledModules.includes(feature.moduleCode),
        ),
      ).toBe(true)
      if (account.tenantId) expect(bootstrap.branding).not.toBeNull()
    }
  })

  it('applies user denies after role grants and returns the tenant feature manifest', async () => {
    const provider = createMockAccessProvider()
    const userId = await provider.signInDemo('JORDAN@NORTHSTAR.DEMO.EXAMPLE.TEST')
    const bootstrap = await provider.getBootstrap(userId)

    expect(bootstrap.role.code).toBe('Teacher')
    expect(bootstrap.tenant?.name).toBe('Northstar Academy')
    expect(bootstrap.effectivePermissions).not.toContain('EXAMS.paper.upload')
    expect(
      bootstrap.featureManifest.find((feature) => feature.code === 'activity')?.available,
    ).toBe(true)
    expect(bootstrap.featureManifest.find((feature) => feature.code === 'reports')?.available).toBe(
      false,
    )
  })

  it('keeps the parent account linked only to its seeded child', async () => {
    const parent = demoSeedData.users.find((user) => user.roleCode === 'Parent')
    const guardian = demoSeedData.guardians.find((item) => item.userId === parent?.id)

    expect(parent?.relatedStudentIds).toEqual(['student-mia'])
    expect(guardian?.studentIds).toEqual(parent?.relatedStudentIds)
    expect(
      demoSeedData.students.some(
        (student) => student.id === 'student-noah' && guardian?.studentIds.includes(student.id),
      ),
    ).toBe(false)
  })

  it('loads each school account with its own branding and enabled feature set', async () => {
    const provider = createMockAccessProvider()
    const userId = await provider.signInDemo('emma@harborview.demo.example.test')
    const bootstrap = await provider.getBootstrap(userId)

    expect(bootstrap.tenant?.name).toBe('Harborview Public School')
    expect(bootstrap.branding?.theme.primary).toBe('#536b9a')
    expect(
      bootstrap.featureManifest.find((feature) => feature.code === 'syllabus')?.available,
    ).toBe(false)
    expect(
      bootstrap.featureManifest.find((feature) => feature.code === 'academics')?.available,
    ).toBe(true)
  })

  it('applies the role-by-mobile feature matrix from bootstrap data', async () => {
    const provider = createMockAccessProvider()
    const studentId = await provider.signInDemo('mia@northstar.demo.example.test')
    const student = await provider.getBootstrap(studentId)
    const platformId = await provider.signInDemo('avery@platform.demo.example.test')
    const platform = await provider.getBootstrap(platformId)

    expect(
      student.featureManifest.find((feature) => feature.code === 'syllabus')?.enabledOnMobile,
    ).toBe(true)
    expect(
      student.featureManifest.find((feature) => feature.code === 'reports')?.enabledOnMobile,
    ).toBe(false)
    expect(
      platform.featureManifest.find((feature) => feature.code === 'platform')?.enabledOnDesktop,
    ).toBe(true)
    expect(
      platform.featureManifest.find((feature) => feature.code === 'platform')?.enabledOnMobile,
    ).toBe(false)
  })

  it('keeps seed relationships internally consistent and immutable', () => {
    const studentIds = new Set(demoSeedData.students.map((student) => student.id))
    const sectionIds = new Set(demoSeedData.sections.map((section) => section.id))
    const teacherIds = new Set(demoSeedData.teachers.map((teacher) => teacher.id))
    const sessionIds = new Set(demoSeedData.attendanceSessions.map((session) => session.id))
    const unitIds = new Set(demoSeedData.syllabusUnits.map((unit) => unit.id))
    const invoiceIds = new Set(demoSeedData.invoices.map((invoice) => invoice.id))
    const paymentIds = new Set(demoSeedData.payments.map((payment) => payment.id))
    const receiptIds = new Set(demoSeedData.receipts.map((receipt) => receipt.id))
    const subjectIds = new Set(demoSeedData.subjects.map((subject) => subject.id))
    const examIds = new Set(demoSeedData.exams.map((exam) => exam.id))
    const scheduleIds = new Set(demoSeedData.examSchedules.map((schedule) => schedule.id))
    const installmentIds = new Set(demoSeedData.installments.map((installment) => installment.id))
    const feeStructureIds = new Set(demoSeedData.feeStructures.map((structure) => structure.id))
    const yearIds = new Set(demoSeedData.academicYears.map((year) => year.id))
    const unit = new Map(demoSeedData.syllabusUnits.map((item) => [item.id, item]))

    expect(
      demoSeedData.enrollments.every(
        (item) => studentIds.has(item.studentId) && sectionIds.has(item.sectionId),
      ),
    ).toBe(true)
    expect(demoSeedData.sections.every((item) => teacherIds.has(item.homeroomTeacherId))).toBe(true)
    expect(
      demoSeedData.attendanceRecords.every(
        (item) => studentIds.has(item.studentId) && sessionIds.has(item.sessionId),
      ),
    ).toBe(true)
    expect(
      demoSeedData.teacherAssignments.every(
        (item) =>
          teacherIds.has(item.teacherId) &&
          sectionIds.has(item.sectionId) &&
          subjectIds.has(item.subjectId),
      ),
    ).toBe(true)
    expect(
      demoSeedData.examSchedules.every(
        (item) =>
          examIds.has(item.examId) &&
          sectionIds.has(item.sectionId) &&
          subjectIds.has(item.subjectId),
      ),
    ).toBe(true)
    expect(demoSeedData.examPapers.every((item) => scheduleIds.has(item.scheduleId))).toBe(true)
    expect(
      demoSeedData.examResults.every(
        (item) =>
          examIds.has(item.examId) &&
          studentIds.has(item.studentId) &&
          subjectIds.has(item.subjectId),
      ),
    ).toBe(true)
    expect(
      demoSeedData.syllabusTopics.every(
        (item) => unitIds.has(item.unitId) && unit.get(item.unitId)?.subjectId === item.subjectId,
      ),
    ).toBe(true)
    expect(
      demoSeedData.invoices.every(
        (item) =>
          studentIds.has(item.studentId) &&
          yearIds.has(item.academicYearId) &&
          installmentIds.has(item.installmentId),
      ),
    ).toBe(true)
    expect(demoSeedData.installments.every((item) => feeStructureIds.has(item.structureId))).toBe(
      true,
    )
    expect(
      demoSeedData.payments.every(
        (item) => invoiceIds.has(item.invoiceId) && receiptIds.has(item.receiptId),
      ),
    ).toBe(true)
    expect(demoSeedData.receipts.every((item) => paymentIds.has(item.paymentId))).toBe(true)
    expect(Object.isFrozen(demoSeedData)).toBe(true)
    expect(Object.isFrozen(demoSeedData.students)).toBe(true)
    expect(Object.isFrozen(demoSeedData.students[0])).toBe(true)
  })
})

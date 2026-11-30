import { describe, expect, it } from 'vitest'
import { createMockAccessProvider } from './access-provider'
import { createMockFeatureServices } from './feature-services'
import { MockDemoStore } from '@/shared/data/mock-demo-store'

describe('mock feature services', () => {
  it('scopes parent children, student fees and results to the requested account', async () => {
    const store = new MockDemoStore()
    const services = createMockFeatureServices(store)

    const children = await services.parentPortal.getLinkedChildren('user-parent')
    expect(children.map((child) => child.id)).toEqual(['student-mia'])

    const fees = await services.fees.getFeeWorkspace('user-student-noah')
    expect(fees.invoices.map((invoice) => invoice.studentId)).toEqual(['student-noah'])
    expect(fees.payments).toEqual([])

    const results = await services.exams.getExamWorkspace('user-student-mia')
    expect(results.results.map((result) => result.studentId)).toEqual(['student-mia'])
    expect(results.results.every((result) => result.published)).toBe(true)
    expect(results.results.some((result) => result.id === 'result-mia-science-draft')).toBe(false)
    expect(results.exams.map((exam) => exam.id)).toContain('exam-winter-2026')
  })

  it('keeps parent fee records child-scoped and derives balances from simulated payments', async () => {
    const services = createMockFeatureServices(new MockDemoStore())
    const fees = services.fees
    const parentBefore = await fees.getFeeWorkspace('user-parent')
    expect(parentBefore.invoices.map((invoice) => invoice.studentId)).toEqual(['student-mia'])
    expect(parentBefore.invoices[0]?.balanceAmount).toBe(3000)
    await fees.simulatePayment('user-parent', 'invoice-mia-autumn', 3000)
    const parentAfter = await fees.getFeeWorkspace('user-parent')
    expect(parentAfter.invoices[0]).toMatchObject({
      paidAmount: 4000,
      balanceAmount: 0,
      status: 'Paid',
    })
    expect(parentAfter.receipts).toHaveLength(2)
    await expect(fees.simulatePayment('user-parent', 'invoice-noah-autumn', 100)).rejects.toThrow()
    await expect(
      fees.simulatePayment('user-student-noah', 'invoice-mia-autumn', 100),
    ).rejects.toThrow()
    await expect(fees.simulatePayment('user-parent', 'invoice-mia-autumn', 1)).rejects.toThrow()
  })

  it('versions fee structures and prevents installment allocations beyond the total', async () => {
    const services = createMockFeatureServices(new MockDemoStore())
    const structure = await services.fees.createFeeStructure('user-principal', {
      tenantId: 'tenant-northstar',
      gradeId: 'grade-6',
      feeHeadId: 'fee-head-tuition',
      amount: 5000,
      currency: 'INR',
      academicYearId: 'year-2026',
    })
    expect(structure).toMatchObject({ version: 2, status: 'Draft' })
    await expect(
      services.fees.createInstallment('user-principal', {
        structureId: structure.id,
        label: 'First half',
        dueOn: '2027-01-15',
        amount: 5001,
      }),
    ).rejects.toThrow()
    await services.fees.createInstallment('user-principal', {
      structureId: structure.id,
      label: 'First half',
      dueOn: '2027-01-15',
      amount: 5000,
    })
    await services.fees.publishFeeStructure('user-principal', structure.id)
    const view = await services.fees.getFeeWorkspace('user-principal')
    expect(view.structures.find((item) => item.id === structure.id)?.status).toBe('Active')
    expect(view.structures.find((item) => item.id === 'fee-structure-grade-6')?.status).toBe(
      'Archived',
    )
    expect(view.invoices.find((item) => item.id === 'invoice-mia-autumn')?.totalAmount).toBe(4000)
  })

  it('lets school fee staff create invoices while rejecting student invoice creation', async () => {
    const store = new MockDemoStore()
    const services = createMockFeatureServices(store)
    store.data.installments.push({
      id: 'installment-spring-test',
      structureId: 'fee-structure-grade-6',
      label: 'Spring installment',
      dueOn: '2027-03-01',
      amount: 4000,
    })
    const input = { studentId: 'student-mia', installmentId: 'installment-spring-test' }
    await expect(services.fees.createInvoice('user-accountant', input)).resolves.toMatchObject({
      studentId: 'student-mia',
      totalAmount: 4000,
      status: 'Pending',
    })
    await expect(services.fees.createInvoice('user-student-mia', input)).rejects.toThrow()
  })

  it('allows platform administrators to configure tenants and restricts school roles', async () => {
    const services = createMockFeatureServices(new MockDemoStore())
    await expect(
      services.platform.updateTenant('user-principal', 'tenant-northstar', { status: 'Suspended' }),
    ).rejects.toThrow()
    const updated = await services.platform.updateTenant(
      'user-platform-admin',
      'tenant-northstar',
      {
        status: 'Suspended',
        planCode: 'Enterprise',
        enabledModules: ['CORE', 'ACADEMIC'],
        branding: {
          logoInitials: 'NS',
          theme: {
            primary: '#123456',
            accent: '#654321',
            background: '#f0f0f0',
            surface: '#ffffff',
          },
        },
      },
    )
    expect(updated).toMatchObject({
      status: 'Suspended',
      planCode: 'Enterprise',
      enabledModules: ['CORE', 'ACADEMIC'],
      branding: { logoInitials: 'NS' },
    })
    await expect(
      services.platform.updateTenant('user-platform-admin', 'tenant-northstar', {
        enabledModules: ['ACADEMIC'],
      }),
    ).rejects.toThrow()
  })

  it('returns tenant-scoped academic and platform data', async () => {
    const services = createMockFeatureServices(new MockDemoStore())
    const academic = await services.academic.getAcademicSnapshot(
      'tenant-northstar',
      'user-principal',
    )
    const tenants = await services.platform.listTenants()

    expect(academic.students.map((student) => student.tenantId)).toEqual([
      'tenant-northstar',
      'tenant-northstar',
    ])
    expect(tenants.map((tenant) => tenant.name)).toContain('Harborview Public School')
  })

  it('resets the shared mock store to immutable seed state', async () => {
    const store = new MockDemoStore()
    const access = createMockAccessProvider(store)
    const features = createMockFeatureServices(store)
    store.data.tenants[0]!.name = 'Edited demo school'
    expect((await features.platform.listTenants())[0]?.name).toBe('Edited demo school')

    await access.resetDemoData()

    expect((await features.platform.listTenants())[0]?.name).toBe('Northstar Academy')
  })

  it('marks notifications read only for their owner', async () => {
    const store = new MockDemoStore()
    const service = createMockFeatureServices(store).notifications
    const otherBefore = (await service.listNotifications('user-teacher')).map((item) => item.read)
    const own = (await service.listNotifications('user-parent'))[0]
    expect(own).toBeDefined()
    await service.markNotificationRead('user-parent', own!.id)
    await expect(
      service.markNotificationRead('user-parent', 'notice-teacher-001'),
    ).rejects.toThrow()
    await service.markAllNotificationsRead('user-parent')
    expect((await service.listNotifications('user-parent')).every((item) => item.read)).toBe(true)
    expect((await service.listNotifications('user-teacher')).map((item) => item.read)).toEqual(
      otherBefore,
    )
  })

  it('scopes academic records to a student identity and records principal-created enrollments', async () => {
    const store = new MockDemoStore()
    const services = createMockFeatureServices(store)
    const studentView = await services.academic.getAcademicSnapshot(
      'tenant-northstar',
      'user-student-mia',
    )
    expect(studentView.students.map((item) => item.id)).toEqual(['student-mia'])
    expect(studentView.sections.map((item) => item.id)).toEqual(['section-6a'])
    await expect(
      services.academic.saveStudent(
        {
          tenantId: 'tenant-northstar',
          userId: 'blocked-demo-user',
          fullName: 'Not Allowed',
          admissionCode: 'NO-001',
          gradeId: 'grade-6',
          sectionId: 'section-6a',
        },
        'user-student-mia',
      ),
    ).rejects.toThrow('Only a principal')

    const created = await services.academic.saveStudent(
      {
        tenantId: 'tenant-northstar',
        userId: 'new-demo-person',
        fullName: 'Ari Chen',
        admissionCode: 'NS-030',
        gradeId: 'grade-6',
        sectionId: 'section-6a',
      },
      'user-principal',
    )
    const principalView = await services.academic.getAcademicSnapshot(
      'tenant-northstar',
      'user-principal',
    )
    expect(principalView.students.some((item) => item.id === created.id)).toBe(true)
    expect(principalView.enrollments.some((item) => item.studentId === created.id)).toBe(true)
  })

  it('scopes attendance to linked children and enforces draft, submit and lock transitions', async () => {
    const store = new MockDemoStore()
    const service = createMockFeatureServices(store).attendance
    const parentView = await service.getAttendanceWorkspace('user-parent')
    expect(
      parentView.sections.flatMap((section) => section.students.map((student) => student.id)),
    ).toEqual(['student-mia'])
    expect(parentView.records.map((record) => record.studentId)).toEqual(['student-mia'])

    const draft = await service.saveDraft('user-teacher', {
      sectionId: 'section-6a',
      date: '2026-11-30',
      records: [
        { studentId: 'student-mia', status: 'Absent' },
        { studentId: 'student-noah', status: 'Excused', remark: 'Approved absence' },
      ],
    })
    expect(draft.status).toBe('Draft')
    await service.submitSession('user-teacher', draft.id)
    expect(store.data.attendanceSessions.find((item) => item.id === draft.id)?.status).toBe(
      'Submitted',
    )
    const dashboard =
      await createMockFeatureServices(store).reports.getPrincipalDashboard('tenant-northstar')
    expect(dashboard?.attendancePresent).toBe(0)
    expect(dashboard?.attendanceExpected).toBe(2)
    await expect(
      service.saveDraft('user-teacher', {
        sectionId: 'section-6a',
        date: '2026-11-30',
        records: [],
      }),
    ).rejects.toThrow('cannot be edited')
    await service.lockSession('user-principal', draft.id)
    expect(store.data.attendanceSessions.find((item) => item.id === draft.id)?.status).toBe(
      'Locked',
    )
  })

  it('limits syllabus topics by identity and saves only teacher-assigned progress', async () => {
    const store = new MockDemoStore()
    const service = createMockFeatureServices(store).syllabus
    const studentView = await service.getSyllabusWorkspace('user-student-mia')
    expect(studentView.topics.map((topic) => topic.id)).toEqual([
      'topic-fractions',
      'topic-ecosystems',
    ])
    await expect(
      service.updateTopicProgress('user-student-mia', 'topic-fractions', 80),
    ).rejects.toThrow()
    await service.updateTopicProgress('user-teacher', 'topic-fractions', 80)
    expect(
      store.data.syllabusTopics.find((topic) => topic.id === 'topic-fractions')?.progressPercent,
    ).toBe(80)
  })

  it('keeps new results hidden until a principal publishes them', async () => {
    const store = new MockDemoStore()
    const service = createMockFeatureServices(store).exams
    const exam = await service.saveExam('user-principal', {
      tenantId: 'tenant-northstar',
      termId: 'term-autumn-2026',
      name: 'Demo marks workflow',
    })
    const schedule = await service.saveSchedule('user-principal', {
      examId: exam.id,
      sectionId: 'section-6a',
      subjectId: 'subject-math',
      startsAt: '2026-12-14T09:00:00.000Z',
      durationMinutes: 90,
    })
    const result = await service.saveResult('user-teacher', {
      examId: exam.id,
      studentId: 'student-mia',
      subjectId: 'subject-math',
      score: 90,
      maxScore: 100,
      status: 'Scored',
    })
    expect(result.published).toBe(false)
    expect(
      (await service.getExamWorkspace('user-student-mia')).exams.map((item) => item.id),
    ).not.toContain(exam.id)
    await expect(service.publishResults('user-teacher', exam.id)).rejects.toThrow(
      'Only a principal',
    )
    await service.publishResults('user-principal', exam.id)
    const studentView = await service.getExamWorkspace('user-student-mia')
    expect(studentView.exams.map((item) => item.id)).toContain(exam.id)
    expect(studentView.results.some((item) => item.id === result.id && item.published)).toBe(true)
    expect(studentView.schedules.some((item) => item.id === schedule.id)).toBe(true)
  })

  it('scopes teacher activity and validates manual entries against assignments', async () => {
    const store = new MockDemoStore()
    const service = createMockFeatureServices(store).teacherActivity
    expect(
      (await service.getTeacherActivityWorkspace('user-teacher')).every(
        (item) => item.teacherId === 'teacher-jordan',
      ),
    ).toBe(true)
    const created = await service.addActivity('user-teacher', {
      sectionId: 'section-6a',
      subjectId: 'subject-math',
      kind: 'LessonNote',
      title: 'Integer operations practice',
    })
    expect(
      (await service.getTeacherActivityWorkspace('user-principal')).some(
        (item) => item.id === created.id,
      ),
    ).toBe(true)
    await expect(
      service.addActivity('user-student-mia', {
        sectionId: 'section-6a',
        subjectId: 'subject-math',
        kind: 'Homework',
        title: 'Not allowed',
      }),
    ).rejects.toThrow('Only an assigned teacher')
  })
})

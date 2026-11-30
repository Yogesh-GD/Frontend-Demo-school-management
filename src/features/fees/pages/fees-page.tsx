import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useBootstrap } from '@/features/demo-access/hooks'
import { useAcademicSnapshot } from '@/features/academic/hooks'
import {
  useFeeWorkspace,
  useCreateFeeHead,
  useCreateFeeStructure,
  useCreateInstallment,
  useCreateInvoice,
  usePublishFeeStructure,
  useSimulatePayment,
} from '@/features/fees/hooks'
import { formatMoney, sumMoney } from '@/shared/lib/money'
import type { FeeInvoiceView, FeeStructureDto } from '@/features/fees/api'

const headSchema = z.object({ name: z.string().trim().min(2).max(60) })
const structureSchema = z.object({
  feeHeadId: z.string().min(1),
  gradeId: z.string().min(1),
  academicYearId: z.string().min(1),
  amount: z.number().positive(),
})
const installmentSchema = z.object({
  label: z.string().trim().min(2).max(60),
  dueOn: z.string().min(1),
  amount: z.number().positive(),
})
const invoiceSchema = z.object({ studentId: z.string().min(1), installmentId: z.string().min(1) })
const paymentSchema = z.object({ amount: z.number().positive() })

export function FeesPage() {
  const { data: bootstrap } = useBootstrap()
  const workspace = useFeeWorkspace(bootstrap?.user.id)
  const academic = useAcademicSnapshot(bootstrap?.tenant?.id)
  const [dialog, setDialog] = useState<'head' | 'structure' | 'invoice' | null>(null)
  const [installmentFor, setInstallmentFor] = useState<FeeStructureDto | null>(null)
  const [paymentFor, setPaymentFor] = useState<FeeInvoiceView | null>(null)
  const publish = usePublishFeeStructure()
  const canManageStructure =
    bootstrap?.effectivePermissions.includes('FEES.structure.manage') ?? false
  const canCreateInvoice = bootstrap?.effectivePermissions.includes('FEES.invoice.create') ?? false
  const canPay =
    bootstrap?.effectivePermissions.includes('FEES.payment.collect') ||
    bootstrap?.effectivePermissions.includes('FEES.payment.simulate')
  if (workspace.isLoading || academic.isLoading)
    return (
      <div className="phase-page">
        <p>Loading fee records…</p>
      </div>
    )
  if (workspace.isError || academic.isError)
    return (
      <div className="phase-page">
        <p role="alert">Fee records could not be loaded.</p>
      </div>
    )
  const data = workspace.data!
  const school = academic.data!
  const outstanding = sumMoney(data.invoices.map((item) => item.balanceAmount))
  const collected = sumMoney(data.payments.map((item) => item.amount))
  const currency = data.currency
  const activeInstallments = data.installments.filter(
    (installment) =>
      data.structures.find((structure) => structure.id === installment.structureId)?.status ===
      'Active',
  )
  const invoiceStudentIds = new Set(data.invoices.map((invoice) => invoice.studentId))
  const studentOptions = school.students.filter(
    (student) =>
      !invoiceStudentIds.has(student.id) ||
      !activeInstallments.some(
        (item) =>
          !data.invoices.some(
            (invoice) => invoice.studentId === student.id && invoice.installmentId === item.id,
          ),
      ),
  )

  return (
    <div className="phase-page">
      <header className="phase-heading">
        <div>
          <span className="eyebrow">FEES & PAYMENTS</span>
          <h2>{canManageStructure ? 'Fee operations' : 'Fee summary'}</h2>
          <p>
            Invoices and receipts in the local demo. Payments are simulated and use no card or bank
            details.
          </p>
        </div>
        {canManageStructure && (
          <div className="phase-action-row">
            <button className="button button--secondary" onClick={() => setDialog('head')}>
              Add fee head
            </button>
            <button className="button button--primary" onClick={() => setDialog('structure')}>
              New fee structure version
            </button>
          </div>
        )}
      </header>
      <section className="phase-metrics">
        <Metric label="Invoices" value={data.invoices.length} />
        <Metric label="Outstanding" value={formatMoney(outstanding, currency)} />
        <Metric label="Collected" value={formatMoney(collected, currency)} />
        <Metric
          label="Overdue"
          value={data.invoices.filter((invoice) => invoice.status === 'Overdue').length}
        />
      </section>
      {canManageStructure && (
        <section className="phase-panel">
          <div className="phase-panel-heading">
            <h3>Fee heads</h3>
          </div>
          <div className="fee-head-list">
            {data.feeHeads.map((head) => (
              <span className="status-pill" key={head.id}>
                {head.name}
              </span>
            ))}
          </div>
          <div className="fee-structure-list">
            <h3>Fee structures and versions</h3>
            {data.structures.map((structure) => {
              const grade = school.grades.find((item) => item.id === structure.gradeId)
              const head = data.feeHeads.find((item) => item.id === structure.feeHeadId)
              const installments = data.installments.filter(
                (item) => item.structureId === structure.id,
              )
              return (
                <article className="fee-structure-row" key={structure.id}>
                  <div>
                    <strong>
                      {head?.name} · {grade?.name} · v{structure.version}
                    </strong>
                    <small>
                      {formatMoney(structure.amount, structure.currency)} ·{' '}
                      {
                        school.academicYears.find((year) => year.id === structure.academicYearId)
                          ?.label
                      }
                    </small>
                  </div>
                  <span className={`status-pill status-pill--${structure.status.toLowerCase()}`}>
                    {structure.status}
                  </span>
                  {structure.status === 'Draft' && (
                    <>
                      <button className="text-link" onClick={() => setInstallmentFor(structure)}>
                        Add installment
                      </button>
                      <button
                        className="button button--secondary"
                        disabled={!installments.length}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Publish fee structure version ${structure.version}? Existing invoices keep their current amounts.`,
                            )
                          )
                            publish.mutate(structure.id)
                        }}
                      >
                        Publish version
                      </button>
                    </>
                  )}
                  {installments.map((item) => (
                    <small className="fee-installment-chip" key={item.id}>
                      {item.label} · {item.dueOn} · {formatMoney(item.amount, structure.currency)}
                    </small>
                  ))}
                </article>
              )
            })}
          </div>
          {publish.isError && (
            <p className="field-error" role="alert">
              {publish.error.message}
            </p>
          )}
        </section>
      )}
      <section className="phase-panel">
        <div className="phase-panel-heading">
          <h3>Invoices</h3>
          {canCreateInvoice && (
            <button
              className="button button--secondary"
              onClick={() => setDialog('invoice')}
              disabled={!activeInstallments.length || !school.students.length}
            >
              Create invoice
            </button>
          )}
        </div>
        {data.invoices.length ? (
          <div className="phase-table-wrap">
            <table className="phase-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Installment</th>
                  <th>Due</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <strong>{invoice.studentName}</strong>
                      <small>{invoice.admissionCode}</small>
                    </td>
                    <td>{invoice.installmentLabel}</td>
                    <td>{invoice.dueOn}</td>
                    <td>{formatMoney(invoice.totalAmount, invoice.currency)}</td>
                    <td>{formatMoney(invoice.paidAmount, invoice.currency)}</td>
                    <td>{formatMoney(invoice.balanceAmount, invoice.currency)}</td>
                    <td>
                      <span className={`status-pill status-pill--${invoice.status.toLowerCase()}`}>
                        {invoice.status}
                      </span>
                    </td>
                    <td>
                      <div className="fee-actions">
                        {canPay && invoice.balanceAmount > 0 && invoice.status !== 'Cancelled' && (
                          <button className="text-link" onClick={() => setPaymentFor(invoice)}>
                            Simulate payment
                          </button>
                        )}
                        <details className="receipt-preview">
                          <summary>Receipt history</summary>
                          {data.payments
                            .filter((payment) => payment.invoiceId === invoice.id)
                            .map((payment) => (
                              <p key={payment.id}>
                                {formatMoney(payment.amount, payment.currency)} ·{' '}
                                {payment.receivedOn} · Simulated cash ·{' '}
                                {
                                  data.receipts.find((receipt) => receipt.id === payment.receiptId)
                                    ?.receiptNumber
                                }
                              </p>
                            ))}
                          {!data.payments.some((payment) => payment.invoiceId === invoice.id) && (
                            <p>No payments recorded.</p>
                          )}
                        </details>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <h3>No invoices yet</h3>
            <p>School fee staff can create invoices from active fee structure installments.</p>
          </div>
        )}
      </section>
      {dialog === 'head' && <FeeHeadEditor onClose={() => setDialog(null)} />}
      {dialog === 'structure' && (
        <FeeStructureEditor
          feeHeads={data.feeHeads}
          grades={school.grades}
          years={school.academicYears}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'invoice' && (
        <InvoiceEditor
          students={studentOptions}
          installments={activeInstallments}
          structures={data.structures}
          data={data}
          onClose={() => setDialog(null)}
        />
      )}
      {installmentFor && (
        <InstallmentEditor structure={installmentFor} onClose={() => setInstallmentFor(null)} />
      )}
      {paymentFor && <PaymentEditor invoice={paymentFor} onClose={() => setPaymentFor(null)} />}
    </div>
  )
}

function FeeHeadEditor({ onClose }: { onClose: () => void }) {
  const create = useCreateFeeHead()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof headSchema>>({ resolver: zodResolver(headSchema) })
  return (
    <dialog className="phase-dialog" open aria-labelledby="fee-head-title">
      <form
        className="phase-form"
        onSubmit={handleSubmit(({ name }) => create.mutate(name, { onSuccess: onClose }))}
      >
        <span className="eyebrow">FEE SETUP</span>
        <h2 id="fee-head-title">Add fee head</h2>
        <label>
          Name
          <input {...register('name')} placeholder="e.g. Transport" />
        </label>
        {errors.name && <span className="field-error">Use 2 to 60 characters.</span>}
        {create.isError && (
          <p role="alert" className="field-error">
            {create.error.message}
          </p>
        )}
        <DialogActions onClose={onClose} pending={create.isPending} label="Save fee head" />
      </form>
    </dialog>
  )
}

function FeeStructureEditor({
  feeHeads,
  grades,
  years,
  onClose,
}: {
  feeHeads: readonly { id: string; name: string }[]
  grades: readonly { id: string; name: string }[]
  years: readonly { id: string; label: string }[]
  onClose: () => void
}) {
  const create = useCreateFeeStructure()
  const { data: bootstrap } = useBootstrap()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof structureSchema>>({ resolver: zodResolver(structureSchema) })
  return (
    <dialog className="phase-dialog" open aria-labelledby="fee-structure-title">
      <form
        className="phase-form"
        onSubmit={handleSubmit((values) =>
          create.mutate(
            {
              ...values,
              tenantId: bootstrap?.tenant?.id ?? '',
              currency: bootstrap?.tenant?.currency ?? 'USD',
            },
            { onSuccess: onClose },
          ),
        )}
      >
        <span className="eyebrow">VERSIONED FEE STRUCTURE</span>
        <h2 id="fee-structure-title">Create a new version</h2>
        <p>
          Publishing creates a new active version. Existing invoices keep their original totals.
        </p>
        <label>
          Fee head
          <select {...register('feeHeadId')}>
            <option value="">Choose a fee head</option>
            {feeHeads.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Grade
          <select {...register('gradeId')}>
            <option value="">Choose a grade</option>
            {grades.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Academic year
          <select {...register('academicYearId')}>
            <option value="">Choose a year</option>
            {years.map((item) => (
              <option value={item.id} key={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Total amount
          <input
            type="number"
            min="0.01"
            step="0.01"
            {...register('amount', { valueAsNumber: true })}
          />
        </label>
        {(errors.feeHeadId || errors.gradeId || errors.academicYearId || errors.amount) && (
          <span className="field-error">Choose all fields and enter a positive total.</span>
        )}
        {create.isError && (
          <p role="alert" className="field-error">
            {create.error.message}
          </p>
        )}
        <DialogActions onClose={onClose} pending={create.isPending} label="Create draft version" />
      </form>
    </dialog>
  )
}

function InstallmentEditor({
  structure,
  onClose,
}: {
  structure: FeeStructureDto
  onClose: () => void
}) {
  const create = useCreateInstallment()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof installmentSchema>>({ resolver: zodResolver(installmentSchema) })
  return (
    <dialog className="phase-dialog" open aria-labelledby="installment-title">
      <form
        className="phase-form"
        onSubmit={handleSubmit((values) =>
          create.mutate({ ...values, structureId: structure.id }, { onSuccess: onClose }),
        )}
      >
        <span className="eyebrow">VERSION {structure.version}</span>
        <h2 id="installment-title">Add installment</h2>
        <label>
          Label
          <input {...register('label')} />
        </label>
        <label>
          Due date
          <input type="date" {...register('dueOn')} />
        </label>
        <label>
          Amount
          <input
            type="number"
            min="0.01"
            step="0.01"
            {...register('amount', { valueAsNumber: true })}
          />
        </label>
        {(errors.label || errors.dueOn || errors.amount) && (
          <span className="field-error">Enter a label, due date, and positive amount.</span>
        )}
        {create.isError && (
          <p role="alert" className="field-error">
            {create.error.message}
          </p>
        )}
        <DialogActions onClose={onClose} pending={create.isPending} label="Save installment" />
      </form>
    </dialog>
  )
}

function InvoiceEditor({
  students,
  installments,
  structures,
  data,
  onClose,
}: {
  students: readonly { id: string; fullName: string; admissionCode: string }[]
  installments: readonly { id: string; label: string; structureId: string; amount: number }[]
  structures: readonly FeeStructureDto[]
  data: NonNullable<ReturnType<typeof useFeeWorkspace>['data']>
  onClose: () => void
}) {
  const create = useCreateInvoice()
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<z.infer<typeof invoiceSchema>>({ resolver: zodResolver(invoiceSchema) })
  const studentId = watch('studentId')
  const choices = installments.filter(
    (item) =>
      !data.invoices.some(
        (invoice) => invoice.studentId === studentId && invoice.installmentId === item.id,
      ),
  )
  return (
    <dialog className="phase-dialog" open aria-labelledby="invoice-title">
      <form
        className="phase-form"
        onSubmit={handleSubmit((values) => create.mutate(values, { onSuccess: onClose }))}
      >
        <span className="eyebrow">INVOICE</span>
        <h2 id="invoice-title">Create invoice</h2>
        <label>
          Student
          <select {...register('studentId')}>
            <option value="">Choose a student</option>
            {students.map((student) => (
              <option value={student.id} key={student.id}>
                {student.fullName} · {student.admissionCode}
              </option>
            ))}
          </select>
        </label>
        <label>
          Active installment
          <select {...register('installmentId')}>
            <option value="">Choose an installment</option>
            {choices.map((item) => {
              const structure = structures.find((row) => row.id === item.structureId)
              return (
                <option value={item.id} key={item.id}>
                  {item.label} · {formatMoney(item.amount, structure?.currency ?? data.currency)}
                </option>
              )
            })}
          </select>
        </label>
        {(errors.studentId || errors.installmentId) && (
          <span className="field-error">Choose a student and installment.</span>
        )}
        {create.isError && (
          <p role="alert" className="field-error">
            {create.error.message}
          </p>
        )}
        <DialogActions onClose={onClose} pending={create.isPending} label="Create invoice" />
      </form>
    </dialog>
  )
}

function PaymentEditor({ invoice, onClose }: { invoice: FeeInvoiceView; onClose: () => void }) {
  const pay = useSimulatePayment()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { amount: invoice.balanceAmount },
  })
  return (
    <dialog className="phase-dialog" open aria-labelledby="payment-title">
      <form
        className="phase-form"
        onSubmit={handleSubmit((values) => {
          if (
            window.confirm(
              `Simulate a cash payment of ${formatMoney(values.amount, invoice.currency)} for ${invoice.studentName}? This does not move real money.`,
            )
          )
            pay.mutate({ invoiceId: invoice.id, amount: values.amount }, { onSuccess: onClose })
        })}
      >
        <span className="eyebrow">SIMULATED PAYMENT</span>
        <h2 id="payment-title">Record a demo payment</h2>
        <p>
          {invoice.studentName} · {invoice.installmentLabel}
          <br />
          Remaining balance: {formatMoney(invoice.balanceAmount, invoice.currency)}
        </p>
        <label>
          Amount
          <input
            type="number"
            min="0.01"
            max={invoice.balanceAmount}
            step="0.01"
            {...register('amount', { valueAsNumber: true })}
          />
        </label>
        <p className="phase-footnote">Method: Simulated cash. Do not enter card or bank details.</p>
        {errors.amount && (
          <span className="field-error">Enter an amount greater than zero, up to the balance.</span>
        )}
        {pay.isError && (
          <p role="alert" className="field-error">
            {pay.error.message}
          </p>
        )}
        <DialogActions onClose={onClose} pending={pay.isPending} label="Simulate payment" />
      </form>
    </dialog>
  )
}

function DialogActions({
  onClose,
  pending,
  label,
}: {
  onClose: () => void
  pending: boolean
  label: string
}) {
  return (
    <div className="phase-action-row">
      <button type="button" className="button button--secondary" onClick={onClose}>
        Cancel
      </button>
      <button className="button button--primary" disabled={pending}>
        {pending ? 'Saving…' : label}
      </button>
    </div>
  )
}
function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <article className="phase-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}
export default FeesPage

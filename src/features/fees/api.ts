export type FeeHeadDto = { id: string; tenantId: string; name: string }
export type FeeStructureDto = {
  id: string
  tenantId: string
  gradeId: string
  feeHeadId: string
  amount: number
  currency: string
  academicYearId: string
  version: number
  status: 'Draft' | 'Active' | 'Archived'
}
export type InstallmentDto = {
  id: string
  structureId: string
  label: string
  dueOn: string
  amount: number
}
export type InvoiceDto = {
  id: string
  studentId: string
  academicYearId: string
  installmentId: string
  totalAmount: number
  currency: string
  status: 'Pending' | 'Partial' | 'Paid' | 'Overdue' | 'Cancelled'
}
export type PaymentDto = {
  id: string
  invoiceId: string
  amount: number
  currency: string
  method: 'Simulated cash'
  receivedOn: string
  receiptId: string
}
export type ReceiptDto = { id: string; paymentId: string; receiptNumber: string; issuedOn: string }
export type FeeSnapshot = {
  feeHeads: readonly FeeHeadDto[]
  structures: readonly FeeStructureDto[]
  installments: readonly InstallmentDto[]
  invoices: readonly InvoiceDto[]
  payments: readonly PaymentDto[]
  receipts: readonly ReceiptDto[]
}

export type FeeInvoiceView = InvoiceDto & {
  studentName: string
  admissionCode: string
  installmentLabel: string
  dueOn: string
  paidAmount: number
  balanceAmount: number
}
export type FeeWorkspace = {
  tenantId: string
  currency: string
  feeHeads: readonly FeeHeadDto[]
  structures: readonly FeeStructureDto[]
  installments: readonly InstallmentDto[]
  invoices: readonly FeeInvoiceView[]
  payments: readonly PaymentDto[]
  receipts: readonly ReceiptDto[]
}
export type FeeStructureInput = Omit<FeeStructureDto, 'id' | 'version' | 'status'>
export type InvoiceInput = { studentId: string; installmentId: string }

export interface FeeService {
  getFeeWorkspace(userId: string): Promise<FeeWorkspace>
  createFeeHead(actorUserId: string, name: string): Promise<FeeHeadDto>
  createFeeStructure(actorUserId: string, input: FeeStructureInput): Promise<FeeStructureDto>
  createInstallment(actorUserId: string, input: Omit<InstallmentDto, 'id'>): Promise<InstallmentDto>
  publishFeeStructure(actorUserId: string, structureId: string): Promise<void>
  createInvoice(actorUserId: string, input: InvoiceInput): Promise<InvoiceDto>
  simulatePayment(actorUserId: string, invoiceId: string, amount: number): Promise<PaymentDto>
}

export type PaymentMode = 'cash' | 'upi' | 'cheque' | 'bank_transfer';
export type GstBasis = 'inclusive' | 'exclusive';

export interface Payment {
  id: string;
  studentId: string;
  studentName: string;
  studentContact: string;
  studentState: string;
  studentCity: string;
  program: string;
  courseLabel: string;

  amount: number;
  mode: PaymentMode;
  paidOn: string; // ISO yyyy-MM-dd

  gstApplied: boolean;
  gstRate: number | null;
  gstBasis: GstBasis | null;
  sac: string | null;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;

  receiptNo: string;
  invoiceNo: string | null;
  fy: string;

  cancelled: boolean;
  cancelReason: string | null;
  cancelledBy: string | null;

  collectedBy: string;
  collectedByName: string;
  createdAt: string;
}

export const PAYMENT_MODE_LABEL: Record<PaymentMode, string> = {
  cash: 'Cash',
  upi: 'UPI',
  cheque: 'Cheque',
  bank_transfer: 'Bank transfer',
};

export interface CollectPaymentInput {
  studentId: string;
  amount: number;
  mode: PaymentMode;
  paidOn: string; // ISO yyyy-MM-dd
  gstApplied: boolean;
  gstRate: number | null;
  gstBasis: GstBasis | null;
  sac: string | null;
}

export interface CollectPaymentResult {
  paymentId: string;
  receiptNo: string;
  invoiceNo: string | null;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

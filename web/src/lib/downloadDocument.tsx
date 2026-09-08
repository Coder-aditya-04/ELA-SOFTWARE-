import { saveAs } from 'file-saver';
import type { Payment } from '@ela/shared';
import { getStudent } from './students';

export function filenameFor(no: string, studentName: string): string {
  const safeNo = no.replace(/\//g, '-');
  const safeName = studentName.replace(/\s+/g, '_');
  return `${safeNo}_${safeName}.pdf`;
}

/**
 * Dynamically imports the PDF renderer, fonts, and student data — none of
 * this (react-pdf, the bundled brand fonts/logo, numberToWords) belongs in
 * the main app bundle; it only loads when someone actually downloads a document.
 */
export async function downloadReceipt(payment: Payment): Promise<void> {
  const [{ pdf }, { StudentReceipt }, student] = await Promise.all([
    import('@react-pdf/renderer'),
    import('../documents/StudentReceipt'),
    getStudent(payment.studentId),
  ]);
  const blob = await pdf(
    <StudentReceipt
      payment={payment}
      totalFee={student?.totalFee ?? payment.total}
      totalPaid={student?.paidAmount ?? payment.total}
      balance={student?.pendingAmount ?? 0}
    />
  ).toBlob();
  saveAs(blob, filenameFor(payment.receiptNo, payment.studentName));
}

export async function downloadTaxInvoice(payment: Payment): Promise<void> {
  if (!payment.invoiceNo) return;
  const [{ pdf }, { TaxInvoice }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('../documents/TaxInvoice'),
  ]);
  const blob = await pdf(<TaxInvoice payment={payment} />).toBlob();
  saveAs(blob, filenameFor(payment.invoiceNo, payment.studentName));
}

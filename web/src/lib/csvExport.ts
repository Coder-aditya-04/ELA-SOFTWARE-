import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import type { Payment } from '@ela/shared';
import { PAYMENT_MODE_LABEL } from '@ela/shared';

function ddMMyyyy(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y}`;
}

const n2 = (n: number) => (n ?? 0).toFixed(2);

const COLUMNS = [
  'Financial Year',
  'Invoice No',
  'Receipt No',
  'Date',
  'Student Name',
  'Contact',
  'City',
  'State',
  'Place of Supply',
  'Course',
  'HSN/SAC',
  'Sub Total',
  'GST %',
  'CGST',
  'SGST',
  'IGST',
  'Total',
  'Payment Mode',
  'Counsellor',
  'Cancelled',
] as const;

export function paymentsToCsv(payments: Payment[]): string {
  const rows = payments.map((p) => ({
    'Financial Year': p.fy,
    'Invoice No': p.invoiceNo ?? '',
    'Receipt No': p.receiptNo,
    Date: ddMMyyyy(p.paidOn),
    'Student Name': p.studentName,
    Contact: p.studentContact,
    City: p.studentCity,
    State: p.studentState,
    'Place of Supply': p.studentState,
    Course: p.courseLabel,
    'HSN/SAC': p.sac ?? '',
    'Sub Total': n2(p.taxable),
    'GST %': p.gstApplied ? String(p.gstRate) : '0',
    CGST: n2(p.cgst),
    SGST: n2(p.sgst),
    IGST: n2(p.igst),
    Total: n2(p.total),
    'Payment Mode': PAYMENT_MODE_LABEL[p.mode] ?? p.mode,
    Counsellor: p.collectedByName,
    Cancelled: p.cancelled ? 'Yes' : 'No',
  }));
  return Papa.unparse({ fields: [...COLUMNS], data: rows });
}

const CA_COLUMNS = [
  'Financial Year',
  'Invoice No',
  'Date',
  'Student Name',
  'Contact',
  'City',
  'State',
  'Place of Supply',
  'Course',
  'HSN/SAC',
  'Sub Total',
  'GST %',
  'CGST',
  'SGST',
  'IGST',
  'Total',
  'Balance',
  'Payment Mode',
  'Counsellor',
  'Cancelled',
] as const;

/**
 * The CA export — only payments that actually got a tax invoice, GST return
 * filing has no use for the rest. Identified by invoice number rather than
 * receipt number (a CA cross-references invoices, not the paper receipt
 * book), and carries each student's current outstanding balance alongside
 * the transaction.
 */
export function downloadPaymentsCsv(
  payments: Payment[],
  balanceByStudentId: Map<string, number>,
  from: string,
  to: string
): void {
  const rows = payments
    .filter((p) => !!p.invoiceNo)
    .map((p) => ({
      'Financial Year': p.fy,
      'Invoice No': p.invoiceNo ?? '',
      Date: ddMMyyyy(p.paidOn),
      'Student Name': p.studentName,
      Contact: p.studentContact,
      City: p.studentCity,
      State: p.studentState,
      'Place of Supply': p.studentState,
      Course: p.courseLabel,
      'HSN/SAC': p.sac ?? '',
      'Sub Total': n2(p.taxable),
      'GST %': p.gstApplied ? String(p.gstRate) : '0',
      CGST: n2(p.cgst),
      SGST: n2(p.sgst),
      IGST: n2(p.igst),
      Total: n2(p.total),
      Balance: n2(balanceByStudentId.get(p.studentId) ?? 0),
      'Payment Mode': PAYMENT_MODE_LABEL[p.mode] ?? p.mode,
      Counsellor: p.collectedByName,
      Cancelled: p.cancelled ? 'Yes' : 'No',
    }));
  const csv = Papa.unparse({ fields: [...CA_COLUMNS], data: rows });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const filename = `ELA_payments_${ddMMyyyy(from)}_to_${ddMMyyyy(to)}.csv`;
  saveAs(blob, filename);
}

/** The Fees screen's own export — every payment currently in view, GST or not. */
export function downloadAllPaymentsCsv(payments: Payment[], label: string): void {
  const csv = paymentsToCsv(payments);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  saveAs(blob, `ELA_fees_${label}.csv`);
}

import { saveAs } from 'file-saver';
import type { Payment } from '@ela/shared';
import { getStudent } from './students';
import { filenameFor } from './downloadDocument';

export interface ZipExportProgress {
  done: number;
  total: number;
}

/**
 * Sequential by design — react-pdf rendering is CPU-bound and running many
 * in parallel (Promise.all) locks the tab. One document at a time, yielding
 * to the event loop between each, with a cancel checkpoint before each render.
 */
export async function exportReceiptsZip(
  payments: Payment[],
  filename: string,
  onProgress: (p: ZipExportProgress) => void,
  isCancelled: () => boolean
): Promise<boolean> {
  const [{ pdf }, { StudentReceipt }, JSZipMod] = await Promise.all([
    import('@react-pdf/renderer'),
    import('../documents/StudentReceipt'),
    import('jszip'),
  ]);
  const zip = new JSZipMod.default();
  const studentCache = new Map<string, Awaited<ReturnType<typeof getStudent>>>();

  let done = 0;
  onProgress({ done, total: payments.length });
  for (const p of payments) {
    if (isCancelled()) return false;

    let student = studentCache.get(p.studentId);
    if (student === undefined) {
      student = await getStudent(p.studentId);
      studentCache.set(p.studentId, student);
    }

    const blob = await pdf(
      <StudentReceipt
        payment={p}
        totalFee={student?.totalFee ?? p.total}
        totalPaid={student?.paidAmount ?? p.total}
        balance={student?.pendingAmount ?? 0}
      />
    ).toBlob();
    zip.file(filenameFor(p.receiptNo, p.studentName), blob);

    done += 1;
    onProgress({ done, total: payments.length });
    await new Promise((r) => setTimeout(r, 0)); // yield to the event loop
  }

  if (isCancelled()) return false;
  const content = await zip.generateAsync({ type: 'blob' });
  saveAs(content, filename);
  return true;
}

export async function exportTaxInvoicesZip(
  payments: Payment[],
  filename: string,
  onProgress: (p: ZipExportProgress) => void,
  isCancelled: () => boolean
): Promise<boolean> {
  const invoiced = payments.filter((p) => p.invoiceNo);
  const [{ pdf }, { TaxInvoice }, JSZipMod] = await Promise.all([
    import('@react-pdf/renderer'),
    import('../documents/TaxInvoice'),
    import('jszip'),
  ]);
  const zip = new JSZipMod.default();

  let done = 0;
  onProgress({ done, total: invoiced.length });
  for (const p of invoiced) {
    if (isCancelled()) return false;

    const blob = await pdf(<TaxInvoice payment={p} />).toBlob();
    zip.file(filenameFor(p.invoiceNo!, p.studentName), blob);

    done += 1;
    onProgress({ done, total: invoiced.length });
    await new Promise((r) => setTimeout(r, 0));
  }

  if (isCancelled()) return false;
  const content = await zip.generateAsync({ type: 'blob' });
  saveAs(content, filename);
  return true;
}

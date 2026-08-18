import { describe, expect, it } from 'vitest';
import { pdf } from '@react-pdf/renderer';
import { PDFParse } from 'pdf-parse';
import type { Payment } from '@ela/shared';
import { StudentReceipt } from './StudentReceipt';
import { TaxInvoice } from './TaxInvoice';
import { INSTITUTE } from '../config/institute';

async function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function extractText(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: buffer });
  const result = await parser.getText();
  await parser.destroy();
  return result.text;
}

const basePayment: Payment = {
  id: 'pay_test123',
  studentId: 'stu_test123',
  studentName: 'Aditi Sharma',
  studentContact: '9822011234',
  studentState: 'Maharashtra',
  studentCity: 'Nashik',
  program: 'english_speaking',
  courseLabel: 'English Speaking (Online)',
  amount: 10000,
  mode: 'cash',
  paidOn: '2026-08-14',
  gstApplied: true,
  gstRate: 18,
  gstBasis: 'exclusive',
  sac: '999293',
  taxable: 10000,
  cgst: 900,
  sgst: 900,
  igst: 0,
  total: 11800,
  receiptNo: 'ELA/R/26-27/0091',
  invoiceNo: 'ELA/26-27/0001',
  fy: '26-27',
  cancelled: false,
  cancelReason: null,
  cancelledBy: null,
  collectedBy: 'uid_test',
  collectedByName: 'Raginee Kulkarni',
  createdAt: '2026-08-14T10:00:00.000Z',
};

describe('StudentReceipt', () => {
  it('never contains GST figures, GSTIN, or the invoice number', async () => {
    const buffer = await streamToBuffer(
      await pdf(
        <StudentReceipt payment={basePayment} totalFee={24000} totalPaid={11800} balance={12200} />
      ).toBuffer()
    );
    const text = await extractText(buffer);

    expect(text).not.toContain(INSTITUTE.gstin);
    expect(text).not.toContain('CGST');
    expect(text).not.toContain('SGST');
    expect(text).not.toContain('IGST');
    expect(text).not.toContain(basePayment.invoiceNo);

    // sanity: it's a real receipt, not an empty/broken render
    // (the "PAYMENT RECEIPT" banner uses letter-spacing, which PDF text
    // extraction renders as individually spaced glyphs — not a useful substring check)
    expect(text).toContain(basePayment.receiptNo);
    expect(text).toContain('Aditi Sharma');
    expect(text).toContain('English Speaking');
  });

  it('states the amount in words using the Indian numbering system', async () => {
    const buffer = await streamToBuffer(
      await pdf(
        <StudentReceipt
          payment={{ ...basePayment, total: 6400 }}
          totalFee={24000}
          totalPaid={6400}
          balance={17600}
        />
      ).toBuffer()
    );
    const text = await extractText(buffer);
    expect(text).toContain('Six Thousand Four Hundred Rupees Only');
  });
});

describe('TaxInvoice', () => {
  it('does include GSTIN, the GST breakdown, and the invoice number', async () => {
    const buffer = await streamToBuffer(await pdf(<TaxInvoice payment={basePayment} />).toBuffer());
    const text = await extractText(buffer);

    expect(text).toContain(INSTITUTE.gstin);
    expect(text).toContain('CGST');
    expect(text).toContain('SGST');
    expect(text).toContain(basePayment.invoiceNo);
    expect(text).toContain('TAX INVOICE');
  });

  it('shows IGST instead of CGST/SGST for an inter-state student', async () => {
    const interStatePayment: Payment = {
      ...basePayment,
      studentState: 'Karnataka',
      cgst: 0,
      sgst: 0,
      igst: 1800,
    };
    const buffer = await streamToBuffer(
      await pdf(<TaxInvoice payment={interStatePayment} />).toBuffer()
    );
    const text = await extractText(buffer);
    expect(text).toContain('IGST');
  });
});

import { useState } from 'react';
import type { Payment } from '@ela/shared';
import { useAuth } from '../context/AuthContext';
import { downloadReceipt, downloadTaxInvoice } from '../lib/downloadDocument';

export function DocumentDownloadButtons({ payment }: { payment: Payment }) {
  const { role } = useAuth();
  const [busy, setBusy] = useState<'receipt' | 'invoice' | null>(null);

  async function handleReceipt() {
    setBusy('receipt');
    try {
      await downloadReceipt(payment);
    } finally {
      setBusy(null);
    }
  }

  async function handleInvoice() {
    setBusy('invoice');
    try {
      await downloadTaxInvoice(payment);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex justify-end gap-2">
      <button
        type="button"
        disabled={busy !== null}
        onClick={handleReceipt}
        className="h-8 rounded-lg border border-field-line bg-surface px-2.5 text-xs font-semibold text-brand hover:bg-tint disabled:opacity-50"
      >
        {busy === 'receipt' ? '…' : 'Receipt'}
      </button>
      {/* director-only: a counsellor can collect money but not issue GST paperwork */}
      {payment.invoiceNo && role === 'director' && (
        <button
          type="button"
          disabled={busy !== null}
          onClick={handleInvoice}
          className="h-8 rounded-lg border border-field-line bg-surface px-2.5 text-xs font-semibold text-brand hover:bg-tint disabled:opacity-50"
        >
          {busy === 'invoice' ? '…' : 'Tax invoice'}
        </button>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { computeGst, type GstBasis, type Payment, type PaymentMode, type Student } from '@ela/shared';
import { collectPayment, cancelPayment } from '../lib/payments';
import { formatCurrency, todayISO } from '../lib/format';
import { Chip } from './Chip';

const MODE_OPTIONS: Array<{ value: PaymentMode; label: string }> = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'bank_transfer', label: 'Bank transfer' },
];

export function CollectPaymentModal({
  student,
  correcting,
  onClose,
  onCollected,
}: {
  student: Student;
  /** Set to re-collect a payment correctly and cancel the original in one step. */
  correcting?: Payment;
  onClose: () => void;
  onCollected: () => void;
}) {
  const [amount, setAmount] = useState(correcting ? String(correcting.amount) : '');
  const [date, setDate] = useState(correcting?.paidOn ?? todayISO());
  const [mode, setMode] = useState<PaymentMode>(correcting?.mode ?? 'cash');
  const [gstOn, setGstOn] = useState(correcting?.gstApplied ?? false);
  const [rate, setRate] = useState(correcting?.gstRate ? String(correcting.gstRate) : '18');
  const [sac, setSac] = useState(correcting?.sac ?? '999293');
  const [basis, setBasis] = useState<GstBasis>(correcting?.gstBasis ?? 'exclusive');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pastDateOk, setPastDateOk] = useState(false);

  // Receipt and invoice numbers are handed out in the order payments are
  // saved, so a back-dated entry lands out of date order in both series.
  const isPastDate = date < todayISO();

  const numAmount = Number(amount) || 0;
  const numRate = Number(rate) || 0;

  const preview = useMemo(
    () => computeGst(numAmount, gstOn ? numRate : null, gstOn ? basis : null, student.state),
    [numAmount, gstOn, numRate, basis, student.state]
  );

  const interState = student.state.trim().toLowerCase() !== 'maharashtra';

  async function submit() {
    if (numAmount <= 0) {
      setError('Enter an amount greater than zero');
      return;
    }
    if (gstOn && (numRate <= 0 || numRate > 28)) {
      setError('GST rate must be between 0 and 28');
      return;
    }
    if (isPastDate && !pastDateOk) {
      setError('Tick the box to confirm saving with a past date');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await collectPayment({
        studentId: student.id,
        amount: numAmount,
        mode,
        paidOn: date,
        gstApplied: gstOn,
        gstRate: gstOn ? numRate : null,
        gstBasis: gstOn ? basis : null,
        sac: gstOn ? sac : null,
      });
      if (correcting) {
        await cancelPayment(
          correcting.id,
          `Corrected — replaced by receipt ${result.receiptNo}`
        );
      }
      onCollected();
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Could not collect payment');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(6,16,32,0.62)] p-5 backdrop-blur-md">
      <div className="animate-riseIn flex max-h-[88vh] w-full max-w-[520px] flex-col overflow-y-auto rounded-card border-b-[3px] border-b-brand bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line-2 p-5">
          <div>
            <div className="font-display text-xl font-semibold tracking-tight">
              {correcting ? 'Correct payment' : 'Collect payment'}
            </div>
            <div className="mt-0.5 text-xs text-muted">{student.name}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-[34px] w-[34px] rounded-card border-0 bg-tint text-lg text-muted"
          >
            ✕
          </button>
        </div>

        {correcting && (
          <div className="mx-5 mt-4 rounded-card border border-accent border-l-[3px] bg-[rgba(239,91,52,0.10)] px-3.5 py-3 text-sm leading-relaxed">
            ⚠️ Fix whatever was wrong below, then save. This collects a <b>new</b> corrected
            payment (its own receipt{correcting.gstApplied || gstOn ? '/invoice' : ''} number) and
            automatically cancels receipt <b>{correcting.receiptNo}</b> — it never edits an
            already-issued receipt in place.
          </div>
        )}

        <div className="flex flex-col gap-4 p-5">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium uppercase tracking-wide text-muted">
                Amount
              </span>
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1000"
                className="h-[46px] rounded-card border border-field-line px-3 font-mono text-base"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium uppercase tracking-wide text-muted">Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setPastDateOk(false);
                }}
                className="h-[46px] rounded-card border border-field-line px-3 font-mono text-[15px]"
              />
            </label>
          </div>

          {isPastDate && (
            <div className="rounded-card border border-[rgba(245,179,1,0.45)] border-l-[3px] border-l-gold bg-[rgba(245,179,1,0.12)] px-3.5 py-3 text-sm leading-relaxed">
              <div className="font-semibold text-[#8A6300]">⚠️ This date is in the past</div>
              <p className="m-0 mt-1 text-ink">
                The receipt{gstOn ? ' and invoice' : ''} will still get the <b>next number</b>, so
                it will sit out of date order — your CA may see it as a missing number in that
                month. Use today's date unless the money was really received on this earlier day.
              </p>
              <label className="mt-2.5 flex items-center gap-2.5 font-medium">
                <input
                  type="checkbox"
                  checked={pastDateOk}
                  onChange={(e) => setPastDateOk(e.target.checked)}
                  className="h-[18px] w-[18px] accent-brand"
                />
                Yes, the money was received on {date.split('-').reverse().join('/')}
              </label>
            </div>
          )}

          <div>
            <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
              Mode
            </div>
            <div className="flex flex-wrap gap-2">
              {MODE_OPTIONS.map((m) => (
                <Chip key={m.value} active={mode === m.value} onClick={() => setMode(m.value)}>
                  {m.label}
                </Chip>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-3 rounded-card border border-line bg-surface-2 p-3.5">
            <input
              type="checkbox"
              checked={gstOn}
              onChange={(e) => setGstOn(e.target.checked)}
              className="h-5 w-5 accent-brand"
            />
            <div>
              <div className="text-sm font-medium">Apply GST</div>
              <div className="text-xs text-muted">Only then can a tax invoice be made.</div>
            </div>
          </label>

          {gstOn && (
            <div className="flex flex-col gap-3.5">
              <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3.5">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Rate %
                  </span>
                  <input
                    inputMode="decimal"
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    className="h-11 rounded-card border border-field-line px-3 font-mono text-[15px]"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    SAC code
                  </span>
                  <input
                    value={sac}
                    onChange={(e) => setSac(e.target.value)}
                    className="h-11 rounded-card border border-field-line px-3 font-mono text-[15px]"
                  />
                </label>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
                  Amount is
                </div>
                <div className="flex gap-2">
                  {(['exclusive', 'inclusive'] as GstBasis[]).map((b) => (
                    <Chip key={b} active={basis === b} onClick={() => setBasis(b)}>
                      {b === 'exclusive' ? 'Exclusive of GST' : 'Inclusive of GST'}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="rounded-card border border-line bg-surface-2 p-4 font-mono text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-muted">Taxable value</span>
                  <span>{formatCurrency(preview.taxable)}</span>
                </div>
                {interState ? (
                  <div className="mt-2 flex justify-between gap-3">
                    <span className="text-muted">IGST {numRate}%</span>
                    <span>{formatCurrency(preview.igst)}</span>
                  </div>
                ) : (
                  <>
                    <div className="mt-2 flex justify-between gap-3">
                      <span className="text-muted">CGST {numRate / 2}%</span>
                      <span>{formatCurrency(preview.cgst)}</span>
                    </div>
                    <div className="mt-2 flex justify-between gap-3">
                      <span className="text-muted">SGST {numRate / 2}%</span>
                      <span>{formatCurrency(preview.sgst)}</span>
                    </div>
                  </>
                )}
                <div className="my-3 h-px bg-line" />
                <div className="flex justify-between gap-3 font-medium">
                  <span>Total</span>
                  <span>{formatCurrency(preview.total)}</span>
                </div>
              </div>
              <div className="text-xs text-muted">
                {interState
                  ? `${student.state} is outside Maharashtra — IGST applies.`
                  : `${student.state || 'Maharashtra'} — CGST + SGST applies.`}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-card border border-accent border-l-[3px] bg-[rgba(239,91,52,0.10)] px-3.5 py-3 text-sm">
              ⚠️ {error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-line-2 p-5">
          <button
            type="button"
            onClick={onClose}
            className="h-11 border-0 bg-transparent px-4 text-sm text-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting || (isPastDate && !pastDateOk)}
            onClick={submit}
            className="h-11 rounded-card border-0 bg-brand px-[18px] text-sm font-semibold text-white hover:bg-brand-2 disabled:opacity-60"
          >
            {submitting
              ? correcting
                ? 'Saving correction…'
                : 'Collecting…'
              : correcting
                ? 'Save correction'
                : 'Collect payment'}
          </button>
        </div>
      </div>
    </div>
  );
}

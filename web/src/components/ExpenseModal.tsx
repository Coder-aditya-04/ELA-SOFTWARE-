import { useState } from 'react';
import { EXPENSE_CATEGORY_LABEL, type ExpenseCategory, type ExpensePaidMode } from '@ela/shared';
import { useAuth } from '../context/AuthContext';
import { createExpense } from '../lib/expenses';
import { todayISO } from '../lib/format';
import { Chip } from './Chip';

const CATEGORIES = Object.keys(EXPENSE_CATEGORY_LABEL) as ExpenseCategory[];
const MODES: Array<{ value: ExpensePaidMode; label: string }> = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'bank_transfer', label: 'Bank transfer' },
];

export function ExpenseModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const [category, setCategory] = useState<ExpenseCategory>('other');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [spentOn, setSpentOn] = useState(todayISO());
  const [paidMode, setPaidMode] = useState<ExpensePaidMode>('cash');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const numAmount = Number(amount);
    if (!description.trim()) {
      setError('Description is required');
      return;
    }
    if (!numAmount || numAmount <= 0) {
      setError('Enter an amount greater than zero');
      return;
    }
    if (!user) return;
    setError(null);
    setSaving(true);
    try {
      await createExpense(
        { category, description, amount: numAmount, spentOn, paidMode },
        user.uid,
        user.displayName || user.email || 'Staff'
      );
      onSaved();
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Could not add expense');
    } finally {
      setSaving(false);
    }
  }

  const fieldLabel = 'text-xs font-medium uppercase tracking-wide text-muted';
  const fieldInput = 'h-11 rounded-card border border-field-line px-3 text-[15px]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(6,16,32,0.62)] p-5 backdrop-blur-md">
      <div className="animate-riseIn w-full max-w-[480px] rounded-card border-b-[3px] border-b-brand bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line-2 p-5">
          <div className="font-display text-xl font-semibold tracking-tight">Add expense</div>
          <button
            type="button"
            onClick={onClose}
            className="h-[34px] w-[34px] rounded-card border-0 bg-tint text-lg text-muted"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <div>
            <div className={`${fieldLabel} mb-2`}>Category</div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
                  {EXPENSE_CATEGORY_LABEL[c]}
                </Chip>
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Description</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="software making"
              className={fieldInput}
            />
          </label>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3.5">
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>Amount</span>
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="6500"
                className={`${fieldInput} font-mono`}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>Date</span>
              <input
                type="date"
                value={spentOn}
                onChange={(e) => setSpentOn(e.target.value)}
                className={`${fieldInput} font-mono`}
              />
            </label>
          </div>

          <div>
            <div className={`${fieldLabel} mb-2`}>Paid by</div>
            <div className="flex flex-wrap gap-2">
              {MODES.map((m) => (
                <Chip key={m.value} active={paidMode === m.value} onClick={() => setPaidMode(m.value)}>
                  {m.label}
                </Chip>
              ))}
            </div>
          </div>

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
            disabled={saving}
            onClick={submit}
            className="h-11 rounded-card border-0 bg-brand px-[18px] text-sm font-semibold text-white hover:bg-brand-2 disabled:opacity-60"
          >
            {saving ? 'Adding…' : 'Add expense'}
          </button>
        </div>
      </div>
    </div>
  );
}

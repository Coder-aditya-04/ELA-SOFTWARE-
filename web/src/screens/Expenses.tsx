import { useEffect, useMemo, useState } from 'react';
import { EXPENSE_CATEGORY_LABEL, EXPENSE_PAID_MODE_LABEL, type Expense, type ExpenseCategory } from '@ela/shared';
import { Chip } from '../components/Chip';
import { ExpenseModal } from '../components/ExpenseModal';
import { listExpenses } from '../lib/expenses';
import { formatCurrency, formatDate } from '../lib/format';

const CATEGORIES = Object.keys(EXPENSE_CATEGORY_LABEL) as ExpenseCategory[];

export function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<ExpenseCategory | 'all'>('all');
  const [showAdd, setShowAdd] = useState(false);

  async function load() {
    setLoading(true);
    const list = await listExpenses();
    setExpenses(list);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = category === 'all' ? expenses : expenses.filter((e) => e.category === category);
  const grandTotal = filtered.reduce((s, e) => s + e.amount, 0);

  const categoryTotals = useMemo(() => {
    const totals = new Map<ExpenseCategory, number>();
    for (const e of expenses) totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount);
    return CATEGORIES.map((c) => ({ category: c, total: totals.get(c) ?? 0 })).filter(
      (t) => t.total > 0
    );
  }, [expenses]);

  return (
    <div className="flex flex-col gap-[18px]" data-screen-label="Expenses">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Expenses</h1>
          <p className="m-0 mt-1.5 text-sm text-muted">
            {loading ? 'Loading…' : `${formatCurrency(grandTotal)} in the filtered range.`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="h-11 rounded-card border-0 bg-brand px-[18px] text-sm font-semibold text-white hover:bg-brand-2"
        >
          ＋ Add expense
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        {categoryTotals.map((t) => (
          <div
            key={t.category}
            className="rounded-card border border-line bg-surface px-4 py-3 shadow-card backdrop-blur-glass"
          >
            <div className="text-xs uppercase tracking-wide text-muted">
              {EXPENSE_CATEGORY_LABEL[t.category]}
            </div>
            <div className="mt-1.5 font-mono text-xl font-medium">{formatCurrency(t.total)}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 rounded-card border border-line bg-surface p-3.5 shadow-card backdrop-blur-glass">
        <Chip active={category === 'all'} onClick={() => setCategory('all')}>
          All
        </Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
            {EXPENSE_CATEGORY_LABEL[c]}
          </Chip>
        ))}
      </div>

      <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-accent bg-surface shadow-card backdrop-blur-glass">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] border-collapse text-sm">
            <thead>
              <tr>
                {['Date', 'Category', 'Description', 'Amount', 'Paid by', 'Added by'].map((h, i) => (
                  <th
                    key={h}
                    className={`h-10 bg-head px-4 text-xs font-medium uppercase tracking-wide text-white ${i === 3 ? 'text-right' : 'text-left'}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id} className="border-b border-line-2 last:border-0">
                  <td className="px-4 py-2 font-mono">{formatDate(e.spentOn)}</td>
                  <td className="px-4 py-2">{EXPENSE_CATEGORY_LABEL[e.category]}</td>
                  <td className="px-4 py-2 text-muted">{e.description}</td>
                  <td className="px-4 py-2 text-right font-mono">{formatCurrency(e.amount)}</td>
                  <td className="px-4 py-2">{EXPENSE_PAID_MODE_LABEL[e.paidMode]}</td>
                  <td className="px-4 py-2 text-muted">{e.addedByName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length === 0 && (
          <div className="px-5 py-11 text-center">
            <div className="font-display text-xl font-semibold tracking-tight">
              Nothing spent under this category
            </div>
            <p className="m-0 mt-2 text-sm text-muted">
              Pick another category, or add the first entry.
            </p>
          </div>
        )}
      </div>

      {showAdd && (
        <ExpenseModal
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            load();
          }}
        />
      )}
    </div>
  );
}

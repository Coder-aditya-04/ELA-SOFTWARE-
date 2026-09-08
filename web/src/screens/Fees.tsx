import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { PAYMENT_MODE_LABEL, type Payment } from '@ela/shared';
import { StatusPill } from '../components/Chip';
import { DocumentDownloadButtons } from '../components/DocumentDownloadButtons';
import {
  listAllPayments,
  listAllPaymentsForExport,
  paymentsSummary,
  type PaymentSortField,
} from '../lib/payments';
import { downloadAllPaymentsCsv } from '../lib/csvExport';
import { formatCurrency, formatDate } from '../lib/format';

const SORT_COLUMNS: Array<{ field: PaymentSortField; label: string; align: 'left' | 'right' }> = [
  { field: 'receiptNo', label: 'Receipt', align: 'left' },
  { field: 'paidOn', label: 'Date', align: 'left' },
  { field: 'total', label: 'Amount', align: 'right' },
];

export function Fees() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Payment[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [summary, setSummary] = useState<{ count: number; total: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sortBy, setSortBy] = useState<PaymentSortField>('paidOn');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const hasDateFilter = !!(from || to);
  const effectiveSortBy = hasDateFilter ? 'paidOn' : sortBy;

  function toggleSort(field: PaymentSortField) {
    if (hasDateFilter && field !== 'paidOn') return; // sorting by anything but date needs the filter cleared first
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  }

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      listAllPayments({ from: from || undefined, to: to || undefined, sortBy, sortDir }),
      paymentsSummary(),
    ])
      .then(([page, s]) => {
        setRows(page.items);
        setCursor(page.cursor);
        setHasMore(page.hasMore);
        setSummary(s);
        setLoading(false);
      })
      .catch((err) => {
        setError((err as { message?: string }).message ?? 'Could not load payments');
        setLoading(false);
      });
  }, [from, to, sortBy, sortDir]);

  async function loadMore() {
    if (!cursor) return;
    const page = await listAllPayments({ from: from || undefined, to: to || undefined, sortBy, sortDir, cursor });
    setRows((r) => [...r, ...page.items]);
    setCursor(page.cursor);
    setHasMore(page.hasMore);
  }

  async function handleExport() {
    setExporting(true);
    try {
      const all = await listAllPaymentsForExport({ from: from || undefined, to: to || undefined, sortBy, sortDir });
      const label = from || to ? `${from || 'start'}_to_${to || 'now'}` : 'all';
      downloadAllPaymentsCsv(all, label);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-[18px]" data-screen-label="Fees">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Fees collected</h1>
          <p className="m-0 mt-1.5 text-sm text-muted">
            {loading
              ? 'Loading…'
              : `${summary?.count ?? 0} payment${summary?.count === 1 ? '' : 's'} · ${formatCurrency(summary?.total ?? 0)} in the receipt book`}
          </p>
        </div>
        <button
          type="button"
          disabled={exporting || rows.length === 0}
          onClick={handleExport}
          className="h-11 rounded-card border-0 bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-2 disabled:opacity-50"
        >
          {exporting ? 'Preparing…' : '⤓ Export CSV'}
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-card border border-line bg-surface p-4 shadow-card backdrop-blur-glass">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">From</span>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-10 rounded-card border border-field-line px-2.5 font-mono text-sm"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">To</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-10 rounded-card border border-field-line px-2.5 font-mono text-sm"
          />
        </label>
        {hasDateFilter && (
          <button
            type="button"
            onClick={() => {
              setFrom('');
              setTo('');
            }}
            className="h-10 rounded-pill border border-line bg-transparent px-3.5 text-sm font-semibold text-muted hover:bg-tint"
          >
            Clear dates
          </button>
        )}
        {hasDateFilter && (
          <span className="text-xs text-muted">Sorted by date while a date range is set.</span>
        )}
      </div>

      {error && (
        <div className="rounded-card border border-accent border-l-[3px] bg-[rgba(239,91,52,0.10)] p-4 text-sm">
          ⚠️ {error}
        </div>
      )}

      <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-brand bg-surface shadow-card backdrop-blur-glass">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] border-collapse text-sm">
            <thead>
              <tr>
                {['Receipt', 'Date', 'Student', 'Amount', 'Mode', 'GST', 'Invoice no', 'Collected by', ''].map(
                  (h, i) => {
                    const sortCol = SORT_COLUMNS.find((c) => c.label === h);
                    const isSorted = sortCol && effectiveSortBy === sortCol.field;
                    const disabled = sortCol && hasDateFilter && sortCol.field !== 'paidOn';
                    return (
                      <th
                        key={h + i}
                        className={`h-10 bg-head px-4 text-xs font-medium uppercase tracking-wide text-white ${i === 3 ? 'text-right' : 'text-left'}`}
                      >
                        {sortCol ? (
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => toggleSort(sortCol.field)}
                            className={`inline-flex items-center gap-1 border-0 bg-transparent p-0 text-xs font-medium uppercase tracking-wide text-white ${disabled ? 'opacity-40' : 'hover:underline'}`}
                          >
                            {h}
                            {isSorted && <span>{sortDir === 'asc' ? '↑' : '↓'}</span>}
                          </button>
                        ) : (
                          h
                        )}
                      </th>
                    );
                  }
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr
                  key={p.id}
                  className={`border-b border-line-2 last:border-0 ${p.cancelled ? 'opacity-50' : ''}`}
                >
                  <td className="px-4 py-2.5 font-mono">{p.receiptNo}</td>
                  <td className="px-4 py-2.5 font-mono">{formatDate(p.paidOn)}</td>
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/students/${p.studentId}`)}
                      className="border-0 bg-transparent p-0 text-sm font-medium text-brand hover:text-brand-2"
                    >
                      {p.studentName}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">{formatCurrency(p.total)}</td>
                  <td className="px-4 py-2.5">{PAYMENT_MODE_LABEL[p.mode]}</td>
                  <td className="px-4 py-2.5 font-mono">
                    {p.gstApplied ? `${p.gstRate}%` : '—'}
                  </td>
                  <td className="px-4 py-2.5 font-mono">{p.invoiceNo ?? '—'}</td>
                  <td className="px-4 py-2.5 text-muted">{p.collectedByName}</td>
                  <td className="px-4 py-2.5 text-right">
                    {p.cancelled ? <StatusPill status="dropped" /> : <DocumentDownloadButtons payment={p} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && rows.length === 0 && (
          <div className="px-5 py-11 text-center">
            <div className="font-display text-xl font-semibold tracking-tight">No payments yet</div>
            <p className="m-0 mt-2 text-sm text-muted">
              {hasDateFilter
                ? 'Nothing in this date range — try clearing the filter.'
                : "Collect the first one from a student's profile."}
            </p>
          </div>
        )}

        {hasMore && (
          <div className="border-t border-line-2 p-3 text-center">
            <button
              type="button"
              onClick={loadMore}
              className="h-9 rounded-pill border border-line px-4 text-sm font-semibold text-brand-2 hover:bg-tint"
            >
              Load more
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

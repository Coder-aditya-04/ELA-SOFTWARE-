import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { PAYMENT_MODE_LABEL, type Payment } from '@ela/shared';
import { StatusPill } from '../components/Chip';
import { DocumentDownloadButtons } from '../components/DocumentDownloadButtons';
import { listAllPayments, paymentsSummary } from '../lib/payments';
import { formatCurrency, formatDate } from '../lib/format';

export function Fees() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Payment[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [summary, setSummary] = useState<{ count: number; total: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([listAllPayments({}), paymentsSummary()]).then(([page, s]) => {
      setRows(page.items);
      setCursor(page.cursor);
      setHasMore(page.hasMore);
      setSummary(s);
      setLoading(false);
    });
  }, []);

  async function loadMore() {
    if (!cursor) return;
    const page = await listAllPayments({ cursor });
    setRows((r) => [...r, ...page.items]);
    setCursor(page.cursor);
    setHasMore(page.hasMore);
  }

  return (
    <div className="flex flex-col gap-[18px]" data-screen-label="Fees">
      <div>
        <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Fees collected</h1>
        <p className="m-0 mt-1.5 text-sm text-muted">
          {loading
            ? 'Loading…'
            : `${summary?.count ?? 0} payment${summary?.count === 1 ? '' : 's'} · ${formatCurrency(summary?.total ?? 0)} in the receipt book`}
        </p>
      </div>

      <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-brand bg-surface shadow-card backdrop-blur-glass">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] border-collapse text-sm">
            <thead>
              <tr>
                {['Receipt', 'Date', 'Student', 'Amount', 'Mode', 'GST', 'Invoice no', 'Collected by', ''].map(
                  (h, i) => (
                    <th
                      key={h + i}
                      className={`h-10 bg-head px-4 text-xs font-medium uppercase tracking-wide text-white ${i === 3 ? 'text-right' : 'text-left'}`}
                    >
                      {h}
                    </th>
                  )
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
              Collect the first one from a student's profile.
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

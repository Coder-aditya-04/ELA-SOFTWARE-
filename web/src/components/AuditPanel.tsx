import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchLatestAudit, type AuditReport } from '../lib/audit';
import { formatCurrency, formatDate } from '../lib/format';

export function AuditPanel() {
  const navigate = useNavigate();
  const [report, setReport] = useState<AuditReport | null | undefined>(undefined);

  useEffect(() => {
    fetchLatestAudit().then(setReport);
  }, []);

  const clean = report && report.mismatches.length === 0 && report.overdue.length === 0;

  return (
    <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-brand bg-surface shadow-card backdrop-blur-glass">
      <div className="flex items-center justify-between gap-3 border-b border-line-2 p-4">
        <h2 className="m-0 font-display text-xl font-semibold tracking-tight">
          Reconciliation
        </h2>
        {report && (
          <span className="text-xs font-medium text-muted">
            Last run {formatDate(report.date)} · {report.studentsChecked} students checked
          </span>
        )}
      </div>

      <div className="p-4">
        {report === undefined && <div className="py-6 text-center text-sm text-muted">Loading…</div>}

        {report === null && (
          <div className="py-6 text-center text-sm text-muted">
            No reconciliation has run yet — the nightly job hasn't fired.
          </div>
        )}

        {report && clean && (
          <div className="rounded-card border border-[rgba(30,122,84,0.28)] bg-[rgba(30,122,84,0.10)] px-4 py-3 text-sm font-semibold text-success">
            ✓ All balances reconciled — no mismatches, no overdue installments.
          </div>
        )}

        {report && !clean && (
          <div className="flex flex-col gap-4">
            {report.mismatches.length > 0 && (
              <div>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted">
                  Balance mismatches ({report.mismatches.length})
                </div>
                <div className="flex flex-col gap-1.5">
                  {report.mismatches.map((m) => (
                    <button
                      key={m.studentId}
                      type="button"
                      onClick={() => navigate(`/students/${m.studentId}`)}
                      className="flex items-center justify-between gap-3 rounded-card border border-accent bg-[rgba(239,91,52,0.10)] px-3.5 py-2.5 text-left text-sm hover:brightness-105"
                    >
                      <span className="font-semibold text-ink">{m.studentName}</span>
                      <span className="font-mono text-xs text-[#C03A16]">
                        stored {formatCurrency(m.storedPaidAmount)} → actual{' '}
                        {formatCurrency(m.computedPaidAmount)} ({m.diff > 0 ? '+' : ''}
                        {formatCurrency(m.diff)})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {report.overdue.length > 0 && (
              <div>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted">
                  Overdue installments ({report.overdue.length})
                </div>
                <div className="flex flex-col gap-1.5">
                  {report.overdue.map((o, i) => (
                    <button
                      key={`${o.studentId}-${i}`}
                      type="button"
                      onClick={() => navigate(`/students/${o.studentId}`)}
                      className="flex items-center justify-between gap-3 rounded-card border border-[rgba(245,179,1,0.35)] bg-[rgba(245,179,1,0.12)] px-3.5 py-2.5 text-left text-sm hover:brightness-105"
                    >
                      <span className="font-semibold text-ink">{o.studentName}</span>
                      <span className="font-mono text-xs text-[#8A6300]">
                        {formatCurrency(o.amount)} due {formatDate(o.dueDate)} ·{' '}
                        {o.daysOverdue} day{o.daysOverdue === 1 ? '' : 's'} overdue
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Chip } from '../components/Chip';
import { ZipExportButton } from '../components/ZipExportButton';
import { MonthlyCollectionChart } from '../components/MonthlyCollectionChart';
import {
  currentFy,
  fetchReportsSummary,
  fyToRange,
  recentFys,
  type ReportsSummary,
} from '../lib/reports';
import { downloadPaymentsCsv } from '../lib/csvExport';
import { exportReceiptsZip, exportTaxInvoicesZip } from '../lib/zipExport';
import { getStudent } from '../lib/students';
import { formatCurrency, formatDate } from '../lib/format';

export function Reports() {
  const [fy, setFy] = useState(currentFy());
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [csvExporting, setCsvExporting] = useState(false);

  const hasCustomRange = !!(customFrom || customTo);
  const fyRange = fyToRange(fy);
  const from = customFrom || fyRange.from;
  const to = customTo || fyRange.to;

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchReportsSummary(fy, { includeExpenses: true, range: { from, to } })
      .then((s) => {
        setSummary(s);
        setLoading(false);
      })
      .catch((err) => {
        setError((err as { message?: string }).message ?? 'Could not load reports');
        setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fy, from, to]);

  const rangeLabel = `${formatDate(from)} – ${formatDate(to)}`;
  const fileLabel = hasCustomRange ? `${from}_to_${to}` : fy;

  async function handleCsvExport() {
    if (!summary) return;
    setCsvExporting(true);
    try {
      const invoiced = summary.payments.filter((p) => !!p.invoiceNo);
      const uniqueStudentIds = [...new Set(invoiced.map((p) => p.studentId))];
      const balanceByStudentId = new Map<string, number>();
      await Promise.all(
        uniqueStudentIds.map(async (id) => {
          const s = await getStudent(id);
          if (s) balanceByStudentId.set(id, s.pendingAmount);
        })
      );
      downloadPaymentsCsv(summary.payments, balanceByStudentId, from, to);
    } finally {
      setCsvExporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-[18px]" data-screen-label="Reports">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Reports</h1>
          <p className="m-0 mt-1.5 text-sm text-muted">{rangeLabel}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {recentFys(3).map((f) => (
            <Chip key={f} active={!hasCustomRange && fy === f} onClick={() => { setFy(f); setCustomFrom(''); setCustomTo(''); }}>
              FY {f}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-card border border-line bg-surface p-4 shadow-card backdrop-blur-glass">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">From</span>
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="h-10 rounded-card border border-field-line px-2.5 font-mono text-sm"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">To</span>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="h-10 rounded-card border border-field-line px-2.5 font-mono text-sm"
          />
        </label>
        {hasCustomRange && (
          <button
            type="button"
            onClick={() => {
              setCustomFrom('');
              setCustomTo('');
            }}
            className="h-10 rounded-pill border border-line bg-transparent px-3.5 text-sm font-semibold text-muted hover:bg-tint"
          >
            Clear — back to FY {fy}
          </button>
        )}
      </div>

      {error ? (
        <div className="rounded-card border border-accent border-l-[3px] bg-[rgba(239,91,52,0.10)] p-4 text-sm">
          ⚠️ {error}
        </div>
      ) : loading || !summary ? (
        <div className="p-8 text-center text-sm text-muted">Loading…</div>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
            <SummaryCard label="Collected" value={formatCurrency(summary.collected)} />
            <SummaryCard label="GST collected" value={formatCurrency(summary.gstCollected)} />
            <SummaryCard label="Admissions" value={String(summary.admissions)} />
            <SummaryCard
              label="Pending (as of now)"
              value={formatCurrency(summary.pending)}
              tone="warning"
            />
            <SummaryCard label="Expenses" value={formatCurrency(summary.expenses)} />
            <SummaryCard
              label="Net"
              value={formatCurrency(summary.net)}
              tone={summary.net < 0 ? 'warning' : undefined}
            />
          </div>

          <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-brand bg-surface shadow-card backdrop-blur-glass">
            <div className="border-b border-line-2 p-4">
              <h2 className="m-0 font-display text-xl font-semibold tracking-tight">
                Month-wise collection
              </h2>
            </div>
            <div className="p-4">
              <MonthlyCollectionChart months={summary.months} />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    {['Month', 'Admissions', 'Collected'].map((h, i) => (
                      <th
                        key={h}
                        className={`h-10 bg-head px-4 text-xs font-medium uppercase tracking-wide text-white ${i > 0 ? 'text-right' : 'text-left'}`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {summary.months.map((m) => (
                    <tr key={m.key} className="border-b border-line-2 last:border-0">
                      <td className="px-4 py-2">{m.label}</td>
                      <td className="px-4 py-2 text-right font-mono">{m.admissions}</td>
                      <td className="px-4 py-2 text-right font-mono">
                        {formatCurrency(m.collected)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 rounded-card border border-line bg-surface p-4 shadow-card backdrop-blur-glass">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">
              Export for the CA
            </span>
            <button
              type="button"
              disabled={csvExporting || summary.payments.filter((p) => !!p.invoiceNo).length === 0}
              onClick={handleCsvExport}
              className="h-11 rounded-card border-0 bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-2 disabled:opacity-50"
            >
              {csvExporting ? 'Preparing…' : '⤓ Download CSV'}
            </button>
            <ZipExportButton
              label="⤓ All receipts (ZIP)"
              disabled={summary.payments.filter((p) => !p.cancelled).length === 0}
              run={(onProgress, isCancelled) =>
                exportReceiptsZip(
                  summary.payments.filter((p) => !p.cancelled),
                  `ELA_receipts_${fileLabel}.zip`,
                  onProgress,
                  isCancelled
                )
              }
            />
            <ZipExportButton
              label="⤓ All tax invoices (ZIP)"
              disabled={summary.payments.filter((p) => p.invoiceNo && !p.cancelled).length === 0}
              run={(onProgress, isCancelled) =>
                exportTaxInvoicesZip(
                  summary.payments.filter((p) => !p.cancelled),
                  `ELA_tax_invoices_${fileLabel}.zip`,
                  onProgress,
                  isCancelled
                )
              }
            />
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'warning' | 'muted';
}) {
  const toneClass =
    tone === 'warning'
      ? 'bg-[rgba(245,179,1,0.12)] border-[rgba(245,179,1,0.35)] text-[#8A6300]'
      : tone === 'muted'
        ? 'bg-surface-2 border-line text-muted'
        : 'bg-surface border-line text-ink';
  return (
    <div className={`rounded-card border px-4 py-3.5 shadow-card backdrop-blur-glass ${toneClass}`}>
      <div className="text-[11px] font-bold uppercase tracking-wide opacity-90">{label}</div>
      <div className="mt-1 font-mono text-2xl font-medium">{value}</div>
      {sub && <div className="mt-0.5 text-xs opacity-80">{sub}</div>}
    </div>
  );
}

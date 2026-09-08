import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MonthlyCollectionChart } from '../components/MonthlyCollectionChart';
import { AuditPanel } from '../components/AuditPanel';
import { currentFy, fetchReportsSummary, type ReportsSummary } from '../lib/reports';
import { countEnquiries } from '../lib/students';
import { formatCurrency, todayISO } from '../lib/format';

export function Dashboard() {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const firstName = (user?.displayName || user?.email || 'there').split(/[\s@]/)[0];

  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [activeEnquiries, setActiveEnquiries] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fy = currentFy();
    Promise.all([fetchReportsSummary(fy), countEnquiries({ status: 'enquiry' })])
      .then(([s, count]) => {
        setSummary(s);
        setActiveEnquiries(count);
      })
      .catch((err) => {
        setError((err as { message?: string }).message ?? 'Could not load dashboard data');
      });
  }, []);

  const thisMonthKey = todayISO().slice(0, 7);
  const thisMonth = summary?.months.find((m) => m.key === thisMonthKey);

  return (
    <div className="flex flex-col gap-5" data-screen-label="Dashboard">
      <div
        className="flex flex-wrap items-center gap-[22px] rounded-[22px] px-8 py-[30px] text-white shadow-card"
        style={{
          background: 'linear-gradient(140deg, #06182F 0%, #0C2A4C 55%, #16456F 100%)',
        }}
      >
        <div className="min-w-[260px] flex-1">
          <div
            className="inline-flex items-center gap-2 rounded-pill border px-3 py-1.5 text-xs font-bold uppercase tracking-wide"
            style={{
              borderColor: 'rgba(255,255,255,0.20)',
              background: 'rgba(255,255,255,0.08)',
              color: '#9FE3C4',
            }}
          >
            🧾 {role === 'director' ? "Director's console" : 'Counsellor desk'}
          </div>
          <h1 className="mt-3.5 font-display text-3xl font-bold tracking-tight">
            Good day, <span style={{ color: '#F5B301' }}>{firstName}</span> 👋
          </h1>
          <p className="m-0 mt-2 text-sm" style={{ color: '#C3D3E5' }}>
            Here's where things stand this month.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/enquiries/new')}
          className="h-11 rounded-card border-0 bg-[#F5B301] px-[18px] text-sm font-bold text-[#06121F] hover:brightness-105"
        >
          ＋ New enquiry
        </button>
      </div>

      {error && (
        <div className="rounded-card border border-accent border-l-[3px] bg-[rgba(239,91,52,0.10)] p-4 text-sm">
          ⚠️ {error}
        </div>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        {role === 'director' && (
          <KpiCard
            label="Collected this month"
            value={thisMonth ? formatCurrency(thisMonth.collected) : '…'}
          />
        )}
        <KpiCard label="Admissions this month" value={thisMonth ? String(thisMonth.admissions) : '…'} />
        {role === 'director' && (
          <KpiCard
            label="Pending"
            value={summary ? formatCurrency(summary.pending) : '…'}
            tone="warning"
            onClick={() => navigate('/students')}
          />
        )}
        <KpiCard
          label="Active enquiries"
          value={activeEnquiries === null ? '…' : String(activeEnquiries)}
          tone="brand"
          onClick={() => navigate('/enquiries')}
        />
      </div>

      {role === 'director' && (
        <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-brand bg-surface shadow-card backdrop-blur-glass">
          <div className="flex items-center justify-between gap-3 border-b border-line-2 p-4">
            <h2 className="m-0 font-display text-xl font-semibold tracking-tight">
              Month-wise collection
            </h2>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="text-xs font-semibold text-brand-2 hover:underline"
            >
              Full reports →
            </button>
          </div>
          <div className="p-4">
            {summary ? (
              <MonthlyCollectionChart months={summary.months} />
            ) : (
              <div className="py-10 text-center text-sm text-muted">Loading…</div>
            )}
          </div>
        </div>
      )}

      {role === 'director' && <AuditPanel />}
    </div>
  );
}

function KpiCard({
  label,
  value,
  tone,
  onClick,
}: {
  label: string;
  value: string;
  tone?: 'warning' | 'brand';
  onClick?: () => void;
}) {
  const toneClass =
    tone === 'warning'
      ? 'bg-[rgba(245,179,1,0.12)] border-[rgba(245,179,1,0.35)] text-[#8A6300]'
      : tone === 'brand'
        ? 'bg-[rgba(27,90,158,0.10)] border-[rgba(27,90,158,0.26)] text-brand-2'
        : 'bg-surface border-line text-ink';
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`rounded-card border px-4 py-3.5 text-left shadow-card backdrop-blur-glass ${toneClass} ${onClick ? 'cursor-pointer hover:brightness-105' : ''}`}
    >
      <div className="text-[11px] font-bold uppercase tracking-wide opacity-90">{label}</div>
      <div className="mt-1 font-mono text-2xl font-medium">{value}</div>
    </Comp>
  );
}

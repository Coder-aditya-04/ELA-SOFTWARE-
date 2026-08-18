import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { PROGRAM_LABEL, type Program, type Student, type StudentStatus } from '@ela/shared';
import { useAuth } from '../context/AuthContext';
import { Chip, StatusPill } from '../components/Chip';
import { convertToStudent, countEnquiries, listEnquiries, markDropped } from '../lib/students';
import { formatDate } from '../lib/format';

const PROGRAM_FILTERS: Array<{ value: Program | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'english_speaking', label: 'English Speaking' },
  { value: 'ielts', label: 'IELTS' },
  { value: 'study_abroad', label: 'Study Abroad' },
];

const STATUS_FILTERS: Array<{ value: StudentStatus; label: string }> = [
  { value: 'enquiry', label: 'Active' },
  { value: 'dropped', label: 'Dropped' },
];

export function Enquiries() {
  const { user, role } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState<StudentStatus>('enquiry');
  const [program, setProgram] = useState<Program | 'all'>('all');
  const [onlyMine, setOnlyMine] = useState(false);

  const [rows, setRows] = useState<Student[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const counsellorId = onlyMine ? user?.uid : undefined;

  async function loadFirstPage() {
    setLoading(true);
    const [page, count] = await Promise.all([
      listEnquiries({ status, counsellorId }),
      countEnquiries({ status, counsellorId }),
    ]);
    setRows(page.items);
    setCursor(page.cursor);
    setHasMore(page.hasMore);
    setTotal(count);
    setLoading(false);
  }

  useEffect(() => {
    loadFirstPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, onlyMine]);

  async function loadMore() {
    if (!cursor) return;
    const page = await listEnquiries({ status, counsellorId, cursor });
    setRows((r) => [...r, ...page.items]);
    setCursor(page.cursor);
    setHasMore(page.hasMore);
  }

  const filtered = program === 'all' ? rows : rows.filter((r) => r.program === program);

  async function handleConvert(id: string) {
    setBusyId(id);
    try {
      await convertToStudent(id);
      setRows((r) => r.filter((x) => x.id !== id));
      setTotal((t) => (t !== null ? t - 1 : t));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDrop(id: string) {
    setBusyId(id);
    try {
      await markDropped(id);
      setRows((r) => r.filter((x) => x.id !== id));
      setTotal((t) => (t !== null ? t - 1 : t));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-[18px]" data-screen-label="Enquiries">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Enquiries</h1>
          <p className="m-0 mt-1.5 text-sm text-muted">
            {loading ? 'Loading…' : `${total ?? filtered.length} ${status === 'enquiry' ? 'active' : 'dropped'} enquir${(total ?? 0) === 1 ? 'y' : 'ies'}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/enquiries/new')}
          className="h-11 rounded-card border-0 bg-brand px-[18px] text-sm font-semibold text-white transition-colors hover:bg-brand-2"
        >
          ＋ New enquiry
        </button>
      </div>

      <div className="glass flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-[92px] text-xs font-medium uppercase tracking-wide text-muted">
            Program
          </span>
          {PROGRAM_FILTERS.map((p) => (
            <Chip key={p.value} active={program === p.value} onClick={() => setProgram(p.value)}>
              {p.label}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-[92px] text-xs font-medium uppercase tracking-wide text-muted">
            Status
          </span>
          {STATUS_FILTERS.map((s) => (
            <Chip key={s.value} active={status === s.value} onClick={() => setStatus(s.value)}>
              {s.label}
            </Chip>
          ))}
        </div>
        {role === 'director' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-[92px] text-xs font-medium uppercase tracking-wide text-muted">
              Counsellor
            </span>
            <Chip active={!onlyMine} onClick={() => setOnlyMine(false)}>
              All
            </Chip>
            <Chip active={onlyMine} onClick={() => setOnlyMine(true)}>
              Mine
            </Chip>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-brand bg-surface shadow-card backdrop-blur-glass">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr>
                {['Name', 'Contact', 'Program', 'Counsellor', 'Enquiry date', 'Status', ''].map(
                  (h, i) => (
                    <th
                      key={h + i}
                      className={`h-10 bg-head px-4 text-xs font-medium uppercase tracking-wide text-white ${i === 6 ? 'text-right' : 'text-left'}`}
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-b border-line-2 last:border-0">
                  <td className="px-4 py-2.5 font-medium">{r.name}</td>
                  <td className="px-4 py-2.5 font-mono">{r.contact}</td>
                  <td className="px-4 py-2.5">{PROGRAM_LABEL[r.program]}</td>
                  <td className="px-4 py-2.5 text-muted">{r.counsellorName}</td>
                  <td className="px-4 py-2.5 font-mono">{formatDate(r.enquiryDate)}</td>
                  <td className="px-4 py-2.5">
                    <StatusPill status={r.status} />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {r.status === 'enquiry' && (
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleDrop(r.id)}
                          className="h-8 rounded-lg border border-line px-2.5 text-xs font-semibold text-muted hover:bg-tint disabled:opacity-50"
                        >
                          Drop
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleConvert(r.id)}
                          className="h-8 rounded-lg border-0 bg-brand px-2.5 text-xs font-semibold text-white hover:bg-brand-2 disabled:opacity-50"
                        >
                          Convert to student
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length === 0 && (
          <div className="px-5 py-11 text-center">
            <div className="font-display text-xl font-semibold tracking-tight">
              No enquiries here yet
            </div>
            <p className="m-0 mt-2 mb-4 text-sm text-muted">
              Add the first one, or clear a filter to see the rest.
            </p>
            <button
              type="button"
              onClick={() => navigate('/enquiries/new')}
              className="h-[42px] rounded-card border-0 bg-brand px-4 text-sm font-semibold text-white"
            >
              ＋ New enquiry
            </button>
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

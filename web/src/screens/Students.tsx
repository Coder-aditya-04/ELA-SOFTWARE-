import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { PROGRAM_LABEL, type Program, type Student } from '@ela/shared';
import { Chip } from '../components/Chip';
import { StudyAbroadPipeline } from '../components/StudyAbroadPipeline';
import {
  countRegisteredStudents,
  listRegisteredStudents,
  listStudyAbroadStudents,
} from '../lib/students';
import { formatCurrency, formatDate } from '../lib/format';

const PROGRAM_FILTERS: Array<{ value: Program | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'english_speaking', label: 'English Speaking' },
  { value: 'ielts', label: 'IELTS' },
  { value: 'study_abroad', label: 'Study Abroad' },
];

export function Students() {
  const navigate = useNavigate();
  const [program, setProgram] = useState<Program | 'all'>('all');
  const [query, setQuery] = useState('');

  const [rows, setRows] = useState<Student[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [pipelineView, setPipelineView] = useState(false);
  const [pipelineStudents, setPipelineStudents] = useState<Student[]>([]);
  const [pipelineLoading, setPipelineLoading] = useState(false);

  useEffect(() => {
    if (program !== 'study_abroad') setPipelineView(false);
  }, [program]);

  useEffect(() => {
    if (!pipelineView) return;
    setPipelineLoading(true);
    listStudyAbroadStudents().then((list) => {
      setPipelineStudents(list);
      setPipelineLoading(false);
    });
  }, [pipelineView]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      listRegisteredStudents({ program: program === 'all' ? undefined : program }),
      countRegisteredStudents(program === 'all' ? undefined : program),
    ]).then(([page, count]) => {
      if (cancelled) return;
      setRows(page.items);
      setCursor(page.cursor);
      setHasMore(page.hasMore);
      setTotal(count);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [program]);

  async function loadMore() {
    if (!cursor) return;
    const page = await listRegisteredStudents({
      program: program === 'all' ? undefined : program,
      cursor,
    });
    setRows((r) => [...r, ...page.items]);
    setCursor(page.cursor);
    setHasMore(page.hasMore);
  }

  const q = query.trim().toLowerCase();
  const filtered = q
    ? rows.filter((r) => r.name.toLowerCase().includes(q) || r.contact.includes(q))
    : rows;

  return (
    <div className="flex flex-col gap-4" data-screen-label="Students">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Students</h1>
          <p className="m-0 mt-1.5 text-sm text-muted">
            Program, counsellor and fee position per student. Open a row for the full file.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/enquiries/new')}
          className="h-11 rounded-card border-0 bg-brand px-[18px] text-sm font-semibold text-white hover:bg-brand-2"
        >
          ＋ New enquiry
        </button>
      </div>

      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card backdrop-blur-glass">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line-2 p-3.5">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="🔍 Search by name or phone"
            className="h-[42px] min-w-[220px] flex-1 rounded-pill border border-field-line px-3.5 text-sm"
          />
          <div className="flex h-[42px] items-center rounded-pill border border-line px-3.5 text-[13px] text-muted">
            Showing <span className="mx-1.5 font-mono font-medium text-ink">{filtered.length}</span>{' '}
            of <span className="ml-1 font-mono font-medium text-ink">{total ?? '—'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-line-2 bg-surface-2 p-3">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">⛃ Program</span>
          {PROGRAM_FILTERS.map((p) => (
            <Chip key={p.value} active={program === p.value} onClick={() => setProgram(p.value)}>
              {p.label}
            </Chip>
          ))}
          {program === 'study_abroad' && (
            <button
              type="button"
              onClick={() => setPipelineView((v) => !v)}
              className="ml-auto h-9 rounded-pill border border-field-line bg-surface px-3.5 text-sm font-semibold text-brand hover:bg-tint"
            >
              {pipelineView ? '☰ List view' : '▤ Pipeline view'}
            </button>
          )}
        </div>

        {pipelineView ? (
          <div className="p-4">
            {pipelineLoading ? (
              <div className="py-8 text-center text-sm text-muted">Loading…</div>
            ) : (
              <StudyAbroadPipeline
                students={pipelineStudents}
                onOpen={(id) => navigate(`/students/${id}`)}
              />
            )}
          </div>
        ) : (
        <>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr>
                {['Student', 'Program', 'Counsellor', 'Enrolled', 'Total fee', 'Paid', 'Balance', ''].map(
                  (h, i) => (
                    <th
                      key={h + i}
                      className={`h-[42px] bg-head px-4 text-xs font-semibold uppercase tracking-wide text-white ${i >= 4 && i <= 6 ? 'text-right' : 'text-left'}`}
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
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/students/${r.id}`)}
                      className="border-0 bg-transparent p-0 text-sm font-semibold text-ink hover:text-brand-2"
                    >
                      {r.name}
                    </button>
                    <div className="mt-0.5 font-mono text-[11px] uppercase tracking-wide text-muted">
                      {r.contact}
                    </div>
                  </td>
                  <td className="px-4 py-2.5">{PROGRAM_LABEL[r.program]}</td>
                  <td className="px-4 py-2.5 text-muted">{r.counsellorName}</td>
                  <td className="px-4 py-2.5 font-mono">{formatDate(r.enrollmentDate)}</td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {formatCurrency(r.totalFee)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-success">
                    {formatCurrency(r.paidAmount)}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono ${r.pendingAmount > 0 ? 'font-semibold text-accent' : 'text-muted'}`}
                  >
                    {formatCurrency(r.pendingAmount)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => navigate(`/students/${r.id}`)}
                      className="h-8 rounded-lg border border-line bg-tint px-2.5 text-xs font-semibold hover:bg-tint-2"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length === 0 && (
          <div className="px-5 py-11 text-center">
            <div className="font-display text-xl font-semibold tracking-tight">
              No students match that search
            </div>
            <p className="m-0 mt-2 text-sm text-muted">
              Try the phone number, or clear the program filter.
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
        </>
        )}
      </div>
    </div>
  );
}

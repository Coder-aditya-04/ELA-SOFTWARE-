import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  PROGRAM_LABEL,
  PAYMENT_MODE_LABEL,
  type AbroadStage,
  type AttendanceDay,
  type Payment,
  type Student,
  type StudentDocument,
} from '@ela/shared';
import { useAuth } from '../context/AuthContext';
import { advanceAbroadStage, getStudent } from '../lib/students';
import { listPaymentsForStudent } from '../lib/payments';
import { listAttendanceForBatch } from '../lib/attendance';
import { listStudentDocuments } from '../lib/documents';
import { formatCurrency, formatDate } from '../lib/format';
import { StatusPill } from '../components/Chip';
import { CollectPaymentModal } from '../components/CollectPaymentModal';
import { DocumentDownloadButtons } from '../components/DocumentDownloadButtons';
import { AbroadStageTracker } from '../components/AbroadStageTracker';
import { DocumentUploader } from '../components/DocumentUploader';
import { DocumentList } from '../components/DocumentList';
import { CreateStudentLoginModal } from '../components/CreateStudentLoginModal';
import { EditStudentModal } from '../components/EditStudentModal';
import { DeleteStudentModal } from '../components/DeleteStudentModal';

type TabKey = 'overview' | 'fees' | 'attendance' | 'abroad' | 'documents';

interface AttendanceStats {
  present: number;
  absent: number;
  percentage: number;
  recent: AttendanceDay[];
}

export function StudentProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const [student, setStudent] = useState<Student | null | undefined>(undefined);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [tab, setTab] = useState<TabKey>('overview');
  const [showPayModal, setShowPayModal] = useState(false);
  const [correctingPayment, setCorrectingPayment] = useState<Payment | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [documents, setDocuments] = useState<StudentDocument[] | undefined>(undefined);
  const [attendanceStats, setAttendanceStats] = useState<AttendanceStats | null | undefined>(
    undefined
  );

  async function loadDocuments() {
    if (!id) return;
    setDocuments(await listStudentDocuments(id));
  }

  useEffect(() => {
    setDocuments(undefined);
  }, [id]);

  useEffect(() => {
    if (tab !== 'documents' || documents !== undefined || !id) return;
    loadDocuments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, documents, id]);

  async function handleAdvanceStage(stage: AbroadStage, note: string) {
    if (!id || !user) return;
    await advanceAbroadStage(id, stage, note, user.displayName || user.email || 'Staff');
    await reload();
  }

  useEffect(() => {
    setAttendanceStats(undefined);
  }, [id]);

  useEffect(() => {
    if (tab !== 'attendance' || !student || attendanceStats !== undefined) return;
    if (!student.batchId) {
      setAttendanceStats(null);
      return;
    }
    listAttendanceForBatch(student.batchId).then((days) => {
      let present = 0;
      let absent = 0;
      for (const d of days) {
        const mark = d.records[student.id];
        if (mark === 'P') present += 1;
        else if (mark === 'A') absent += 1;
      }
      const total = present + absent;
      setAttendanceStats({
        present,
        absent,
        percentage: total ? Math.round((present / total) * 100) : 0,
        recent: days.slice(0, 10),
      });
    });
  }, [tab, student, attendanceStats]);

  async function reload() {
    if (!id) return;
    const [s, p] = await Promise.all([getStudent(id), listPaymentsForStudent(id)]);
    setStudent(s);
    setPayments(p);
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function handleCollected() {
    setShowPayModal(false);
    reload();
  }

  if (student === undefined) {
    return <div className="p-8 text-center text-sm text-muted">Loading…</div>;
  }
  if (student === null) {
    return (
      <div className="rounded-card border border-line bg-surface p-8 text-center shadow-card">
        <div className="font-display text-xl font-semibold">Student not found</div>
        <button
          type="button"
          onClick={() => navigate('/students')}
          className="mt-4 h-10 rounded-card border border-line px-4 text-sm font-semibold text-brand-2"
        >
          ← Back to students
        </button>
      </div>
    );
  }

  const tabs: Array<{ key: TabKey; label: string; show: boolean }> = [
    { key: 'overview', label: 'Overview', show: true },
    { key: 'fees', label: 'Fees', show: true },
    { key: 'attendance', label: 'Attendance', show: true },
    { key: 'abroad', label: 'Study abroad', show: student.program === 'study_abroad' },
    { key: 'documents', label: 'Documents', show: true },
  ];

  const nextInstallment = student.installments.find((i) => !i.paid) ?? null;

  return (
    <div className="flex flex-col gap-4" data-screen-label="Student profile">
      <button
        type="button"
        onClick={() => navigate(student.status === 'registered' ? '/students' : '/enquiries')}
        className="self-start border-0 bg-transparent p-0 text-sm font-semibold text-brand-2"
      >
        ← All students
      </button>

      <div className="flex flex-wrap items-start gap-6 rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
        <div className="min-w-[260px] flex-1">
          <h1 className="m-0 font-display text-2xl font-bold tracking-tight">{student.name}</h1>
          <div className="my-3 flex flex-wrap gap-2">
            <span className="rounded-xl border border-line bg-tint px-2.5 py-1 text-xs font-semibold text-brand">
              {PROGRAM_LABEL[student.program]}
            </span>
            {student.batchName && (
              <span className="rounded-xl border border-line bg-tint px-2.5 py-1 text-xs font-semibold text-brand">
                {student.batchName}
              </span>
            )}
            <span className="rounded-xl border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
              {student.counsellorName}
            </span>
            <StatusPill status={student.status} />
          </div>
          <div className="flex flex-wrap gap-5 text-sm">
            <div>
              <div className="text-xs text-muted">Student</div>
              <div className="font-mono font-medium">{student.contact}</div>
            </div>
            <div>
              <div className="text-xs text-muted">Parent</div>
              <div className="font-mono font-medium">{student.parentContact || '—'}</div>
            </div>
            <div>
              <div className="text-xs text-muted">City / state</div>
              <div>{[student.city, student.state].filter(Boolean).join(', ') || '—'}</div>
            </div>
            <div>
              <div className="text-xs text-muted">Joined</div>
              <div className="font-mono font-medium">{formatDate(student.enrollmentDate)}</div>
            </div>
          </div>
        </div>

        <div className="grid min-w-[300px] grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2.5">
          <StatCard label="Total fee" value={formatCurrency(student.totalFee)} />
          <StatCard
            label="Total paid"
            value={formatCurrency(student.paidAmount)}
            tone="success"
          />
          <StatCard
            label="Balance due"
            value={formatCurrency(student.pendingAmount)}
            tone="warning"
          />
          <StatCard
            label="Next due"
            value={nextInstallment ? formatCurrency(nextInstallment.amount) : '—'}
            sub={nextInstallment ? formatDate(nextInstallment.dueDate) : undefined}
            tone="brand"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1 overflow-x-auto rounded-card border border-line bg-surface px-2 shadow-card backdrop-blur-glass">
        {tabs
          .filter((t) => t.show)
          .map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`whitespace-nowrap px-3.5 py-3 text-sm font-semibold ${
                tab === t.key ? 'border-b-2 border-brand text-brand' : 'text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
          <Card title="Student details" accent="#123B66">
            <Row label="Email" value={student.email ?? '—'} />
            <Row label="Qualification" value={student.qualification || '—'} />
            <Row label="Program" value={PROGRAM_LABEL[student.program]} />
            <Row label="Batch" value={student.batchName ?? '—'} />
            {student.program === 'study_abroad' && (
              <Row label="Countries" value={student.countries.join(', ') || '—'} />
            )}
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="mt-2 h-[42px] w-full rounded-card border border-line bg-tint text-sm font-semibold text-brand hover:brightness-105"
            >
              Edit details
            </button>
            {role === 'director' && (
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="h-[42px] w-full rounded-card border border-accent bg-transparent text-sm font-semibold text-accent hover:bg-[rgba(239,91,52,0.08)]"
              >
                Delete student
              </button>
            )}
          </Card>
          <Card title="Fee position" accent="#F5B301">
            <Row label="Total fee" value={formatCurrency(student.totalFee)} mono />
            <Row label="Received" value={formatCurrency(student.paidAmount)} mono tone="success" />
            <Row label="Balance" value={formatCurrency(student.pendingAmount)} mono />
            <button
              type="button"
              onClick={() => setShowPayModal(true)}
              className="mt-4 h-[42px] w-full rounded-card border-0 bg-brand text-sm font-semibold text-white hover:bg-brand-2"
            >
              Collect payment
            </button>
          </Card>
        </div>
      )}

      {tab === 'fees' && (
        <div className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-brand bg-surface shadow-card backdrop-blur-glass">
            <div className="flex items-center justify-between gap-3 border-b border-line-2 p-4">
              <h2 className="m-0 font-display text-xl font-semibold tracking-tight">
                Payment ledger
              </h2>
              <button
                type="button"
                onClick={() => setShowPayModal(true)}
                className="h-10 rounded-card border-0 bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-2"
              >
                Collect payment
              </button>
            </div>
            {payments.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-muted">
                No payments collected yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] border-collapse text-sm">
                  <thead>
                    <tr>
                      {['Date', 'Receipt', 'Amount', 'Mode', 'GST', 'Invoice no', 'Collected by', ''].map(
                        (h, i) => (
                          <th
                            key={h + i}
                            className={`h-10 bg-head px-4 text-xs font-medium uppercase tracking-wide text-white ${i === 2 || i === 7 ? 'text-right' : 'text-left'}`}
                          >
                            {h}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr
                        key={p.id}
                        className={`border-b border-line-2 last:border-0 ${p.cancelled ? 'opacity-50' : ''}`}
                      >
                        <td className="px-4 py-2 font-mono">{formatDate(p.paidOn)}</td>
                        <td className="px-4 py-2 font-mono">{p.receiptNo}</td>
                        <td className="px-4 py-2 text-right font-mono">
                          {formatCurrency(p.total)}
                        </td>
                        <td className="px-4 py-2">{PAYMENT_MODE_LABEL[p.mode]}</td>
                        <td className="px-4 py-2 font-mono">
                          {p.gstApplied ? `${p.gstRate}%` : '—'}
                        </td>
                        <td className="px-4 py-2 font-mono">{p.invoiceNo ?? '—'}</td>
                        <td className="px-4 py-2 text-muted">{p.collectedByName}</td>
                        <td className="px-4 py-2 text-right">
                          {p.cancelled ? (
                            <StatusPill status="dropped" />
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              <DocumentDownloadButtons payment={p} />
                              {role === 'director' && (
                                <button
                                  type="button"
                                  onClick={() => setCorrectingPayment(p)}
                                  className="h-8 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-muted hover:bg-tint"
                                >
                                  Correct
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-gold bg-surface shadow-card backdrop-blur-glass">
            <div className="border-b border-line-2 p-4">
              <h2 className="m-0 font-display text-xl font-semibold tracking-tight">
                Installment schedule
              </h2>
            </div>
            {student.installments.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-muted">
                {student.feeMode === 'installment'
                  ? 'No installments were added for this student.'
                  : 'This student is on a one-time fee — no schedule to show.'}
              </div>
            ) : (
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    {['Installment', 'Due', 'Amount', 'Status'].map((h, i) => (
                      <th
                        key={h}
                        className={`h-10 bg-head px-4 text-xs font-medium uppercase tracking-wide text-white ${i === 2 ? 'text-right' : 'text-left'}`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {student.installments.map((inst, idx) => (
                    <tr key={idx} className="border-b border-line-2 last:border-0">
                      <td className="px-4 py-2">Installment {idx + 1}</td>
                      <td className="px-4 py-2 font-mono">{formatDate(inst.dueDate)}</td>
                      <td className="px-4 py-2 text-right font-mono">
                        {formatCurrency(inst.amount)}
                      </td>
                      <td className="px-4 py-2">
                        <StatusPill status={inst.paid ? 'registered' : 'enquiry'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'attendance' &&
        (!student.batchId ? (
          <PhasePlaceholder text="This student isn't assigned to a batch yet — attendance is tracked per batch." />
        ) : attendanceStats === undefined ? (
          <div className="p-8 text-center text-sm text-muted">Loading…</div>
        ) : (
          <div className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
            <div className="font-display text-xl font-semibold tracking-tight">
              Attendance — {student.batchName}
            </div>
            <div className="mt-4 flex flex-wrap gap-6">
              <div>
                <div className="text-xs uppercase tracking-wide text-muted">Present</div>
                <div className="mt-1 font-mono text-2xl font-medium text-success">
                  {attendanceStats!.present}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wide text-muted">Absent</div>
                <div className="mt-1 font-mono text-2xl font-medium text-accent">
                  {attendanceStats!.absent}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wide text-muted">Percentage</div>
                <div className="mt-1 font-mono text-2xl font-medium">
                  {attendanceStats!.percentage}%
                </div>
              </div>
            </div>

            {attendanceStats!.recent.length === 0 ? (
              <p className="m-0 mt-4 text-sm text-muted">
                No sessions have been marked for this batch yet.
              </p>
            ) : (
              <div className="mt-5 flex flex-col gap-1.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Recent sessions
                </div>
                {attendanceStats!.recent.map((d) => {
                  const mark = d.records[student.id];
                  return (
                    <div
                      key={d.id}
                      className="flex items-center justify-between border-b border-line-2 py-1.5 text-sm last:border-0"
                    >
                      <span className="font-mono">{formatDate(d.date)}</span>
                      <span
                        className={
                          mark === 'P'
                            ? 'font-semibold text-success'
                            : mark === 'A'
                              ? 'font-semibold text-accent'
                              : 'text-muted'
                        }
                      >
                        {mark ?? '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      {tab === 'abroad' && (
        <div className="flex flex-col gap-4">
          <div className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-display text-xl font-semibold tracking-tight">
                  Study abroad file
                </div>
                <p className="m-0 mt-1.5 text-sm text-muted">
                  {student.countries.join(', ') || 'No countries selected yet.'}
                </p>
              </div>
              {student.portalUid ? (
                <span className="rounded-lg border border-[rgba(30,122,84,0.28)] bg-[rgba(30,122,84,0.10)] px-2.5 py-1.5 text-xs font-semibold text-success">
                  Portal login: {student.portalEmail}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowLoginModal(true)}
                  className="h-10 rounded-card border-0 bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-2"
                >
                  Create student login
                </button>
              )}
            </div>
          </div>

          <div className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
            <AbroadStageTracker
              stage={student.abroadStage}
              notes={student.abroadNotes}
              editable
              onAdvance={handleAdvanceStage}
            />
          </div>
        </div>
      )}
      {tab === 'documents' && (
        <div className="flex flex-col gap-4">
          <DocumentUploader studentId={student.id} onUploaded={loadDocuments} />
          <div className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
            {documents === undefined ? (
              <div className="py-4 text-center text-sm text-muted">Loading…</div>
            ) : (
              <DocumentList
                studentId={student.id}
                documents={documents}
                canManage
                onChanged={loadDocuments}
              />
            )}
          </div>
        </div>
      )}

      {showLoginModal && (
        <CreateStudentLoginModal
          student={student}
          onClose={() => setShowLoginModal(false)}
          onSaved={() => {
            setShowLoginModal(false);
            reload();
          }}
        />
      )}

      {showPayModal && (
        <CollectPaymentModal
          student={student}
          onClose={() => setShowPayModal(false)}
          onCollected={handleCollected}
        />
      )}

      {correctingPayment && (
        <CollectPaymentModal
          student={student}
          correcting={correctingPayment}
          onClose={() => setCorrectingPayment(null)}
          onCollected={() => {
            setCorrectingPayment(null);
            reload();
          }}
        />
      )}

      {showEditModal && (
        <EditStudentModal
          student={student}
          onClose={() => setShowEditModal(false)}
          onSaved={() => {
            setShowEditModal(false);
            reload();
          }}
        />
      )}

      {showDeleteModal && (
        <DeleteStudentModal
          student={student}
          onClose={() => setShowDeleteModal(false)}
          onDeleted={() => navigate('/students')}
        />
      )}
    </div>
  );
}

function PhasePlaceholder({ text }: { text: string }) {
  return (
    <div className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-8 text-center shadow-card backdrop-blur-glass">
      <p className="m-0 text-sm text-muted">{text}</p>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'success' | 'warning' | 'brand';
}) {
  const toneClass =
    tone === 'success'
      ? 'bg-[rgba(30,122,84,0.10)] border-[rgba(30,122,84,0.28)] text-success'
      : tone === 'warning'
        ? 'bg-[rgba(245,179,1,0.12)] border-[rgba(245,179,1,0.35)] text-[#8A6300]'
        : tone === 'brand'
          ? 'bg-[rgba(27,90,158,0.10)] border-[rgba(27,90,158,0.26)] text-brand-2'
          : 'bg-surface-2 border-line text-ink';
  return (
    <div className={`rounded-2xl border px-4 py-3.5 ${toneClass}`}>
      <div className="text-[11px] font-bold uppercase tracking-wide opacity-90">{label}</div>
      <div className="mt-1 font-mono text-xl font-medium">{value}</div>
      {sub && <div className="mt-0.5 font-mono text-xs opacity-80">{sub}</div>}
    </div>
  );
}

function Card({
  title,
  accent,
  children,
}: {
  title: string;
  accent: string;
  children: ReactNode;
}) {
  return (
    <div
      className="rounded-card border border-line bg-surface p-[18px] shadow-card backdrop-blur-glass"
      style={{ borderBottomWidth: 3, borderBottomColor: accent }}
    >
      <div className="mb-3 font-display text-xl font-semibold tracking-tight">{title}</div>
      <div className="flex flex-col gap-2.5 text-sm">{children}</div>
    </div>
  );
}

function Row({
  label,
  value,
  mono,
  tone,
}: {
  label: string;
  value: string;
  mono?: boolean;
  tone?: 'success';
}) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted">{label}</span>
      <span
        className={`${mono ? 'font-mono font-medium' : ''} ${tone === 'success' ? 'text-success' : ''}`}
      >
        {value}
      </span>
    </div>
  );
}

import { useEffect, useState } from 'react';
import type { AttendanceMark, Batch, Student } from '@ela/shared';
import { useAuth } from '../context/AuthContext';
import { listBatches } from '../lib/batches';
import { listStudentsInBatch } from '../lib/students';
import { getAttendanceDay, saveAttendanceDay } from '../lib/attendance';
import { todayISO } from '../lib/format';
import { BatchModal } from '../components/BatchModal';
import { DeleteBatchModal } from '../components/DeleteBatchModal';
import { Chip } from '../components/Chip';

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const chars = parts.length >= 2 ? [parts[0][0], parts[1][0]] : [name.slice(0, 2)];
  return chars.join('').toUpperCase();
}

export function Attendance() {
  const { user } = useAuth();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [date, setDate] = useState(todayISO());
  const [roster, setRoster] = useState<Student[]>([]);
  const [marks, setMarks] = useState<Record<string, AttendanceMark>>({});
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showNewBatch, setShowNewBatch] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [deletingBatch, setDeletingBatch] = useState<Batch | null>(null);

  async function loadBatches() {
    const list = await listBatches({ activeOnly: true });
    setBatches(list);
    if (!batchId && list.length > 0) setBatchId(list[0].id);
    if (batchId && !list.some((b) => b.id === batchId)) {
      setBatchId(list.length > 0 ? list[0].id : null);
    }
  }

  useEffect(() => {
    loadBatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!batchId) {
      setRoster([]);
      setMarks({});
      return;
    }
    setLoadingRoster(true);
    setSavedAt(null);
    Promise.all([listStudentsInBatch(batchId), getAttendanceDay(date, batchId)]).then(
      ([students, existing]) => {
        setRoster(students);
        const next: Record<string, AttendanceMark> = {};
        for (const s of students) {
          next[s.id] = existing?.records[s.id] ?? 'A';
        }
        setMarks(next);
        if (existing) setSavedAt(existing.updatedAt);
        setLoadingRoster(false);
      }
    );
  }, [batchId, date]);

  const batch = batches.find((b) => b.id === batchId) ?? null;
  const presentCount = Object.values(marks).filter((m) => m === 'P').length;

  function markAllPresent() {
    const next: Record<string, AttendanceMark> = {};
    for (const s of roster) next[s.id] = 'P';
    setMarks(next);
  }

  function toggle(studentId: string, mark: AttendanceMark) {
    setMarks((m) => ({ ...m, [studentId]: mark }));
  }

  async function handleSave() {
    if (!batch || !user) return;
    setSaving(true);
    try {
      await saveAttendanceDay({
        date,
        batchId: batch.id,
        batchName: batch.name,
        records: marks,
        markedBy: user.uid,
        markedByName: user.displayName || user.email || 'Staff',
      });
      setSavedAt(new Date().toISOString());
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-[18px]" data-screen-label="Attendance">
      <div>
        <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Attendance</h1>
        <p className="m-0 mt-1.5 text-sm text-muted">
          Pick the batch and the day, then mark everyone present and flip the absentees.
        </p>
      </div>

      <div className="flex flex-col gap-3.5 rounded-card border border-line bg-surface p-4 shadow-card backdrop-blur-glass">
        <div>
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Batch</div>
          <div className="flex flex-wrap items-center gap-2">
            {batches.map((b) => (
              <Chip key={b.id} active={batchId === b.id} onClick={() => setBatchId(b.id)}>
                {b.name}
              </Chip>
            ))}
            {batches.length === 0 && (
              <span className="text-sm text-muted">No active batches yet.</span>
            )}
            <button
              type="button"
              onClick={() => setShowNewBatch(true)}
              className="h-9 rounded-pill border border-field-line bg-surface px-3.5 text-sm font-semibold text-brand hover:bg-tint"
            >
              ＋ New batch
            </button>
            {batch && (
              <button
                type="button"
                onClick={() => setEditingBatch(batch)}
                className="h-9 rounded-pill border border-line bg-transparent px-3.5 text-sm font-semibold text-muted hover:bg-tint"
              >
                Edit batch
              </button>
            )}
            {batch && (
              <button
                type="button"
                onClick={() => setDeletingBatch(batch)}
                className="h-9 rounded-pill border border-accent bg-transparent px-3.5 text-sm font-semibold text-accent hover:bg-[rgba(239,91,52,0.08)]"
              >
                Delete batch
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-[42px] rounded-card border border-field-line px-3 font-mono text-[15px]"
            />
          </label>
          <button
            type="button"
            onClick={markAllPresent}
            disabled={roster.length === 0}
            className="h-[42px] rounded-card border border-success bg-surface px-4 text-sm font-semibold text-success hover:bg-[rgba(30,122,84,0.08)] disabled:opacity-50"
          >
            Mark all present
          </button>
          <div className="ml-auto font-mono text-sm font-medium text-brand">
            {presentCount} of {roster.length} present
          </div>
        </div>
        {savedAt && (
          <div className="text-xs text-success">Saved · last updated {new Date(savedAt).toLocaleString()}</div>
        )}
      </div>

      <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-brand bg-surface shadow-card backdrop-blur-glass">
        <div className="flex h-10 items-center bg-head px-4 text-xs font-medium uppercase tracking-wide text-white">
          <span className="flex-1">Student</span>
          <span>Present / Absent</span>
        </div>

        {loadingRoster ? (
          <div className="px-5 py-8 text-center text-sm text-muted">Loading…</div>
        ) : roster.length === 0 ? (
          <div className="px-5 py-11 text-center">
            <div className="font-display text-xl font-semibold tracking-tight">
              No students in this batch yet
            </div>
            <p className="m-0 mt-2 text-sm text-muted">
              Register a student into the batch to start marking.
            </p>
          </div>
        ) : (
          roster.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-3 border-b border-line-2 px-4 py-2.5 last:border-0"
            >
              <div className="grid h-[34px] w-[34px] flex-none place-items-center rounded-card bg-tint text-xs font-semibold text-brand">
                {initialsOf(s.name)}
              </div>
              <div className="min-w-0 flex-1 text-[15px] font-medium">{s.name}</div>
              <div className="flex w-[148px] gap-2">
                <button
                  type="button"
                  onClick={() => toggle(s.id, 'P')}
                  className={`h-9 flex-1 rounded-card border text-sm font-semibold ${
                    marks[s.id] === 'P'
                      ? 'border-success bg-success text-white'
                      : 'border-field-line bg-surface text-muted hover:bg-tint'
                  }`}
                >
                  P
                </button>
                <button
                  type="button"
                  onClick={() => toggle(s.id, 'A')}
                  className={`h-9 flex-1 rounded-card border text-sm font-semibold ${
                    marks[s.id] === 'A'
                      ? 'border-accent bg-accent text-white'
                      : 'border-field-line bg-surface text-muted hover:bg-tint'
                  }`}
                >
                  A
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface p-3.5 shadow-card backdrop-blur-glass">
        <div className="font-mono text-sm font-medium text-muted">
          {presentCount} of {roster.length} present
        </div>
        <button
          type="button"
          disabled={saving || roster.length === 0}
          onClick={handleSave}
          className="ml-auto h-[46px] rounded-card border-0 bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-2 disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save attendance'}
        </button>
      </div>

      {showNewBatch && (
        <BatchModal
          batch={null}
          onClose={() => setShowNewBatch(false)}
          onSaved={() => {
            setShowNewBatch(false);
            loadBatches();
          }}
        />
      )}
      {editingBatch && (
        <BatchModal
          batch={editingBatch}
          onClose={() => setEditingBatch(null)}
          onSaved={() => {
            setEditingBatch(null);
            loadBatches();
          }}
        />
      )}

      {deletingBatch && (
        <DeleteBatchModal
          batch={deletingBatch}
          onClose={() => setDeletingBatch(null)}
          onDeleted={() => {
            setDeletingBatch(null);
            setBatchId(null);
            loadBatches();
          }}
        />
      )}
    </div>
  );
}

import { useState } from 'react';
import { ABROAD_STAGE_LABEL, ABROAD_STAGES, type AbroadStage, type Student } from '@ela/shared';
import { formatDate } from '../lib/format';

export function AbroadStageTracker({
  stage,
  notes,
  editable,
  onAdvance,
}: {
  stage: AbroadStage | null;
  notes: Student['abroadNotes'];
  editable: boolean;
  onAdvance?: (stage: AbroadStage, note: string) => Promise<void>;
}) {
  const currentIndex = stage ? ABROAD_STAGES.indexOf(stage) : -1;
  const [nextStage, setNextStage] = useState<AbroadStage>(
    ABROAD_STAGES[Math.min(currentIndex + 1, ABROAD_STAGES.length - 1)] ?? ABROAD_STAGES[0]
  );
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!onAdvance) return;
    setSaving(true);
    try {
      await onAdvance(nextStage, note);
      setNote('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        {ABROAD_STAGES.map((s, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          return (
            <div
              key={s}
              className={`flex min-w-[110px] flex-1 flex-col gap-1.5 rounded-card border px-3 py-2.5 ${
                active
                  ? 'border-brand bg-tint'
                  : done
                    ? 'border-success bg-[rgba(30,122,84,0.08)]'
                    : 'border-line bg-surface-2'
              }`}
            >
              <div
                className={`text-lg ${active ? 'text-brand' : done ? 'text-success' : 'text-muted'}`}
              >
                {done ? '✓' : active ? '●' : '○'}
              </div>
              <div
                className={`text-xs font-semibold ${active ? 'text-brand' : done ? 'text-success' : 'text-muted'}`}
              >
                {ABROAD_STAGE_LABEL[s]}
              </div>
            </div>
          );
        })}
      </div>

      {editable && onAdvance && (
        <div className="flex flex-col gap-3 rounded-card border border-line bg-surface-2 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">
            Update stage
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-muted">Stage</span>
              <select
                value={nextStage}
                onChange={(e) => setNextStage(e.target.value as AbroadStage)}
                className="h-10 rounded-card border border-field-line bg-surface px-2.5 text-sm"
              >
                {ABROAD_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {ABROAD_STAGE_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note (optional) — e.g. IELTS booked for 14 Sept"
              className="h-10 min-w-[220px] flex-1 rounded-card border border-field-line bg-surface px-3 text-sm"
            />
            <button
              type="button"
              disabled={saving}
              onClick={submit}
              className="h-10 rounded-card border-0 bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-2 disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Update'}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted">
          Stage history
        </div>
        {notes.length === 0 ? (
          <p className="m-0 text-sm text-muted">No stage notes yet.</p>
        ) : (
          [...notes]
            .reverse()
            .map((n, i) => (
              <div key={i} className="rounded-card border border-line-2 px-3.5 py-2.5 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold text-brand">
                    {ABROAD_STAGE_LABEL[n.stage as AbroadStage] ?? n.stage}
                  </span>
                  <span className="font-mono text-xs text-muted">{formatDate(n.date)}</span>
                </div>
                {n.note && <p className="m-0 mt-1 text-ink">{n.note}</p>}
                <div className="mt-1 text-xs text-muted">by {n.by}</div>
              </div>
            ))
        )}
      </div>
    </div>
  );
}

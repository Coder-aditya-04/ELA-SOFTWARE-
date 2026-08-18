import { useState } from 'react';
import type { Batch, BatchDraft, Mode, Program } from '@ela/shared';
import { createBatch, setBatchActive, updateBatch } from '../lib/batches';
import { Chip } from './Chip';

const PROGRAM_OPTIONS: Array<{ value: Extract<Program, 'english_speaking' | 'ielts'>; label: string }> = [
  { value: 'english_speaking', label: 'English Speaking' },
  { value: 'ielts', label: 'IELTS' },
];

export function BatchModal({
  batch,
  onClose,
  onSaved,
}: {
  batch: Batch | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(batch?.name ?? '');
  const [program, setProgram] = useState<Extract<Program, 'english_speaking' | 'ielts'>>(
    batch?.program ?? 'english_speaking'
  );
  const [mode, setMode] = useState<Mode | null>(batch?.mode ?? null);
  const [timing, setTiming] = useState(batch?.timing ?? '');
  const [faculty, setFaculty] = useState(batch?.faculty ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [togglingActive, setTogglingActive] = useState(false);

  async function toggleActive() {
    if (!batch) return;
    setTogglingActive(true);
    try {
      await setBatchActive(batch.id, !batch.active);
      onSaved();
    } finally {
      setTogglingActive(false);
    }
  }

  async function submit() {
    if (!name.trim()) {
      setError('Batch name is required');
      return;
    }
    if (program === 'english_speaking' && !mode) {
      setError('Pick a mode');
      return;
    }
    setError(null);
    setSaving(true);
    const draft: BatchDraft = { name, program, mode, timing, faculty };
    try {
      if (batch) {
        await updateBatch(batch.id, draft);
      } else {
        await createBatch(draft);
      }
      onSaved();
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Could not save batch');
    } finally {
      setSaving(false);
    }
  }

  const fieldLabel = 'text-xs font-medium uppercase tracking-wide text-muted';
  const fieldInput = 'h-11 rounded-card border border-field-line px-3 text-[15px]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(6,16,32,0.62)] p-5 backdrop-blur-md">
      <div className="animate-riseIn w-full max-w-[440px] rounded-card border-b-[3px] border-b-brand bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line-2 p-5">
          <div className="font-display text-xl font-semibold tracking-tight">
            {batch ? 'Edit batch' : 'New batch'}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-[34px] w-[34px] rounded-card border-0 bg-tint text-lg text-muted"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-3.5 p-5">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Batch name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ES Morning Batch A"
              className={fieldInput}
            />
          </label>

          <div>
            <div className={`${fieldLabel} mb-2`}>Program</div>
            <div className="flex gap-2">
              {PROGRAM_OPTIONS.map((p) => (
                <Chip key={p.value} active={program === p.value} onClick={() => setProgram(p.value)}>
                  {p.label}
                </Chip>
              ))}
            </div>
          </div>

          {program === 'english_speaking' && (
            <div>
              <div className={`${fieldLabel} mb-2`}>Mode</div>
              <div className="flex gap-2">
                {(['online', 'offline'] as Mode[]).map((m) => (
                  <Chip key={m} active={mode === m} onClick={() => setMode(m)}>
                    {m === 'online' ? 'Online' : 'Offline'}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Timing</span>
            <input
              value={timing}
              onChange={(e) => setTiming(e.target.value)}
              placeholder="7:00 AM - 8:30 AM"
              className={fieldInput}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Faculty</span>
            <input
              value={faculty}
              onChange={(e) => setFaculty(e.target.value)}
              placeholder="Shweta More"
              className={fieldInput}
            />
          </label>

          {error && (
            <div className="rounded-card border border-accent border-l-[3px] bg-[rgba(239,91,52,0.10)] px-3.5 py-3 text-sm">
              ⚠️ {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-line-2 p-5">
          {batch && (
            <button
              type="button"
              disabled={togglingActive}
              onClick={toggleActive}
              className={`mr-auto h-11 rounded-card border px-3.5 text-sm font-semibold disabled:opacity-60 ${
                batch.active
                  ? 'border-[#F1C4B6] text-[#C03A16] hover:bg-[rgba(239,91,52,0.08)]'
                  : 'border-line text-brand-2 hover:bg-tint'
              }`}
            >
              {togglingActive ? '…' : batch.active ? 'Deactivate' : 'Reactivate'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-11 border-0 bg-transparent px-4 text-sm text-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={submit}
            className="h-11 rounded-card border-0 bg-brand px-[18px] text-sm font-semibold text-white hover:bg-brand-2 disabled:opacity-60"
          >
            {saving ? 'Saving…' : batch ? 'Save changes' : 'Create batch'}
          </button>
        </div>
      </div>
    </div>
  );
}

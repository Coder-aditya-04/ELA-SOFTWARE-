import { useState } from 'react';
import type { Student } from '@ela/shared';
import { deleteStudent } from '../lib/students';

export function DeleteStudentModal({
  student,
  onClose,
  onDeleted,
}: {
  student: Student;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canDelete = confirmText.trim() === student.name;

  async function submit() {
    if (!canDelete) return;
    setError(null);
    setDeleting(true);
    try {
      await deleteStudent(student.id);
      onDeleted();
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Could not delete this student');
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(6,16,32,0.62)] p-5 backdrop-blur-md">
      <div className="animate-riseIn w-full max-w-[460px] rounded-card border-b-[3px] border-b-accent bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line-2 p-5">
          <div className="font-display text-xl font-semibold tracking-tight text-accent">
            Delete student
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-[34px] w-[34px] rounded-card border-0 bg-tint text-lg text-muted"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <p className="m-0 text-sm leading-relaxed">
            This permanently deletes <b>{student.name}</b>'s profile and any documents they've
            uploaded. This cannot be undone.
          </p>
          <p className="m-0 text-sm leading-relaxed text-muted">
            Any payments they've made will be <b>cancelled</b> first, so their money stops
            counting in Collected/Reports — but receipt and invoice numbers are never deleted or
            reused, so the record stays traceable.
          </p>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              Type <span className="font-mono text-ink">{student.name}</span> to confirm
            </span>
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              className="h-11 rounded-card border border-field-line px-3 text-[15px]"
              autoFocus
            />
          </label>

          {error && (
            <div className="rounded-card border border-accent border-l-[3px] bg-[rgba(239,91,52,0.10)] px-3.5 py-3 text-sm">
              ⚠️ {error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-line-2 p-5">
          <button
            type="button"
            onClick={onClose}
            className="h-11 border-0 bg-transparent px-4 text-sm text-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canDelete || deleting}
            onClick={submit}
            className="h-11 rounded-card border-0 bg-accent px-[18px] text-sm font-semibold text-white hover:brightness-105 disabled:opacity-50"
          >
            {deleting ? 'Deleting…' : 'Delete permanently'}
          </button>
        </div>
      </div>
    </div>
  );
}

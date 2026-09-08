import { useState } from 'react';
import type { Batch } from '@ela/shared';
import { deleteBatch } from '../lib/batches';

export function DeleteBatchModal({
  batch,
  onClose,
  onDeleted,
}: {
  batch: Batch;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setDeleting(true);
    try {
      await deleteBatch(batch.id);
      onDeleted();
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Could not delete this batch');
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(6,16,32,0.62)] p-5 backdrop-blur-md">
      <div className="animate-riseIn w-full max-w-[420px] rounded-card border-b-[3px] border-b-accent bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line-2 p-5">
          <div className="font-display text-xl font-semibold tracking-tight text-accent">
            Delete batch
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
            Delete <b>{batch.name}</b>? It'll stop showing up when assigning students or marking
            attendance. Past attendance already saved for this batch is unaffected.
          </p>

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
            disabled={deleting}
            onClick={submit}
            className="h-11 rounded-card border-0 bg-accent px-[18px] text-sm font-semibold text-white hover:brightness-105 disabled:opacity-50"
          >
            {deleting ? 'Deleting…' : 'Delete batch'}
          </button>
        </div>
      </div>
    </div>
  );
}

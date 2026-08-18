import { useRef, useState } from 'react';
import type { ZipExportProgress } from '../lib/zipExport';

export function ZipExportButton({
  label,
  emptyLabel,
  disabled,
  run,
}: {
  label: string;
  emptyLabel?: string;
  disabled?: boolean;
  run: (
    onProgress: (p: ZipExportProgress) => void,
    isCancelled: () => boolean
  ) => Promise<boolean>;
}) {
  const [progress, setProgress] = useState<ZipExportProgress | null>(null);
  const cancelledRef = useRef(false);

  async function start() {
    cancelledRef.current = false;
    setProgress({ done: 0, total: 0 });
    await run((p) => setProgress(p), () => cancelledRef.current);
    setProgress(null);
  }

  function cancel() {
    cancelledRef.current = true;
  }

  if (progress) {
    const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
    return (
      <div className="flex h-11 items-center gap-2.5 rounded-card border border-field-line bg-surface px-3.5">
        <div className="h-1.5 w-24 overflow-hidden rounded-pill bg-line">
          <div className="h-full bg-brand transition-[width]" style={{ width: `${pct}%` }} />
        </div>
        <span className="font-mono text-xs text-muted">
          {progress.done}/{progress.total || '…'}
        </span>
        <button
          type="button"
          onClick={cancel}
          className="text-xs font-semibold text-accent hover:underline"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={start}
      className="h-11 rounded-card border border-field-line bg-surface px-4 text-sm font-semibold text-brand hover:bg-tint disabled:opacity-50"
      title={disabled ? emptyLabel : undefined}
    >
      {label}
    </button>
  );
}

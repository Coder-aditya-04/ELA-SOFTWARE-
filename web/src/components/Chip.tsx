import type { ReactNode } from 'react';

export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-9 rounded-pill border px-3.5 text-sm font-semibold transition-colors ${
        active
          ? 'border-brand bg-brand text-white'
          : 'border-field-line bg-surface text-ink hover:bg-tint'
      }`}
    >
      {children}
    </button>
  );
}

const STATUS_STYLE: Record<string, string> = {
  enquiry: 'bg-tint text-brand border-line',
  registered: 'bg-[rgba(30,122,84,0.10)] text-success border-[rgba(30,122,84,0.28)]',
  dropped: 'bg-[rgba(90,107,128,0.12)] text-muted border-line',
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-lg border px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_STYLE[status] ?? STATUS_STYLE.enquiry}`}
    >
      {status}
    </span>
  );
}

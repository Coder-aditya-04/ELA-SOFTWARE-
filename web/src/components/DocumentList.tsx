import { useState } from 'react';
import { STUDENT_DOC_TYPE_LABEL, type StudentDocument } from '@ela/shared';
import { useAuth } from '../context/AuthContext';
import { deleteStudentDocument, getDocumentDownloadUrl, setDocumentVerified } from '../lib/documents';
import { formatDate } from '../lib/format';

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentList({
  studentId,
  documents,
  canManage,
  onChanged,
}: {
  studentId: string;
  documents: StudentDocument[];
  /** staff can verify/delete; a student viewing their own file cannot */
  canManage: boolean;
  onChanged: () => void;
}) {
  const { role } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleDownload(doc: StudentDocument) {
    const url = await getDocumentDownloadUrl(doc.storagePath);
    window.open(url, '_blank', 'noreferrer');
  }

  async function handleVerify(doc: StudentDocument) {
    setBusyId(doc.id);
    try {
      await setDocumentVerified(studentId, doc.id, !doc.verified);
      onChanged();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(doc: StudentDocument) {
    setBusyId(doc.id);
    try {
      await deleteStudentDocument(studentId, doc.id, doc.storagePath);
      onChanged();
    } finally {
      setBusyId(null);
    }
  }

  if (documents.length === 0) {
    return <p className="m-0 text-sm text-muted">No documents uploaded yet.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {documents.map((d) => (
        <div
          key={d.id}
          className="flex flex-wrap items-center gap-3 rounded-card border border-line px-3.5 py-2.5"
        >
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium">{STUDENT_DOC_TYPE_LABEL[d.type]}</div>
            <div className="mt-0.5 text-xs text-muted">
              {formatSize(d.sizeBytes)} · {formatDate(d.uploadedAt.slice(0, 10))} · {d.uploadedByName}
            </div>
          </div>
          <span
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
              d.verified
                ? 'border-[rgba(30,122,84,0.28)] bg-[rgba(30,122,84,0.10)] text-success'
                : 'border-line bg-tint text-muted'
            }`}
          >
            {d.verified ? 'Verified' : 'Pending'}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleDownload(d)}
              className="h-8 rounded-lg border border-field-line bg-surface px-2.5 text-xs font-semibold text-brand hover:bg-tint"
            >
              Download
            </button>
            {canManage && (
              <button
                type="button"
                disabled={busyId === d.id}
                onClick={() => handleVerify(d)}
                className="h-8 rounded-lg border border-field-line bg-surface px-2.5 text-xs font-semibold text-brand hover:bg-tint disabled:opacity-50"
              >
                {d.verified ? 'Mark pending' : 'Mark verified'}
              </button>
            )}
            {canManage && role === 'director' && (
              <button
                type="button"
                disabled={busyId === d.id}
                onClick={() => handleDelete(d)}
                className="h-8 rounded-lg border border-[#F1C4B6] bg-surface px-2.5 text-xs font-semibold text-[#C03A16] disabled:opacity-50"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

import { useRef, useState } from 'react';
import { STUDENT_DOC_TYPE_LABEL, type StudentDocType } from '@ela/shared';
import { useAuth } from '../context/AuthContext';
import { uploadStudentDocument } from '../lib/documents';

const TYPES = Object.keys(STUDENT_DOC_TYPE_LABEL) as StudentDocType[];

export function DocumentUploader({
  studentId,
  onUploaded,
}: {
  studentId: string;
  onUploaded: () => void;
}) {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<StudentDocType>('other');
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function pickFile() {
    inputRef.current?.click();
  }

  function handleFile(file: File) {
    if (!user) return;
    setError(null);
    setProgress(0);
    uploadStudentDocument({
      studentId,
      file,
      type,
      label: STUDENT_DOC_TYPE_LABEL[type],
      uploadedBy: user.uid,
      uploadedByName: user.displayName || user.email || 'Unknown',
      onProgress: setProgress,
      onError: (message) => {
        setError(message);
        setProgress(null);
      },
      onComplete: () => {
        setProgress(null);
        onUploaded();
      },
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 rounded-card border border-line bg-surface-2 p-3.5">
      <select
        value={type}
        onChange={(e) => setType(e.target.value as StudentDocType)}
        className="h-10 rounded-card border border-field-line bg-surface px-2.5 text-sm"
      >
        {TYPES.map((t) => (
          <option key={t} value={t}>
            {STUDENT_DOC_TYPE_LABEL[t]}
          </option>
        ))}
      </select>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />

      {progress === null ? (
        <button
          type="button"
          onClick={pickFile}
          className="h-10 rounded-card border-0 bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-2"
        >
          ⤒ Upload document
        </button>
      ) : (
        <div className="flex h-10 items-center gap-2 rounded-card border border-field-line bg-surface px-3">
          <div className="h-1.5 w-24 overflow-hidden rounded-pill bg-line">
            <div className="h-full bg-brand transition-[width]" style={{ width: `${progress}%` }} />
          </div>
          <span className="font-mono text-xs text-muted">{progress}%</span>
        </div>
      )}

      <span className="text-xs text-muted">PDF, JPEG, or PNG · up to 10 MB</span>

      {error && <span className="text-xs text-accent">⚠️ {error}</span>}
    </div>
  );
}

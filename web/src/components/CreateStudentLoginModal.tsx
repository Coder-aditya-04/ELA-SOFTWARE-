import { useState } from 'react';
import type { Student } from '@ela/shared';
import { createStudentLogin } from '../lib/studentPortal';
import { generateTempPassword } from '../lib/password';

export function CreateStudentLoginModal({
  student,
  onClose,
  onSaved,
}: {
  student: Student;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [email, setEmail] = useState(student.email ?? '');
  const [password] = useState(generateTempPassword);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard permissions can be denied — the password is still visible to copy by hand
    }
  }

  async function submit() {
    if (!email.trim()) {
      setError('Email is required — this is what the student signs in with');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await createStudentLogin({ studentId: student.id, email: email.trim(), tempPassword: password });
      setDone(true);
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Could not create the login');
    } finally {
      setSaving(false);
    }
  }

  const fieldLabel = 'text-xs font-medium uppercase tracking-wide text-muted';
  const fieldInput = 'h-11 rounded-card border border-field-line px-3 text-[15px]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(6,16,32,0.62)] p-5 backdrop-blur-md">
      <div className="animate-riseIn w-full max-w-[460px] rounded-card border-b-[3px] border-b-brand bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line-2 p-5">
          <div className="font-display text-xl font-semibold tracking-tight">
            Create student login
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
          <p className="m-0 text-sm text-muted">
            {student.name} will be able to sign in to check their application stage and upload
            their own documents.
          </p>

          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={done}
              placeholder="student@gmail.com"
              className={`${fieldInput} disabled:opacity-70`}
            />
          </label>

          <div>
            <div className={`${fieldLabel} mb-1.5`}>Temporary password</div>
            <div className="flex gap-2">
              <div className="flex h-11 flex-1 items-center rounded-card border border-field-line bg-surface-2 px-3 font-mono text-[15px]">
                {password}
              </div>
              <button
                type="button"
                onClick={copyPassword}
                className="h-11 rounded-card border border-line bg-tint px-3.5 text-sm font-semibold text-brand"
              >
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="m-0 mt-2.5 text-sm leading-relaxed text-muted">
              Share this with the student directly. They can change it after signing in.
            </p>
          </div>

          {done && (
            <div className="rounded-card border border-success border-l-[3px] bg-[rgba(30,122,84,0.10)] px-3.5 py-3 text-sm">
              ✅ Login created. Share the email and password above with {student.name}.
            </div>
          )}

          {error && (
            <div className="rounded-card border border-accent border-l-[3px] bg-[rgba(239,91,52,0.10)] px-3.5 py-3 text-sm">
              ⚠️ {error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-line-2 p-5">
          <button
            type="button"
            onClick={done ? onSaved : onClose}
            className="h-11 border-0 bg-transparent px-4 text-sm text-muted"
          >
            {done ? 'Close' : 'Cancel'}
          </button>
          {!done && (
            <button
              type="button"
              disabled={saving}
              onClick={submit}
              className="h-11 rounded-card border-0 bg-brand px-[18px] text-sm font-semibold text-white hover:bg-brand-2 disabled:opacity-60"
            >
              {saving ? 'Creating…' : 'Create login'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

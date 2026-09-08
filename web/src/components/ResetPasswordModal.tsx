import { useState } from 'react';
import { resetCounsellorPassword } from '../lib/counsellors';
import { generateTempPassword } from '../lib/password';

export function ResetPasswordModal({
  uid,
  name,
  onClose,
  onDone,
}: {
  uid: string;
  name: string;
  onClose: () => void;
  onDone: () => void;
}) {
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
    setError(null);
    setSaving(true);
    try {
      await resetCounsellorPassword(uid, password);
      setDone(true);
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Could not reset the password');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(6,16,32,0.62)] p-5 backdrop-blur-md">
      <div className="animate-riseIn w-full max-w-[460px] rounded-card border-b-[3px] border-b-brand bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line-2 p-5">
          <div className="font-display text-xl font-semibold tracking-tight">Reset password</div>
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
            This immediately signs {name} out everywhere. She'll need the new password below to
            sign in again.
          </p>

          <div>
            <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">
              New password
            </div>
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
              Share this with {name} directly. She can change it after signing in.
            </p>
          </div>

          {done && (
            <div className="rounded-card border border-success border-l-[3px] bg-[rgba(30,122,84,0.10)] px-3.5 py-3 text-sm">
              ✅ Password reset. Share the new password above with {name}.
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
            onClick={done ? onDone : onClose}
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
              {saving ? 'Resetting…' : 'Reset password'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

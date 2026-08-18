import { useState } from 'react';
import { createCounsellor, generateTempPassword } from '../lib/counsellors';

export function CounsellorModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password] = useState(generateTempPassword);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    if (!name.trim() || !email.trim()) {
      setError('Name and email are required');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await createCounsellor({ name: name.trim(), email: email.trim(), tempPassword: password });
      onSaved();
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Could not create counsellor');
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
          <div className="font-display text-xl font-semibold tracking-tight">Add counsellor</div>
          <button
            type="button"
            onClick={onClose}
            className="h-[34px] w-[34px] rounded-card border-0 bg-tint text-lg text-muted"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className={fieldInput} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@elanashik.in"
              className={fieldInput}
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
              Share this password with the counsellor. She can change it after signing in.
            </p>
          </div>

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
            disabled={saving}
            onClick={submit}
            className="h-11 rounded-card border-0 bg-brand px-[18px] text-sm font-semibold text-white hover:bg-brand-2 disabled:opacity-60"
          >
            {saving ? 'Adding…' : 'Add counsellor'}
          </button>
        </div>
      </div>
    </div>
  );
}

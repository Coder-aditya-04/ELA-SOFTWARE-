import { useEffect, useState } from 'react';
import { INDIAN_STATES, type Batch, type Student } from '@ela/shared';
import { Chip } from './Chip';
import { listBatches } from '../lib/batches';
import { updateStudentDetails } from '../lib/students';

export function EditStudentModal({
  student,
  onClose,
  onSaved,
}: {
  student: Student;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(student.name);
  const [contact, setContact] = useState(student.contact);
  const [parentContact, setParentContact] = useState(student.parentContact);
  const [email, setEmail] = useState(student.email ?? '');
  const [qualification, setQualification] = useState(student.qualification);
  const [city, setCity] = useState(student.city);
  const [state, setState] = useState(student.state);
  const [batchId, setBatchId] = useState<string | null>(student.batchId);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showBatch = true; // every program can join a batch — study-abroad students often need IELTS prep too
  // study-abroad students pick from IELTS batches (no "study_abroad" batches exist on their own)
  const batchProgram = student.program === 'study_abroad' ? 'ielts' : student.program;

  useEffect(() => {
    listBatches({ activeOnly: true, program: batchProgram, mode: student.mode ?? undefined }).then(
      setBatches
    );
  }, [batchProgram, student.mode]);

  async function submit() {
    if (!name.trim() || !contact.trim() || !state) {
      setError('Name, contact, and state are required');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const batch = batches.find((b) => b.id === batchId) ?? null;
      await updateStudentDetails(student.id, {
        name,
        contact,
        parentContact,
        email,
        qualification,
        city,
        state,
        batchId: batch?.id ?? null,
        batchName: batch?.name ?? null,
      });
      onSaved();
    } catch (err) {
      setError((err as { message?: string }).message ?? 'Could not save changes');
    } finally {
      setSaving(false);
    }
  }

  const fieldLabel = 'text-xs font-medium uppercase tracking-wide text-muted';
  const fieldInput = 'h-11 rounded-card border border-field-line px-3 text-[15px]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(6,16,32,0.62)] p-5 backdrop-blur-md">
      <div className="animate-riseIn w-full max-w-[560px] max-h-[86vh] overflow-y-auto rounded-card border-b-[3px] border-b-brand bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line-2 p-5">
          <div className="font-display text-xl font-semibold tracking-tight">Edit details</div>
          <button
            type="button"
            onClick={onClose}
            className="h-[34px] w-[34px] rounded-card border-0 bg-tint text-lg text-muted"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className={fieldInput} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>Contact</span>
              <input value={contact} onChange={(e) => setContact(e.target.value)} className={fieldInput} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>Parent's contact</span>
              <input
                value={parentContact}
                onChange={(e) => setParentContact(e.target.value)}
                className={fieldInput}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>Email</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} className={fieldInput} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>Qualification</span>
              <input
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                className={fieldInput}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>City</span>
              <input value={city} onChange={(e) => setCity(e.target.value)} className={fieldInput} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>State</span>
              <select value={state} onChange={(e) => setState(e.target.value)} className={fieldInput}>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {showBatch && (
            <div>
              <div className={`${fieldLabel} mb-2`}>Batch</div>
              {batches.length === 0 ? (
                <p className="m-0 text-sm text-muted">No active batches for this program/mode yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Chip active={batchId === null} onClick={() => setBatchId(null)}>
                    No batch
                  </Chip>
                  {batches.map((b) => (
                    <Chip key={b.id} active={batchId === b.id} onClick={() => setBatchId(b.id)}>
                      {b.name}
                      {b.timing ? ` · ${b.timing}` : ''}
                    </Chip>
                  ))}
                </div>
              )}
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
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

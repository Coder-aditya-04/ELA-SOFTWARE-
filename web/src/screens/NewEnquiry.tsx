import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  INDIAN_STATES,
  STUDY_ABROAD_COUNTRIES,
  type Batch,
  type FeeMode,
  type Mode,
  type Program,
} from '@ela/shared';
import { useAuth } from '../context/AuthContext';
import { Chip } from '../components/Chip';
import { createStudent } from '../lib/students';
import { listBatches } from '../lib/batches';
import { formatCurrency, todayISO } from '../lib/format';

const schema = z
  .object({
    name: z.string().min(1, 'Required'),
    contact: z
      .string()
      .min(1, 'Required')
      .refine((v) => v.replace(/\D/g, '').length === 10, 'Enter a 10-digit number'),
    parentContact: z.string().optional().default(''),
    email: z.union([z.string().email('Enter a valid email'), z.literal('')]).optional(),
    qualification: z.string().optional().default(''),
    city: z.string().optional().default(''),
    state: z.string().min(1, 'Required — needed for GST'),
    program: z.enum(['english_speaking', 'ielts', 'study_abroad']),
    mode: z.enum(['online', 'offline']).nullable(),
    countries: z.array(z.string()),
    batchId: z.string().nullable(),
    enquiryDate: z.string().min(1, 'Required'),
    enrollmentDate: z.string().optional().default(''),
    totalFee: z.coerce.number().min(0, 'Cannot be negative'),
    feeMode: z.enum(['one_time', 'installment']),
    installments: z.array(z.object({ dueDate: z.string(), amount: z.coerce.number() })),
  })
  .superRefine((val, ctx) => {
    if (val.program === 'english_speaking' && !val.mode) {
      ctx.addIssue({ code: 'custom', path: ['mode'], message: 'Pick a mode' });
    }
    if (val.program === 'study_abroad' && val.countries.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['countries'], message: 'Pick at least one country' });
    }
  });

type FormValues = z.infer<typeof schema>;

const PROGRAM_OPTIONS: Array<{ value: Program; label: string }> = [
  { value: 'english_speaking', label: 'English Speaking' },
  { value: 'ielts', label: 'IELTS' },
  { value: 'study_abroad', label: 'Study Abroad' },
];

export function NewEnquiry() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState<'enquiry' | 'register' | null>(null);
  const [newCountry, setNewCountry] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      contact: '',
      parentContact: '',
      email: '',
      qualification: '',
      city: '',
      state: '',
      program: 'english_speaking',
      mode: null,
      countries: [],
      batchId: null,
      enquiryDate: todayISO(),
      enrollmentDate: '',
      totalFee: 0,
      feeMode: 'one_time',
      installments: [],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'installments' });

  const program = watch('program');
  const mode = watch('mode');
  const countries = watch('countries');
  const batchId = watch('batchId');
  const feeMode = watch('feeMode');
  const totalFee = watch('totalFee');
  const installments = watch('installments');

  const [batches, setBatches] = useState<Batch[]>([]);
  // study-abroad students pick from IELTS batches (no "study_abroad" batches exist on their own)
  const batchProgram = program === 'study_abroad' ? 'ielts' : program;
  useEffect(() => {
    listBatches({
      activeOnly: true,
      program: batchProgram,
      mode: batchProgram === 'english_speaking' ? mode : undefined,
    }).then((list) => {
      setBatches(list);
      if (batchId && !list.some((b) => b.id === batchId)) setValue('batchId', null);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchProgram, mode]);

  const allocated = installments.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
  const unallocated = (Number(totalFee) || 0) - allocated;

  const toggleCountry = (c: string) => {
    setValue(
      'countries',
      countries.includes(c) ? countries.filter((x) => x !== c) : [...countries, c]
    );
  };

  const addCustomCountry = () => {
    const c = newCountry.trim();
    if (c && !countries.includes(c)) setValue('countries', [...countries, c]);
    setNewCountry('');
  };

  async function submit(values: FormValues, register_: boolean) {
    if (!user) return;
    setSaving(register_ ? 'register' : 'enquiry');
    try {
      const selectedBatch = batches.find((b) => b.id === values.batchId) ?? null;
      const id = await createStudent(
        {
          ...values,
          email: values.email ?? '',
          parentContact: values.parentContact ?? '',
          qualification: values.qualification ?? '',
          city: values.city ?? '',
          batchId: selectedBatch?.id ?? null,
          batchName: selectedBatch?.name ?? null,
          enrollmentDate: values.enrollmentDate || todayISO(),
          installments: values.installments.map((i) => ({
            dueDate: i.dueDate,
            amount: i.amount,
            paid: false,
          })),
        },
        register_,
        user.uid,
        user.displayName || user.email || 'Staff'
      );
      navigate(register_ ? `/students/${id}` : '/enquiries');
    } finally {
      setSaving(null);
    }
  }

  const fieldLabel =
    'text-xs font-medium uppercase tracking-wide text-muted';
  const fieldInput =
    'h-11 rounded-card border border-field-line px-3 text-[15px]';

  return (
    <div className="flex max-w-[900px] flex-col gap-[18px]" data-screen-label="New enquiry">
      <div>
        <button
          type="button"
          onClick={() => navigate('/enquiries')}
          className="border-0 bg-transparent p-0 pb-2.5 text-sm font-semibold text-brand-2"
        >
          ← Back to enquiries
        </button>
        <h1 className="m-0 font-display text-3xl font-bold tracking-tight">New enquiry</h1>
        <p className="m-0 mt-1.5 text-sm text-muted">
          Fill what you know now. Fees can be added later.
        </p>
      </div>

      <section className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
        <div className="mb-1 font-display text-xl font-semibold tracking-tight">Student</div>
        <p className="m-0 mb-[18px] text-sm text-muted">Who is sitting across the desk.</p>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Student name</span>
            <input className={fieldInput} placeholder="Full name" {...register('name')} />
            {errors.name && <span className="text-xs text-accent">{errors.name.message}</span>}
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Contact</span>
            <input
              className={`${fieldInput} font-mono`}
              placeholder="98220 11234"
              {...register('contact')}
            />
            {errors.contact && (
              <span className="text-xs text-accent">{errors.contact.message}</span>
            )}
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Parent's contact</span>
            <input
              className={`${fieldInput} font-mono`}
              placeholder="98220 55678"
              {...register('parentContact')}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Email (optional)</span>
            <input className={fieldInput} placeholder="name@gmail.com" {...register('email')} />
            {errors.email && <span className="text-xs text-accent">{errors.email.message}</span>}
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Qualification</span>
            <input
              className={fieldInput}
              placeholder="B.Com, 12th, B.E."
              {...register('qualification')}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>City</span>
            <input className={fieldInput} {...register('city')} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>
              State <span className="text-accent">*</span>{' '}
              <span className="normal-case tracking-normal text-muted">— needed for GST</span>
            </span>
            <select className={`${fieldInput} bg-surface`} {...register('state')}>
              <option value="">Select…</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {errors.state && <span className="text-xs text-accent">{errors.state.message}</span>}
          </label>
        </div>
      </section>

      <section className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
        <div className="mb-1 font-display text-xl font-semibold tracking-tight">Course</div>
        <p className="m-0 mb-[18px] text-sm text-muted">
          Pick the program — the rest opens up as needed.
        </p>
        <div className="flex max-w-[520px] flex-wrap gap-2">
          {PROGRAM_OPTIONS.map((p) => (
            <Chip
              key={p.value}
              active={program === p.value}
              onClick={() => setValue('program', p.value)}
            >
              {p.label}
            </Chip>
          ))}
        </div>

        {program === 'english_speaking' && (
          <div className="mt-[18px]">
            <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
              Mode
            </div>
            <div className="flex max-w-[320px] gap-2">
              {(['online', 'offline'] as Mode[]).map((m) => (
                <Chip key={m} active={mode === m} onClick={() => setValue('mode', m)}>
                  {m === 'online' ? 'Online' : 'Offline'}
                </Chip>
              ))}
            </div>
            {errors.mode && <span className="text-xs text-accent">{errors.mode.message}</span>}
          </div>
        )}

        {program === 'study_abroad' && (
          <div className="mt-[18px]">
            <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
              Countries
            </div>
            <div className="flex flex-wrap gap-2">
              {STUDY_ABROAD_COUNTRIES.map((c) => (
                <Chip key={c} active={countries.includes(c)} onClick={() => toggleCountry(c)}>
                  {c}
                </Chip>
              ))}
              {countries
                .filter((c) => !(STUDY_ABROAD_COUNTRIES as readonly string[]).includes(c))
                .map((c) => (
                  <Chip key={c} active onClick={() => toggleCountry(c)}>
                    {c}
                  </Chip>
                ))}
            </div>
            <div className="mt-3 flex max-w-[380px] gap-2">
              <input
                value={newCountry}
                onChange={(e) => setNewCountry(e.target.value)}
                placeholder="Type another country"
                className="h-10 flex-1 rounded-card border border-field-line px-3 text-sm"
              />
              <button
                type="button"
                onClick={addCustomCountry}
                className="h-10 rounded-card border border-line bg-tint px-3.5 text-sm font-semibold text-brand"
              >
                ＋ Add country
              </button>
            </div>
            {errors.countries && (
              <span className="text-xs text-accent">{errors.countries.message as string}</span>
            )}
          </div>
        )}

        <div className="mt-[18px]">
          <div className={`${fieldLabel} mb-2`}>
            Batch (optional){program === 'study_abroad' ? ' — IELTS prep' : ''}
          </div>
          {batches.length === 0 ? (
            <p className="m-0 text-sm text-muted">
              No active batches for this program{batchProgram === 'english_speaking' && !mode ? ' — pick a mode first' : ''} yet.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Chip active={batchId === null} onClick={() => setValue('batchId', null)}>
                No batch yet
              </Chip>
              {batches.map((b) => (
                <Chip key={b.id} active={batchId === b.id} onClick={() => setValue('batchId', b.id)}>
                  {b.name}
                  {b.timing ? ` · ${b.timing}` : ''}
                </Chip>
              ))}
            </div>
          )}
        </div>

        <div className="mt-[18px] grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Enquiry date</span>
            <input type="date" className={`${fieldInput} font-mono`} {...register('enquiryDate')} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Enrolment date</span>
            <input
              type="date"
              className={`${fieldInput} font-mono`}
              {...register('enrollmentDate')}
            />
          </label>
        </div>
      </section>

      <section className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
        <div className="mb-1 font-display text-xl font-semibold tracking-tight">Fees</div>
        <p className="m-0 mb-[18px] text-sm text-muted">
          Total agreed with the parent, and how they will pay it.
        </p>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] items-end gap-3.5">
          <label className="flex flex-col gap-1.5">
            <span className={fieldLabel}>Total fee</span>
            <input
              inputMode="decimal"
              className={`${fieldInput} font-mono`}
              placeholder="24000"
              {...register('totalFee')}
            />
          </label>
          <div>
            <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">
              Fee mode
            </div>
            <div className="flex gap-2">
              {(['one_time', 'installment'] as FeeMode[]).map((m) => (
                <Chip key={m} active={feeMode === m} onClick={() => setValue('feeMode', m)}>
                  {m === 'one_time' ? 'One time' : 'Installments'}
                </Chip>
              ))}
            </div>
          </div>
        </div>

        {feeMode === 'installment' && (
          <div className="mt-[18px] rounded-card border border-line bg-surface-2 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-medium">Installment schedule</div>
              <div
                className={`text-xs font-semibold ${unallocated === 0 ? 'text-success' : 'text-accent'}`}
              >
                {unallocated === 0
                  ? 'Fully allocated'
                  : unallocated > 0
                    ? `${formatCurrency(unallocated)} unallocated`
                    : `${formatCurrency(-unallocated)} over the total fee`}
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              {fields.map((f, idx) => (
                <div key={f.id} className="flex flex-wrap items-center gap-2.5">
                  <span className="w-[108px] text-sm text-muted">Installment {idx + 1}</span>
                  <input
                    type="date"
                    className="h-10 rounded-card border border-field-line bg-surface px-2.5 font-mono text-sm"
                    {...register(`installments.${idx}.dueDate` as const)}
                  />
                  <input
                    inputMode="decimal"
                    placeholder="Amount"
                    className="h-10 w-[130px] rounded-card border border-field-line bg-surface px-2.5 font-mono text-sm"
                    {...register(`installments.${idx}.amount` as const)}
                  />
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    className="h-10 rounded-card border border-[#F1C4B6] bg-surface px-2.5 text-[13px] text-[#C03A16]"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => append({ dueDate: todayISO(), amount: 0 })}
              className="mt-3 h-10 rounded-card border border-field-line bg-surface px-3.5 text-sm font-semibold text-brand"
            >
              ＋ Add installment
            </button>
          </div>
        )}
      </section>

      <div className="sticky bottom-0 flex flex-wrap gap-2.5 rounded-card border border-line bg-surface p-3.5 shadow-card backdrop-blur-glass">
        <button
          type="button"
          disabled={saving !== null}
          onClick={handleSubmit((v) => submit(v, false))}
          className="h-[46px] rounded-card border border-field-line bg-surface px-[18px] text-[15px] font-semibold text-brand hover:bg-tint disabled:opacity-60"
        >
          {saving === 'enquiry' ? 'Saving…' : 'Save enquiry'}
        </button>
        <button
          type="button"
          disabled={saving !== null}
          onClick={handleSubmit((v) => submit(v, true))}
          className="h-[46px] rounded-card border-0 bg-brand px-[18px] text-[15px] font-semibold text-white hover:bg-brand-2 disabled:opacity-60"
        >
          {saving === 'register' ? 'Saving…' : 'Save and register'}
        </button>
        <button
          type="button"
          onClick={() => navigate('/enquiries')}
          className="ml-auto h-[46px] border-0 bg-transparent px-3.5 text-[15px] text-muted"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

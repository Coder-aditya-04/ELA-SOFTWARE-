import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  computeFeeDueRows,
  computeLowAttendanceRows,
  getTemplates,
  markReminded,
  saveTemplates,
  type ReminderRow,
  type ReminderTemplates,
} from '../lib/reminders';

type Tab = 'feeDue' | 'lowAttendance';

const TAB_LABEL: Record<Tab, string> = {
  feeDue: 'Fee due',
  lowAttendance: 'Low attendance',
};

const HINT: Record<Tab, string> = {
  feeDue: 'Placeholders: {name} {amount} {due_date}',
  lowAttendance: 'Placeholders: {name} {percent} {month}',
};

export function Reminders() {
  const { role } = useAuth();
  const [tab, setTab] = useState<Tab>('feeDue');
  const [templates, setTemplates] = useState<ReminderTemplates | null>(null);
  const [rows, setRows] = useState<ReminderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingTemplate, setSavingTemplate] = useState(false);

  useEffect(() => {
    getTemplates().then(setTemplates);
  }, []);

  useEffect(() => {
    if (!templates) return;
    setLoading(true);
    const compute =
      tab === 'feeDue'
        ? computeFeeDueRows(templates.feeDue)
        : computeLowAttendanceRows(templates.lowAttendance);
    compute.then((r) => {
      setRows(r);
      setLoading(false);
    });
  }, [tab, templates]);

  async function handleTemplateChange(value: string) {
    if (!templates) return;
    setTemplates({ ...templates, [tab]: value });
  }

  async function handleTemplateBlur() {
    if (!templates || role !== 'director') return;
    setSavingTemplate(true);
    try {
      await saveTemplates(templates);
    } finally {
      setSavingTemplate(false);
    }
  }

  async function handleSend(row: ReminderRow) {
    window.open(row.href, '_blank', 'noreferrer');
    await markReminded(row.studentId);
    setRows((prev) =>
      prev.map((r) => (r.studentId === row.studentId ? { ...r, alreadyReminded: true } : r))
    );
  }

  return (
    <div className="flex flex-col gap-[18px]" data-screen-label="Reminders">
      <div>
        <h1 className="m-0 font-display text-3xl font-bold tracking-tight">
          Reminders and WhatsApp
        </h1>
        <p className="m-0 mt-1.5 text-sm text-muted">
          Nothing sends by itself. Open WhatsApp, read the message, press send yourself.
        </p>
      </div>

      <div className="flex gap-1 rounded-card border border-line bg-surface px-2 shadow-card backdrop-blur-glass">
        {(['feeDue', 'lowAttendance'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-3 text-sm font-semibold ${
              tab === t ? 'border-b-2 border-brand text-brand' : 'text-muted hover:text-ink'
            }`}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>

      <div className="rounded-card border border-line bg-surface p-4 shadow-card backdrop-blur-glass">
        <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          Message template
        </div>
        <textarea
          value={templates ? templates[tab] : ''}
          onChange={(e) => handleTemplateChange(e.target.value)}
          onBlur={handleTemplateBlur}
          disabled={role !== 'director'}
          rows={3}
          className="w-full resize-y rounded-card border border-field-line p-3 text-sm leading-relaxed disabled:opacity-70"
        />
        <div className="mt-2 font-mono text-xs text-muted">
          {savingTemplate ? 'Saving…' : HINT[tab]}
          {role !== 'director' && ' — only the director can edit this'}
        </div>
      </div>

      <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-success bg-surface shadow-card backdrop-blur-glass">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-sm">
            <thead>
              <tr>
                {['Student', 'Parent contact', 'Figure', 'Message preview', ''].map((h, i) => (
                  <th
                    key={h}
                    className={`h-10 bg-head px-4 text-xs font-medium uppercase tracking-wide text-white ${i === 2 || i === 4 ? 'text-right' : 'text-left'}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.studentId} className="border-b border-line-2 last:border-0">
                  <td className="px-4 py-2.5 font-medium">{r.name}</td>
                  <td className="px-4 py-2.5 font-mono">{r.parentContact || '—'}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{r.figure}</td>
                  <td className="max-w-[340px] px-4 py-2.5 text-[13px] text-muted">{r.message}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-end gap-2">
                      {r.alreadyReminded && (
                        <span className="text-xs font-semibold text-success">Sent today</span>
                      )}
                      <a
                        href={r.href}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => {
                          e.preventDefault();
                          handleSend(r);
                        }}
                        className={`inline-flex h-8 items-center rounded-lg border px-2.5 text-xs font-semibold no-underline ${
                          r.alreadyReminded
                            ? 'border-line text-muted hover:no-underline'
                            : 'border-success text-success hover:bg-[rgba(30,122,84,0.08)]'
                        }`}
                      >
                        WhatsApp
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && rows.length === 0 && (
          <div className="px-5 py-11 text-center">
            <div className="font-display text-xl font-semibold tracking-tight">
              Nobody to remind right now
            </div>
            <p className="m-0 mt-2 text-sm text-muted">
              {tab === 'feeDue'
                ? "Every fee in this list is settled. Come back after the next due date."
                : 'Everyone in an active batch is attending well this month.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

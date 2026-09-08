import { useEffect, useState } from 'react';
import {
  getCounsellorStats,
  listStaffUsers,
  setCounsellorActive,
  type StaffUser,
} from '../lib/counsellors';
import { formatCurrency } from '../lib/format';
import { CounsellorModal } from '../components/CounsellorModal';
import { ResetPasswordModal } from '../components/ResetPasswordModal';

interface Row extends StaffUser {
  students: number | null;
  collected: number | null;
  statsFailed?: boolean;
}

export function Counsellors() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [togglingUid, setTogglingUid] = useState<string | null>(null);
  const [resetTarget, setResetTarget] = useState<Row | null>(null);

  async function load() {
    setLoading(true);
    const users = await listStaffUsers();
    setRows(users.map((u) => ({ ...u, students: null, collected: null })));
    setLoading(false);
    // stats load per-row after the list renders, so the table isn't blocked on N queries
    users.forEach(async (u) => {
      try {
        const stats = await getCounsellorStats(u.uid);
        setRows((prev) =>
          prev.map((r) => (r.uid === u.uid ? { ...r, students: stats.students, collected: stats.collected } : r))
        );
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error(`Could not load stats for ${u.name}:`, err);
        setRows((prev) => prev.map((r) => (r.uid === u.uid ? { ...r, statsFailed: true } : r)));
      }
    });
  }

  useEffect(() => {
    load();
  }, []);

  async function toggle(row: Row) {
    setTogglingUid(row.uid);
    try {
      await setCounsellorActive(row.uid, !row.active);
      setRows((prev) => prev.map((r) => (r.uid === row.uid ? { ...r, active: !r.active } : r)));
    } finally {
      setTogglingUid(null);
    }
  }

  return (
    <div className="flex flex-col gap-[18px]" data-screen-label="Counsellors">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Counsellors</h1>
          <p className="m-0 mt-1.5 text-sm text-muted">
            Deactivating someone keeps her records — it only blocks sign-in.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="h-11 rounded-card border-0 bg-brand px-[18px] text-sm font-semibold text-white hover:bg-brand-2"
        >
          ＋ Add counsellor
        </button>
      </div>

      <div className="overflow-hidden rounded-card border border-line border-b-[3px] border-b-brand bg-surface shadow-card backdrop-blur-glass">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead>
              <tr>
                {['Name', 'Email', 'Role', 'Students', 'Collected', 'Sign-in'].map((h, i) => (
                  <th
                    key={h}
                    className={`h-10 bg-head px-4 text-xs font-medium uppercase tracking-wide text-white ${i === 3 || i === 4 ? 'text-right' : 'text-left'}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.uid} className="border-b border-line-2 last:border-0">
                  <td className="px-4 py-2.5 font-medium">{r.name}</td>
                  <td className="px-4 py-2.5 font-mono text-[13px]">{r.email}</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-lg border border-line bg-tint px-2.5 py-1 text-xs font-semibold capitalize text-brand">
                      {r.role}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {r.statsFailed ? '—' : r.students === null ? '…' : r.students}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {r.statsFailed ? '—' : r.collected === null ? '…' : formatCurrency(r.collected)}
                  </td>
                  <td className="px-4 py-2.5">
                    {r.role === 'director' ? (
                      <span className="text-xs text-muted">Always on</span>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={togglingUid === r.uid}
                          onClick={() => toggle(r)}
                          className={`relative h-6 w-11 rounded-pill border transition-colors disabled:opacity-50 ${
                            r.active ? 'border-success bg-success' : 'border-line bg-line'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 h-5 w-5 rounded-pill bg-white transition-transform ${
                              r.active ? 'translate-x-[22px]' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                        <span className="text-xs text-muted">{r.active ? 'Active' : 'Deactivated'}</span>
                        <button
                          type="button"
                          onClick={() => setResetTarget(r)}
                          className="text-xs font-semibold text-brand-2 hover:underline"
                        >
                          Reset password
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && rows.length === 0 && (
          <div className="px-5 py-11 text-center">
            <div className="font-display text-xl font-semibold tracking-tight">No staff yet</div>
            <p className="m-0 mt-2 text-sm text-muted">Add the first counsellor to get started.</p>
          </div>
        )}
      </div>

      {showAdd && (
        <CounsellorModal
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            load();
          }}
        />
      )}

      {resetTarget && (
        <ResetPasswordModal
          uid={resetTarget.uid}
          name={resetTarget.name}
          onClose={() => setResetTarget(null)}
          onDone={() => setResetTarget(null)}
        />
      )}
    </div>
  );
}

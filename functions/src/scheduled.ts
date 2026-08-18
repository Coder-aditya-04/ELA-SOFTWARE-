import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';

const REGION = 'asia-south1';

interface Installment {
  dueDate: Timestamp;
  amount: number;
  paid: boolean;
}

interface AuditMismatch {
  studentId: string;
  studentName: string;
  storedPaidAmount: number;
  computedPaidAmount: number;
  diff: number;
}

interface AuditOverdue {
  studentId: string;
  studentName: string;
  dueDate: string;
  amount: number;
  daysOverdue: number;
}

function tsToDateOnly(ts: Timestamp): string {
  const d = ts.toDate();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Today's date in Asia/Kolkata, independent of the machine's local timezone. */
function kolkataToday(): Date {
  const parts = new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const d = new Date(parts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function kolkataDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * For each registered student: recompute paidAmount from the actual, non-cancelled
 * payment ledger and compare it to the denormalised field. Also re-derives
 * installments[].paid via a due-date waterfall over the real total, so a mismatch
 * never leaves a stale "paid" flag behind. Never notifies anyone — writes an audit
 * document, the director looks at it.
 */
export async function runReconciliation() {
  const db = getFirestore();
  const today = kolkataToday();

  const studentsSnap = await db.collection('students').where('status', '==', 'registered').get();

  const mismatches: AuditMismatch[] = [];
  const overdue: AuditOverdue[] = [];
  let installmentsCorrected = 0;

  for (const studentDoc of studentsSnap.docs) {
    const s = studentDoc.data();

    const paymentsSnap = await db
      .collection('payments')
      .where('studentId', '==', studentDoc.id)
      .where('cancelled', '==', false)
      .get();
    const computedPaidAmount = paymentsSnap.docs.reduce((sum, p) => sum + (p.data().total ?? 0), 0);
    const storedPaidAmount = s.paidAmount ?? 0;

    if (Math.round(computedPaidAmount * 100) !== Math.round(storedPaidAmount * 100)) {
      mismatches.push({
        studentId: studentDoc.id,
        studentName: s.name ?? '',
        storedPaidAmount,
        computedPaidAmount,
        diff: Math.round((computedPaidAmount - storedPaidAmount) * 100) / 100,
      });
    }

    const installments: Installment[] = s.installments ?? [];
    if (installments.length) {
      const order = installments
        .map((inst, idx) => ({ inst, idx }))
        .sort((a, b) => a.inst.dueDate.toMillis() - b.inst.dueDate.toMillis());

      let remaining = computedPaidAmount;
      const next = installments.map((i) => ({ ...i }));
      let changed = false;

      for (const { inst, idx } of order) {
        const shouldBePaid = remaining >= inst.amount - 0.01;
        if (shouldBePaid) remaining -= inst.amount;
        if (next[idx].paid !== shouldBePaid) {
          next[idx] = { ...next[idx], paid: shouldBePaid };
          changed = true;
        }
        if (!shouldBePaid && inst.dueDate.toDate() < today) {
          overdue.push({
            studentId: studentDoc.id,
            studentName: s.name ?? '',
            dueDate: tsToDateOnly(inst.dueDate),
            amount: inst.amount,
            daysOverdue: Math.floor((today.getTime() - inst.dueDate.toDate().getTime()) / 86_400_000),
          });
        }
      }

      if (changed) {
        installmentsCorrected += 1;
        await studentDoc.ref.update({
          installments: next,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    }
  }

  const report = {
    generatedAt: FieldValue.serverTimestamp(),
    studentsChecked: studentsSnap.size,
    mismatches,
    overdue,
    installmentsCorrected,
  };
  await db.doc(`audit/${kolkataDateKey(today)}`).set(report);
  return report;
}

export const reconcileBalances = onSchedule(
  { schedule: '0 2 * * *', timeZone: 'Asia/Kolkata', region: REGION, maxInstances: 1 },
  async () => {
    await runReconciliation();
  }
);

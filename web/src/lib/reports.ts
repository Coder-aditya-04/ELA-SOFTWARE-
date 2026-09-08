import {
  collection,
  getAggregateFromServer,
  getDocs,
  query,
  sum,
  Timestamp,
  where,
} from 'firebase/firestore';
import { startOfMonth, addMonths, format } from 'date-fns';
import { financialYear, type Payment } from '@ela/shared';
import { db } from './firebase';
import { listExpenses } from './expenses';

function dateOnlyToTimestamp(iso: string): Timestamp {
  const [y, m, d] = iso.split('-').map(Number);
  return Timestamp.fromDate(new Date(y, (m ?? 1) - 1, d ?? 1));
}

/** '26-27' -> ['2026-04-01', '2027-03-31'] */
export function fyToRange(fy: string): { from: string; to: string } {
  const startYear = 2000 + Number(fy.split('-')[0]);
  return {
    from: `${startYear}-04-01`,
    to: `${startYear + 1}-03-31`,
  };
}

export function currentFy(): string {
  return financialYear(new Date());
}

export function recentFys(count: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    out.push(financialYear(new Date(now.getFullYear(), now.getMonth() - i * 12, now.getDate())));
  }
  return Array.from(new Set(out));
}

function toPaymentLite(d: any, id: string): Payment {
  const dateOnly = (ts: Timestamp) => ts.toDate().toISOString().slice(0, 10);
  return {
    id,
    studentId: d.studentId,
    studentName: d.studentName,
    studentContact: d.studentContact,
    studentState: d.studentState,
    studentCity: d.studentCity ?? '',
    program: d.program,
    courseLabel: d.courseLabel,
    amount: d.amount,
    mode: d.mode,
    paidOn: dateOnly(d.paidOn),
    gstApplied: !!d.gstApplied,
    gstRate: d.gstRate ?? null,
    gstBasis: d.gstBasis ?? null,
    sac: d.sac ?? null,
    taxable: d.taxable,
    cgst: d.cgst,
    sgst: d.sgst,
    igst: d.igst,
    total: d.total,
    receiptNo: d.receiptNo,
    invoiceNo: d.invoiceNo ?? null,
    fy: d.fy,
    cancelled: !!d.cancelled,
    cancelReason: d.cancelReason ?? null,
    cancelledBy: d.cancelledBy ?? null,
    collectedBy: d.collectedBy,
    collectedByName: d.collectedByName ?? '',
    createdAt: d.createdAt ? d.createdAt.toDate().toISOString() : '',
  };
}

/** One ranged query — never loop per month. Callers bucket the results in JS. */
export async function fetchPaymentsInRange(from: string, to: string): Promise<Payment[]> {
  const paymentsCol = collection(db, 'payments');
  const snap = await getDocs(
    query(
      paymentsCol,
      where('paidOn', '>=', dateOnlyToTimestamp(from)),
      where('paidOn', '<=', dateOnlyToTimestamp(to))
    )
  );
  return snap.docs.map((s) => toPaymentLite(s.data(), s.id));
}

export interface AdmissionLite {
  id: string;
  enrollmentDate: string;
}

export async function fetchAdmissionsInRange(from: string, to: string): Promise<AdmissionLite[]> {
  const studentsCol = collection(db, 'students');
  const snap = await getDocs(
    query(
      studentsCol,
      where('status', '==', 'registered'),
      where('enrollmentDate', '>=', dateOnlyToTimestamp(from)),
      where('enrollmentDate', '<=', dateOnlyToTimestamp(to))
    )
  );
  return snap.docs.map((s) => ({
    id: s.id,
    enrollmentDate: (s.data().enrollmentDate as Timestamp).toDate().toISOString().slice(0, 10),
  }));
}

/** As-of-now snapshot, not range-bound — a date range can't meaningfully bound a live balance. */
export async function fetchPendingTotal(): Promise<number> {
  const studentsCol = collection(db, 'students');
  const snap = await getAggregateFromServer(
    query(studentsCol, where('status', '==', 'registered')),
    { pending: sum('pendingAmount') }
  );
  return snap.data().pending ?? 0;
}

export interface MonthBucket {
  key: string; // '2026-04'
  label: string; // 'Apr 26'
  admissions: number;
  collected: number;
}

/** Always all 12 FY months, zero-filled, so the chart never changes shape as data arrives. */
export function bucketByMonth(
  fy: string,
  payments: Payment[],
  admissions: AdmissionLite[]
): MonthBucket[] {
  const { from } = fyToRange(fy);
  const [y, m, d] = from.split('-').map(Number);
  const fyStart = startOfMonth(new Date(y, m - 1, d));

  const buckets: MonthBucket[] = Array.from({ length: 12 }, (_, i) => {
    const monthDate = addMonths(fyStart, i);
    return {
      key: format(monthDate, 'yyyy-MM'),
      label: format(monthDate, 'MMM yy'),
      admissions: 0,
      collected: 0,
    };
  });
  const byKey = new Map(buckets.map((b) => [b.key, b]));

  for (const p of payments) {
    if (p.cancelled) continue;
    const bucket = byKey.get(p.paidOn.slice(0, 7));
    if (bucket) bucket.collected += p.total;
  }
  for (const a of admissions) {
    const bucket = byKey.get(a.enrollmentDate.slice(0, 7));
    if (bucket) bucket.admissions += 1;
  }
  return buckets;
}

export interface ReportsSummary {
  collected: number;
  gstCollected: number;
  admissions: number;
  pending: number;
  expenses: number;
  net: number;
  months: MonthBucket[];
  payments: Payment[];
}

/** Expense volume is small — one unfiltered fetch, filtered to the FY range in JS. */
async function fetchExpensesInRange(from: string, to: string): Promise<number> {
  const all = await listExpenses();
  return all
    .filter((e) => e.spentOn >= from && e.spentOn <= to)
    .reduce((s, e) => s + e.amount, 0);
}

/**
 * `expenses` is director-only in firestore.rules, and counsellors call this
 * same function from the Dashboard — so expense totals are opt-in, not
 * fetched by default. Skipping them here also saves a read on every
 * Dashboard load for a number the Dashboard doesn't even show.
 */
export async function fetchReportsSummary(
  fy: string,
  opts: { includeExpenses?: boolean; range?: { from: string; to: string } } = {}
): Promise<ReportsSummary> {
  const { from, to } = opts.range ?? fyToRange(fy);
  const [payments, admissions, pending, expenses] = await Promise.all([
    fetchPaymentsInRange(from, to),
    fetchAdmissionsInRange(from, to),
    fetchPendingTotal(),
    opts.includeExpenses ? fetchExpensesInRange(from, to) : Promise.resolve(0),
  ]);
  const live = payments.filter((p) => !p.cancelled);
  const collected = live.reduce((s, p) => s + p.total, 0);
  return {
    collected,
    gstCollected: live.reduce((s, p) => s + p.cgst + p.sgst + p.igst, 0),
    admissions: admissions.length,
    pending,
    expenses,
    net: collected - expenses,
    months: bucketByMonth(fy, payments, admissions),
    payments,
  };
}

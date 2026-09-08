import { httpsCallable } from 'firebase/functions';
import {
  collection,
  count,
  getAggregateFromServer,
  getDocs,
  limit as fbLimit,
  orderBy,
  query,
  startAfter,
  sum,
  Timestamp,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { CollectPaymentInput, CollectPaymentResult, Payment } from '@ela/shared';
import { db, functions } from './firebase';

const paymentsCol = collection(db, 'payments');

const collectPaymentCallable = httpsCallable<CollectPaymentInput, CollectPaymentResult>(
  functions,
  'collectPayment'
);

const cancelPaymentCallable = httpsCallable<
  { paymentId: string; reason: string },
  { ok: true }
>(functions, 'cancelPayment');

export async function collectPayment(input: CollectPaymentInput): Promise<CollectPaymentResult> {
  const res = await collectPaymentCallable(input);
  return res.data;
}

export async function cancelPayment(paymentId: string, reason: string): Promise<void> {
  await cancelPaymentCallable({ paymentId, reason });
}

function toPayment(snap: QueryDocumentSnapshot<DocumentData>): Payment {
  const d = snap.data();
  const dateOnly = (ts: Timestamp) => ts.toDate().toISOString().slice(0, 10);
  return {
    id: snap.id,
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

export async function listPaymentsForStudent(studentId: string): Promise<Payment[]> {
  const snap = await getDocs(
    query(paymentsCol, where('studentId', '==', studentId), orderBy('paidOn', 'desc'))
  );
  return snap.docs.map(toPayment);
}

export interface PaymentPage {
  items: Payment[];
  cursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export type PaymentSortField = 'paidOn' | 'receiptNo' | 'total';

const PAGE_SIZE = 25;

function dateOnlyToTimestamp(iso: string): Timestamp {
  const [y, m, d] = iso.split('-').map(Number);
  return Timestamp.fromDate(new Date(y, (m ?? 1) - 1, d ?? 1));
}

/**
 * Sorting by anything other than date only works when there's no date
 * range filter — combining a range filter with an orderBy on a different
 * field needs its own composite index per combination, which isn't worth
 * provisioning for a rarely-used filter+sort mix. With a date range set,
 * the sort is always by date.
 */
function paymentQueryConstraints(opts: {
  from?: string;
  to?: string;
  sortBy?: PaymentSortField;
  sortDir?: 'asc' | 'desc';
}): QueryConstraint[] {
  const constraints: QueryConstraint[] = [];
  const hasDateRange = !!(opts.from || opts.to);
  const sortBy = hasDateRange ? 'paidOn' : (opts.sortBy ?? 'paidOn');
  const sortDir = opts.sortDir ?? 'desc';

  if (opts.from) constraints.push(where('paidOn', '>=', dateOnlyToTimestamp(opts.from)));
  if (opts.to) constraints.push(where('paidOn', '<=', dateOnlyToTimestamp(opts.to)));
  constraints.push(orderBy(sortBy, sortDir));
  return constraints;
}

export async function listAllPayments(opts: {
  from?: string;
  to?: string;
  sortBy?: PaymentSortField;
  sortDir?: 'asc' | 'desc';
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
}): Promise<PaymentPage> {
  const constraints = paymentQueryConstraints(opts);
  if (opts.cursor) constraints.push(startAfter(opts.cursor));
  constraints.push(fbLimit(PAGE_SIZE + 1));

  const snap = await getDocs(query(paymentsCol, ...constraints));
  const docs = snap.docs.slice(0, PAGE_SIZE);
  return {
    items: docs.map(toPayment),
    cursor: docs.length ? docs[docs.length - 1] : null,
    hasMore: snap.docs.length > PAGE_SIZE,
  };
}

/** Every matching payment, unpaged — for the Fees screen's export button. */
export async function listAllPaymentsForExport(opts: {
  from?: string;
  to?: string;
  sortBy?: PaymentSortField;
  sortDir?: 'asc' | 'desc';
}): Promise<Payment[]> {
  const constraints = paymentQueryConstraints(opts);
  const snap = await getDocs(query(paymentsCol, ...constraints));
  return snap.docs.map(toPayment);
}

export async function paymentsSummary(fy?: string): Promise<{ count: number; total: number }> {
  const constraints: QueryConstraint[] = [];
  if (fy) constraints.push(where('fy', '==', fy));
  constraints.push(where('cancelled', '==', false));
  const snap = await getAggregateFromServer(query(paymentsCol, ...constraints), {
    count: count(),
    total: sum('total'),
  });
  const data = snap.data();
  return { count: data.count, total: data.total ?? 0 };
}

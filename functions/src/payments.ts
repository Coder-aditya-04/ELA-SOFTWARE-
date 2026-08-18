import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';
import { computeGst, financialYear } from '@ela/shared';

const REGION = 'asia-south1';

function courseLabelFor(s: FirebaseFirestore.DocumentData): string {
  if (s.program === 'english_speaking') {
    return `English Speaking (${s.mode === 'online' ? 'Online' : 'Offline'})`;
  }
  if (s.program === 'ielts') return 'IELTS';
  if (s.program === 'study_abroad') {
    const countries = Array.isArray(s.countries) ? s.countries : [];
    return countries.length ? `Study Abroad (${countries.join(', ')})` : 'Study Abroad';
  }
  return String(s.program ?? '');
}

export const collectPayment = onCall(
  { region: REGION, maxInstances: 5, enforceAppCheck: true },
  async (req) => {
    if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in required');
    const role = req.auth.token.role;
    if (role !== 'director' && role !== 'counsellor') {
      throw new HttpsError('permission-denied', 'Staff only');
    }

    const { studentId, amount, mode, paidOn, gstApplied, gstRate, gstBasis, sac } = req.data as {
      studentId: string;
      amount: number;
      mode: string;
      paidOn: string;
      gstApplied: boolean;
      gstRate: number | null;
      gstBasis: 'inclusive' | 'exclusive' | null;
      sac: string | null;
    };

    if (typeof studentId !== 'string' || !studentId) {
      throw new HttpsError('invalid-argument', 'Missing student');
    }
    if (typeof amount !== 'number' || amount <= 0) {
      throw new HttpsError('invalid-argument', 'Amount must be greater than zero');
    }
    if (!['cash', 'upi', 'cheque', 'bank_transfer'].includes(mode)) {
      throw new HttpsError('invalid-argument', 'Invalid payment mode');
    }
    if (gstApplied && (typeof gstRate !== 'number' || gstRate <= 0 || gstRate > 28)) {
      throw new HttpsError('invalid-argument', 'GST rate must be between 0 and 28');
    }
    if (gstApplied && gstBasis !== 'inclusive' && gstBasis !== 'exclusive') {
      throw new HttpsError('invalid-argument', 'GST basis must be inclusive or exclusive');
    }

    const db = getFirestore();
    const paidOnDate = new Date(paidOn);
    if (Number.isNaN(paidOnDate.getTime())) {
      throw new HttpsError('invalid-argument', 'Invalid payment date');
    }
    const paidOnTs = Timestamp.fromDate(paidOnDate);
    const fy = financialYear(paidOnTs.toDate());

    const studentRef = db.doc(`students/${studentId}`);
    const paymentRef = db.collection('payments').doc();
    const receiptRef = db.doc(`counters/receipt_${fy}`);
    const invoiceRef = db.doc(`counters/invoice_${fy}`);

    return db.runTransaction(async (tx) => {
      const [studentSnap, receiptSnap, invoiceSnap] = await Promise.all([
        tx.get(studentRef),
        tx.get(receiptRef),
        tx.get(invoiceRef),
      ]);
      if (!studentSnap.exists) throw new HttpsError('not-found', 'Student not found');
      const s = studentSnap.data()!;
      if (!s.state) throw new HttpsError('failed-precondition', 'Student state is required');

      // server computes the tax — the client's preview is advisory only
      const gst = computeGst(amount, gstApplied ? gstRate : null, gstApplied ? gstBasis : null, s.state);

      const rSeq = (receiptSnap.exists ? receiptSnap.data()!.seq : 0) + 1;
      const receiptNo = `ELA/R/${fy}/${String(rSeq).padStart(4, '0')}`;
      tx.set(receiptRef, { seq: rSeq }, { merge: true });

      let invoiceNo: string | null = null;
      if (gstApplied) {
        const iSeq = (invoiceSnap.exists ? invoiceSnap.data()!.seq : 0) + 1;
        invoiceNo = `ELA/${fy}/${String(iSeq).padStart(4, '0')}`;
        tx.set(invoiceRef, { seq: iSeq }, { merge: true });
      }

      tx.set(paymentRef, {
        studentId,
        studentName: s.name,
        studentContact: s.contact,
        studentState: s.state,
        studentCity: s.city ?? '',
        program: s.program,
        courseLabel: courseLabelFor(s),
        amount,
        mode,
        paidOn: paidOnTs,
        gstApplied: !!gstApplied,
        gstRate: gstApplied ? gstRate : null,
        gstBasis: gstApplied ? gstBasis : null,
        sac: gstApplied ? (sac ?? null) : null,
        ...gst,
        receiptNo,
        invoiceNo,
        fy,
        cancelled: false,
        cancelReason: null,
        cancelledBy: null,
        collectedBy: req.auth!.uid,
        collectedByName: (req.auth!.token.name as string) ?? '',
        createdAt: FieldValue.serverTimestamp(),
      });

      const paidAmount = (s.paidAmount ?? 0) + gst.total;
      tx.update(studentRef, {
        paidAmount,
        pendingAmount: Math.max(0, (s.totalFee ?? 0) - paidAmount),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return { paymentId: paymentRef.id, receiptNo, invoiceNo, ...gst };
    });
  }
);

export const cancelPayment = onCall(
  { region: REGION, maxInstances: 3, enforceAppCheck: true },
  async (req) => {
    if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in required');
    if (req.auth.token.role !== 'director') {
      throw new HttpsError('permission-denied', 'Directors only');
    }

    const { paymentId, reason } = req.data as { paymentId: string; reason: string };
    if (typeof paymentId !== 'string' || !paymentId) {
      throw new HttpsError('invalid-argument', 'Missing payment');
    }
    if (typeof reason !== 'string' || !reason.trim()) {
      throw new HttpsError('invalid-argument', 'A cancellation reason is required');
    }

    const db = getFirestore();
    const paymentRef = db.doc(`payments/${paymentId}`);

    return db.runTransaction(async (tx) => {
      const paymentSnap = await tx.get(paymentRef);
      if (!paymentSnap.exists) throw new HttpsError('not-found', 'Payment not found');
      const p = paymentSnap.data()!;
      if (p.cancelled) throw new HttpsError('failed-precondition', 'Already cancelled');

      const studentRef = db.doc(`students/${p.studentId}`);
      const studentSnap = await tx.get(studentRef);
      if (!studentSnap.exists) throw new HttpsError('not-found', 'Student not found');
      const s = studentSnap.data()!;

      const paidAmount = Math.max(0, (s.paidAmount ?? 0) - p.total);
      tx.update(studentRef, {
        paidAmount,
        pendingAmount: Math.max(0, (s.totalFee ?? 0) - paidAmount),
        updatedAt: FieldValue.serverTimestamp(),
      });

      tx.update(paymentRef, {
        cancelled: true,
        cancelReason: reason.trim(),
        cancelledBy: req.auth!.uid,
      });

      return { ok: true };
    });
  }
);

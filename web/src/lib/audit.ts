import { collection, getDocs, limit, orderBy, query, type DocumentData } from 'firebase/firestore';
import { db } from './firebase';

export interface AuditMismatch {
  studentId: string;
  studentName: string;
  storedPaidAmount: number;
  computedPaidAmount: number;
  diff: number;
}

export interface AuditOverdue {
  studentId: string;
  studentName: string;
  dueDate: string;
  amount: number;
  daysOverdue: number;
}

export interface AuditReport {
  date: string; // yyyy-MM-dd, the audit doc's id
  generatedAt: string | null;
  studentsChecked: number;
  mismatches: AuditMismatch[];
  overdue: AuditOverdue[];
  installmentsCorrected: number;
}

function toReport(id: string, data: DocumentData): AuditReport {
  return {
    date: id,
    generatedAt: data.generatedAt ? data.generatedAt.toDate().toISOString() : null,
    studentsChecked: data.studentsChecked ?? 0,
    mismatches: data.mismatches ?? [],
    overdue: data.overdue ?? [],
    installmentsCorrected: data.installmentsCorrected ?? 0,
  };
}

/** The most recent nightly reconciliation run — director-only per firestore.rules. */
export async function fetchLatestAudit(): Promise<AuditReport | null> {
  const snap = await getDocs(query(collection(db, 'audit'), orderBy('generatedAt', 'desc'), limit(1)));
  if (snap.empty) return null;
  const d = snap.docs[0];
  return toReport(d.id, d.data());
}

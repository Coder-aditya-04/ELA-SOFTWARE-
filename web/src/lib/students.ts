import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit as fbLimit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type {
  AbroadStage,
  FeeMode,
  Installment,
  Mode,
  Program,
  Student,
  StudentStatus,
} from '@ela/shared';
import { db } from './firebase';
import { incrementBatchStudentCount } from './batches';
import { listStudentDocuments, deleteStudentDocument } from './documents';
import { listPaymentsForStudent, cancelPayment } from './payments';

const studentsCol = collection(db, 'students');

function dateOnlyToTimestamp(iso: string): Timestamp {
  // interpret as local midnight, not UTC, so the stored date matches what was typed
  const [y, m, d] = iso.split('-').map(Number);
  return Timestamp.fromDate(new Date(y, (m ?? 1) - 1, d ?? 1));
}

function timestampToDateOnly(ts: Timestamp | null | undefined): string | null {
  if (!ts) return null;
  const d = ts.toDate();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toStudent(snap: QueryDocumentSnapshot<DocumentData>): Student {
  const data = snap.data();
  return {
    id: snap.id,
    status: data.status,
    name: data.name,
    contact: data.contact,
    parentContact: data.parentContact ?? '',
    email: data.email ?? null,
    qualification: data.qualification ?? '',
    city: data.city ?? '',
    state: data.state,
    program: data.program,
    mode: data.mode ?? null,
    countries: data.countries ?? [],
    batchId: data.batchId ?? null,
    batchName: data.batchName ?? null,
    enquiryDate: timestampToDateOnly(data.enquiryDate) ?? '',
    enrollmentDate: timestampToDateOnly(data.enrollmentDate),
    totalFee: data.totalFee ?? 0,
    feeMode: data.feeMode ?? 'one_time',
    installments: (data.installments ?? []).map((i: any) => ({
      dueDate: timestampToDateOnly(i.dueDate) ?? '',
      amount: i.amount,
      paid: !!i.paid,
    })),
    paidAmount: data.paidAmount ?? 0,
    pendingAmount: data.pendingAmount ?? data.totalFee ?? 0,
    counsellorId: data.counsellorId,
    counsellorName: data.counsellorName ?? '',
    abroadStage: data.abroadStage ?? null,
    abroadNotes: (data.abroadNotes ?? []).map((n: any) => ({
      stage: n.stage,
      note: n.note,
      date: timestampToDateOnly(n.date) ?? '',
      by: n.by,
    })),
    portalUid: data.portalUid ?? null,
    portalEmail: data.portalEmail ?? null,
    notes: data.notes ?? [],
    lastReminderAt: data.lastReminderAt ? data.lastReminderAt.toDate().toISOString() : null,
  };
}

export interface EnquiryDraft {
  name: string;
  contact: string;
  parentContact: string;
  email: string;
  qualification: string;
  city: string;
  state: string;
  program: Program;
  mode: Mode | null;
  countries: string[];
  batchId: string | null;
  batchName: string | null;
  enquiryDate: string;
  enrollmentDate: string;
  totalFee: number;
  feeMode: FeeMode;
  installments: Installment[];
}

export async function createStudent(
  draft: EnquiryDraft,
  register: boolean,
  counsellorId: string,
  counsellorName: string
): Promise<string> {
  const payload = {
    status: register ? 'registered' : 'enquiry',
    name: draft.name.trim(),
    contact: draft.contact.replace(/\D/g, '').slice(-10),
    parentContact: draft.parentContact.replace(/\D/g, '').slice(-10),
    email: draft.email.trim() || null,
    qualification: draft.qualification.trim(),
    city: draft.city.trim(),
    state: draft.state,
    program: draft.program,
    mode: draft.program === 'english_speaking' ? draft.mode : null,
    countries: draft.program === 'study_abroad' ? draft.countries : [],
    batchId: draft.batchId,
    batchName: draft.batchName,
    enquiryDate: dateOnlyToTimestamp(draft.enquiryDate),
    enrollmentDate: register
      ? dateOnlyToTimestamp(draft.enrollmentDate || draft.enquiryDate)
      : null,
    totalFee: draft.totalFee,
    feeMode: draft.feeMode,
    installments:
      draft.feeMode === 'installment'
        ? draft.installments.map((i) => ({
            dueDate: dateOnlyToTimestamp(i.dueDate),
            amount: i.amount,
            paid: false,
          }))
        : [],
    paidAmount: 0,
    pendingAmount: draft.totalFee,
    counsellorId,
    counsellorName,
    notes: [],
    lastReminderAt: null,
    abroadStage: draft.program === 'study_abroad' ? 'documents' : null,
    abroadNotes: [],
    portalUid: null,
    portalEmail: null,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    createdBy: counsellorId,
  };
  const ref = await addDoc(studentsCol, payload);
  if (register && draft.batchId) {
    await incrementBatchStudentCount(draft.batchId, 1);
  }
  return ref.id;
}

export interface StudentDetailsDraft {
  name: string;
  contact: string;
  parentContact: string;
  email: string;
  qualification: string;
  city: string;
  state: string;
  batchId: string | null;
  batchName: string | null;
}

/** Contact/basic-detail edits and batch reassignment — never touches program, fees, or money fields. */
export async function updateStudentDetails(id: string, draft: StudentDetailsDraft): Promise<void> {
  const ref = doc(db, 'students', id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const current = snap.data();

  await updateDoc(ref, {
    name: draft.name.trim(),
    contact: draft.contact.replace(/\D/g, '').slice(-10),
    parentContact: draft.parentContact.replace(/\D/g, '').slice(-10),
    email: draft.email.trim() || null,
    qualification: draft.qualification.trim(),
    city: draft.city.trim(),
    state: draft.state,
    batchId: draft.batchId,
    batchName: draft.batchName,
    updatedAt: Timestamp.now(),
  });

  const oldBatchId = (current.batchId as string | null) ?? null;
  if (current.status === 'registered' && oldBatchId !== draft.batchId) {
    if (oldBatchId) await incrementBatchStudentCount(oldBatchId, -1);
    if (draft.batchId) await incrementBatchStudentCount(draft.batchId, 1);
  }
}

export async function convertToStudent(id: string, enrollmentDateISO?: string): Promise<void> {
  const snap = await getDoc(doc(db, 'students', id));
  const batchId = snap.exists() ? (snap.data().batchId as string | null) : null;
  await updateDoc(doc(db, 'students', id), {
    status: 'registered',
    enrollmentDate: dateOnlyToTimestamp(enrollmentDateISO || new Date().toISOString().slice(0, 10)),
    updatedAt: Timestamp.now(),
  });
  if (batchId) await incrementBatchStudentCount(batchId, 1);
}

/**
 * Permanently removes a student's profile and their uploaded documents.
 * Payment records are never deleted — receipt/invoice numbers can't just
 * vanish for tax compliance — but they're cancelled first (same reason
 * trail as a manual cancellation) so a deleted student's money stops
 * counting toward "Collected" everywhere else in the app instead of
 * silently sticking around with no student left to trace it back to.
 */
export async function deleteStudent(id: string): Promise<void> {
  const snap = await getDoc(doc(db, 'students', id));
  if (!snap.exists()) return;
  const data = snap.data();

  const payments = await listPaymentsForStudent(id);
  for (const p of payments) {
    if (!p.cancelled) {
      await cancelPayment(p.id, `Student profile "${data.name}" deleted`);
    }
  }

  const docs = await listStudentDocuments(id);
  await Promise.all(docs.map((d) => deleteStudentDocument(id, d.id, d.storagePath)));

  await deleteDoc(doc(db, 'students', id));

  if (data.status === 'registered' && data.batchId) {
    await incrementBatchStudentCount(data.batchId, -1);
  }
}

export async function markDropped(id: string): Promise<void> {
  await updateDoc(doc(db, 'students', id), {
    status: 'dropped',
    updatedAt: Timestamp.now(),
  });
}

export async function getStudent(id: string): Promise<Student | null> {
  const snap = await getDoc(doc(db, 'students', id));
  if (!snap.exists()) return null;
  return toStudent(snap as QueryDocumentSnapshot<DocumentData>);
}

export interface Page<T> {
  items: T[];
  cursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

const PAGE_SIZE = 25;

export async function listEnquiries(opts: {
  status: StudentStatus;
  counsellorId?: string;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
}): Promise<Page<Student>> {
  const constraints: QueryConstraint[] = [where('status', '==', opts.status)];
  if (opts.counsellorId) constraints.push(where('counsellorId', '==', opts.counsellorId));
  constraints.push(orderBy('enquiryDate', 'desc'));
  if (opts.cursor) constraints.push(startAfter(opts.cursor));
  constraints.push(fbLimit(PAGE_SIZE + 1));

  const snap = await getDocs(query(studentsCol, ...constraints));
  const docs = snap.docs.slice(0, PAGE_SIZE);
  return {
    items: docs.map(toStudent),
    cursor: docs.length ? docs[docs.length - 1] : null,
    hasMore: snap.docs.length > PAGE_SIZE,
  };
}

export async function countEnquiries(opts: {
  status: StudentStatus;
  counsellorId?: string;
}): Promise<number> {
  const constraints: QueryConstraint[] = [where('status', '==', opts.status)];
  if (opts.counsellorId) constraints.push(where('counsellorId', '==', opts.counsellorId));
  const snap = await getCountFromServer(query(studentsCol, ...constraints));
  return snap.data().count;
}

export async function listRegisteredStudents(opts: {
  program?: Program;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
}): Promise<Page<Student>> {
  const constraints: QueryConstraint[] = [where('status', '==', 'registered')];
  if (opts.program) constraints.push(where('program', '==', opts.program));
  constraints.push(orderBy('enrollmentDate', 'desc'));
  if (opts.cursor) constraints.push(startAfter(opts.cursor));
  constraints.push(fbLimit(PAGE_SIZE + 1));

  const snap = await getDocs(query(studentsCol, ...constraints));
  const docs = snap.docs.slice(0, PAGE_SIZE);
  return {
    items: docs.map(toStudent),
    cursor: docs.length ? docs[docs.length - 1] : null,
    hasMore: snap.docs.length > PAGE_SIZE,
  };
}

export async function countRegisteredStudents(program?: Program): Promise<number> {
  const constraints: QueryConstraint[] = [where('status', '==', 'registered')];
  if (program) constraints.push(where('program', '==', program));
  const snap = await getCountFromServer(query(studentsCol, ...constraints));
  return snap.data().count;
}

/** The attendance roster for a batch — registered students only. */
export async function listStudentsInBatch(batchId: string): Promise<Student[]> {
  const snap = await getDocs(
    query(studentsCol, where('batchId', '==', batchId), where('status', '==', 'registered'))
  );
  return snap.docs.map(toStudent);
}

/** Reuses the status+pendingAmount index — reads only students who actually owe money. */
export async function listStudentsWithPendingBalance(): Promise<Student[]> {
  const snap = await getDocs(
    query(
      studentsCol,
      where('status', '==', 'registered'),
      where('pendingAmount', '>', 0),
      orderBy('pendingAmount', 'desc')
    )
  );
  return snap.docs.map(toStudent);
}

/** Study-abroad students only, for the director's pipeline view — bounded, small collection. */
export async function listStudyAbroadStudents(): Promise<Student[]> {
  const snap = await getDocs(
    query(
      studentsCol,
      where('status', '==', 'registered'),
      where('program', '==', 'study_abroad')
    )
  );
  return snap.docs.map(toStudent);
}

export async function advanceAbroadStage(
  studentId: string,
  stage: AbroadStage,
  note: string,
  by: string
): Promise<void> {
  const ref = doc(db, 'students', studentId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const existingNotes = snap.data().abroadNotes ?? [];
  await updateDoc(ref, {
    abroadStage: stage,
    abroadNotes: [
      ...existingNotes,
      { stage, note: note.trim(), date: Timestamp.now(), by },
    ],
    updatedAt: Timestamp.now(),
  });
}

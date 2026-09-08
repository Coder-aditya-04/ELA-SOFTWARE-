import {
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  Timestamp,
  where,
  collection,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { AttendanceDay, AttendanceMark } from '@ela/shared';
import { db } from './firebase';

const attendanceCol = collection(db, 'attendance');

function docId(date: string, batchId: string): string {
  return `${date}_${batchId}`;
}

function toAttendanceDay(snap: QueryDocumentSnapshot<DocumentData>): AttendanceDay {
  const d = snap.data();
  return {
    id: snap.id,
    batchId: d.batchId,
    batchName: d.batchName ?? '',
    date: d.date,
    records: d.records ?? {},
    presentCount: d.presentCount ?? 0,
    absentCount: d.absentCount ?? 0,
    markedBy: d.markedBy,
    markedByName: d.markedByName ?? '',
    markedAt: d.markedAt ? d.markedAt.toDate().toISOString() : '',
    updatedAt: d.updatedAt ? d.updatedAt.toDate().toISOString() : '',
  };
}

export async function getAttendanceDay(
  date: string,
  batchId: string
): Promise<AttendanceDay | null> {
  const snap = await getDoc(doc(db, 'attendance', docId(date, batchId)));
  if (!snap.exists()) return null;
  return toAttendanceDay(snap as QueryDocumentSnapshot<DocumentData>);
}

export async function saveAttendanceDay(input: {
  date: string;
  batchId: string;
  batchName: string;
  records: Record<string, AttendanceMark>;
  markedBy: string;
  markedByName: string;
}): Promise<void> {
  const presentCount = Object.values(input.records).filter((m) => m === 'P').length;
  const absentCount = Object.values(input.records).filter((m) => m === 'A').length;
  const existing = await getDoc(doc(db, 'attendance', docId(input.date, input.batchId)));

  await setDoc(
    doc(db, 'attendance', docId(input.date, input.batchId)),
    {
      batchId: input.batchId,
      batchName: input.batchName,
      date: input.date,
      dateTs: dateOnlyToTimestamp(input.date),
      mode: '',
      records: input.records,
      presentCount,
      absentCount,
      markedBy: input.markedBy,
      markedByName: input.markedByName,
      markedAt: existing.exists() ? existing.data()!.markedAt : Timestamp.now(),
      updatedAt: Timestamp.now(),
    },
    { merge: true }
  );
}

function dateOnlyToTimestamp(iso: string): Timestamp {
  const [y, m, d] = iso.split('-').map(Number);
  return Timestamp.fromDate(new Date(y, (m ?? 1) - 1, d ?? 1));
}

/** All session-days recorded for a batch, most recent first — used for per-student stats. */
export async function listAttendanceForBatch(batchId: string): Promise<AttendanceDay[]> {
  const snap = await getDocs(
    query(attendanceCol, where('batchId', '==', batchId), orderBy('dateTs', 'desc'))
  );
  return snap.docs.map(toAttendanceDay);
}

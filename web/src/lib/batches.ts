import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  orderBy,
  query,
  Timestamp,
  updateDoc,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { Batch, BatchDraft } from '@ela/shared';
import { db } from './firebase';

const batchesCol = collection(db, 'batches');

function toBatch(snap: QueryDocumentSnapshot<DocumentData>): Batch {
  const d = snap.data();
  return {
    id: snap.id,
    name: d.name,
    program: d.program,
    mode: d.mode ?? null,
    timing: d.timing ?? '',
    faculty: d.faculty ?? '',
    active: d.active !== false,
    studentCount: d.studentCount ?? 0,
  };
}

export async function listBatches(opts?: {
  program?: string;
  mode?: string | null;
  activeOnly?: boolean;
}): Promise<Batch[]> {
  const snap = await getDocs(query(batchesCol, orderBy('name', 'asc')));
  let batches = snap.docs.map(toBatch);
  if (opts?.activeOnly) batches = batches.filter((b) => b.active);
  if (opts?.program) batches = batches.filter((b) => b.program === opts.program);
  if (opts?.mode !== undefined) batches = batches.filter((b) => b.mode === opts.mode);
  return batches;
}

export async function createBatch(draft: BatchDraft): Promise<string> {
  const ref = await addDoc(batchesCol, {
    name: draft.name.trim(),
    program: draft.program,
    mode: draft.program === 'english_speaking' ? draft.mode : null,
    timing: draft.timing.trim(),
    faculty: draft.faculty.trim(),
    active: true,
    studentCount: 0,
    createdAt: Timestamp.now(),
  });
  return ref.id;
}

export async function updateBatch(id: string, draft: BatchDraft): Promise<void> {
  await updateDoc(doc(db, 'batches', id), {
    name: draft.name.trim(),
    program: draft.program,
    mode: draft.program === 'english_speaking' ? draft.mode : null,
    timing: draft.timing.trim(),
    faculty: draft.faculty.trim(),
  });
}

export async function setBatchActive(id: string, active: boolean): Promise<void> {
  await updateDoc(doc(db, 'batches', id), { active });
}

/**
 * Removes the batch itself. Past attendance records keep their own
 * snapshot of the batch name, so history still reads correctly — this
 * only stops the batch from being selectable going forward.
 */
export async function deleteBatch(id: string): Promise<void> {
  await deleteDoc(doc(db, 'batches', id));
}

/** Best-effort display counter — the attendance roster query is the source of truth. */
export async function incrementBatchStudentCount(batchId: string, delta: number): Promise<void> {
  await updateDoc(doc(db, 'batches', batchId), { studentCount: increment(delta) });
}

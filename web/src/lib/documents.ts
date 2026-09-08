import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadTaskSnapshot,
} from 'firebase/storage';
import type { StudentDocType, StudentDocument } from '@ela/shared';
import { db, storage } from './firebase';

const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

function docsCol(studentId: string) {
  return collection(db, 'students', studentId, 'documents');
}

function toStudentDocument(id: string, d: any): StudentDocument {
  return {
    id,
    type: d.type,
    label: d.label ?? '',
    storagePath: d.storagePath,
    sizeBytes: d.sizeBytes ?? 0,
    contentType: d.contentType ?? '',
    verified: !!d.verified,
    uploadedBy: d.uploadedBy,
    uploadedByName: d.uploadedByName ?? '',
    uploadedAt: d.uploadedAt ? d.uploadedAt.toDate().toISOString() : '',
  };
}

export async function listStudentDocuments(studentId: string): Promise<StudentDocument[]> {
  const snap = await getDocs(query(docsCol(studentId), orderBy('uploadedAt', 'desc')));
  return snap.docs.map((d) => toStudentDocument(d.id, d.data()));
}

export interface UploadResult {
  cancel: () => void;
}

/**
 * Uploads the file to Storage, then indexes it in Firestore once the upload
 * completes. Validates client-side too (not just via storage.rules) so the
 * user gets an immediate message instead of a failed-request round trip.
 */
export function uploadStudentDocument(opts: {
  studentId: string;
  file: File;
  type: StudentDocType;
  label: string;
  uploadedBy: string;
  uploadedByName: string;
  onProgress: (pct: number) => void;
  onError: (message: string) => void;
  onComplete: () => void;
}): UploadResult {
  if (opts.file.size >= MAX_SIZE_BYTES) {
    opts.onError('File is larger than 10 MB.');
    return { cancel: () => {} };
  }
  if (!ALLOWED_TYPES.includes(opts.file.type)) {
    opts.onError('Only PDF, JPEG, or PNG files are accepted.');
    return { cancel: () => {} };
  }

  const storagePath = `students/${opts.studentId}/${Date.now()}_${opts.file.name}`;
  const storageRef = ref(storage, storagePath);
  const task = uploadBytesResumable(storageRef, opts.file, { contentType: opts.file.type });

  task.on(
    'state_changed',
    (snap: UploadTaskSnapshot) => {
      opts.onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
    },
    (err) => {
      opts.onError(err.message || 'Upload failed');
    },
    async () => {
      await addDoc(docsCol(opts.studentId), {
        type: opts.type,
        label: opts.label,
        storagePath,
        sizeBytes: opts.file.size,
        contentType: opts.file.type,
        verified: false,
        uploadedBy: opts.uploadedBy,
        uploadedByName: opts.uploadedByName,
        uploadedAt: Timestamp.now(),
      });
      opts.onComplete();
    }
  );

  return { cancel: () => task.cancel() };
}

export async function getDocumentDownloadUrl(storagePath: string): Promise<string> {
  return getDownloadURL(ref(storage, storagePath));
}

export async function setDocumentVerified(
  studentId: string,
  docId: string,
  verified: boolean
): Promise<void> {
  await updateDoc(doc(db, 'students', studentId, 'documents', docId), { verified });
}

export async function deleteStudentDocument(
  studentId: string,
  docId: string,
  storagePath: string
): Promise<void> {
  await deleteDoc(doc(db, 'students', studentId, 'documents', docId));
  await deleteObject(ref(storage, storagePath)).catch(() => {
    // Firestore index entry is already gone; a dangling Storage object isn't
    // worth failing the whole delete over — it's small and out of the UI either way.
  });
}

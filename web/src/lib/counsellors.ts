import { httpsCallable } from 'firebase/functions';
import {
  collection,
  count,
  getAggregateFromServer,
  getDocs,
  orderBy,
  query,
  sum,
  where,
} from 'firebase/firestore';
import { db, functions } from './firebase';

export interface StaffUser {
  uid: string;
  name: string;
  email: string;
  role: 'director' | 'counsellor';
  active: boolean;
}

const usersCol = collection(db, 'users');
const studentsCol = collection(db, 'students');
const paymentsCol = collection(db, 'payments');

export async function listStaffUsers(): Promise<StaffUser[]> {
  const snap = await getDocs(query(usersCol, orderBy('name', 'asc')));
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      uid: d.id,
      name: data.name,
      email: data.email,
      role: data.role,
      active: data.active !== false,
    };
  });
}

export async function getCounsellorStats(uid: string): Promise<{ students: number; collected: number }> {
  const [studentsSnap, paymentsSnap] = await Promise.all([
    getAggregateFromServer(query(studentsCol, where('counsellorId', '==', uid)), {
      count: count(),
    }),
    getAggregateFromServer(
      query(paymentsCol, where('collectedBy', '==', uid), where('cancelled', '==', false)),
      { total: sum('total') }
    ),
  ]);
  return {
    students: studentsSnap.data().count,
    collected: paymentsSnap.data().total ?? 0,
  };
}

const createCounsellorCallable = httpsCallable<
  { name: string; email: string; tempPassword: string },
  { uid: string }
>(functions, 'createCounsellor');

const setCounsellorActiveCallable = httpsCallable<
  { uid: string; active: boolean },
  { ok: true }
>(functions, 'setCounsellorActive');

const resetCounsellorPasswordCallable = httpsCallable<
  { uid: string; newPassword: string },
  { ok: true }
>(functions, 'resetCounsellorPassword');

export async function createCounsellor(input: {
  name: string;
  email: string;
  tempPassword: string;
}): Promise<string> {
  const res = await createCounsellorCallable(input);
  return res.data.uid;
}

export async function setCounsellorActive(uid: string, active: boolean): Promise<void> {
  await setCounsellorActiveCallable({ uid, active });
}

export async function resetCounsellorPassword(uid: string, newPassword: string): Promise<void> {
  await resetCounsellorPasswordCallable({ uid, newPassword });
}

export { generateTempPassword } from './password';

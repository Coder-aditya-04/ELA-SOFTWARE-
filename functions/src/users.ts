import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const REGION = 'asia-south1';

async function requireDirector(auth: CallableRequest['auth']) {
  if (!auth) throw new HttpsError('unauthenticated', 'Sign in required');
  if (auth.token.role !== 'director') throw new HttpsError('permission-denied', 'Directors only');
}

async function requireStaff(auth: CallableRequest['auth']) {
  if (!auth) throw new HttpsError('unauthenticated', 'Sign in required');
  if (auth.token.role !== 'director' && auth.token.role !== 'counsellor') {
    throw new HttpsError('permission-denied', 'Staff only');
  }
}

export const createCounsellor = onCall(
  { region: REGION, maxInstances: 3, enforceAppCheck: true },
  async (req) => {
    await requireDirector(req.auth);
    const { name, email, tempPassword } = req.data as {
      name: string;
      email: string;
      tempPassword: string;
    };

    if (typeof name !== 'string' || !name.trim()) {
      throw new HttpsError('invalid-argument', 'Name is required');
    }
    if (typeof email !== 'string' || !email.trim()) {
      throw new HttpsError('invalid-argument', 'Email is required');
    }
    if (typeof tempPassword !== 'string' || tempPassword.length < 8) {
      throw new HttpsError('invalid-argument', 'Password must be at least 8 characters');
    }

    const user = await getAuth().createUser({
      email,
      password: tempPassword,
      displayName: name,
    });
    await getAuth().setCustomUserClaims(user.uid, { role: 'counsellor' });

    await getFirestore().doc(`users/${user.uid}`).set({
      name,
      email,
      role: 'counsellor',
      active: true,
      createdAt: FieldValue.serverTimestamp(),
      createdBy: req.auth!.uid,
    });
    return { uid: user.uid };
  }
);

export const setCounsellorActive = onCall(
  { region: REGION, maxInstances: 3, enforceAppCheck: true },
  async (req) => {
    await requireDirector(req.auth);
    const { uid, active } = req.data as { uid: string; active: boolean };

    if (typeof uid !== 'string' || !uid) {
      throw new HttpsError('invalid-argument', 'Missing user');
    }

    await getAuth().updateUser(uid, { disabled: !active });
    await getFirestore().doc(`users/${uid}`).update({ active });
    if (!active) await getAuth().revokeRefreshTokens(uid); // kill the cached token
    return { ok: true };
  }
);

/**
 * Study-abroad students get their own portal login, created by whoever
 * registers them (director or counsellor) — not a director-only action,
 * since counsellors do most of the registration work.
 */
export const createStudentLogin = onCall(
  { region: REGION, maxInstances: 3, enforceAppCheck: true },
  async (req) => {
    await requireStaff(req.auth);
    const { studentId, email, tempPassword } = req.data as {
      studentId: string;
      email: string;
      tempPassword: string;
    };

    if (typeof studentId !== 'string' || !studentId) {
      throw new HttpsError('invalid-argument', 'Missing student');
    }
    if (typeof email !== 'string' || !email.trim()) {
      throw new HttpsError('invalid-argument', 'Email is required');
    }
    if (typeof tempPassword !== 'string' || tempPassword.length < 8) {
      throw new HttpsError('invalid-argument', 'Password must be at least 8 characters');
    }

    const db = getFirestore();
    const studentRef = db.doc(`students/${studentId}`);
    const studentSnap = await studentRef.get();
    if (!studentSnap.exists) throw new HttpsError('not-found', 'Student not found');
    const student = studentSnap.data()!;

    if (student.program !== 'study_abroad') {
      throw new HttpsError(
        'failed-precondition',
        'Only Study Abroad students get a portal login'
      );
    }
    if (student.portalUid) {
      throw new HttpsError('failed-precondition', 'This student already has a login');
    }

    const user = await getAuth().createUser({
      email,
      password: tempPassword,
      displayName: student.name,
    });
    await getAuth().setCustomUserClaims(user.uid, { role: 'student', studentId });

    await studentRef.update({
      portalUid: user.uid,
      portalEmail: email,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { uid: user.uid };
  }
);

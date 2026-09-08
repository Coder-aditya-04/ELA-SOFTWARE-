import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

const createStudentLoginCallable = httpsCallable<
  { studentId: string; email: string; tempPassword: string },
  { uid: string }
>(functions, 'createStudentLogin');

export async function createStudentLogin(input: {
  studentId: string;
  email: string;
  tempPassword: string;
}): Promise<string> {
  const res = await createStudentLoginCallable(input);
  return res.data.uid;
}

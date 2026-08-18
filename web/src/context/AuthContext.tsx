import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import type { Role } from '@ela/shared';
import { isRole } from '@ela/shared';
import { auth } from '../lib/firebase';

interface AuthState {
  user: User | null;
  role: Role | null;
  /** Only set when role === 'student' — ties the login to one student record. */
  studentId: string | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshClaims: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

async function readClaims(user: User | null): Promise<{ role: Role | null; studentId: string | null }> {
  if (!user) return { role: null, studentId: null };
  // force refresh so a just-revoked token can't linger past its cache window
  const token = await user.getIdTokenResult(true);
  const claimRole = token.claims.role;
  const role = isRole(claimRole) ? claimRole : null;
  const studentId =
    role === 'student' && typeof token.claims.studentId === 'string'
      ? token.claims.studentId
      : null;
  return { role, studentId };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      const claims = await readClaims(nextUser);
      setRole(claims.role);
      setStudentId(claims.studentId);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const refreshClaims = async () => {
    const claims = await readClaims(auth.currentUser);
    setRole(claims.role);
    setStudentId(claims.studentId);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, role, studentId, loading, signOut, refreshClaims }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { Navigate, useLocation } from 'react-router-dom';
import { auth } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});
type FormValues = z.infer<typeof schema>;

function friendlyError(code: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return "That email or password doesn't match our records.";
    case 'auth/user-disabled':
      return 'This account has been deactivated. Contact the director.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a bit and try again.';
    default:
      return "Couldn't sign in. Check the connection and try again.";
  }
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function Login() {
  const { user, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [showPw, setShowPw] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  if (!loading && user) {
    const from = (location.state as { from?: Location })?.from?.pathname ?? '/';
    return <Navigate to={from} replace />;
  }

  const onSubmit = async ({ email, password }: FormValues) => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      setAuthError(friendlyError(code));
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-[22px] px-5 py-10"
      style={{
        background:
          'radial-gradient(900px 620px at 50% -10%, rgba(27,90,158,0.30), transparent 70%), var(--bg)',
      }}
      data-screen-label="Login"
    >
      <button
        type="button"
        onClick={toggleTheme}
        className="glass absolute right-5 top-5 h-10 rounded-pill border border-line bg-surface px-3.5 text-sm font-semibold text-ink"
      >
        {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
      </button>

      <img
        src="/assets/ela-logo-transparent.png"
        alt="English Learning Academy & Study Abroad Consultancy"
        className="block w-[210px]"
      />

      <div className="glass animate-riseIn flex w-full max-w-[420px] flex-col gap-[18px] rounded-card border border-line bg-surface p-[30px] shadow-card">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-brand-2">
              {greeting()} 👋
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">
              Institute sign in
            </h1>
          </div>
          <span className="rounded-pill border border-line bg-tint px-2.5 py-1.5 font-mono text-[11px] text-brand">
            NASHIK
          </span>
        </div>
        <p className="m-0 text-sm leading-relaxed text-muted">
          Your account decides what you see — the director's totals, or your own desk.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-[18px]">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">
              Email
            </span>
            <input
              type="email"
              autoComplete="username"
              placeholder="raginee@elanashik.in"
              className="h-12 rounded-card border border-field-line px-3.5 text-base"
              {...register('email')}
            />
            {errors.email && (
              <span className="text-xs text-accent">{errors.email.message}</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">
              Password
            </span>
            <div className="relative flex">
              <input
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                className="h-12 flex-1 rounded-card border border-field-line px-3.5 pr-[70px] text-base"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-1.5 top-2 h-8 rounded px-2.5 text-xs font-semibold uppercase tracking-wide text-brand-2 hover:bg-tint"
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>
            {errors.password && (
              <span className="text-xs text-accent">{errors.password.message}</span>
            )}
          </label>

          {authError && (
            <div className="rounded-card border border-accent border-l-[3px] bg-[rgba(239,91,52,0.10)] px-3.5 py-3 text-sm leading-snug">
              ⚠️ {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={signingIn}
            className="h-[50px] rounded-card border-0 text-base font-bold text-white transition-[filter] hover:brightness-[1.14] disabled:opacity-60"
            style={{ background: 'linear-gradient(120deg, #0A1F3C, #1B5A9E)' }}
          >
            {signingIn ? 'Signing in…' : 'Sign in →'}
          </button>
        </form>

        <p className="m-0 text-center text-[13px] leading-relaxed text-muted">
          New staff account? Ask the director to add you. · Password lost? The director resets
          it.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {['🗣️ English Speaking', '📘 IELTS', '✈️ Study Abroad'].map((chip) => (
          <span
            key={chip}
            className="glass rounded-pill border border-line bg-surface px-3 py-1.5 text-xs text-muted"
          >
            {chip}
          </span>
        ))}
      </div>
    </div>
  );
}

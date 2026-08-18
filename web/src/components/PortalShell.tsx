import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function PortalShell() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div className="glass sticky top-0 z-40 border-b border-line bg-surface shadow-card">
        <div className="mx-auto flex max-w-[880px] items-center gap-4 px-[22px] py-3">
          <img src="/assets/ela-mark.png" alt="ELA" className="block h-[34px]" />
          <div className="font-display text-base font-bold tracking-tight">
            Your Study Abroad file
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              title="Switch theme"
              className="h-10 w-10 rounded-pill border border-line bg-surface-2 text-[15px] hover:bg-tint"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
            <div className="hidden items-center gap-2 rounded-pill border border-line py-1 pl-1 pr-3 sm:flex">
              <div
                className="grid h-8 w-8 place-items-center rounded-pill text-[12px] font-bold text-[#06121F]"
                style={{ background: 'linear-gradient(140deg, #1B5A9E, #F5B301)' }}
              >
                {(user?.displayName || user?.email || '?').slice(0, 2).toUpperCase()}
              </div>
              <div className="text-[13px] font-semibold leading-tight">
                {user?.displayName || user?.email}
              </div>
            </div>
            <button
              type="button"
              title="Sign out"
              onClick={handleSignOut}
              className="h-10 w-10 rounded-pill border border-line text-[15px] text-accent hover:bg-[rgba(239,91,52,0.10)]"
            >
              ⏻
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center px-4 py-6">
        <div className="w-full max-w-[880px]">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

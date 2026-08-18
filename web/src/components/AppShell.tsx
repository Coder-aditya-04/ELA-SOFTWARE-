import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { NAV_ITEMS } from '../routes/nav';

function initialsOf(nameOrEmail: string): string {
  const base = nameOrEmail.includes('@') ? nameOrEmail.split('@')[0] : nameOrEmail;
  const parts = base.trim().split(/\s+/).filter(Boolean);
  const chars = parts.length >= 2 ? [parts[0][0], parts[1][0]] : [base.slice(0, 2)];
  return chars.join('').toUpperCase();
}

const ROLE_LABEL: Record<string, string> = {
  director: "Director's console",
  counsellor: 'Counsellor desk',
};

export function AppShell() {
  const { user, role, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const displayName = user?.displayName || user?.email || 'Staff';
  const items = NAV_ITEMS.filter((item) => !item.roles || (role && item.roles.includes(role)));

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div
        className="glass sticky top-0 z-40 border-b border-line bg-surface shadow-card"
        data-print-hide="1"
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-4 px-[22px] py-3">
          <span className="rounded-pill border border-line bg-tint px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide text-brand">
            {role ? ROLE_LABEL[role] : ''}
          </span>
          <img src="/assets/ela-mark.png" alt="ELA" className="block h-[34px]" />
          <div className="whitespace-nowrap font-display text-base font-bold tracking-tight">
            ELA Nashik Centre <span className="font-medium text-muted">(College Rd)</span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden h-10 items-center gap-2 whitespace-nowrap rounded-pill border border-field-line px-3.5 text-sm font-semibold sm:flex">
              📍 College Road
            </div>
            <button
              type="button"
              title="Needs attention"
              className="relative h-10 w-10 rounded-pill border border-line bg-tint text-[15px] hover:bg-tint-2"
            >
              🔔
              <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-pill bg-accent px-1 font-mono text-[10px] text-white">
                0
              </span>
            </button>
            <button
              type="button"
              title="Switch theme"
              onClick={toggleTheme}
              className="h-10 w-10 rounded-pill border border-line bg-surface-2 text-[15px] hover:bg-tint"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
            <div className="flex items-center gap-2 rounded-pill border border-line py-1 pl-1 pr-3">
              <div
                className="grid h-8 w-8 place-items-center rounded-pill text-[12px] font-bold text-[#06121F]"
                style={{ background: 'linear-gradient(140deg, #1B5A9E, #F5B301)' }}
              >
                {initialsOf(displayName)}
              </div>
              <div className="leading-tight">
                <div className="text-[13px] font-semibold">{displayName}</div>
                <div className="text-[11px] text-muted capitalize">{role ?? ''}</div>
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

        <div className="mx-auto max-w-[1440px] px-[22px]">
          <nav className="flex gap-1.5 overflow-x-auto">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 whitespace-nowrap rounded-t-lg px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'border-b-2 border-brand text-brand'
                      : 'border-b-2 border-transparent text-muted hover:text-ink'
                  }`
                }
              >
                <span className="text-sm">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center px-4 py-6">
        <div className="w-full max-w-[1440px]">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

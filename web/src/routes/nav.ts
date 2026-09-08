import type { Role } from '@ela/shared';

export interface NavItem {
  to: string;
  icon: string;
  label: string;
  /** omit to show for every role */
  roles?: Role[];
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', icon: '🏠', label: 'Dashboard' },
  { to: '/enquiries', icon: '📋', label: 'Enquiries' },
  { to: '/students', icon: '🎓', label: 'Students' },
  { to: '/fees', icon: '💳', label: 'Fees' },
  { to: '/attendance', icon: '✅', label: 'Attendance' },
  { to: '/reminders', icon: '🔔', label: 'Reminders' },
  { to: '/expenses', icon: '💰', label: 'Expenses', roles: ['director'] },
  { to: '/reports', icon: '📊', label: 'Reports', roles: ['director'] },
  { to: '/counsellors', icon: '👥', label: 'Counsellors', roles: ['director'] },
];

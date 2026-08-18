export type Role = 'director' | 'counsellor' | 'student';
export type StaffRole = 'director' | 'counsellor';

export function isRole(value: unknown): value is Role {
  return value === 'director' || value === 'counsellor' || value === 'student';
}

export function isStaffRole(value: unknown): value is StaffRole {
  return value === 'director' || value === 'counsellor';
}

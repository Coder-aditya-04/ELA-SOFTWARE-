import { doc, getDoc, setDoc, Timestamp, updateDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import type { Student } from '@ela/shared';
import { db } from './firebase';
import { listBatches } from './batches';
import { listStudentsInBatch, listStudentsWithPendingBalance } from './students';
import { listAttendanceForBatch } from './attendance';

export interface ReminderTemplates {
  feeDue: string;
  lowAttendance: string;
}

export const DEFAULT_TEMPLATES: ReminderTemplates = {
  feeDue:
    "Hi, this is a reminder from ELA Nashik Centre — {name}'s fee of ₹{amount} was due on {due_date}. Please pay at your earliest convenience. Thank you!",
  lowAttendance:
    'Hi, this is ELA Nashik Centre — {name} has attended only {percent}% of classes in {month}. Please encourage regular attendance.',
};

export function waLink(contact: string, message: string): string {
  const digits = contact.replace(/\D/g, '').slice(-10);
  return `https://wa.me/91${digits}?text=${encodeURIComponent(message)}`;
}

export function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => vars[key] ?? match);
}

export async function getTemplates(): Promise<ReminderTemplates> {
  const snap = await getDoc(doc(db, 'settings', 'templates'));
  if (!snap.exists()) return DEFAULT_TEMPLATES;
  const d = snap.data();
  return {
    feeDue: d.feeDue ?? DEFAULT_TEMPLATES.feeDue,
    lowAttendance: d.lowAttendance ?? DEFAULT_TEMPLATES.lowAttendance,
  };
}

export async function saveTemplates(templates: ReminderTemplates): Promise<void> {
  await setDoc(doc(db, 'settings', 'templates'), templates, { merge: true });
}

export async function markReminded(studentId: string): Promise<void> {
  await updateDoc(doc(db, 'students', studentId), { lastReminderAt: Timestamp.now() });
}

function remindedToday(student: Student): boolean {
  if (!student.lastReminderAt) return false;
  const last = new Date(student.lastReminderAt);
  const now = new Date();
  return (
    last.getFullYear() === now.getFullYear() &&
    last.getMonth() === now.getMonth() &&
    last.getDate() === now.getDate()
  );
}

export interface ReminderRow {
  studentId: string;
  name: string;
  parentContact: string;
  figure: string;
  message: string;
  href: string;
  alreadyReminded: boolean;
}

/** Registered students with an outstanding balance, most owed first. */
export async function computeFeeDueRows(template: string): Promise<ReminderRow[]> {
  const students = await listStudentsWithPendingBalance();
  return students.map((s) => {
    const nextInstallment = s.installments.find((i) => !i.paid) ?? null;
    const dueDate = nextInstallment ? nextInstallment.dueDate : '';
    const message = interpolate(template, {
      name: s.name,
      amount: String(s.pendingAmount),
      due_date: dueDate || '—',
    });
    return {
      studentId: s.id,
      name: s.name,
      parentContact: s.parentContact,
      figure: `₹${s.pendingAmount}`,
      message,
      href: waLink(s.parentContact || s.contact, message),
      alreadyReminded: remindedToday(s),
    };
  });
}

/** Iterates active batches (bounded, small) rather than the whole student/attendance collection. */
export async function computeLowAttendanceRows(
  template: string,
  thresholdPercent = 75
): Promise<ReminderRow[]> {
  const batches = await listBatches({ activeOnly: true });
  const monthKey = format(new Date(), 'yyyy-MM');
  const monthLabel = format(new Date(), 'MMMM');

  const rows: ReminderRow[] = [];
  for (const batch of batches) {
    const [roster, days] = await Promise.all([
      listStudentsInBatch(batch.id),
      listAttendanceForBatch(batch.id),
    ]);
    const monthDays = days.filter((d) => d.date.slice(0, 7) === monthKey);
    if (monthDays.length === 0 || roster.length === 0) continue;

    for (const s of roster) {
      let present = 0;
      let total = 0;
      for (const d of monthDays) {
        const mark = d.records[s.id];
        if (mark) {
          total += 1;
          if (mark === 'P') present += 1;
        }
      }
      if (total === 0) continue;
      const pct = Math.round((present / total) * 100);
      if (pct >= thresholdPercent) continue;

      const message = interpolate(template, {
        name: s.name,
        percent: String(pct),
        month: monthLabel,
      });
      rows.push({
        studentId: s.id,
        name: s.name,
        parentContact: s.parentContact,
        figure: `${pct}%`,
        message,
        href: waLink(s.parentContact || s.contact, message),
        alreadyReminded: remindedToday(s),
      });
    }
  }
  return rows.sort((a, b) => parseInt(a.figure) - parseInt(b.figure));
}

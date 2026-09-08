import { addDoc, collection, getDocs, orderBy, query, Timestamp } from 'firebase/firestore';
import type { Expense, ExpenseCategory, ExpensePaidMode } from '@ela/shared';
import { db } from './firebase';

const expensesCol = collection(db, 'expenses');

function dateOnlyToTimestamp(iso: string): Timestamp {
  const [y, m, d] = iso.split('-').map(Number);
  return Timestamp.fromDate(new Date(y, (m ?? 1) - 1, d ?? 1));
}

function toExpense(id: string, d: any): Expense {
  return {
    id,
    category: d.category,
    description: d.description ?? '',
    amount: d.amount,
    spentOn: (d.spentOn as Timestamp).toDate().toISOString().slice(0, 10),
    paidMode: d.paidMode,
    addedBy: d.addedBy,
    addedByName: d.addedByName ?? '',
    createdAt: d.createdAt ? d.createdAt.toDate().toISOString() : '',
  };
}

/** One unfiltered fetch — category totals and the filtered table both reduce from this in JS. */
export async function listExpenses(): Promise<Expense[]> {
  const snap = await getDocs(query(expensesCol, orderBy('spentOn', 'desc')));
  return snap.docs.map((d) => toExpense(d.id, d.data()));
}

export interface ExpenseDraft {
  category: ExpenseCategory;
  description: string;
  amount: number;
  spentOn: string;
  paidMode: ExpensePaidMode;
}

export async function createExpense(
  draft: ExpenseDraft,
  addedBy: string,
  addedByName: string
): Promise<void> {
  await addDoc(expensesCol, {
    category: draft.category,
    description: draft.description.trim(),
    amount: draft.amount,
    spentOn: dateOnlyToTimestamp(draft.spentOn),
    paidMode: draft.paidMode,
    addedBy,
    addedByName,
    createdAt: Timestamp.now(),
  });
}

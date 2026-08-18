export type ExpenseCategory =
  | 'salary'
  | 'rent'
  | 'advertising'
  | 'petrol'
  | 'utilities'
  | 'other';

export type ExpensePaidMode = 'cash' | 'upi' | 'cheque' | 'bank_transfer';

export interface Expense {
  id: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  spentOn: string; // ISO yyyy-MM-dd
  paidMode: ExpensePaidMode;
  addedBy: string;
  addedByName: string;
  createdAt: string;
}

export const EXPENSE_CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  salary: 'Salary',
  rent: 'Rent',
  advertising: 'Advertising',
  petrol: 'Petrol',
  utilities: 'Utilities',
  other: 'Other',
};

export const EXPENSE_PAID_MODE_LABEL: Record<ExpensePaidMode, string> = {
  cash: 'Cash',
  upi: 'UPI',
  cheque: 'Cheque',
  bank_transfer: 'Bank transfer',
};

export const HOME_STATE = 'Maharashtra';

export interface GstResult {
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function computeGst(
  amount: number,
  rate: number | null,
  basis: 'inclusive' | 'exclusive' | null,
  state: string
): GstResult {
  if (!rate || !basis) {
    return { taxable: r2(amount), cgst: 0, sgst: 0, igst: 0, total: r2(amount) };
  }

  let taxable: number, tax: number;

  if (basis === 'exclusive') {
    taxable = r2(amount);
    tax = r2((amount * rate) / 100);
  } else {
    // back-calculate out of the gross
    taxable = r2(amount / (1 + rate / 100));
    tax = r2(amount - taxable); // keeps taxable + tax === amount exactly
  }

  const interState = state.trim().toLowerCase() !== HOME_STATE.toLowerCase();

  if (interState) {
    return { taxable, cgst: 0, sgst: 0, igst: tax, total: r2(taxable + tax) };
  }
  // split the already-rounded total tax so halves always re-add to it
  const cgst = r2(tax / 2);
  const sgst = r2(tax - cgst);
  return { taxable, cgst, sgst, igst: 0, total: r2(taxable + cgst + sgst) };
}

/** Indian FY: April 1 to March 31. Returns '26-27'. */
export function financialYear(d: Date): string {
  const y = d.getFullYear();
  const m = d.getMonth(); // 0 = Jan
  const start = m >= 3 ? y : y - 1;
  return `${String(start % 100).padStart(2, '0')}-${String((start + 1) % 100).padStart(2, '0')}`;
}

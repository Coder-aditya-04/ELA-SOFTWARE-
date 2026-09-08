const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function convertTwoDigit(n: number): string {
  if (n < 20) return ONES[n];
  const tens = Math.floor(n / 10);
  const rest = n % 10;
  return TENS[tens] + (rest ? ` ${ONES[rest]}` : '');
}

function convertHundreds(n: number): string {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);
  if (rest) parts.push(convertTwoDigit(rest));
  return parts.join(' ');
}

/** Indian grouping: crore (1,00,00,000), lakh (1,00,000), thousand, then hundreds. */
function convertInteger(n: number): string {
  if (n === 0) return 'Zero';

  const crore = Math.floor(n / 1e7);
  n %= 1e7;
  const lakh = Math.floor(n / 1e5);
  n %= 1e5;
  const thousand = Math.floor(n / 1e3);
  n %= 1e3;
  const rest = n;

  const parts: string[] = [];
  if (crore) parts.push(`${convertTwoDigit(crore)} Crore`);
  if (lakh) parts.push(`${convertTwoDigit(lakh)} Lakh`);
  if (thousand) parts.push(`${convertTwoDigit(thousand)} Thousand`);
  if (rest) parts.push(convertHundreds(rest));
  return parts.join(' ');
}

/** '6400' -> 'Six Thousand Four Hundred Rupees Only'. Indian system: lakh/crore, not million. */
export function numberToWords(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  let result = `${convertInteger(rupees)} Rupees`;
  if (paise > 0) {
    result += ` and ${convertInteger(paise)} Paise`;
  }
  return `${result} Only`;
}

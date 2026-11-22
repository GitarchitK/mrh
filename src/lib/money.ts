/**
 * Precise currency and monetary calculations using integer paise.
 * Avoids binary floating-point representation bugs (e.g. 0.1 + 0.2 !== 0.3).
 * 1 Rupee = 100 Paise.
 */

/**
 * Converts integer paise to Indian Rupee formatted string (e.g., ₹1,450.00 or ₹1,450)
 */
export function formatPaiseToINR(paise: number = 0, includeDecimals = false): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Converts Rupees (decimal or integer number) to integer Paise
 */
export function rupeesToPaise(rupees: number | string): number {
  const num = typeof rupees === 'string' ? parseFloat(rupees) : rupees;
  if (isNaN(num)) return 0;
  return Math.round(num * 100);
}

/**
 * Converts Paise to Rupees as a number
 */
export function paiseToRupees(paise: number): number {
  return paise / 100;
}

/**
 * Calculates line item total in paise
 */
export function calculateLineTotalPaise(quantity: number, unitPricePaise: number): number {
  const q = Math.max(0, Math.floor(quantity));
  const p = Math.max(0, Math.round(unitPricePaise));
  return q * p;
}

/**
 * Calculates invoice or estimate totals safely in paise
 */
export function calculateTotalsPaise(
  subtotalPaise: number,
  discountPaise: number = 0,
  taxRatePercent: number = 0,
  taxEnabled: boolean = false
): {
  subtotalPaise: number;
  discountPaise: number;
  taxablePaise: number;
  taxPaise: number;
  totalPaise: number;
} {
  const subtotal = Math.max(0, Math.round(subtotalPaise));
  const discount = Math.min(subtotal, Math.max(0, Math.round(discountPaise)));
  const taxablePaise = subtotal - discount;

  let taxPaise = 0;
  if (taxEnabled && taxRatePercent > 0) {
    taxPaise = Math.round((taxablePaise * taxRatePercent) / 100);
  }

  const totalPaise = taxablePaise + taxPaise;

  return {
    subtotalPaise: subtotal,
    discountPaise: discount,
    taxablePaise,
    taxPaise,
    totalPaise,
  };
}

/**
 * Converts integer paise to Indian English words (e.g., "Rupees Three Thousand Four Hundred Only")
 */
export function paiseToWordsINR(paise: number = 0): string {
  const rupees = Math.floor(Math.max(0, paise) / 100);
  if (rupees === 0) return 'Rupees Zero Only';

  const singleDigits = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const teenDigits = [
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tensDigits = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertTwoDigits(n: number): string {
    if (n === 0) return '';
    if (n < 10) return singleDigits[n];
    if (n < 20) return teenDigits[n - 10];
    const ten = Math.floor(n / 10);
    const unit = n % 10;
    return `${tensDigits[ten]}${unit > 0 ? ' ' + singleDigits[unit] : ''}`;
  }

  function convertThreeDigits(n: number): string {
    const hundred = Math.floor(n / 100);
    const rem = n % 100;
    let res = '';
    if (hundred > 0) {
      res += `${singleDigits[hundred]} Hundred`;
      if (rem > 0) res += ' ';
    }
    if (rem > 0) {
      res += convertTwoDigits(rem);
    }
    return res;
  }

  const crore = Math.floor(rupees / 10000000);
  let rem = rupees % 10000000;

  const lakh = Math.floor(rem / 100000);
  rem = rem % 100000;

  const thousand = Math.floor(rem / 1000);
  rem = rem % 1000;

  let words = '';
  if (crore > 0) {
    words += `${convertTwoDigits(crore)} Crore `;
  }
  if (lakh > 0) {
    words += `${convertTwoDigits(lakh)} Lakh `;
  }
  if (thousand > 0) {
    words += `${convertTwoDigits(thousand)} Thousand `;
  }
  if (rem > 0) {
    words += `${convertThreeDigits(rem)} `;
  }

  return `Rupees ${words.trim()} Only`;
}

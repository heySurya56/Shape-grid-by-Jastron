/**
 * POWER GRID — BigInt Mathematical Utilities
 * Guarantees exact precision for arbitrary integer bases (B > 1) and unlimited exponents.
 * Never coerces large BigInt values to lossy IEEE-754 Numbers.
 */

import type { BigIntString } from '../types';

export function parseSafeBigInt(
  value: BigIntString | number | bigint | null | undefined,
  fallback: bigint = 0n
): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return fallback;
    return BigInt(Math.trunc(value));
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^-?\d+$/.test(trimmed)) {
      try {
        return BigInt(trimmed);
      } catch {
        return fallback;
      }
    }
  }
  return fallback;
}

export function powBigInt(base: number, exponent: number): bigint {
  const safeBase = Math.max(2, Math.trunc(base));
  const safeExp = Math.max(0, Math.trunc(exponent));
  return BigInt(safeBase) ** BigInt(safeExp);
}

export function addBigIntStr(a: BigIntString, b: BigIntString): BigIntString {
  return (parseSafeBigInt(a) + parseSafeBigInt(b)).toString();
}

export function maxBigIntStr(a: BigIntString, b: BigIntString): BigIntString {
  const ba = parseSafeBigInt(a);
  const bb = parseSafeBigInt(b);
  return (ba >= bb ? ba : bb).toString();
}

export function compareBigIntStr(a: BigIntString, b: BigIntString): -1 | 0 | 1 {
  const ba = parseSafeBigInt(a);
  const bb = parseSafeBigInt(b);
  if (ba < bb) return -1;
  if (ba > bb) return 1;
  return 0;
}

/**
 * Adds thousand separators cleanly to an arbitrarily large BigInt decimal string.
 */
export function formatExactBigInt(valueStr: BigIntString): string {
  const cleaned = parseSafeBigInt(valueStr).toString();
  const isNeg = cleaned.startsWith('-');
  const digits = isNeg ? cleaned.slice(1) : cleaned;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return isNeg ? `-${grouped}` : grouped;
}

const COMPACT_SUFFIXES: ReadonlyArray<{ thresholdDigits: number; divisorPow: number; suffix: string }> = [
  { thresholdDigits: 7, divisorPow: 6, suffix: 'M' },
  { thresholdDigits: 10, divisorPow: 9, suffix: 'B' },
  { thresholdDigits: 13, divisorPow: 12, suffix: 'T' },
  { thresholdDigits: 16, divisorPow: 15, suffix: 'Qa' },
  { thresholdDigits: 19, divisorPow: 18, suffix: 'Qi' },
  { thresholdDigits: 22, divisorPow: 21, suffix: 'Sx' },
  { thresholdDigits: 25, divisorPow: 24, suffix: 'Sp' },
];

function formatCompactWithDecimals(digits: string, divisorPow: number, suffix: string): string {
  const wholeEnd = digits.length - divisorPow;
  const whole = digits.slice(0, wholeEnd);
  const fracRaw = digits.slice(wholeEnd, wholeEnd + 2);
  const frac = fracRaw.replace(/0+$/, '');
  if (!frac || whole.length >= 3) {
    return `${whole}${suffix}`;
  }
  return `${whole}.${frac}${suffix}`;
}

/**
 * Formats a tile value cleanly so it ALWAYS stays legible inside a fixed board cell,
 * regardless of whether the value is `2`, `195312`, `10^14`, or `99^30`.
 */
export function formatTileValue(
  valueStr: BigIntString,
  base?: number,
  exponent?: number
): { label: string; isCompact: boolean; exact: string } {
  const normalized = parseSafeBigInt(valueStr).toString();
  const exact = formatExactBigInt(normalized);
  const digits = normalized.startsWith('-') ? normalized.slice(1) : normalized;

  if (digits.length <= 6) {
    return { label: normalized, isCompact: false, exact };
  }

  for (let i = COMPACT_SUFFIXES.length - 1; i >= 0; i--) {
    const entry = COMPACT_SUFFIXES[i];
    if (digits.length >= entry.thresholdDigits && digits.length < entry.thresholdDigits + 3) {
      return {
        label: formatCompactWithDecimals(digits, entry.divisorPow, entry.suffix),
        isCompact: true,
        exact,
      };
    }
  }

  // Beyond Septillions (10^27+): display crisp power or scientific notation
  if (base !== undefined && exponent !== undefined && base <= 999) {
    return {
      label: `${base}^${exponent}`,
      isCompact: true,
      exact,
    };
  }

  const mantissa = `${digits[0]}.${digits.slice(1, 3)}`;
  const exp10 = digits.length - 1;
  return {
    label: `${mantissa}e${exp10}`,
    isCompact: true,
    exact,
  };
}

/**
 * Formats scores for HUD and stats cards without losing precision or overflowing cards.
 */
export function formatScoreValue(scoreStr: BigIntString): { label: string; exact: string } {
  const normalized = parseSafeBigInt(scoreStr).toString();
  const exact = formatExactBigInt(normalized);
  const digits = normalized.startsWith('-') ? normalized.slice(1) : normalized;

  if (digits.length <= 9) {
    return { label: exact, exact };
  }

  for (let i = COMPACT_SUFFIXES.length - 1; i >= 0; i--) {
    const entry = COMPACT_SUFFIXES[i];
    if (digits.length >= entry.thresholdDigits && digits.length < entry.thresholdDigits + 3) {
      return {
        label: formatCompactWithDecimals(digits, entry.divisorPow, entry.suffix),
        exact,
      };
    }
  }

  const mantissa = `${digits[0]}.${digits.slice(1, 3)}`;
  const exp10 = digits.length - 1;
  return {
    label: `${mantissa}e${exp10}`,
    exact,
  };
}

/**
 * Generates a live progression preview sequence for any base and starting exponent.
 */
export function getProgressionPreview(
  base: number,
  startingExponent: number = 1,
  count: number = 6
): Array<{ exponent: number; valueStr: BigIntString; label: string; exact: string }> {
  const safeBase = Math.max(2, Math.trunc(base));
  const safeStart = Math.max(1, Math.trunc(startingExponent));
  const out: Array<{ exponent: number; valueStr: BigIntString; label: string; exact: string }> = [];
  for (let i = 0; i < count; i++) {
    const exp = safeStart + i;
    const valStr = powBigInt(safeBase, exp).toString();
    const formatted = formatTileValue(valStr, safeBase, exp);
    out.push({
      exponent: exp,
      valueStr: valStr,
      label: formatted.label,
      exact: formatted.exact,
    });
  }
  return out;
}

/**
 * Computes sensible default target exponent for a given base (e.g., Base 2 -> 2^11 = 2048,
 * Base 3 -> 3^8 = 6561, Base 5 -> 5^7 = 78125, Base 10 -> 10^6 = 1,000,000).
 */
export function getDefaultTargetExponent(base: number, startingExponent: number = 1): number {
  const steps = base === 2 ? 10 : base === 3 ? 7 : base <= 6 ? 6 : 5;
  return startingExponent + steps;
}

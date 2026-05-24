/**
 * Shared helpers used across all levels.
 *
 * Serial convention:
 *   Always 6 characters. Characters 1..5 are random letters or digits,
 *   the LAST character is ALWAYS a digit (0-9). This eliminates the
 *   "is the last character a letter?" ambiguity from the v1 game.
 *
 * Parity convention:
 *   For any character: digit → its numeric value;
 *                      letter → A=1, B=2, ..., Z=26.
 *   Then odd/even tested on the resulting number.
 */
export function genSerial(): string {
  const pool = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const digits = '0123456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += pool[Math.floor(Math.random() * pool.length)];
  s += digits[Math.floor(Math.random() * digits.length)];
  return s;
}

/** Returns the last digit of the serial (always defined under new convention). */
export function lastDigit(serial: string): number {
  return +serial[serial.length - 1];
}

/** A=1, B=2, ..., Z=26; digits map to themselves. */
export function charValue(ch: string): number {
  if (/[0-9]/.test(ch)) return +ch;
  return ch.toUpperCase().charCodeAt(0) - 64;
}

export function isOdd(n: number): boolean { return n % 2 === 1; }
export function isEven(n: number): boolean { return n % 2 === 0; }

export function vowelsIn(s: string): number {
  return (s.match(/[AEIOU]/gi) || []).length;
}
export function consonantsIn(s: string): number {
  return (s.match(/[BCDFGHJKLMNPQRSTVWXYZ]/gi) || []).length;
}
export function lettersIn(s: string): string[] {
  return (s.match(/[A-Z]/gi) || []).map(c => c.toUpperCase());
}
export function digitsIn(s: string): number[] {
  return (s.match(/[0-9]/g) || []).map(c => +c);
}

export function rnd(n: number): number { return Math.floor(Math.random() * n); }
export function pick<T>(a: T[]): T { return a[rnd(a.length)]; }
export function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** CSS color for a wire/symbol token name. */
export function cssColor(name: string): string {
  return ({
    red: '#ff3344', blue: '#3a8dff', yellow: '#ffd400',
    green: '#00ff88', white: '#e6f0ff', black: '#444',
    purple: '#b265ff', orange: '#ff8a2a', cyan: '#00f0ff', magenta: '#ff2ea8',
  } as Record<string, string>)[name] || '#888';
}

/** Color score used in some puzzle rules. Stable, documented. */
export const COLOR_SCORE: Record<string, number> = {
  red: 1, blue: 2, yellow: 3, green: 4, white: 5, black: 6,
  purple: 7, orange: 8,
};

/**
 * ISO/IEC 16388 Code 39 encoder (no check digit, symbology identifier ]A0).
 * Matches the official AIT/Krungthai student ID card barcode format.
 * Pure TypeScript, zero external dependencies.
 */

export const CODE39_PATTERNS: Readonly<Record<string, string>> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn',
  '+': 'nwnnnwnwn',
  '%': 'nnnwnwnwn',
  '*': 'nwnnwnwnn',
};

const NARROW_MODULES = 1;
const WIDE_MODULES = 3;

function patternToBinary(pattern: string): string {
  let out = '';
  for (let i = 0; i < pattern.length; i++) {
    const bit = i % 2 === 0 ? '1' : '0';
    const width = pattern[i] === 'w' ? WIDE_MODULES : NARROW_MODULES;
    out += bit.repeat(width);
  }
  return out;
}

export interface Code39Result {
  modules: string;
  encodedText: string;
  narrowModules: number;
  wideModules: number;
}

/**
 * Encodes a string into ISO/IEC 16388 Code 39 modules using a 3:1 wide-to-narrow ratio,
 * wrapped in '*' start/stop characters with no check digit (]A0).
 */
export function encodeCode39(input: string): Code39Result {
  if (input.length === 0) {
    throw new Error('Input must not be empty.');
  }

  const normalized = input.toUpperCase();
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === '*' || !Object.prototype.hasOwnProperty.call(CODE39_PATTERNS, ch)) {
      throw new Error(`Unsupported Code 39 character at index ${i}: "${input[i]}"`);
    }
  }

  const encodedText = `*${normalized}*`;
  const modules = Array.from(encodedText)
    .map((ch) => patternToBinary(CODE39_PATTERNS[ch]))
    .join('0');

  return {
    modules,
    encodedText,
    narrowModules: NARROW_MODULES,
    wideModules: WIDE_MODULES,
  };
}

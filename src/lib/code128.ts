/**
 * ISO/IEC 15417 Code 128 encoder.
 * Pure TypeScript, zero external dependencies.
 */

const CODE128_WIDTHS: readonly string[] = [
  '212222', // 0
  '222122', // 1
  '222221', // 2
  '121223', // 3
  '121322', // 4
  '131222', // 5
  '122213', // 6
  '122312', // 7
  '132212', // 8
  '221213', // 9
  '221312', // 10
  '231212', // 11
  '112232', // 12
  '122132', // 13
  '122231', // 14
  '113222', // 15
  '123122', // 16
  '123221', // 17
  '223211', // 18
  '221132', // 19
  '221231', // 20
  '213212', // 21
  '223112', // 22
  '312131', // 23
  '311222', // 24
  '321122', // 25
  '321221', // 26
  '312212', // 27
  '322112', // 28
  '322211', // 29
  '212123', // 30
  '212321', // 31
  '232121', // 32
  '111323', // 33
  '131123', // 34
  '131321', // 35
  '112313', // 36
  '132113', // 37
  '132311', // 38
  '211313', // 39
  '231113', // 40
  '231311', // 41
  '112133', // 42
  '112331', // 43
  '132131', // 44
  '113123', // 45
  '113321', // 46
  '133121', // 47
  '313121', // 48
  '211331', // 49
  '231131', // 50
  '213113', // 51
  '213311', // 52
  '213131', // 53
  '311123', // 54
  '311321', // 55
  '331121', // 56
  '312113', // 57
  '312311', // 58
  '332111', // 59
  '314111', // 60
  '221411', // 61
  '431111', // 62
  '111224', // 63
  '111422', // 64
  '121124', // 65
  '121421', // 66
  '141122', // 67
  '141221', // 68
  '112214', // 69
  '112412', // 70
  '122114', // 71
  '122411', // 72
  '142112', // 73
  '142211', // 74
  '241211', // 75
  '221114', // 76
  '413111', // 77
  '241112', // 78
  '134111', // 79
  '111242', // 80
  '121142', // 81
  '121241', // 82
  '114212', // 83
  '124112', // 84
  '124211', // 85
  '411212', // 86
  '421112', // 87
  '421211', // 88
  '212141', // 89
  '214121', // 90
  '412121', // 91
  '111143', // 92
  '111341', // 93
  '131141', // 94
  '114113', // 95
  '114311', // 96
  '411113', // 97
  '411311', // 98
  '113141', // 99
  '114131', // 100
  '311141', // 101
  '411131', // 102
  '211412', // 103: Start A
  '211214', // 104: Start B
  '211232', // 105: Start C
  '2331112', // 106: Stop (13 modules)
];

function widthsToBinary(widths: string): string {
  let out = '';
  for (let i = 0; i < widths.length; i++) {
    const bit = i % 2 === 0 ? '1' : '0';
    out += bit.repeat(Number(widths[i]));
  }
  return out;
}

/** Complete 107-entry Code 128 module pattern table (indices 0..106). */
export const CODE128_PATTERNS: readonly string[] = CODE128_WIDTHS.map(widthsToBinary);

const START_B = 104;
const START_C = 105;
const STOP = 106;

export type Code128Subset = 'B' | 'C';

export interface Code128Result {
  modules: string;
  subset: Code128Subset;
  values: number[];
  checksum: number;
}

/**
 * Encodes an input string into ISO/IEC 15417 Code 128 modules.
 * Even-length all-digit strings use Subset C; otherwise falls back to Subset B.
 */
export function encodeCode128(input: string): Code128Result {
  if (input.length === 0) {
    throw new Error('Input must not be empty.');
  }

  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code < 32 || code > 126) {
      throw new Error(`Unsupported character at index ${i}: "${input[i]}"`);
    }
  }

  const useSubsetC = /^\d+$/.test(input) && input.length % 2 === 0;
  const subset: Code128Subset = useSubsetC ? 'C' : 'B';
  const startCode = useSubsetC ? START_C : START_B;

  const dataValues: number[] = [];
  if (useSubsetC) {
    for (let i = 0; i < input.length; i += 2) {
      dataValues.push(Number(input.slice(i, i + 2)));
    }
  } else {
    for (let i = 0; i < input.length; i++) {
      dataValues.push(input.charCodeAt(i) - 32);
    }
  }

  let weightedSum = startCode;
  for (let i = 0; i < dataValues.length; i++) {
    weightedSum += dataValues[i] * (i + 1);
  }
  const checksum = weightedSum % 103;

  const values = [startCode, ...dataValues, checksum, STOP];
  const modules = values.map((v) => CODE128_PATTERNS[v]).join('');

  return { modules, subset, values, checksum };
}

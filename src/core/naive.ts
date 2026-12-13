/**
 * Traditional Naive Entropy Calculator
 * Computes classic pool-based Shannon entropy: L * log2(|Pool|)
 */

import { detectCharacterPool } from './data/char-frequencies.ts';
import type { Derivation, NaiveEntropyResult } from './types.ts';

export function computeNaiveEntropy(password: string): NaiveEntropyResult {
  if (password.length === 0) {
    return {
      bits: 0,
      poolSize: 0,
      classes: [],
      bitsPerChar: 0,
      derivation: {
        id: 'naive',
        label: 'Naive Pool-Based Model',
        totalBits: 0,
        modelBits: 0,
        dataBits: 0,
        segments: [],
      },
    };
  }

  const { poolSize, classes } = detectCharacterPool(password);
  const bitsPerChar = Math.log2(poolSize);
  const bits = password.length * bitsPerChar;

  const derivation: Derivation = {
    id: 'naive-model',
    label: 'Naive Random Charset Model',
    isNaiveReference: true,
    totalBits: bits,
    modelBits: 0,
    dataBits: bits,
    segments: [
      {
        start: 0,
        end: password.length,
        token: password,
        category: 'charset',
        moduleId: 'm_unif',
        moduleName: 'Naive Random Pool',
        baseBits: bits,
        totalDataBits: bits,
        transitionBits: 0,
        transitionProb: 1,
        transitionLabel: 'Uniform Assumption (0b)',
        totalSegmentBits: bits,
        summary: `Uniform Pool (${poolSize}) × ${password.length}`,
        layers: [
          {
            type: 'base',
            module: 'm_unif',
            title: 'Naive Uniform Pool',
            detail: `${password.length} chars × log₂(${poolSize}) [${classes.join(' + ')}]`,
            formula: `${password.length} × ${bitsPerChar.toFixed(2)}b`,
            bits,
          },
        ],
      },
    ],
  };

  return {
    bits,
    poolSize,
    classes,
    bitsPerChar,
    derivation,
  };
}

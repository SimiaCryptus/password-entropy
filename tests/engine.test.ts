import { describe, expect, it } from 'vitest';
import {
  analyzeKeyboardWalk,
  buildPiiDictionary,
  combinationCost,
  computeCounterfactuals,
  computeNaiveEntropy,
  detectCharacterPool,
  eliasDeltaCost,
  eliasGammaCost,
  expandInverseL33t,
  formatCrackTime,
  getCharClass,
  getCorpusCharCost,
  getStepDirection,
  getTopDictionaryWords,
  getTransitionCost,
  log2,
  lookupWord,
  MAX_EVALUATED_LENGTH,
  roundBits,
  samplePassphraseWords,
  shannonCost,
  solvePasswordMDL,
} from '../src/core/index.ts';

describe('Universal coding & crack time primitives', () => {
  it('computes log2, shannonCost, eliasGamma, eliasDelta, combinationCost, roundBits', () => {
    expect(log2(8)).toBeCloseTo(3, 6);
    expect(log2(0)).toBeLessThan(0);
    expect(shannonCost(0.5)).toBeCloseTo(1, 6);
    expect(eliasGammaCost(1)).toBe(1);
    expect(eliasGammaCost(4)).toBe(5);
    expect(eliasDeltaCost(1)).toBe(1);
    expect(eliasDeltaCost(8)).toBeGreaterThan(3);
    expect(combinationCost(6, 2)).toBeCloseTo(Math.log2(15), 6);
    expect(combinationCost(5, 0)).toBe(0);
    expect(roundBits(12.345, 2)).toBe(12.35);
  });

  it('formats crack times across all tiers', () => {
    expect(formatCrackTime(0).tier).toBe('critical');
    expect(formatCrackTime(25).tier).toBe('critical');
    expect(formatCrackTime(36).tier).toBe('weak');
    expect(formatCrackTime(48).tier).toBe('moderate');
    expect(formatCrackTime(60).tier).toBe('strong');
    expect(formatCrackTime(85).tier).toBe('fortress');
    expect(formatCrackTime(120).label).toContain('Heat death');
  });
});

describe('Character frequencies, dictionary, keyboard & l33t tables', () => {
  it('detects character classes and pools accurately', () => {
    expect(getCharClass('a')).toBe('lower');
    expect(getCharClass('Z')).toBe('upper');
    expect(getCharClass('5')).toBe('digit');
    expect(getCharClass('!')).toBe('symbol');
    expect(detectCharacterPool('Aa1!').poolSize).toBe(95);
    expect(getCorpusCharCost('h', 't')).toBeLessThan(getCorpusCharCost('q', 'z'));
  });

  it('looks up ranked dictionary words and generates passphrases', () => {
    const pw = lookupWord('password');
    expect(pw).not.toBeNull();
    expect(pw!.rank).toBe(1);
    expect(pw!.zipfBits).toBeGreaterThan(5);
    expect(lookupWord('zzzznotawordzzzz')).toBeNull();
    expect(getTopDictionaryWords(10)).toHaveLength(10);
    expect(samplePassphraseWords(4)).toHaveLength(4);
  });

  it('detects spatial keyboard walks and column sweeps', () => {
    expect(getStepDirection({ x: 0, y: 1 }, { x: 1, y: 1 })).toBe('E');
    expect(analyzeKeyboardWalk('qwertyuiop')?.layout).toBe('QWERTY');
    expect(analyzeKeyboardWalk('1qaz2wsx3edc')?.isColumnSweep).toBe(true);
    expect(analyzeKeyboardWalk('ab')).toBeNull();
  });

  it('expands inverse l33t substitutions', () => {
    const exp = expandInverseL33t('P@ssw0rd');
    expect(exp.some((e) => e.plain === 'password')).toBe(true);
    expect(expandInverseL33t('plain')).toEqual([]);
  });
});

describe('MDL Lattice Solver & Adversarial Generators', () => {
  it('handles empty password cleanly', () => {
    const sol = solvePasswordMDL('');
    expect(sol.honestBits).toBe(0);
    expect(sol.naiveBits).toBe(0);
    expect(sol.optimal.segments).toHaveLength(0);
  });

  it('heavily compresses P@ssw0rd123! compared to naive pool entropy', () => {
    const sol = solvePasswordMDL('P@ssw0rd123!');
    expect(sol.naiveBits).toBeGreaterThan(75);
    expect(sol.honestBits).toBeLessThan(30);
    expect(sol.taxBits).toBeGreaterThan(45);
    expect(sol.optimal.segments.some((s) => s.category === 'dict')).toBe(true);
    expect(sol.optimal.segments.some((s) => s.category === 'seq')).toBe(true);
  });

  it('detects keyboard walks, repetitions, years, and fuzzy dictionary matches', () => {
    const walkSol = solvePasswordMDL('1qaz2wsx3edc');
    expect(walkSol.optimal.segments.some((s) => s.category === 'walk')).toBe(true);

    const repSol = solvePasswordMDL('aaaa121212');
    expect(repSol.optimal.segments.some((s) => s.category === 'rep')).toBe(true);

    const yearSol = solvePasswordMDL('dragon2024');
    expect(yearSol.optimal.segments.some((s) => s.category === 'seq')).toBe(true);

    const fuzzySol = solvePasswordMDL('passworg');
    expect(fuzzySol.honestBits).toBeLessThan(fuzzySol.naiveBits);
  });

  it('collapses password rotations via PII edit distance transducer', () => {
    const pii = {
      name: 'Alex Morgan',
      username: 'amorgan@example.com',
      birthdate: '1994-05-14',
      pet: 'Buster',
      previousPassword: 'Summer2024!',
    };
    const tokens = buildPiiDictionary(pii);
    expect(tokens.length).toBeGreaterThan(4);

    const rotSol = solvePasswordMDL('Summer2025!', {}, pii);
    expect(rotSol.optimal.segments.some((s) => s.category === 'pii')).toBe(true);
    expect(rotSol.honestBits).toBeLessThan(18);
  });

  it('respects attacker sophistication toggles', () => {
    const smart = solvePasswordMDL('qwertyuiop');
    const blind = solvePasswordMDL('qwertyuiop', { useKeyboard: false, useDictionary: false });
    expect(blind.honestBits).toBeGreaterThan(smart.honestBits);
  });

  it('caps evaluated length at MAX_EVALUATED_LENGTH to prevent DoS', () => {
    const huge = 'aB9!'.repeat(60);
    const sol = solvePasswordMDL(huge);
    expect(sol.truncated).toBe(true);
    expect(sol.password.length).toBe(MAX_EVALUATED_LENGTH);
  });

  it('computes naive entropy and transitions consistently', () => {
    expect(computeNaiveEntropy('').bits).toBe(0);
    expect(getTransitionCost('START', 'dict').bits).toBeGreaterThan(0);
  });

  it('produces actionable counterfactual edits that increase honest entropy', () => {
    const edits = computeCounterfactuals('P@ssw0rd123!');
    expect(edits.length).toBeGreaterThan(0);
    for (const edit of edits) {
      expect(edit.deltaBits).toBeGreaterThan(1.5);
      expect(edit.newBits).toBeGreaterThan(edit.currentBits);
    }
    expect(computeCounterfactuals('')).toEqual([]);
  });
});

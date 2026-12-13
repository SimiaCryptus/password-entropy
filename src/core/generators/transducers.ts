/**
 * Relational & Mutation Operators (Transducers):
 * 1. T_case: Case Modifiers
 * 2. T_sub: L33tspeak probabilistic character substitutions
 * 3. T_edit: Damerau-Levenshtein edit distance transducer (d <= 2)
 */

import { combinationCost, eliasGammaCost } from '../coding.ts';
import { expandInverseL33t } from '../data/l33t-table.ts';
import type { DerivationLayer } from '../types.ts';

export interface CaseModifierResult {
  bits: number;
  type: 'lowercase' | 'title' | 'allcaps' | 'endcap' | 'mixed';
  detail: string;
  formula: string;
}

export interface NormalizedForm {
  plainWord: string;
  caseLayer: DerivationLayer | null;
  l33tLayer: DerivationLayer | null;
  transducerBits: number;
}

export interface EditDistanceResult {
  distance: number;
  editDesc: string;
  bitCost: number;
}

export function computeCaseModifier(token: string): CaseModifierResult {
  let letterCount = 0;
  let upperCount = 0;
  let firstIsUpper = false;
  let lastIsUpper = false;

  for (let i = 0; i < token.length; i++) {
    const code = token.charCodeAt(i);
    const isUpper = code >= 65 && code <= 90;
    const isLower = code >= 97 && code <= 122;
    if (isUpper || isLower) {
      letterCount++;
      if (isUpper) {
        upperCount++;
        if (letterCount === 1) firstIsUpper = true;
        lastIsUpper = true;
      } else {
        lastIsUpper = false;
      }
    }
  }

  if (letterCount === 0 || upperCount === 0) {
    return { bits: 0, type: 'lowercase', detail: 'All lowercase', formula: '0b' };
  }

  if (upperCount === 1 && firstIsUpper) {
    return {
      bits: 1.5,
      type: 'title',
      detail: `Title Case ("${token[0] ?? ''}")`,
      formula: '-log₂ P(TitleCase)',
    };
  }

  if (upperCount === letterCount && letterCount > 1) {
    return {
      bits: 1.8,
      type: 'allcaps',
      detail: 'ALL CAPS modifier',
      formula: '-log₂ P(ALLCAPS)',
    };
  }

  if (upperCount === 1 && lastIsUpper) {
    return {
      bits: 2.5,
      type: 'endcap',
      detail: 'Final letter capitalized',
      formula: '-log₂ P(EndCap)',
    };
  }

  const maskBits = combinationCost(letterCount, upperCount) + eliasGammaCost(upperCount);
  return {
    bits: maskBits,
    type: 'mixed',
    detail: `Mixed Case (${upperCount}/${letterCount} upper)`,
    formula: `log₂ C(${letterCount},${upperCount}) + L_γ(${upperCount})`,
  };
}

export function generateNormalizedForms(token: string, allowL33t = true): NormalizedForm[] {
  const results: NormalizedForm[] = [];
  const caseMod = computeCaseModifier(token);
  const caseLayer: DerivationLayer | null =
    caseMod.bits > 0
      ? {
          type: 'case',
          module: 'T_case',
          title: 'Case Modifier',
          detail: caseMod.detail,
          formula: caseMod.formula,
          bits: caseMod.bits,
        }
      : null;

  const lower = token.toLowerCase();

  if (/^[a-z]+$/.test(lower)) {
    results.push({
      plainWord: lower,
      caseLayer,
      l33tLayer: null,
      transducerBits: caseMod.bits,
    });
  }

  if (allowL33t) {
    const l33tExpansions = expandInverseL33t(token);
    for (const exp of l33tExpansions) {
      if (!/^[a-z]+$/.test(exp.plain)) continue;
      const subDesc = exp.subs.map((s) => s.label).join(', ');
      const l33tLayer: DerivationLayer = {
        type: 'l33t',
        module: 'T_sub',
        title: 'L33t Transducer',
        detail: subDesc,
        formula: "∑ -log₂ P(s'ⱼ | sⱼ)",
        bits: exp.bitCost,
      };

      results.push({
        plainWord: exp.plain,
        caseLayer,
        l33tLayer,
        transducerBits: caseMod.bits + exp.bitCost,
      });
    }
  }

  return results;
}

export function evaluateEditDistanceTransducer(
  source: string,
  target: string,
  maxDist = 2
): EditDistanceResult | null {
  if (!source || !target) return null;
  if (source === target) return null;
  const m = source.length;
  const n = target.length;
  if (Math.abs(m - n) > maxDist) return null;
  if (n < 4 || m < 4) return null;

  const dp: Int16Array[] = Array.from({ length: m + 1 }, () => new Int16Array(n + 1));
  for (let i = 0; i <= m; i++) {
    const row = dp[i];
    if (row) row[0] = i;
  }
  const firstRow = dp[0];
  if (firstRow) {
    for (let j = 0; j <= n; j++) firstRow[j] = j;
  }

  for (let i = 1; i <= m; i++) {
    const row = dp[i];
    const prevRow = dp[i - 1];
    const prev2Row = i > 1 ? dp[i - 2] : undefined;
    if (!row || !prevRow) continue;

    let rowMin = 999;
    for (let j = 1; j <= n; j++) {
      const cost = source[i - 1] === target[j - 1] ? 0 : 1;
      let val = Math.min(
        (prevRow[j] ?? 999) + 1,
        (row[j - 1] ?? 999) + 1,
        (prevRow[j - 1] ?? 999) + cost
      );
      if (prev2Row && j > 1 && source[i - 1] === target[j - 2] && source[i - 2] === target[j - 1]) {
        val = Math.min(val, (prev2Row[j - 2] ?? 999) + cost);
      }
      row[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return null;
  }

  const d = dp[m]?.[n] ?? 999;
  if (d === 0 || d > maxDist) return null;

  const diffs: string[] = [];
  if (m === n) {
    for (let i = 0; i < m; i++) {
      if (source[i] !== target[i]) {
        diffs.push(`pos ${i + 1}: '${source[i] ?? ''}'→'${target[i] ?? ''}'`);
      }
    }
  } else if (n > m) {
    diffs.push(`+${n - m} char insertion`);
  } else {
    diffs.push(`-${m - n} char deletion`);
  }

  const editDesc =
    diffs.length > 0 ? diffs.slice(0, 2).join(', ') : `${d} char edit${d > 1 ? 's' : ''}`;

  const isDigitBump =
    m === n &&
    d === 1 &&
    /\d/.test(target) &&
    (() => {
      for (let i = 0; i < m; i++) {
        const sc = source[i];
        const tc = target[i];
        if (sc !== tc && sc !== undefined && tc !== undefined) {
          return /\d/.test(sc) && /\d/.test(tc) && Math.abs(Number(tc) - Number(sc)) === 1;
        }
      }
      return false;
    })();

  const posBits = Math.log2(Math.max(2, m));
  const charBits = isDigitBump ? 1.5 : 4.7;
  const bitCost = eliasGammaCost(d) + d * (posBits + charBits);

  return {
    distance: d,
    editDesc: isDigitBump ? `Incremented digit (${editDesc})` : editDesc,
    bitCost,
  };
}

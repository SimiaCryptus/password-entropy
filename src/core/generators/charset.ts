/**
 * Character-Level Generators: m_unif & m_freq
 */

import { getCharClass, getCorpusCharCost } from '../data/char-frequencies.ts';
import type { AttackerConfig, SpanCandidate } from '../types.ts';

export function evaluateCharsetGenerators(
  password: string,
  start: number,
  end: number,
  config: Partial<AttackerConfig>
): SpanCandidate[] {
  const span = password.slice(start, end);
  const len = span.length;
  if (len === 0) return [];

  if (len > 8 && !(start === 0 && end === password.length)) {
    const firstCh = span[0];
    if (firstCh === undefined) return [];
    const firstCls = getCharClass(firstCh);
    for (let i = 1; i < len; i++) {
      const ch = span[i];
      if (ch === undefined || getCharClass(ch) !== firstCls) return [];
    }
  }

  const candidates: SpanCandidate[] = [];

  let hasLower = false;
  let hasUpper = false;
  let hasDigit = false;
  let hasSymbol = false;
  for (const ch of span) {
    const cls = getCharClass(ch);
    if (cls === 'lower') hasLower = true;
    else if (cls === 'upper') hasUpper = true;
    else if (cls === 'digit') hasDigit = true;
    else hasSymbol = true;
  }

  let spanPool = 0;
  let poolDesc = '';
  if (hasLower && !hasUpper && !hasDigit && !hasSymbol) {
    spanPool = 26;
    poolDesc = 'a-z (26)';
  } else if (!hasLower && hasUpper && !hasDigit && !hasSymbol) {
    spanPool = 26;
    poolDesc = 'A-Z (26)';
  } else if (!hasLower && !hasUpper && hasDigit && !hasSymbol) {
    spanPool = 10;
    poolDesc = '0-9 (10)';
  } else if (!hasLower && !hasUpper && !hasDigit && hasSymbol) {
    spanPool = 33;
    poolDesc = 'symbols (33)';
  } else {
    if (hasLower) spanPool += 26;
    if (hasUpper) spanPool += 26;
    if (hasDigit) spanPool += 10;
    if (hasSymbol) spanPool += 33;
    poolDesc = `mixed (${spanPool})`;
  }

  const uniformBits = len * Math.log2(spanPool);
  candidates.push({
    start,
    end,
    token: span,
    category: 'charset',
    moduleId: 'm_unif',
    moduleName: 'Uniform Charset',
    baseBits: uniformBits,
    totalDataBits: uniformBits,
    summary: `Uniform [${poolDesc}] × ${len}`,
    layers: [
      {
        type: 'base',
        module: 'm_unif',
        title: 'Uniform Charset',
        detail: `${len} char${len > 1 ? 's' : ''} from ${poolDesc}`,
        formula: `${len} × log₂(${spanPool})`,
        bits: uniformBits,
      },
    ],
  });

  if (config.useCharFreq !== false) {
    let freqBits = 0;
    for (let i = 0; i < len; i++) {
      const ch = span[i];
      if (ch === undefined) continue;
      const prev = i > 0 ? (span[i - 1] ?? null) : null;
      freqBits += getCorpusCharCost(ch, prev);
    }

    let detailText = `Corpus frequency (${len} char${len > 1 ? 's' : ''})`;
    if (len === 1 && end === password.length && (span === '!' || span === '@')) {
      freqBits = span === '!' ? 1.55 : 2.45;
      detailText = `Common trailing symbol "${span}"`;
    }

    candidates.push({
      start,
      end,
      token: span,
      category: 'charset',
      moduleId: 'm_freq',
      moduleName: 'Corpus Frequency',
      baseBits: freqBits,
      totalDataBits: freqBits,
      summary:
        len === 1 && end === password.length && (span === '!' || span === '@')
          ? `Trailing "${span}"`
          : `Corpus Freq "${span}"`,
      layers: [
        {
          type: 'base',
          module: 'm_freq',
          title: 'Corpus-Weighted Chars',
          detail: detailText,
          formula: '∑ -log₂ P(cᵢ)',
          bits: freqBits,
        },
      ],
    });
  }

  return candidates;
}

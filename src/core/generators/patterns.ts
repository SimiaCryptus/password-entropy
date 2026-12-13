/**
 * Common Pattern Generators: m_rep & m_seq
 */

import { eliasGammaCost } from '../coding.ts';
import { getCorpusCharCost } from '../data/char-frequencies.ts';
import type { AttackerConfig, DerivationLayer, SpanCandidate } from '../types.ts';

export function evaluatePatternGenerators(
  password: string,
  start: number,
  end: number,
  config: Partial<AttackerConfig>
): SpanCandidate[] {
  if (config.usePatterns === false) return [];

  const span = password.slice(start, end);
  const len = span.length;
  if (len < 3) return [];

  const candidates: SpanCandidate[] = [];
  const firstChar = span[0];
  if (firstChar === undefined) return [];

  let allSame = true;
  for (let i = 1; i < len; i++) {
    if (span[i] !== firstChar) {
      allSame = false;
      break;
    }
  }

  if (allSame) {
    const seedCost = getCorpusCharCost(firstChar);
    const repeatCost = eliasGammaCost(len);
    const totalBits = seedCost + repeatCost;

    candidates.push({
      start,
      end,
      token: span,
      category: 'rep',
      moduleId: 'm_rep',
      moduleName: 'Repetition',
      baseBits: totalBits,
      totalDataBits: totalBits,
      summary: `Repeat "${firstChar}" × ${len}`,
      layers: [
        {
          type: 'base',
          module: 'm_rep',
          title: 'Char Repetition',
          detail: `"${firstChar}" repeated ${len} times`,
          formula: `Cost("${firstChar}") + L_γ(${len})`,
          bits: totalBits,
        },
      ],
    });
  }

  if (!allSame && len >= 4) {
    for (let unitLen = 2; unitLen <= Math.floor(len / 2); unitLen++) {
      if (len % unitLen !== 0) continue;
      const unit = span.slice(0, unitLen);
      const count = len / unitLen;
      if (unit.repeat(count) === span) {
        let unitBits = 0;
        for (let k = 0; k < unit.length; k++) {
          const ch = unit[k];
          if (ch === undefined) continue;
          unitBits += getCorpusCharCost(ch, k > 0 ? (unit[k - 1] ?? null) : null);
        }
        const repBits = eliasGammaCost(count);
        const totalBits = unitBits + repBits;

        candidates.push({
          start,
          end,
          token: span,
          category: 'rep',
          moduleId: 'm_rep',
          moduleName: 'Block Repetition',
          baseBits: totalBits,
          totalDataBits: totalBits,
          summary: `Repeat "${unit}" × ${count}`,
          layers: [
            {
              type: 'base',
              module: 'm_rep',
              title: 'Token Repetition',
              detail: `"${unit}" repeated ${count}×`,
              formula: `Cost("${unit}") + L_γ(${count})`,
              bits: totalBits,
            },
          ],
        });
        break;
      }
    }
  }

  if (len === 4 && /^\d{4}$/.test(span)) {
    const year = Number.parseInt(span, 10);
    if (year >= 1950 && year <= 2035) {
      const isRecent = year >= 2018 && year <= 2027;
      const yearBits = isRecent ? 4.8 : 6.4;

      candidates.push({
        start,
        end,
        token: span,
        category: 'seq',
        moduleId: 'm_seq',
        moduleName: 'Calendar Year',
        baseBits: yearBits,
        totalDataBits: yearBits,
        summary: `Year "${span}"`,
        layers: [
          {
            type: 'base',
            module: 'm_seq',
            title: 'Calendar Year Prior',
            detail: isRecent ? `Recent year (${span})` : `Birth/calendar year (${span})`,
            formula: `-log₂ P_year(${span})`,
            bits: yearBits,
          },
        ],
      });
    }
  }

  const lower = span.toLowerCase();
  const step = lower.charCodeAt(1) - lower.charCodeAt(0);
  if (step !== 0 && Math.abs(step) <= 2) {
    let isSeq = true;
    for (let i = 2; i < len; i++) {
      if (lower.charCodeAt(i) - lower.charCodeAt(i - 1) !== step) {
        isSeq = false;
        break;
      }
    }

    if (isSeq) {
      const first = lower[0];
      const startCost =
        first === '1' || first === 'a' || first === '0' || first === '9' ? 1.8 : 4.2;
      const stepCost = step === 1 ? 0.6 : step === -1 ? 1.4 : 2.4;
      const lenCost = eliasGammaCost(len - 2);
      const baseBits = startCost + stepCost + lenCost;

      let caseBits = 0;
      if (/[a-zA-Z]/.test(span) && span !== lower) {
        caseBits = span === span.toUpperCase() ? 1.8 : 1.5;
      }

      const totalDataBits = baseBits + caseBits;
      const dirDesc = step > 0 ? `ascending (+${step})` : `descending (${step})`;

      const layers: DerivationLayer[] = [
        {
          type: 'base',
          module: 'm_seq',
          title: 'Sequence Generator',
          detail: `${dirDesc} sequence, len ${len}`,
          formula: `start + step + L_γ(${len - 2})`,
          bits: baseBits,
        },
      ];

      if (caseBits > 0) {
        layers.push({
          type: 'case',
          module: 'm_mod',
          title: 'Case Modifier',
          detail: 'Uppercase sequence modifier',
          formula: '1.8b',
          bits: caseBits,
        });
      }

      candidates.push({
        start,
        end,
        token: span,
        category: 'seq',
        moduleId: 'm_seq',
        moduleName: 'Sequence',
        baseBits,
        totalDataBits,
        summary: `Sequence "${span}"`,
        layers,
      });
    }
  }

  return candidates;
}

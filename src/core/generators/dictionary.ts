/**
 * Lexical & Dictionary Generators (m_dict-f, m_dict-u)
 */

import { getTopDictionaryWords, lookupWord } from '../data/dictionary.ts';
import type { AttackerConfig, DerivationLayer, SpanCandidate } from '../types.ts';
import {
  computeCaseModifier,
  evaluateEditDistanceTransducer,
  generateNormalizedForms,
} from './transducers.ts';

const TOP_WORDS_FOR_FUZZY = getTopDictionaryWords(180);

export function evaluateDictionaryGenerators(
  password: string,
  start: number,
  end: number,
  config: Partial<AttackerConfig>
): SpanCandidate[] {
  if (config.useDictionary === false) return [];

  const span = password.slice(start, end);
  if (span.length < 3 || span.length > 16) return [];

  const candidates: SpanCandidate[] = [];
  const allowL33t = config.useL33t !== false;

  const forms = generateNormalizedForms(span, allowL33t);

  for (const form of forms) {
    const entry = lookupWord(form.plainWord);
    if (!entry) continue;

    const baseBits = entry.zipfBits;
    const totalDataBits = baseBits + form.transducerBits;

    const layers: DerivationLayer[] = [
      {
        type: 'base',
        module: 'm_dict-f',
        title: 'Dictionary Word',
        detail: `"${entry.word}" (rank #${entry.rank})`,
        formula: `-log₂ P_dict("${entry.word}")`,
        bits: baseBits,
      },
    ];

    if (form.caseLayer) layers.push(form.caseLayer);
    if (form.l33tLayer) layers.push(form.l33tLayer);

    const hasMut = Boolean(form.caseLayer ?? form.l33tLayer);
    candidates.push({
      start,
      end,
      token: span,
      category: 'dict',
      moduleId: hasMut ? 'm_dict+T' : 'm_dict-f',
      moduleName: hasMut ? 'Mutated Dict Word' : 'Dictionary Word',
      baseBits,
      totalDataBits,
      summary: hasMut ? `Dict("${entry.word}") + Mut` : `Dict("${entry.word}")`,
      layers,
    });
  }

  if (candidates.length === 0 && span.length >= 5 && span.length <= 12 && allowL33t) {
    const lower = span.toLowerCase();
    if (/^[a-z0-9@$!]+$/.test(lower)) {
      for (const top of TOP_WORDS_FOR_FUZZY) {
        if (Math.abs(top.word.length - lower.length) > 1) continue;
        const edit = evaluateEditDistanceTransducer(top.word, lower, 1);
        if (edit) {
          const entry = lookupWord(top.word);
          if (!entry) continue;
          const caseMod = computeCaseModifier(span);
          const baseBits = entry.zipfBits;
          const totalDataBits = baseBits + edit.bitCost + caseMod.bits;

          const layers: DerivationLayer[] = [
            {
              type: 'base',
              module: 'm_dict-f',
              title: 'Dictionary Word',
              detail: `"${entry.word}" (rank #${entry.rank})`,
              formula: `-log₂ P_dict("${entry.word}")`,
              bits: baseBits,
            },
            {
              type: 'edit',
              module: 'T_edit',
              title: `Edit Transducer (d=${edit.distance})`,
              detail: edit.editDesc,
              formula: 'L_γ(1) + log₂(|s|) + log₂(|Σ|)',
              bits: edit.bitCost,
            },
          ];

          if (caseMod.bits > 0) {
            layers.push({
              type: 'case',
              module: 'T_case',
              title: 'Case Modifier',
              detail: caseMod.detail,
              formula: caseMod.formula,
              bits: caseMod.bits,
            });
          }

          candidates.push({
            start,
            end,
            token: span,
            category: 'dict',
            moduleId: 'm_dict+edit',
            moduleName: 'Fuzzy Dict Word',
            baseBits,
            totalDataBits,
            summary: `Dict("${entry.word}") + Edit(d=1)`,
            layers,
          });
          break;
        }
      }
    }
  }

  return candidates;
}

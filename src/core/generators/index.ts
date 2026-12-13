/**
 * Generator Registry & Span Lattice Builder
 */

import type { AttackerConfig, PiiContext, SpanCandidate } from '../types.ts';
import { evaluateCharsetGenerators } from './charset.ts';
import { evaluateDictionaryGenerators } from './dictionary.ts';
import { evaluateKeyboardGenerator } from './keyboard.ts';
import { evaluatePatternGenerators } from './patterns.ts';
import { buildPiiDictionary, evaluatePiiGenerator } from './pii.ts';

export const DEFAULT_ATTACKER_CONFIG: AttackerConfig = {
  useDictionary: true,
  useKeyboard: true,
  useL33t: true,
  usePatterns: true,
  usePii: true,
  useCharFreq: true,
};

export function buildSpanLattice(
  password: string,
  attackerConfig: Partial<AttackerConfig> = {},
  piiContext: PiiContext = {}
): SpanCandidate[][] {
  const config: AttackerConfig = { ...DEFAULT_ATTACKER_CONFIG, ...attackerConfig };
  const n = password.length;
  const edgesByStart: SpanCandidate[][] = Array.from({ length: n }, () => []);
  const piiTokens = config.usePii ? buildPiiDictionary(piiContext) : [];

  for (let i = 0; i < n; i++) {
    const startBucket = edgesByStart[i];
    if (!startBucket) continue;

    for (let j = i + 1; j <= n; j++) {
      const spanEdges: SpanCandidate[] = [];

      spanEdges.push(...evaluatePiiGenerator(password, i, j, config, piiTokens));
      spanEdges.push(...evaluateDictionaryGenerators(password, i, j, config));
      spanEdges.push(...evaluateKeyboardGenerator(password, i, j, config));
      spanEdges.push(...evaluatePatternGenerators(password, i, j, config));
      spanEdges.push(...evaluateCharsetGenerators(password, i, j, config));

      const bestByModule = new Map<string, SpanCandidate>();
      for (const edge of spanEdges) {
        const key = `${edge.category}:${edge.moduleId}`;
        const existing = bestByModule.get(key);
        if (!existing || edge.totalDataBits < existing.totalDataBits) {
          bestByModule.set(key, edge);
        }
      }

      for (const edge of bestByModule.values()) {
        startBucket.push(edge);
      }
    }
  }

  return edgesByStart;
}

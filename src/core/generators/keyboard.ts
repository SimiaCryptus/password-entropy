/**
 * Keyboard & Spatial Walk Generator (m_walk)
 */

import { eliasGammaCost } from '../coding.ts';
import { analyzeKeyboardWalk } from '../data/keyboards.ts';
import type { AttackerConfig, DerivationLayer, SpanCandidate } from '../types.ts';

const LOG2_DEGREE = Math.log2(8);

export function evaluateKeyboardGenerator(
  password: string,
  start: number,
  end: number,
  config: Partial<AttackerConfig>
): SpanCandidate[] {
  if (config.useKeyboard === false) return [];

  const span = password.slice(start, end);
  if (span.length < 3) return [];

  const walk = analyzeKeyboardWalk(span);
  if (!walk) return [];

  const startKeyCost = Math.log2(walk.keyCount);
  const directionCost = (1 + walk.turns * 0.85) * LOG2_DEGREE;
  const lengthCost = eliasGammaCost(span.length - 2);
  const baseBits = startKeyCost + directionCost + lengthCost;

  const shiftBits = walk.shiftChanges > 0 ? 1.5 * walk.shiftChanges : 0;
  const totalDataBits = baseBits + shiftBits;

  const layers: DerivationLayer[] = [
    {
      type: 'base',
      module: 'm_walk',
      title: `${walk.layout} Walk`,
      detail: `${walk.pathDesc}, len ${span.length}`,
      formula: `log₂(${walk.keyCount}) + dir + L_γ(${span.length - 2})`,
      bits: baseBits,
    },
  ];

  if (shiftBits > 0) {
    layers.push({
      type: 'case',
      module: 'm_mod',
      title: 'Shift Key Modifier',
      detail: `${walk.shiftChanges} Shift state toggle${walk.shiftChanges > 1 ? 's' : ''}`,
      formula: `${walk.shiftChanges} × 1.5b`,
      bits: shiftBits,
    });
  }

  return [
    {
      start,
      end,
      token: span,
      category: 'walk',
      moduleId: 'm_walk',
      moduleName: 'Keyboard Walk',
      baseBits,
      totalDataBits,
      summary: `${walk.layout} Walk "${span}"`,
      layers,
    },
  ];
}

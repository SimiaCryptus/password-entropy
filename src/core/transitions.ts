/**
 * Markov State-Transition Matrix P(m_i | m_{i-1})
 * Models typical human password structures:
 * e.g. START -> Dictionary -> Sequence/Digits -> Symbol -> END
 * Costs are given in bits: -log2 P(m_i | m_{i-1}).
 */

import type { SegmentCategory, TransitionCategory } from './types.ts';

const TRANSITION_PROB_MATRIX: Record<TransitionCategory, Record<SegmentCategory, number>> = {
  START: {
    dict: 0.42,
    pii: 0.24,
    walk: 0.12,
    seq: 0.08,
    charset: 0.12,
    rep: 0.02,
  },
  dict: {
    seq: 0.34,
    dict: 0.28,
    charset: 0.2,
    pii: 0.08,
    walk: 0.05,
    rep: 0.05,
  },
  pii: {
    seq: 0.36,
    charset: 0.24,
    dict: 0.2,
    pii: 0.12,
    walk: 0.04,
    rep: 0.04,
  },
  walk: {
    seq: 0.25,
    charset: 0.25,
    walk: 0.22,
    dict: 0.16,
    pii: 0.06,
    rep: 0.06,
  },
  seq: {
    charset: 0.44,
    dict: 0.2,
    seq: 0.14,
    pii: 0.1,
    walk: 0.06,
    rep: 0.06,
  },
  rep: {
    charset: 0.35,
    dict: 0.25,
    seq: 0.2,
    pii: 0.08,
    walk: 0.06,
    rep: 0.06,
  },
  charset: {
    dict: 0.28,
    seq: 0.26,
    charset: 0.22,
    pii: 0.1,
    walk: 0.08,
    rep: 0.06,
  },
};

export interface TransitionCost {
  bits: number;
  prob: number;
  label: string;
}

export function getTransitionCost(
  fromCategory: TransitionCategory,
  toCategory: SegmentCategory
): TransitionCost {
  const row = TRANSITION_PROB_MATRIX[fromCategory];
  const prob = row[toCategory];
  const bits = -Math.log2(prob);

  return {
    bits,
    prob,
    label: `${fromCategory} → ${toCategory}`,
  };
}

/**
 * K-Best Lattice Solver (Viterbi / DAG Shortest-Path Dynamic Programming)
 * Finds the Minimum Description Length (MDL) derivation:
 *   H*(S) = min_pi ( L(pi) + L(S | pi) )
 */

import { buildSpanLattice, DEFAULT_ATTACKER_CONFIG } from './generators/index.ts';
import { computeNaiveEntropy } from './naive.ts';
import { getTransitionCost } from './transitions.ts';
import type {
  AttackerConfig,
  Derivation,
  DerivationSegment,
  EntropySolution,
  PiiContext,
  TransitionCategory,
} from './types.ts';

/** Maximum characters evaluated by the O(n^2) lattice solver to prevent main-thread DoS. */
export const MAX_EVALUATED_LENGTH = 128;

interface BeamState {
  pos: number;
  lastCategory: TransitionCategory;
  totalBits: number;
  modelBits: number;
  dataBits: number;
  segments: DerivationSegment[];
  signature: string;
}

export function solvePasswordMDL(
  rawPassword: string,
  attackerConfig: Partial<AttackerConfig> = {},
  piiContext: PiiContext = {},
  kBest = 6
): EntropySolution {
  const truncated = rawPassword.length > MAX_EVALUATED_LENGTH;
  const password = truncated ? rawPassword.slice(0, MAX_EVALUATED_LENGTH) : rawPassword;
  const naive = computeNaiveEntropy(password);

  if (password.length === 0) {
    const emptyOpt: Derivation = {
      id: 'empty',
      label: 'Empty Password',
      totalBits: 0,
      modelBits: 0,
      dataBits: 0,
      segments: [],
    };
    return {
      password: '',
      honestBits: 0,
      modelBits: 0,
      dataBits: 0,
      naiveBits: 0,
      taxBits: 0,
      taxPercent: 0,
      optimal: emptyOpt,
      hypotheses: [],
      naive,
      truncated: false,
    };
  }

  const config: AttackerConfig = { ...DEFAULT_ATTACKER_CONFIG, ...attackerConfig };
  const n = password.length;
  const edgesByStart = buildSpanLattice(password, config, piiContext);

  const BEAM_WIDTH = 14;
  const dp: BeamState[][] = Array.from({ length: n + 1 }, () => []);

  dp[0]?.push({
    pos: 0,
    lastCategory: 'START',
    totalBits: 0,
    modelBits: 0,
    dataBits: 0,
    segments: [],
    signature: '',
  });

  for (let i = 0; i < n; i++) {
    const incomingStates = dp[i];
    const outgoingEdges = edgesByStart[i];
    if (!incomingStates || incomingStates.length === 0 || !outgoingEdges) continue;

    for (const state of incomingStates) {
      for (const edge of outgoingEdges) {
        if (
          state.lastCategory === 'charset' &&
          edge.category === 'charset' &&
          state.segments.length > 0
        ) {
          const prevSeg = state.segments[state.segments.length - 1];
          if (prevSeg?.moduleId === edge.moduleId && edge.end - prevSeg.start <= 8) {
            continue;
          }
        }

        const trans = getTransitionCost(state.lastCategory, edge.category);
        const segBits = trans.bits + edge.totalDataBits;
        const nextTotal = state.totalBits + segBits;
        const nextModel = state.modelBits + trans.bits;
        const nextData = state.dataBits + edge.totalDataBits;

        const segmentRecord: DerivationSegment = {
          ...edge,
          transitionBits: trans.bits,
          transitionProb: trans.prob,
          transitionLabel: trans.label,
          totalSegmentBits: segBits,
        };

        const nextSig = state.signature
          ? `${state.signature}|${edge.start}-${edge.end}:${edge.moduleId}`
          : `${edge.start}-${edge.end}:${edge.moduleId}`;

        dp[edge.end]?.push({
          pos: edge.end,
          lastCategory: edge.category,
          totalBits: nextTotal,
          modelBits: nextModel,
          dataBits: nextData,
          segments: [...state.segments, segmentRecord],
          signature: nextSig,
        });
      }
    }

    for (let pos = i + 1; pos <= n; pos++) {
      const bucket = dp[pos];
      if (bucket && bucket.length > BEAM_WIDTH) {
        bucket.sort((a, b) => a.totalBits - b.totalBits);
        const kept: BeamState[] = [];
        const seenSigs = new Set<string>();
        for (const item of bucket) {
          if (!seenSigs.has(item.signature)) {
            seenSigs.add(item.signature);
            kept.push(item);
            if (kept.length >= BEAM_WIDTH) break;
          }
        }
        dp[pos] = kept;
      }
    }
  }

  const finalPaths = (dp[n] ?? []).sort((a, b) => a.totalBits - b.totalBits);

  const distinctHypotheses: Derivation[] = [];
  const seenStructures = new Set<string>();

  for (const path of finalPaths) {
    const structKey = path.segments.map((s) => `${s.start}-${s.end}:${s.category}`).join('|');
    if (!seenStructures.has(structKey)) {
      seenStructures.add(structKey);
      distinctHypotheses.push({
        id: `hyp-${distinctHypotheses.length + 1}`,
        rank: distinctHypotheses.length + 1,
        label:
          distinctHypotheses.length === 0
            ? 'Optimal MDL Model'
            : `Runner-Up Model #${distinctHypotheses.length + 1}`,
        totalBits: path.totalBits,
        modelBits: path.modelBits,
        dataBits: path.dataBits,
        segments: path.segments,
      });
      if (distinctHypotheses.length >= Math.max(1, kBest - 1)) break;
    }
  }

  distinctHypotheses.push({
    ...naive.derivation,
    rank: distinctHypotheses.length + 1,
  });

  const optimal = distinctHypotheses[0] ?? naive.derivation;
  const honestBits = Math.min(optimal.totalBits, naive.bits);
  const taxBits = Math.max(0, naive.bits - honestBits);
  const taxPercent = naive.bits > 0 ? Math.round((taxBits / naive.bits) * 100) : 0;

  return {
    password,
    honestBits,
    modelBits: optimal.modelBits,
    dataBits: optimal.dataBits,
    naiveBits: naive.bits,
    taxBits,
    taxPercent,
    optimal,
    hypotheses: distinctHypotheses,
    naive,
    truncated,
  };
}

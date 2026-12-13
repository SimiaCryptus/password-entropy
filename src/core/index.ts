/**
 * Zero-DOM public core exports for @cognotik/password-entropy/core
 */

export {
  combinationCost,
  eliasDeltaCost,
  eliasGammaCost,
  formatCrackTime,
  log2,
  roundBits,
  shannonCost,
} from './coding.ts';
export { computeCounterfactuals } from './counterfactuals.ts';
export {
  detectCharacterPool,
  getCharClass,
  getCorpusCharCost,
  type CharClass,
} from './data/char-frequencies.ts';
export {
  EFFECTIVE_DICT_SIZE,
  getTopDictionaryWords,
  getZipfWordCost,
  lookupWord,
  samplePassphraseWords,
  UNIFORM_DICT_COST,
  type DictionaryEntry,
  type RankedWord,
} from './data/dictionary.ts';
export {
  analyzeKeyboardWalk,
  getStepDirection,
  KEYBOARD_LAYOUTS,
  type KeyboardLayout,
  type KeyboardWalkAnalysis,
  type KeyCoord,
} from './data/keyboards.ts';
export {
  expandInverseL33t,
  L33T_SUBSTITUTIONS,
  type L33tCandidate,
  type L33tExpansion,
  type L33tSubstitution,
} from './data/l33t-table.ts';
export { buildSpanLattice, DEFAULT_ATTACKER_CONFIG } from './generators/index.ts';
export { buildPiiDictionary } from './generators/pii.ts';
export { computeNaiveEntropy } from './naive.ts';
export { MAX_EVALUATED_LENGTH, solvePasswordMDL } from './solver.ts';
export { getTransitionCost, type TransitionCost } from './transitions.ts';
export type {
  AttackerConfig,
  CounterfactualRecommendation,
  CrackTier,
  CrackTimeEstimate,
  Derivation,
  DerivationLayer,
  DerivationSegment,
  EntropyChangeDetail,
  EntropySolution,
  LayerType,
  NaiveEntropyResult,
  PiiContext,
  PiiToken,
  SegmentCategory,
  SpanCandidate,
  TransitionCategory,
} from './types.ts';

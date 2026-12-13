/**
 * Canonical TypeScript types for the Honest Password Entropy MDL engine,
 * PII/attacker configuration, and embeddable component events.
 */

export type SegmentCategory = 'dict' | 'walk' | 'seq' | 'rep' | 'pii' | 'charset';

export type TransitionCategory = 'START' | SegmentCategory;

export type LayerType = 'base' | 'case' | 'l33t' | 'edit';

export type CrackTier = 'critical' | 'weak' | 'moderate' | 'strong' | 'fortress';

export interface CrackTimeEstimate {
  label: string;
  tier: CrackTier;
  seconds: number;
}

export interface DerivationLayer {
  type: LayerType;
  module: string;
  title: string;
  detail: string;
  formula: string;
  bits: number;
}

export interface SpanCandidate {
  start: number;
  end: number;
  token: string;
  category: SegmentCategory;
  moduleId: string;
  moduleName: string;
  baseBits: number;
  totalDataBits: number;
  summary: string;
  layers: DerivationLayer[];
}

export interface DerivationSegment extends SpanCandidate {
  transitionBits: number;
  transitionProb: number;
  transitionLabel: string;
  totalSegmentBits: number;
}

export interface Derivation {
  id: string;
  rank?: number;
  label: string;
  isNaiveReference?: boolean;
  totalBits: number;
  modelBits: number;
  dataBits: number;
  segments: DerivationSegment[];
}

export interface NaiveEntropyResult {
  bits: number;
  poolSize: number;
  classes: string[];
  bitsPerChar: number;
  derivation: Derivation;
}

export interface AttackerConfig {
  useDictionary: boolean;
  useKeyboard: boolean;
  useL33t: boolean;
  usePatterns: boolean;
  usePii: boolean;
  useCharFreq: boolean;
}

export interface PiiContext {
  name?: string;
  username?: string;
  birthdate?: string;
  pet?: string;
  previousPassword?: string;
}

export interface PiiToken {
  value: string;
  raw: string;
  label: string;
  priorBits: number;
  allowFuzzy: boolean;
}

export interface EntropySolution {
  password: string;
  honestBits: number;
  modelBits: number;
  dataBits: number;
  naiveBits: number;
  taxBits: number;
  taxPercent: number;
  optimal: Derivation;
  hypotheses: Derivation[];
  naive: NaiveEntropyResult;
  truncated?: boolean;
}

export interface CounterfactualRecommendation {
  title: string;
  explanation: string;
  targetToken: string;
  newPassword: string;
  currentBits: number;
  newBits: number;
  deltaBits: number;
}

export interface EntropyChangeDetail {
  honestBits: number;
  naiveBits: number;
  taxBits: number;
  taxPercent: number;
  isStrong: boolean;
  crackTime: CrackTimeEstimate;
  derivation: Derivation;
  recommendation: CounterfactualRecommendation | null;
}

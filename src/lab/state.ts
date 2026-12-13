/**
 * Reactive State Store for the Interactive Adversarial Lab
 */

import { computeCounterfactuals } from '../core/counterfactuals.ts';
import { DEFAULT_ATTACKER_CONFIG } from '../core/generators/index.ts';
import { solvePasswordMDL } from '../core/solver.ts';
import type {
  AttackerConfig,
  CounterfactualRecommendation,
  Derivation,
  EntropySolution,
  PiiContext,
} from '../core/types.ts';
import { createLogger } from '../shared/logger.ts';

const log = createLogger('state');

export interface PresetScenario {
  id: string;
  label: string;
  badge: string;
  password: string;
  pii: Required<PiiContext>;
  description: string;
}

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'layered-l33t',
    label: 'P@ssw0rd123!',
    badge: 'Stacked Transducers',
    password: 'P@ssw0rd123!',
    pii: {
      name: 'Alex Morgan',
      username: 'amorgan',
      birthdate: '1994-05-14',
      pet: 'Buster',
      previousPassword: '',
    },
    description:
      'Classic enterprise password combining a top dictionary word, Title Case, L33tspeak (a→@, o→0), an ascending digit sequence (123), and a trailing bang (!).',
  },
  {
    id: 'xkcd-passphrase',
    label: 'correcthorsebatterystaple',
    badge: 'Multi-Word Passphrase',
    password: 'correcthorsebatterystaple',
    pii: {
      name: 'Alex Morgan',
      username: 'amorgan',
      birthdate: '1994-05-14',
      pet: 'Buster',
      previousPassword: '',
    },
    description:
      'Four concatenated English words. Naive character entropy claims >117 bits, whereas Honest MDL prices the four Zipf-weighted lexical lookups + transitions at ~45 bits.',
  },
  {
    id: 'spatial-walk',
    label: '1qaz2wsx3edc',
    badge: '2D Keyboard Walk',
    password: '1qaz2wsx3edc',
    pii: {
      name: 'Alex Morgan',
      username: 'amorgan',
      birthdate: '1994-05-14',
      pet: 'Buster',
      previousPassword: '',
    },
    description:
      'Appears to mix digits and letters arbitrarily, but traces three adjacent vertical columns down a standard QWERTY keyboard.',
  },
  {
    id: 'pii-rotation',
    label: 'Summer2024! → Summer2025!',
    badge: 'PII Edit Distance',
    password: 'Summer2025!',
    pii: {
      name: 'Alex Morgan',
      username: 'amorgan',
      birthdate: '1994-05-14',
      pet: 'Buster',
      previousPassword: 'Summer2024!',
    },
    description:
      'Demonstrates forced 90-day password rotation where the user increments a single digit from their leaked Previous Password ("Summer2024!"), collapsing MDL entropy via the Edit Distance Transducer.',
  },
  {
    id: 'xkcd-troubador',
    label: 'Tr0ub4dor&3',
    badge: 'XKCD Classic',
    password: 'Tr0ub4dor&3',
    pii: {
      name: 'Alex Morgan',
      username: 'amorgan',
      birthdate: '1994-05-14',
      pet: 'Buster',
      previousPassword: '',
    },
    description:
      'The iconic XKCD #936 password: a single dictionary word ("troubador") with Title Case, two l33t substitutions (o→0, a→4), and two trailing characters.',
  },
  {
    id: 'true-random',
    label: 'xK9#mP2$vLq7',
    badge: 'High-MDL Random',
    password: 'xK9#mP2$vLq7',
    pii: {
      name: 'Alex Morgan',
      username: 'amorgan',
      birthdate: '1994-05-14',
      pet: 'Buster',
      previousPassword: '',
    },
    description:
      'Uncorrelated characters across all four character classes that resist dictionary, spatial, sequence, and PII compression.',
  },
];

export type AttackerModuleKey = keyof AttackerConfig;
export type PiiFieldKey = keyof Required<PiiContext>;

export interface LabState {
  password: string;
  activePresetId: string | null;
  presetDescription: string;
  attackerConfig: AttackerConfig;
  piiContext: Required<PiiContext>;
  previewHypothesisId: string | null;
  pinnedHypothesisId: string | null;
}

export interface LabSnapshot extends LabState {
  solution: EntropySolution;
  displayedDerivation: Derivation;
  isPreviewingAlternative: boolean;
  counterfactuals: CounterfactualRecommendation[];
  moduleDeltas: Record<AttackerModuleKey, number>;
}

const ATTACKER_KEYS: AttackerModuleKey[] = [
  'useDictionary',
  'useKeyboard',
  'useL33t',
  'usePatterns',
  'usePii',
  'useCharFreq',
];

class LabStateStore {
  private state: LabState;
  private listeners = new Set<(snap: LabSnapshot) => void>();
  private solution!: EntropySolution;
  private counterfactuals: CounterfactualRecommendation[] = [];
  private moduleDeltas: Record<AttackerModuleKey, number> = {
    useDictionary: 0,
    useKeyboard: 0,
    useL33t: 0,
    usePatterns: 0,
    usePii: 0,
    useCharFreq: 0,
  };

  constructor() {
    const initialPreset = PRESET_SCENARIOS[0];
    if (!initialPreset) {
      throw new Error('PRESET_SCENARIOS must not be empty');
    }
    this.state = {
      password: initialPreset.password,
      activePresetId: initialPreset.id,
      presetDescription: initialPreset.description,
      attackerConfig: { ...DEFAULT_ATTACKER_CONFIG },
      piiContext: { ...initialPreset.pii },
      previewHypothesisId: null,
      pinnedHypothesisId: null,
    };
    this._recompute();
  }

  subscribe(fn: (snap: LabSnapshot) => void): () => void {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => {
      this.listeners.delete(fn);
    };
  }

  private _notify(): void {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) {
      fn(snap);
    }
  }

  private _recompute(): void {
    const t0 = performance.now();
    const { password, attackerConfig, piiContext } = this.state;
    this.solution = solvePasswordMDL(password, attackerConfig, piiContext, 5);
    this.counterfactuals = computeCounterfactuals(
      password,
      attackerConfig,
      piiContext,
      this.solution
    );

    for (const key of ATTACKER_KEYS) {
      const flippedConfig: AttackerConfig = { ...attackerConfig, [key]: !attackerConfig[key] };
      const altSol = solvePasswordMDL(password, flippedConfig, piiContext, 2);
      const withModuleBits = attackerConfig[key] ? this.solution.honestBits : altSol.honestBits;
      const withoutModuleBits = attackerConfig[key] ? altSol.honestBits : this.solution.honestBits;
      this.moduleDeltas[key] = Math.max(0, withoutModuleBits - withModuleBits);
    }

    log.debug('Solved MDL lattice', {
      inputLength: password.length,
      honestBits: Number(this.solution.honestBits.toFixed(2)),
      naiveBits: Number(this.solution.naiveBits.toFixed(2)),
      solveMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  getSnapshot(): LabSnapshot {
    const activeHypId = this.state.previewHypothesisId ?? this.state.pinnedHypothesisId;
    let displayedDerivation = this.solution.optimal;

    if (activeHypId) {
      const found = this.solution.hypotheses.find((h) => h.id === activeHypId);
      if (found) displayedDerivation = found;
    }

    return {
      ...this.state,
      solution: this.solution,
      displayedDerivation,
      isPreviewingAlternative: displayedDerivation.id !== this.solution.optimal.id,
      counterfactuals: this.counterfactuals,
      moduleDeltas: { ...this.moduleDeltas },
    };
  }

  setPassword(password: string, customDesc: string | null = null): void {
    this.state.password = password;
    this.state.activePresetId = null;
    if (customDesc !== null) {
      this.state.presetDescription = customDesc;
    }
    this.state.previewHypothesisId = null;
    this.state.pinnedHypothesisId = null;
    this._recompute();
    this._notify();
  }

  loadPreset(presetId: string): void {
    const preset = PRESET_SCENARIOS.find((p) => p.id === presetId);
    if (!preset) return;
    this.state.password = preset.password;
    this.state.activePresetId = preset.id;
    this.state.presetDescription = preset.description;
    this.state.piiContext = { ...preset.pii };
    this.state.previewHypothesisId = null;
    this.state.pinnedHypothesisId = null;
    log.info('Loaded preset scenario', { presetId: preset.id });
    this._recompute();
    this._notify();
  }

  toggleAttackerModule(moduleKey: AttackerModuleKey, enabled: boolean): void {
    this.state.attackerConfig = {
      ...this.state.attackerConfig,
      [moduleKey]: enabled,
    };
    this.state.previewHypothesisId = null;
    this.state.pinnedHypothesisId = null;
    log.info('Toggled attacker module', { moduleKey, enabled });
    this._recompute();
    this._notify();
  }

  updatePiiField(field: PiiFieldKey, value: string): void {
    this.state.piiContext = {
      ...this.state.piiContext,
      [field]: value,
    };
    this._recompute();
    this._notify();
  }

  setPreviewHypothesis(hypId: string | null): void {
    if (this.state.previewHypothesisId === hypId) return;
    this.state.previewHypothesisId = hypId;
    this._notify();
  }

  togglePinHypothesis(hypId: string | null): void {
    if (this.state.pinnedHypothesisId === hypId) {
      this.state.pinnedHypothesisId = null;
    } else {
      this.state.pinnedHypothesisId = hypId;
    }
    this._notify();
  }
}

export const labStore = new LabStateStore();

/**
 * Counterfactual Perturbation & Gradient Engine
 */

import { solvePasswordMDL } from './solver.ts';
import type {
  AttackerConfig,
  CounterfactualRecommendation,
  EntropySolution,
  PiiContext,
} from './types.ts';

export function computeCounterfactuals(
  password: string,
  attackerConfig: Partial<AttackerConfig> = {},
  piiContext: PiiContext = {},
  currentSolution: EntropySolution | null = null
): CounterfactualRecommendation[] {
  if (password.length === 0) return [];

  const sol = currentSolution ?? solvePasswordMDL(password, attackerConfig, piiContext);
  const baseBits = sol.honestBits;
  const segments = sol.optimal.segments;
  const evalPwd = sol.password;

  const candidates: CounterfactualRecommendation[] = [];
  const testedPasswords = new Set<string>([evalPwd]);

  function testCandidate(
    newPwd: string,
    title: string,
    explanation: string,
    targetToken: string
  ): void {
    if (!newPwd || testedPasswords.has(newPwd)) return;
    testedPasswords.add(newPwd);

    const newSol = solvePasswordMDL(newPwd, attackerConfig, piiContext, 2);
    const deltaBits = newSol.honestBits - baseBits;

    if (deltaBits > 1.5) {
      candidates.push({
        title,
        explanation,
        targetToken,
        newPassword: newPwd,
        currentBits: baseBits,
        newBits: newSol.honestBits,
        deltaBits,
      });
    }
  }

  for (const seg of segments) {
    const segLen = seg.end - seg.start;
    const midOffset = seg.start + Math.floor(segLen / 2);
    const midChar = evalPwd[midOffset] ?? '';

    if (seg.category === 'walk') {
      const replacement = midChar === '9' ? '7' : /\d/.test(midChar) ? '8' : 'K';
      const mutated = evalPwd.slice(0, midOffset) + replacement + evalPwd.slice(midOffset + 1);
      testCandidate(
        mutated,
        `Fracture Keyboard Walk "${seg.token}"`,
        `The segment "${seg.token}" costs only ${seg.totalDataBits.toFixed(1)} bits because it traces a physical keyboard walk. Replacing '${midChar}' with '${replacement}' breaks the spatial path.`,
        seg.token
      );
    } else if (seg.category === 'seq') {
      const replacement = midChar === '8' ? '3' : '8';
      const mutated = evalPwd.slice(0, midOffset) + replacement + evalPwd.slice(midOffset + 1);
      testCandidate(
        mutated,
        `Break Predictable Sequence "${seg.token}"`,
        `The segment "${seg.token}" costs only ${seg.totalDataBits.toFixed(1)} bits as a predictable sequence/year. Changing '${midChar}' → '${replacement}' forces character-level evaluation.`,
        seg.token
      );
    } else if (seg.category === 'rep') {
      const replacement = midChar === 'X' ? '9' : 'X';
      const mutated = evalPwd.slice(0, midOffset) + replacement + evalPwd.slice(midOffset + 1);
      testCandidate(
        mutated,
        `Break Repetition "${seg.token}"`,
        `The repeated segment "${seg.token}" compresses to ${seg.totalDataBits.toFixed(1)} bits. Replacing '${midChar}' → '${replacement}' eliminates the repeat run.`,
        seg.token
      );
    } else if (seg.category === 'pii') {
      const insertChar = '7#';
      const mutated = evalPwd.slice(0, midOffset) + insertChar + evalPwd.slice(midOffset);
      testCandidate(
        mutated,
        `Eliminate Personal Info Match "${seg.token}"`,
        `The segment "${seg.token}" matches attacker-known personal context (${seg.totalDataBits.toFixed(1)} bits). Injecting "${insertChar}" inside it breaks the personal prior and edit-distance link.`,
        seg.token
      );
    } else if (seg.category === 'dict' && segLen >= 4) {
      const disruptor = midChar === 'q' ? 'x' : 'q';
      const mutated =
        evalPwd.slice(0, midOffset) + disruptor.toUpperCase() + evalPwd.slice(midOffset);
      testCandidate(
        mutated,
        `Split Dictionary Word "${seg.token}"`,
        `"${seg.token}" compresses to ${seg.totalDataBits.toFixed(1)} bits via dictionary/transducer lookup. Inserting '${disruptor.toUpperCase()}' in the middle fractures the lexical match.`,
        seg.token
      );
    } else if (
      seg.category === 'charset' &&
      segLen === 1 &&
      seg.end === evalPwd.length &&
      (seg.token === '!' || seg.token === '@')
    ) {
      const replacement = '~';
      const mutated = evalPwd.slice(0, seg.start) + replacement;
      testCandidate(
        mutated,
        `Replace Predictable Trailing "${seg.token}"`,
        `A trailing "${seg.token}" is the #1 most common symbol in leaked passwords (${seg.totalDataBits.toFixed(1)} bits). Using a less common symbol like '${replacement}' or moving it inward adds entropy.`,
        seg.token
      );
    }
  }

  if (evalPwd.length < 12 || candidates.length < 2) {
    const insertPos = Math.max(1, Math.floor(evalPwd.length / 2));
    const infixPwd = evalPwd.slice(0, insertPos) + '9#v' + evalPwd.slice(insertPos);
    testCandidate(
      infixPwd,
      'Inject Uncorrelated Infix "9#v"',
      `Inserting a short uncorrelated token ("9#v") at position ${insertPos + 1} adds both transition overhead and uncompressed character entropy.`,
      evalPwd
    );
  }

  candidates.sort((a, b) => b.deltaBits - a.deltaBits);
  return candidates.slice(0, 3);
}

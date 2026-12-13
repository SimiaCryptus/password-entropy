/**
 * Probabilistic L33tspeak & Common Character Substitution Tables (T_sub)
 */

export interface L33tCandidate {
  plain: string;
  prob: number;
  label: string;
}

export interface L33tSubstitution {
  pos: number;
  from: string;
  to: string;
  prob: number;
  label: string;
}

export interface L33tExpansion {
  plain: string;
  subs: L33tSubstitution[];
  bitCost: number;
}

export const L33T_SUBSTITUTIONS: Record<string, L33tCandidate[]> = {
  '@': [{ plain: 'a', prob: 0.82, label: 'a→@' }],
  '4': [{ plain: 'a', prob: 0.65, label: 'a→4' }],
  '0': [{ plain: 'o', prob: 0.88, label: 'o→0' }],
  '3': [{ plain: 'e', prob: 0.84, label: 'e→3' }],
  '1': [
    { plain: 'i', prob: 0.55, label: 'i→1' },
    { plain: 'l', prob: 0.42, label: 'l→1' },
  ],
  '!': [
    { plain: 'i', prob: 0.52, label: 'i→!' },
    { plain: 'l', prob: 0.25, label: 'l→!' },
  ],
  $: [{ plain: 's', prob: 0.8, label: 's→$' }],
  '5': [{ plain: 's', prob: 0.68, label: 's→5' }],
  '7': [{ plain: 't', prob: 0.65, label: 't→7' }],
  '+': [{ plain: 't', prob: 0.35, label: 't→+' }],
  '8': [{ plain: 'b', prob: 0.45, label: 'b→8' }],
  '9': [{ plain: 'g', prob: 0.4, label: 'g→9' }],
  '6': [
    { plain: 'g', prob: 0.32, label: 'g→6' },
    { plain: 'b', prob: 0.25, label: 'b→6' },
  ],
  '2': [{ plain: 'z', prob: 0.42, label: 'z→2' }],
  '(': [{ plain: 'c', prob: 0.3, label: 'c→(' }],
};

export function expandInverseL33t(token: string): L33tExpansion[] {
  const lower = token.toLowerCase();
  const subPositions: number[] = [];

  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    if (ch && L33T_SUBSTITUTIONS[ch]) {
      subPositions.push(i);
    }
  }

  if (subPositions.length === 0 || subPositions.length > 6) {
    return [];
  }

  if (token.length < 3) return [];

  const results: L33tExpansion[] = [];

  function backtrack(idx: number, currentChars: string[], currentSubs: L33tSubstitution[]): void {
    if (results.length >= 24) return;
    if (idx === subPositions.length) {
      if (currentSubs.length > 0) {
        let bitCost = 1.2;
        for (const s of currentSubs) {
          bitCost += -Math.log2(s.prob);
        }
        results.push({
          plain: currentChars.join(''),
          subs: [...currentSubs],
          bitCost,
        });
      }
      return;
    }

    const pos = subPositions[idx];
    if (pos === undefined) return;
    const obsChar = lower[pos];
    if (!obsChar) return;
    const candidates = L33T_SUBSTITUTIONS[obsChar];
    if (!candidates) return;

    const origChar = token[pos] ?? obsChar;
    for (const cand of candidates) {
      currentChars[pos] = cand.plain;
      currentSubs.push({
        pos,
        from: cand.plain,
        to: origChar,
        prob: cand.prob,
        label: cand.label,
      });
      backtrack(idx + 1, currentChars, currentSubs);
      currentSubs.pop();
    }

    currentChars[pos] = obsChar;
    backtrack(idx + 1, currentChars, currentSubs);
  }

  backtrack(0, lower.split(''), []);
  return results;
}

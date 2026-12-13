import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { computeCounterfactuals, solvePasswordMDL } from '../src/core/index.ts';

describe('Property-based MDL invariants', () => {
  it('is deterministic, finite, non-negative, and tiles [0, len) cleanly', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 0, maxLength: 32 }), (s) => {
        const sol1 = solvePasswordMDL(s);
        const sol2 = solvePasswordMDL(s);

        expect(sol1.honestBits).toBe(sol2.honestBits);
        expect(Number.isFinite(sol1.honestBits)).toBe(true);
        expect(sol1.honestBits).toBeGreaterThanOrEqual(0);
        expect(sol1.honestBits).toBeLessThanOrEqual(sol1.naiveBits + 1e-9);
        expect(sol1.taxBits).toBeGreaterThanOrEqual(0);

        // Verify exact non-overlapping tiling of [0, password.length)
        let cursor = 0;
        for (const seg of sol1.optimal.segments) {
          expect(seg.start).toBe(cursor);
          expect(seg.end).toBeGreaterThan(seg.start);
          expect(seg.token).toBe(sol1.password.slice(seg.start, seg.end));
          cursor = seg.end;
        }
        expect(cursor).toBe(sol1.password.length);
      }),
      { numRuns: 80 }
    );
  });

  it('counterfactual recommendations always strictly improve honestBits', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-zA-Z0-9!@#$%^&*]{4,18}$/), (s) => {
        const sol = solvePasswordMDL(s);
        const recs = computeCounterfactuals(s, {}, {}, sol);
        for (const rec of recs) {
          expect(rec.deltaBits).toBeGreaterThan(1.5);
          expect(rec.newBits).toBeGreaterThan(sol.honestBits);
          expect(rec.newPassword).not.toBe(s);
        }
      }),
      { numRuns: 40 }
    );
  });
});

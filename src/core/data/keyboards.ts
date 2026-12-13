/**
 * Spatial Keyboard Coordinate Graphs (m_walk)
 * Models physical keyboard layouts (QWERTY, Dvorak, Numpad) as 2D grids.
 */

interface RowDef {
  y: number;
  xOffset: number;
  normal: string;
  shifted: string;
}

export interface KeyCoord {
  x: number;
  y: number;
  shifted: boolean;
  base: string;
}

export interface KeyboardLayout {
  name: string;
  charToCoord: Map<string, KeyCoord>;
  keyCount: number;
}

export interface KeyboardWalkAnalysis {
  layout: string;
  turns: number;
  shiftChanges: number;
  isColumnSweep: boolean;
  pathDesc: string;
  keyCount: number;
}

const QWERTY_ROWS: RowDef[] = [
  { y: 0, xOffset: 0.0, normal: '`1234567890-=', shifted: '~!@#$%^&*()_+' },
  { y: 1, xOffset: 0.5, normal: 'qwertyuiop[]\\', shifted: 'QWERTYUIOP{}|' },
  { y: 2, xOffset: 0.75, normal: "asdfghjkl;'", shifted: 'ASDFGHJKL:"' },
  { y: 3, xOffset: 1.25, normal: 'zxcvbnm,./', shifted: 'ZXCVBNM<>?' },
];

const DVORAK_ROWS: RowDef[] = [
  { y: 0, xOffset: 0.0, normal: '`1234567890[]', shifted: '~!@#$%^&*(){}' },
  { y: 1, xOffset: 0.5, normal: "',.pyfgcrl/=\\", shifted: '"<>PYFGCRL?+|' },
  { y: 2, xOffset: 0.75, normal: 'aoeuidhtns-', shifted: 'AOEUIDHTNS_' },
  { y: 3, xOffset: 1.25, normal: ';qjkxbmwvz', shifted: ':QJKXBMWVZ' },
];

const NUMPAD_ROWS: RowDef[] = [
  { y: 0, xOffset: 0, normal: '789/', shifted: '789/' },
  { y: 1, xOffset: 0, normal: '456*', shifted: '456*' },
  { y: 2, xOffset: 0, normal: '123-', shifted: '123-' },
  { y: 3, xOffset: 0, normal: '0.+', shifted: '0.+' },
];

function buildLayout(name: string, rows: RowDef[], keyCount: number): KeyboardLayout {
  const charToCoord = new Map<string, KeyCoord>();

  for (const row of rows) {
    for (let i = 0; i < row.normal.length; i++) {
      const x = row.xOffset + i;
      const y = row.y;
      const normChar = row.normal[i];
      const shiftChar = row.shifted[i];
      if (!normChar) continue;

      charToCoord.set(normChar, { x, y, shifted: false, base: normChar });
      if (shiftChar && shiftChar !== normChar) {
        charToCoord.set(shiftChar, { x, y, shifted: true, base: normChar });
      }
    }
  }

  return { name, charToCoord, keyCount };
}

export const KEYBOARD_LAYOUTS: KeyboardLayout[] = [
  buildLayout('QWERTY', QWERTY_ROWS, 47),
  buildLayout('Dvorak', DVORAK_ROWS, 47),
  buildLayout('Numpad', NUMPAD_ROWS, 15),
];

export function getStepDirection(
  a: Pick<KeyCoord, 'x' | 'y'>,
  b: Pick<KeyCoord, 'x' | 'y'>
): string | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  if (dx === 0 && dy === 0) return null;

  if (dy === 0 && Math.abs(dx) === 1) {
    return dx > 0 ? 'E' : 'W';
  }

  if (Math.abs(dy) === 1 && Math.abs(dx) <= 1.25) {
    const vDir = dy > 0 ? 'S' : 'N';
    if (dx >= -0.6 && dx <= 0.6) {
      return `${vDir}-col`;
    }
    return dx > 0 ? `${vDir}E` : `${vDir}W`;
  }

  return null;
}

export function analyzeKeyboardWalk(span: string): KeyboardWalkAnalysis | null {
  if (span.length < 3) return null;

  let bestWalk: KeyboardWalkAnalysis | null = null;

  for (const layout of KEYBOARD_LAYOUTS) {
    const coords: KeyCoord[] = [];
    let allFound = true;
    for (const ch of span) {
      const c = layout.charToCoord.get(ch);
      if (!c) {
        allFound = false;
        break;
      }
      coords.push(c);
    }
    if (!allFound || coords.length < 3) continue;

    const first = coords[0];
    if (!first) continue;

    let turns = 0;
    let shiftChanges = first.shifted ? 1 : 0;
    let prevDir: string | null = null;
    let validContiguous = true;
    let columnJumps = 0;

    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const curr = coords[i];
      if (!prev || !curr) continue;

      if (curr.shifted !== prev.shifted) {
        shiftChanges++;
      }

      const dir = getStepDirection(prev, curr);
      if (dir) {
        if (prevDir !== null && dir !== prevDir) {
          turns++;
        }
        prevDir = dir;
      } else {
        const dy = curr.y - prev.y;
        const dx = curr.x - prev.x;
        if (Math.abs(dy) >= 2 && Math.abs(dx) <= 1.5 && i >= 3) {
          columnJumps++;
          turns++;
          prevDir = null;
        } else {
          validContiguous = false;
          break;
        }
      }
    }

    if (!validContiguous) continue;
    if (turns > Math.floor((span.length - 1) / 2)) continue;

    const candidate: KeyboardWalkAnalysis = {
      layout: layout.name,
      turns,
      shiftChanges,
      isColumnSweep: columnJumps > 0,
      keyCount: layout.keyCount,
      pathDesc:
        columnJumps > 0
          ? `${layout.name} column sweep (${columnJumps + 1} cols)`
          : turns === 0
            ? `${layout.name} straight walk`
            : `${layout.name} walk (${turns} turn${turns > 1 ? 's' : ''})`,
    };

    if (
      !bestWalk ||
      candidate.turns + candidate.shiftChanges < bestWalk.turns + bestWalk.shiftChanges
    ) {
      bestWalk = candidate;
    }
  }

  return bestWalk;
}

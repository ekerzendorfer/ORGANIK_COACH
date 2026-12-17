/**
 * Deterministic seeded PRNG (FNV-1a hash + Mulberry32) for serverless Klassen-Duell.
 */
export function hashSeed(seedStr: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class SeededRNG {
  private state: number;

  constructor(seed: string | number) {
    this.state = typeof seed === 'number' ? seed >>> 0 : hashSeed(seed);
    if (this.state === 0) this.state = 0x9e3779b9;
  }

  /** Float in [0, 1) */
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Integer in [min, max] inclusive */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** Pick random item from non-empty array */
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }

  /** Fisher-Yates shuffle returning new array */
  shuffle<T>(arr: readonly T[]): T[] {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}

export function generateDuelSeed(level: 1 | 2 | 3): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `O${level}-${num}`;
}

export function parseDuelSeed(raw: string): { normalized: string; level: 1 | 2 | 3 | null } {
  const clean = raw.trim().toUpperCase();
  const match = clean.match(/^O([123])-([A-Z0-9]{3,6})$/);
  if (match) {
    return {
      normalized: clean,
      level: Number(match[1]) as 1 | 2 | 3,
    };
  }
  return { normalized: clean, level: null };
}
